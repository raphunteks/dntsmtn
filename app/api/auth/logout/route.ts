import { NextResponse } from "next/server";
import { clearSessionCookie } from "@/lib/auth";

export async function POST() {
  const res = NextResponse.json({ ok: true, message: "Berhasil keluar." });
  clearSessionCookie(res);
  return res;
}
