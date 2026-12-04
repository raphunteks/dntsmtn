import { NextResponse } from "next/server";
import { isAdminEmail } from "@/lib/auth";
import {
  findUserByEmail,
  recordPasswordResetRequest,
  createPasswordResetToken,
} from "@/lib/storage";
import { sendTransactionalEmail } from "@/lib/mailer";
import { renderPasswordResetEmail } from "@/lib/email-templates";
import { verifyTurnstileToken, getClientIpFromRequest } from "@/lib/turnstile";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const GENERIC_SUCCESS_MESSAGE =
  "Jika email terdaftar, tautan reset kata sandi telah dikirimkan ke inbox Anda (berlaku 30 menit). Periksa folder Inbox atau Promosi/Spam.";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const rawEmail = typeof body?.email === "string" ? body.email.trim() : "";
    const turnstileToken =
      typeof body?.turnstileToken === "string" ? body.turnstileToken : undefined;

    const captcha = await verifyTurnstileToken(turnstileToken, getClientIpFromRequest(req));
    if (!captcha.ok) {
      return NextResponse.json(
        { ok: false, message: captcha.message || "Verifikasi Cloudflare diperlukan." },
        { status: 400 }
      );
    }

    if (!rawEmail || !EMAIL_REGEX.test(rawEmail)) {
      return NextResponse.json(
        { ok: false, message: "Masukkan alamat email yang valid." },
        { status: 400 }
      );
    }

    const cleanEmail = rawEmail.toLowerCase();

    if (!isAdminEmail(cleanEmail)) {
      const user = await findUserByEmail(cleanEmail);
      if (user && user.role !== "superadmin") {
        await recordPasswordResetRequest(cleanEmail);
        const { rawToken } = await createPasswordResetToken(cleanEmail, 30);
        const siteUrl = (
          process.env.NEXT_PUBLIC_SITE_URL || "https://dentswebmotion.my.id"
        ).replace(/\/$/, "");
        const resetUrl = `${siteUrl}/lupa-sandi?token=${encodeURIComponent(rawToken)}`;

        const emailPayload = renderPasswordResetEmail({
          name: user.name,
          email: cleanEmail,
          resetUrl,
          expiresInMinutes: 30,
        });

        await sendTransactionalEmail({
          to: cleanEmail,
          subject: emailPayload.subject,
          html: emailPayload.html,
          text: emailPayload.text,
        });
      }
    }

    return NextResponse.json({
      ok: true,
      message: GENERIC_SUCCESS_MESSAGE,
    });
  } catch (err: unknown) {
    console.error("Error in POST /api/auth/forgot-password:", err);
    return NextResponse.json(
      { ok: false, message: "Gagal memproses permintaan pemulihan kata sandi." },
      { status: 500 }
    );
  }
}
