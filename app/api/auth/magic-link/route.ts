import { NextResponse } from "next/server";
import { z } from "zod";
import { isAdminEmail } from "@/lib/auth";
import { findUserByEmail, createMagicLinkToken } from "@/lib/storage";
import { sendTransactionalEmail } from "@/lib/mailer";
import { renderMagicLinkEmail } from "@/lib/email-templates";
import { verifyTurnstileToken, getClientIpFromRequest } from "@/lib/turnstile";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

const MagicLinkRequestSchema = z.object({
  email: z
    .string()
    .trim()
    .email("Masukkan alamat email yang valid.")
    .max(160, "Email maksimal 160 karakter."),
  turnstileToken: z.string().optional(),
});

const GENERIC_SUCCESS_MESSAGE =
  "Jika email terdaftar dan aktif sebagai Member, link masuk instan telah dikirim ke inbox Anda (berlaku 15 menit).";

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const rl = await checkRateLimit("auth:magic:ip", ip, 5, 900);
    if (!rl.allowed) {
      return NextResponse.json(
        { ok: false, message: "Terlalu banyak permintaan. Silakan coba lagi beberapa saat lagi." },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
      );
    }

    let rawBody: unknown;
    try {
      rawBody = await req.json();
    } catch {
      return NextResponse.json(
        { ok: false, message: "Format permintaan tidak valid." },
        { status: 400 }
      );
    }

    const parsed = MagicLinkRequestSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, message: parsed.error.issues[0]?.message || "Masukkan alamat email yang valid." },
        { status: 400 }
      );
    }

    const { email, turnstileToken } = parsed.data;
    const captcha = await verifyTurnstileToken(turnstileToken, getClientIpFromRequest(req));
    if (!captcha.ok) {
      return NextResponse.json(
        { ok: false, message: captcha.message || "Verifikasi keamanan Cloudflare diperlukan." },
        { status: 400 }
      );
    }

    const cleanEmail = email.toLowerCase();

    // Superadmin MUST always log in with password — never issue magic link for admin email.
    if (!isAdminEmail(cleanEmail)) {
      const user = await findUserByEmail(cleanEmail);
      if (user && user.role === "member" && user.licenseStatus === "active") {
        const rawToken = await createMagicLinkToken(cleanEmail);
        const siteUrl = (
          process.env.NEXT_PUBLIC_SITE_URL || "https://dentswebmotion.my.id"
        ).replace(/\/$/, "");
        const magicUrl = `${siteUrl}/api/auth/magic-verify?token=${encodeURIComponent(rawToken)}`;

        const emailPayload = renderMagicLinkEmail({
          name: user.name,
          email: cleanEmail,
          magicUrl,
          expiresMinutes: 15,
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
    console.error("Error in POST /api/auth/magic-link:", err);
    return NextResponse.json(
      { ok: false, message: "Terjadi kesalahan internal server. Silakan coba lagi." },
      { status: 500 }
    );
  }
}
