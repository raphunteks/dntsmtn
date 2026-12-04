import { NextResponse } from "next/server";
import { isAdminEmail } from "@/lib/auth";
import { findUserByEmail, recordPasswordResetRequest } from "@/lib/storage";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const GENERIC_SUCCESS_MESSAGE =
  "Permintaan pemulihan kata sandi telah dicatat. Jika email terdaftar, tim Superadmin akan memproses reset sandi akun Anda.";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const rawEmail = typeof body?.email === "string" ? body.email.trim() : "";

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
