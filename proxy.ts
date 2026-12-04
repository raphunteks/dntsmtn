import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { COOKIE_NAME, decodeSessionToken } from "@/lib/auth";

const MUTATING_METHODS = new Set(["POST", "PUT", "DELETE", "PATCH"]);

function getAllowedHosts(request: NextRequest): Set<string> {
  const allowed = new Set<string>();

  const xForwardedHost = request.headers.get("x-forwarded-host");
  if (xForwardedHost) {
    const first = xForwardedHost.split(",")[0]?.trim().toLowerCase();
    if (first) allowed.add(first);
  }

  const hostHeader = request.headers.get("host")?.trim().toLowerCase();
  if (hostHeader) allowed.add(hostHeader);

  const nextUrlHost = request.nextUrl.host?.trim().toLowerCase();
  if (nextUrlHost) allowed.add(nextUrlHost);

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (siteUrl) {
    try {
      const siteHost = new URL(siteUrl).host.toLowerCase();
      if (siteHost) {
        allowed.add(siteHost);
        if (siteHost.startsWith("www.")) {
          allowed.add(siteHost.slice(4));
        } else {
          allowed.add(`www.${siteHost}`);
        }
      }
    } catch {
      // Ignore malformed NEXT_PUBLIC_SITE_URL
    }
  }

  return allowed;
}

function isCsrfBlocked(request: NextRequest): boolean {
  const origin = request.headers.get("origin")?.trim();
  const secFetchSite = request.headers.get("sec-fetch-site")?.trim().toLowerCase();

  if (origin) {
    try {
      const originHost = new URL(origin).host.toLowerCase();
      const allowedHosts = getAllowedHosts(request);
      return !allowedHosts.has(originHost);
    } catch {
      return true;
    }
  }

  return secFetchSite === "cross-site";
}

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  // 0. Same-origin CSRF check on mutating /api/* routes (exempt server-to-server webhooks)
  if (pathname === "/api" || pathname.startsWith("/api/")) {
    const isWebhook =
      pathname.startsWith("/api/webhooks/") || pathname === "/api/payment/webhook";

    if (!isWebhook && MUTATING_METHODS.has(request.method.toUpperCase())) {
      if (isCsrfBlocked(request)) {
        return NextResponse.json(
          { ok: false, message: "Forbidden: permintaan lintas-origin ditolak." },
          { status: 403 }
        );
      }
    }

    return NextResponse.next();
  }

  const token = request.cookies.get(COOKIE_NAME)?.value;
  const session = token ? decodeSessionToken(token) : null;

  // 1. Canonicalize /registrasi -> /register (preserving query params)
  if (pathname === "/registrasi") {
    const target = new URL(`/register${search}`, request.url);
    return NextResponse.redirect(target);
  }

  // 2. Handle /admin/login
  if (pathname === "/admin/login") {
    if (session?.role === "superadmin") {
      return NextResponse.redirect(new URL("/admin", request.url));
    }
    return NextResponse.redirect(new URL("/login?role=admin", request.url));
  }

  // 3. Protect /admin/* — STRICT superadmin only
  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    if (!session) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("role", "admin");
      loginUrl.searchParams.set("next", `${pathname}${search}`);
      const res = NextResponse.redirect(loginUrl);
      if (token) {
        res.cookies.delete(COOKIE_NAME);
      }
      return res;
    }

    if (session.role !== "superadmin") {
      const deniedUrl = new URL("/kelas", request.url);
      deniedUrl.searchParams.set("denied", "admin");
      return NextResponse.redirect(deniedUrl);
    }

    return NextResponse.next();
  }

  // 4. Protect /kelas/* — authenticated member or superadmin
  if (pathname === "/kelas" || pathname.startsWith("/kelas/")) {
    if (!session) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("next", `${pathname}${search}`);
      const res = NextResponse.redirect(loginUrl);
      if (token) {
        res.cookies.delete(COOKIE_NAME);
      }
      return res;
    }

    return NextResponse.next();
  }

  // 5. Redirect authenticated users away from /login (unless explicit register/set_password handoff)
  if (pathname === "/login") {
    const tab = request.nextUrl.searchParams.get("tab");
    const step = request.nextUrl.searchParams.get("step");
    if (tab === "register" || step === "set_password") {
      const registerUrl = new URL(`/register${search}`, request.url);
      return NextResponse.redirect(registerUrl);
    }

    if (session) {
      const dest = session.role === "superadmin" ? "/admin" : "/kelas";
      return NextResponse.redirect(new URL(dest, request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/api/:path*", "/admin/:path*", "/kelas/:path*", "/login", "/registrasi"],
};
