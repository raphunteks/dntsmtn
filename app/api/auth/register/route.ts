import { NextResponse } from "next/server";
import {
  findUserByEmail,
  getAllUsers,
  saveUser,
  saveMemberProfile,
  getPayment,
  savePayment,
  type PaymentRecord,
  type UserAccount,
} from "@/lib/storage";
import {
  createSessionToken,
  hashPassword,
  isAdminEmail,
  setSessionCookie,
} from "@/lib/auth";
import { validatePasswordCriteria } from "@/lib/password-rules";
import { getSumopodConfig } from "@/lib/redis";
import { sendTransactionalEmail } from "@/lib/mailer";
import { renderWelcomeMemberEmail } from "@/lib/email-templates";
import { verifyTurnstileToken, getClientIpFromRequest } from "@/lib/turnstile";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const rl = await checkRateLimit("auth:register:ip", ip, 10, 900);
    if (!rl.allowed) {
      return NextResponse.json(
        { ok: false, message: "Terlalu banyak permintaan. Silakan coba lagi beberapa saat lagi." },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
      );
    }

    const body = await req.json();
    const name = typeof body?.name === "string" ? body.name : "";
    const email = typeof body?.email === "string" ? body.email : "";
    const phone = typeof body?.phone === "string" ? body.phone : "";
    const password = typeof body?.password === "string" ? body.password : "";
    const confirmPassword = typeof body?.confirmPassword === "string" ? body.confirmPassword : "";
    const orderId = typeof body?.orderId === "string" ? body.orderId : "";
    const order_id = typeof body?.order_id === "string" ? body.order_id : "";
    const turnstileToken =
      typeof body?.turnstileToken === "string" ? body.turnstileToken : undefined;

    const captcha = await verifyTurnstileToken(turnstileToken, getClientIpFromRequest(req));
    if (!captcha.ok) {
      return NextResponse.json(
        { ok: false, message: captcha.message || "Verifikasi Cloudflare diperlukan." },
        { status: 400 }
      );
    }

    const resolvedOrderId = (orderId || order_id || "").trim();

    if (!name.trim() || !email.trim() || !password) {
      return NextResponse.json(
        { ok: false, message: "Nama, email, dan kata sandi wajib diisi." },
        { status: 400 }
      );
    }

    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanPhoneRaw = phone.trim();

    if (isAdminEmail(cleanEmail)) {
      return NextResponse.json(
        { ok: false, message: "Email ini dicadangkan untuk akun sistem." },
        { status: 403 }
      );
    }

    const criteria = validatePasswordCriteria(password);
    if (!criteria.isValid) {
      return NextResponse.json(
        {
          ok: false,
          message:
            "Kata sandi belum memenuhi kriteria keamanan (8+ karakter, huruf besar, kecil, angka & simbol).",
          criteria,
        },
        { status: 400 }
      );
    }

    if (password !== confirmPassword) {
      return NextResponse.json(
        { ok: false, message: "Konfirmasi kata sandi tidak cocok." },
        { status: 400 }
      );
    }

    const allUsers = await getAllUsers();
    const requirePayment = process.env.REQUIRE_PAYMENT_FOR_REGISTRATION !== "false";
    let payment: PaymentRecord | null = null;

    if (requirePayment || resolvedOrderId) {
      if (!resolvedOrderId) {
        return NextResponse.json(
          {
            ok: false,
            message:
              "Pembayaran QRIS diperlukan sebelum aktivasi akun. Silakan buat pesanan terlebih dahulu.",
          },
          { status: 402 }
        );
      }

      if (!/^[A-Za-z0-9_-]{6,64}$/.test(resolvedOrderId)) {
        return NextResponse.json(
          { ok: false, message: "Format nomor pesanan tidak valid." },
          { status: 400 }
        );
      }

      payment = await getPayment(resolvedOrderId);
      if (!payment || payment.status !== "completed") {
        return NextResponse.json(
          {
            ok: false,
            message:
              "Pembayaran QRIS untuk pesanan ini belum terverifikasi oleh SumoPod. Harap selesaikan pembayaran terlebih dahulu.",
          },
          { status: 402 }
        );
      }

      if (payment.claimedAt) {
        return NextResponse.json(
          {
            ok: false,
            message: "Pesanan pembayaran ini sudah pernah diklaim untuk aktivasi akun.",
          },
          { status: 409 }
        );
      }

      if (payment.email.toLowerCase() !== cleanEmail) {
        return NextResponse.json(
          {
            ok: false,
            message: "Alamat email harus sama dengan email pada invoice pembayaran.",
          },
          { status: 403 }
        );
      }

      const claimedByOther = allUsers.find(
        (u) =>
          u.paymentId === resolvedOrderId &&
          u.email.toLowerCase() !== cleanEmail &&
          Boolean(u.passwordHash)
      );
      if (claimedByOther) {
        return NextResponse.json(
          {
            ok: false,
            message: "Order pembayaran ini sudah digunakan untuk akun lain.",
          },
          { status: 409 }
        );
      }
    }

    const existingUser = await findUserByEmail(cleanEmail);
    if (existingUser && existingUser.passwordHash) {
      return NextResponse.json(
        { ok: false, message: "Alamat email ini sudah terdaftar. Silakan langsung masuk." },
        { status: 409 }
      );
    }

    const cleanPhoneDigits = cleanPhoneRaw.replace(/[^0-9]/g, "");
    if (cleanPhoneDigits) {
      const existingPhone = allUsers.find(
        (u) =>
          u.email.toLowerCase() !== cleanEmail &&
          u.phone &&
          u.phone.replace(/[^0-9]/g, "") === cleanPhoneDigits
      );
      if (existingPhone) {
        return NextResponse.json(
          {
            ok: false,
            message:
              "Nomor WhatsApp/HP ini sudah terdaftar. Silakan gunakan nomor lain atau langsung masuk.",
          },
          { status: 409 }
        );
      }
    }

    const now = new Date();
    const formattedDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(
      now.getDate()
    ).padStart(2, "0")} ${String(now.getHours()).padStart(2, "0")}:${String(
      now.getMinutes()
    ).padStart(2, "0")}`;

    let savedUser: UserAccount;

    if (existingUser && !existingUser.passwordHash) {
      if (
        !resolvedOrderId ||
        payment?.status !== "completed" ||
        payment.email.toLowerCase() !== cleanEmail
      ) {
        return NextResponse.json(
          {
            ok: false,
            message:
              "Pembayaran QRIS terverifikasi diperlukan untuk menyelesaikan aktivasi akun ini.",
          },
          { status: 402 }
        );
      }

      savedUser = await saveUser({
        ...existingUser,
        name: cleanName,
        phone: cleanPhoneRaw || existingUser.phone,
        passwordHash: hashPassword(password),
        role: "member",
        licenseStatus: "active",
        paymentId: resolvedOrderId,
        amountPaid: payment.amount ?? existingUser.amountPaid ?? getSumopodConfig().defaultPrice,
        paidAt: payment.paidAt || existingUser.paidAt,
      });

      await saveMemberProfile(cleanEmail, {
        name: savedUser.name,
        email: cleanEmail,
        phone: savedUser.phone,
      });
    } else {
      const userId = "user-" + Math.random().toString(36).substring(2, 9);
      savedUser = await saveUser({
        id: userId,
        name: cleanName,
        email: cleanEmail,
        phone: cleanPhoneRaw,
        passwordHash: hashPassword(password),
        role: "member",
        licenseStatus: "active",
        registeredAt: formattedDate,
        paymentId: resolvedOrderId || undefined,
        amountPaid: payment?.amount ?? getSumopodConfig().defaultPrice,
        paidAt: payment?.paidAt,
      });

      await saveMemberProfile(cleanEmail, {
        name: savedUser.name,
        email: cleanEmail,
        phone: savedUser.phone,
        profession: "Kreator Konten & Motion",
        clinic: "",
        city: "Indonesia",
        memberId: `DWM-${now.getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
        licenseType: "LIFETIME PRO · DENTSWEB REMOTION",
        joinedDate: formattedDate.slice(0, 10),
      });
    }

    // Lock paid orderId permanently so it cannot be replayed/reused
    if (payment) {
      await savePayment({
        ...payment,
        claimedAt: new Date().toISOString(),
        claimedByEmail: cleanEmail,
      });
    }

    const welcomeEmail = renderWelcomeMemberEmail({
      name: savedUser.name,
      email: savedUser.email,
      orderId: resolvedOrderId || undefined,
    });
    void sendTransactionalEmail({
      to: savedUser.email,
      subject: welcomeEmail.subject,
      html: welcomeEmail.html,
      text: welcomeEmail.text,
    });

    const token = createSessionToken(cleanEmail, "member");
    const res = NextResponse.json({
      ok: true,
      message: "Pendaftaran berhasil! Akun Member Anda telah aktif.",
      user: {
        id: savedUser.id,
        name: savedUser.name,
        email: savedUser.email,
        role: "member" as const,
      },
      redirectUrl: "/kelas",
    });

    setSessionCookie(res, token);
    return res;
  } catch (err: unknown) {
    console.error("Error in POST /api/auth/register:", err);
    return NextResponse.json(
      { ok: false, message: "Terjadi kesalahan internal server. Silakan coba lagi." },
      { status: 500 }
    );
  }
}
