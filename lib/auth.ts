import crypto from "crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

export const COOKIE_NAME = "dentsweb_session";
export const SESSION_MAX_AGE_SECONDS = 14 * 24 * 60 * 60; // 14 days

export type UserRole = "superadmin" | "member";

export interface SessionPayload {
  email: string;
  role: UserRole;
  timestamp: number;
}

function getRequiredEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

export function getAdminEmail(): string {
  return getRequiredEnv("ADMIN_EMAIL").toLowerCase();
}

export function getAdminPassword(): string {
  return getRequiredEnv("ADMIN_PASSWORD");
}

export function getSessionSecret(): string {
  return getRequiredEnv("SESSION_SECRET");
}

export function isAdminEmail(email: string): boolean {
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  if (!adminEmail) return false;
  return email.trim().toLowerCase() === adminEmail;
}

export function timingSafeStringEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derivedKey = crypto.scryptSync(password, salt, 64).toString("hex");
  return `scrypt$${salt}$${derivedKey}`;
}

export function verifyPassword(password: string, storedHash: string | undefined): boolean {
  if (!password || !storedHash) return false;
  const parts = storedHash.split("$");
  if (parts.length !== 3 || parts[0] !== "scrypt") return false;
  const [, salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const stored = Buffer.from(keyHex, "hex");
    if (derived.length !== stored.length) return false;
    return crypto.timingSafeEqual(derived, stored);
  } catch {
    return false;
  }
}

export function createSessionToken(email: string, role: UserRole = "member"): string {
  const secret = getSessionSecret();
  const timestamp = Date.now();
  const normalizedEmail = email.trim().toLowerCase();
  const data = `${normalizedEmail}:${role}:${timestamp}`;
  const hmac = crypto.createHmac("sha256", secret).update(data).digest("hex");
  return Buffer.from(`${data}:${hmac}`).toString("base64");
}

export function decodeSessionToken(token: string): SessionPayload | null {
  try {
    const secret = process.env.SESSION_SECRET?.trim();
    if (!secret || !token) return null;

    const decoded = Buffer.from(token, "base64").toString("utf-8");
    const parts = decoded.split(":");
    if (parts.length !== 4) return null;

    const [email, role, timestampStr, hmac] = parts;
    if (!email || (role !== "superadmin" && role !== "member") || !timestampStr || !hmac) {
      return null;
    }

    // Ensure superadmin role can only belong to configured ADMIN_EMAIL
    if (role === "superadmin" && !isAdminEmail(email)) {
      return null;
    }

    const data = `${email}:${role}:${timestampStr}`;
    const expectedHmac = crypto.createHmac("sha256", secret).update(data).digest("hex");
    if (!timingSafeStringEqual(hmac, expectedHmac)) return null;

    const timestamp = Number.parseInt(timestampStr, 10);
    if (!Number.isFinite(timestamp)) return null;

    const now = Date.now();
    if (timestamp > now + 60_000) return null;
    if (now - timestamp > SESSION_MAX_AGE_SECONDS * 1000) return null;

    return {
      email: email.trim().toLowerCase(),
      role,
      timestamp,
    };
  } catch {
    return null;
  }
}

export function verifySessionToken(token: string): boolean {
  return decodeSessionToken(token) !== null;
}

export async function getSessionFromCookies(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return null;
  return decodeSessionToken(token);
}

export function setSessionCookie(res: NextResponse, token: string): void {
  res.cookies.set({
    name: COOKIE_NAME,
    value: token,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
}

export function clearSessionCookie(res: NextResponse): void {
  res.cookies.set({
    name: COOKIE_NAME,
    value: "",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

export async function requireAuth(): Promise<
  { session: SessionPayload; error?: never } | { session?: never; error: NextResponse }
> {
  const session = await getSessionFromCookies();
  if (!session) {
    return {
      error: NextResponse.json(
        { ok: false, message: "Autentikasi diperlukan. Silakan masuk terlebih dahulu." },
        { status: 401 }
      ),
    };
  }
  return { session };
}

export async function requireSuperadmin(): Promise<
  { session: SessionPayload; error?: never } | { session?: never; error: NextResponse }
> {
  const auth = await requireAuth();
  if (auth.error) return auth;
  if (auth.session.role !== "superadmin") {
    return {
      error: NextResponse.json(
        { ok: false, message: "Akses ditolak. Wewenang Superadmin diperlukan." },
        { status: 403 }
      ),
    };
  }
  return { session: auth.session };
}
