import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { COOKIE_NAME, decodeSessionToken } from "@/lib/auth";

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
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
  matcher: ["/admin/:path*", "/kelas/:path*", "/login", "/registrasi"],
};
