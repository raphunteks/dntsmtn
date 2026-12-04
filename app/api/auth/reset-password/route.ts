import { NextResponse } from "next/server";
import { hashPassword, isAdminEmail } from "@/lib/auth";
import { validatePasswordCriteria } from "@/lib/password-rules";
import { consumePasswordResetToken, findUserByEmail, saveUser } from "@/lib/storage";
import { sendTransactionalEmail } from "@/lib/mailer";
import { renderPasswordChangedEmail } from "@/lib/email-templates";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const rl = await checkRateLimit("auth:reset:ip", ip, 10, 900);
    if (!rl.allowed) {
      return NextResponse.json(
        { ok: false, message: "Terlalu banyak permintaan. Silakan coba lagi beberapa saat lagi." },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
      );
    }

    const body = await req.json();
    const token = typeof body?.token === "string" ? body.token.trim() : "";
    const password = typeof body?.password === "string" ? body.password : "";
    const confirmPassword = typeof body?.confirmPassword === "string" ? body.confirmPassword : "";

    if (!token) {
      return NextResponse.json(
        { ok: false, message: "Token reset kata sandi tidak ditemukan." },
        { status: 400 }
      );
    }

    const criteria = validatePasswordCriteria(password);
    if (!criteria.isValid) {
      return NextResponse.json(
        {
          ok: false,
          message:
            "Kata sandi baru minimal 8 karakter dengan huruf besar, huruf kecil, angka, dan simbol.",
          criteria,
        },
        { status: 400 }
      );
    }

    if (password !== confirmPassword) {
      return NextResponse.json(
        { ok: false, message: "Konfirmasi kata sandi baru tidak cocok." },
        { status: 400 }
      );
    }

    const email = await consumePasswordResetToken(token);
    if (!email || isAdminEmail(email)) {
      return NextResponse.json(
        {
          ok: false,
          message: "Tautan reset kata sandi tidak valid atau telah kedaluwarsa. Silakan ajukan permintaan baru.",
        },
        { status: 400 }
      );
    }

    const user = await findUserByEmail(email);
    if (!user || user.role === "superadmin") {
      return NextResponse.json(
        { ok: false, message: "Akun tidak ditemukan." },
        { status: 404 }
      );
    }

    await saveUser({
      ...user,
      passwordHash: hashPassword(password),
    });

    const emailPayload = renderPasswordChangedEmail({
      name: user.name,
      email: user.email,
      changedBy: "member",
    });

    void sendTransactionalEmail({
      to: user.email,
      subject: emailPayload.subject,
      html: emailPayload.html,
      text: emailPayload.text,
    });

    return NextResponse.json({
      ok: true,
      message: "Kata sandi berhasil diperbarui! Silakan masuk menggunakan kata sandi baru Anda.",
    });
  } catch (err: unknown) {
    console.error("Error in POST /api/auth/reset-password:", err);
    return NextResponse.json(
      { ok: false, message: "Terjadi kesalahan internal server. Silakan coba lagi." },
      { status: 500 }
    );
  }
}
