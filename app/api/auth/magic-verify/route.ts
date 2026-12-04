import { NextResponse } from "next/server";
import { createSessionToken, isAdminEmail, setSessionCookie } from "@/lib/auth";
import { consumeMagicLinkToken, findUserByEmail } from "@/lib/storage";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

function redirectTo(req: Request, pathWithQuery: string): NextResponse {
  return NextResponse.redirect(new URL(pathWithQuery, req.url), { status: 302 });
}

export async function GET(req: Request) {
  try {
    const ip = getClientIp(req);
    const rl = await checkRateLimit("auth:magic-verify:ip", ip, 15, 900);
    if (!rl.allowed) {
      return redirectTo(req, "/login?error=rate_limit");
    }

    const { searchParams } = new URL(req.url);
    const token = searchParams.get("token")?.trim() || "";
    if (!token) {
      return redirectTo(req, "/login?error=magic_expired");
    }

    const email = await consumeMagicLinkToken(token);
    if (!email || isAdminEmail(email)) {
      return redirectTo(req, "/login?error=magic_expired");
    }

    const user = await findUserByEmail(email);
    if (!user || user.role !== "member" || user.licenseStatus !== "active") {
      return redirectTo(req, "/login?error=magic_expired");
    }

    const sessionToken = createSessionToken(user.email, "member");
    const res = redirectTo(req, "/kelas");
    setSessionCookie(res, sessionToken);
    return res;
  } catch (err: unknown) {
    console.error("Error in GET /api/auth/magic-verify:", err);
    return redirectTo(req, "/login?error=magic_expired");
  }
}
