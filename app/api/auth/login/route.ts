import { NextResponse } from "next/server";
import {
  createSessionToken,
  getAdminPassword,
  isAdminEmail,
  setSessionCookie,
  timingSafeStringEqual,
  verifyPassword,
} from "@/lib/auth";
import { findUserByEmail } from "@/lib/storage";
import { verifyTurnstileToken, getClientIpFromRequest } from "@/lib/turnstile";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const ipRl = await checkRateLimit("auth:login:ip", ip, 12, 900);
    if (!ipRl.allowed) {
      return NextResponse.json(
        { ok: false, message: "Terlalu banyak permintaan. Silakan coba lagi beberapa saat lagi." },
        { status: 429, headers: { "Retry-After": String(ipRl.retryAfterSec) } }
      );
    }

    const body = await req.json();
    const email = typeof body?.email === "string" ? body.email : "";
    const password = typeof body?.password === "string" ? body.password : "";
    const loginRole =
      body?.loginRole === "superadmin" || body?.loginRole === "member"
        ? body.loginRole
        : undefined;
    const turnstileToken =
      typeof body?.turnstileToken === "string" ? body.turnstileToken : undefined;

    const captcha = await verifyTurnstileToken(turnstileToken, getClientIpFromRequest(req));
    if (!captcha.ok) {
      return NextResponse.json(
        { ok: false, message: captcha.message || "Verifikasi Cloudflare diperlukan." },
        { status: 400 }
      );
    }

    if (!email.trim() || !password.trim()) {
      return NextResponse.json(
        { ok: false, message: "Alamat email dan kata sandi wajib diisi." },
        { status: 400 }
      );
    }

    const cleanEmail = email.trim().toLowerCase();
    const emailRl = await checkRateLimit("auth:login:email", cleanEmail, 10, 900);
    if (!emailRl.allowed) {
      return NextResponse.json(
        { ok: false, message: "Terlalu banyak permintaan. Silakan coba lagi beberapa saat lagi." },
        { status: 429, headers: { "Retry-After": String(emailRl.retryAfterSec) } }
      );
    }

    const adminAccount = isAdminEmail(cleanEmail);

    if (loginRole === "superadmin" && !adminAccount) {
      return NextResponse.json(
        { ok: false, message: "Akun ini tidak memiliki wewenang Superadmin." },
        { status: 403 }
      );
    }

    if (adminAccount) {
      const adminPassword = getAdminPassword();
      if (!timingSafeStringEqual(password, adminPassword)) {
        return NextResponse.json(
          { ok: false, message: "Email atau kata sandi tidak sesuai." },
          { status: 401 }
        );
      }

      const token = createSessionToken(cleanEmail, "superadmin");
      const res = NextResponse.json({
        ok: true,
        message: "Login berhasil sebagai Superadmin.",
        user: {
          email: cleanEmail,
          name: "Superadmin",
          role: "superadmin" as const,
        },
        redirectUrl: "/admin",
      });
      setSessionCookie(res, token);
      return res;
    }

    const user = await findUserByEmail(cleanEmail);
    if (!user || !verifyPassword(password, user.passwordHash)) {
      return NextResponse.json(
        { ok: false, message: "Email atau kata sandi tidak sesuai." },
        { status: 401 }
      );
    }

    if (user.licenseStatus === "suspended") {
      return NextResponse.json(
        { ok: false, message: "Akun Anda sedang ditangguhkan oleh administrator." },
        { status: 403 }
      );
    }

    if (user.licenseStatus === "pending_payment") {
      return NextResponse.json(
        { ok: false, message: "Pembayaran akun belum terverifikasi." },
        { status: 403 }
      );
    }

    const token = createSessionToken(cleanEmail, "member");
    const res = NextResponse.json({
      ok: true,
      message: "Login berhasil sebagai Member.",
      user: {
        email: cleanEmail,
        name: user.name,
        role: "member" as const,
      },
      redirectUrl: "/kelas",
    });
    setSessionCookie(res, token);
    return res;
  } catch (err: unknown) {
    console.error("Error in POST /api/auth/login:", err);
    return NextResponse.json(
      { ok: false, message: "Terjadi kesalahan internal server. Silakan coba lagi." },
      { status: 500 }
    );
  }
}
