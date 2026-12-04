"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { motion, AnimatePresence } from "motion/react";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  LogIn,
  Mail,
  Send,
  ShieldCheck,
  Sparkles,
  UserPlus,
  Zap,
} from "lucide-react";
import { TurnstileWidget, isTurnstileClientEnabled } from "@/components/security/TurnstileWidget";

function getSafeNextRedirect(
  nextParam: string | null,
  role: string,
  fallbackUrl: string
): string {
  if (!nextParam) return fallbackUrl;
  const trimmed = nextParam.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.startsWith("/\\")) {
    return fallbackUrl;
  }

  const pathname = trimmed.split(/[?#]/)[0];
  const isKelas = pathname === "/kelas" || pathname.startsWith("/kelas/");
  const isAdmin = pathname === "/admin" || pathname.startsWith("/admin/");

  if (role === "superadmin" && (isAdmin || isKelas)) {
    return trimmed;
  }
  if (role === "member" && isKelas) {
    return trimmed;
  }
  return fallbackUrl;
}

function getQueryErrorAlert(errorCode: string | null): string | null {
  if (!errorCode) return null;
  switch (errorCode.trim().toLowerCase()) {
    case "magic_expired":
      return "Link masuk email telah kedaluwarsa atau sudah digunakan. Silakan minta link masuk baru.";
    case "rate_limit":
      return "Terlalu banyak permintaan masuk dalam waktu singkat. Tunggu beberapa menit lalu coba kembali.";
    case "magic_invalid":
      return "Link masuk email tidak valid. Pastikan Anda membuka tautan terbaru dari inbox Anda.";
    default:
      return null;
  }
}

function LoginPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [activeRole, setActiveRole] = useState<"member" | "admin">(
    searchParams.get("role") === "admin" ? "admin" : "member"
  );
  const [authMode, setAuthMode] = useState<"password" | "magic">("password");
  const [loginEmail, setLoginEmail] = useState(searchParams.get("email") || "");
  const [loginPassword, setLoginPassword] = useState("");
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(() =>
    getQueryErrorAlert(searchParams.get("error"))
  );
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [turnstileToken, setTurnstileToken] = useState("");
  const [turnstileReset, setTurnstileReset] = useState(0);

  // Superadmin is ALWAYS forced to password login (never Magic Link)
  const effectiveAuthMode: "password" | "magic" = activeRole === "admin" ? "password" : authMode;

  // Forward legacy /login?tab=register or /login?step=set_password links to /register
  useEffect(() => {
    const tab = searchParams.get("tab");
    const step = searchParams.get("step");
    if (tab === "register" || step === "set_password") {
      const forward = new URLSearchParams();
      ["orderId", "order_id", "email", "name", "phone", "step"].forEach((key) => {
        const val = searchParams.get(key);
        if (val) forward.set(key, val);
      });
      const qs = forward.toString();
      router.replace(qs ? `/register?${qs}` : "/register");
    }
  }, [searchParams, router]);

  useEffect(() => {
    if (searchParams.get("role") === "admin") {
      setActiveRole("admin");
      setAuthMode("password");
    }
  }, [searchParams]);

  useEffect(() => {
    const queryAlert = getQueryErrorAlert(searchParams.get("error"));
    if (queryAlert) {
      setError(queryAlert);
    }
  }, [searchParams]);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    if (!loginEmail.trim() || !loginPassword) {
      setError("Alamat email dan kata sandi wajib diisi.");
      return;
    }

    if (isTurnstileClientEnabled() && !turnstileToken) {
      setError("Harap centang verifikasi keamanan Cloudflare terlebih dahulu.");
      return;
    }

    setLoading(true);

    try {
      const requestedRole = activeRole === "admin" ? "superadmin" : "member";
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: loginEmail.trim(),
          password: loginPassword,
          loginRole: requestedRole,
          turnstileToken: turnstileToken || undefined,
        }),
      });

      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.ok) {
        setError(json.message || "Email atau kata sandi tidak sesuai.");
        setTurnstileToken("");
        setTurnstileReset((n) => n + 1);
        setLoading(false);
        return;
      }

      const resolvedRole: string = json.user?.role || requestedRole;
      const defaultTarget: string =
        json.redirectUrl || (resolvedRole === "superadmin" ? "/admin" : "/kelas");
      const targetUrl = getSafeNextRedirect(
        searchParams.get("next"),
        resolvedRole,
        defaultTarget
      );

      setSuccessMsg(json.message || "Autentikasi berhasil!");
      setTimeout(() => {
        router.push(targetUrl);
        router.refresh();
      }, 400);
    } catch {
      setError("Gagal menghubungi server database. Coba sesaat lagi.");
      setLoading(false);
    }
  };

  const handleMagicLinkSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    const cleanEmail = loginEmail.trim();
    if (!cleanEmail) {
      setError("Alamat email wajib diisi untuk mengirim link masuk.");
      return;
    }

    if (isTurnstileClientEnabled() && !turnstileToken) {
      setError("Harap centang verifikasi keamanan Cloudflare terlebih dahulu.");
      return;
    }

    setLoading(true);

    try {
      const nextParam = searchParams.get("next");
      const res = await fetch("/api/auth/magic-link", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: cleanEmail,
          next: nextParam || undefined,
          turnstileToken: turnstileToken || undefined,
        }),
      });

      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.ok) {
        setError(json.message || "Gagal mengirim link masuk ke email. Coba beberapa saat lagi.");
        setTurnstileToken("");
        setTurnstileReset((n) => n + 1);
        setLoading(false);
        return;
      }

      setSuccessMsg(
        json.message ||
          `Link masuk sekali pakai telah dikirim ke ${cleanEmail}. Periksa kotak masuk atau folder spam Anda.`
      );
      setTurnstileToken("");
      setTurnstileReset((n) => n + 1);
      setLoading(false);
    } catch {
      setError("Gagal menghubungi server email. Coba sesaat lagi.");
      setLoading(false);
    }
  };

  return (
    <div
      className="flex min-h-[100dvh] w-full flex-col items-center justify-center overflow-x-hidden bg-[#FAF8F5] px-4 py-8 text-[#1C2430] sm:py-12"
      style={{
        fontFamily: "var(--f-body, system-ui, sans-serif)",
        backgroundImage:
          "radial-gradient(circle at 18% 12%, rgba(235, 230, 220, 0.9) 0%, transparent 48%), radial-gradient(circle at 86% 85%, rgba(195, 245, 60, 0.14) 0%, transparent 42%)",
      }}
    >
      {/* CENTERED SINGLE AUTH CARD */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: "easeOut" }}
        className="w-full max-w-[460px] rounded-[28px] border-[2.5px] border-[#1C2430] bg-[#EBE6DC] p-5 shadow-[6px_6px_0px_#1C2430] sm:p-7"
      >
        {/* BRAND HEADER */}
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 text-lg font-extrabold tracking-tight text-[#1C2430] sm:text-xl"
            style={{ fontFamily: "var(--f-display, system-ui, sans-serif)" }}
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-[#1C2430] bg-[#FAF8F5] p-1 shadow-[2px_2px_0px_#1C2430]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/dentsweb-logo.svg"
                alt="Logo DentsWeb Motion"
                width={32}
                height={32}
                className="h-8 w-8 object-contain"
              />
            </span>
            <span>DentsWeb Motion</span>
          </Link>

          <span className="inline-flex items-center gap-1.5 rounded-full border-[1.5px] border-[#1C2430] bg-[#C3F53C] px-3 py-1 text-xs font-extrabold text-[#1C2430] shadow-[2px_2px_0px_#1C2430]">
            <Zap className="h-3.5 w-3.5" />
            Portal Masuk
          </span>
        </div>

        {/* TOP NAVIGATION SWITCHER: MASUK VS DAFTAR */}
        <div className="mb-5 grid grid-cols-2 gap-2 rounded-2xl border-2 border-[#1C2430] bg-[#DCD6C9] p-1.5">
          <div className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border-2 border-[#1C2430] bg-[#FAF8F5] px-3 py-2 text-xs font-extrabold text-[#1C2430] shadow-[2.5px_2.5px_0px_#1C2430] sm:text-[13.5px]">
            <LogIn className="h-4 w-4 shrink-0" />
            <span>Masuk ke Studio</span>
          </div>

          <Link
            href="/register"
            className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border-2 border-transparent px-3 py-2 text-xs font-extrabold text-[#1C2430]/80 transition-colors hover:text-[#1C2430] sm:text-[13.5px]"
          >
            <UserPlus className="h-4 w-4 shrink-0" />
            <span>Daftar Akun Baru</span>
          </Link>
        </div>

        {/* ALERTS */}
        <AnimatePresence>
          {error && (
            <motion.div
              key="login-error"
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="mb-4 flex items-start gap-2.5 rounded-[14px] border-2 border-[#EF4444] bg-[#FEE2E2] px-3.5 py-3 text-[13px] font-semibold leading-snug text-[#991B1B]"
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </motion.div>
          )}

          {successMsg && (
            <motion.div
              key="login-success"
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="mb-4 flex items-start gap-2.5 rounded-[14px] border-2 border-[#16A34A] bg-[#DCFCE7] px-3.5 py-3 text-[13px] font-semibold leading-snug text-[#166534]"
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{successMsg}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ROLE TAB SELECTOR (Member LMS vs Superadmin) */}
        <div className="mb-4 grid grid-cols-2 gap-2 rounded-xl border-[1.5px] border-[#1C2430]/20 bg-black/[0.04] p-1">
          <button
            type="button"
            onClick={() => {
              setActiveRole("member");
              setError(null);
              setSuccessMsg(null);
            }}
            className={`flex min-h-[40px] cursor-pointer items-center justify-center gap-1.5 rounded-[10px] border-[1.5px] px-3 py-2 text-[13px] font-bold transition-all ${
              activeRole === "member"
                ? "border-[#1C2430] bg-[#FAF8F5] text-[#1C2430] shadow-[2px_2px_0px_#1C2430]"
                : "border-transparent bg-transparent text-[#33425C] hover:text-[#1C2430]"
            }`}
          >
            <Sparkles className="h-3.5 w-3.5 shrink-0" />
            <span>Member LMS</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveRole("admin");
              setAuthMode("password");
              setError(null);
              setSuccessMsg(null);
            }}
            className={`flex min-h-[40px] cursor-pointer items-center justify-center gap-1.5 rounded-[10px] border-[1.5px] px-3 py-2 text-[13px] font-bold transition-all ${
              activeRole === "admin"
                ? "border-[#1C2430] bg-[#C3F53C] text-[#1C2430] shadow-[2px_2px_0px_#1C2430]"
                : "border-transparent bg-transparent text-[#33425C] hover:text-[#1C2430]"
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
            <span>Superadmin</span>
          </button>
        </div>

        {/* HEADING */}
        <h1
          className="mb-1.5 text-2xl font-extrabold tracking-tight text-[#1C2430]"
          style={{ fontFamily: "var(--f-display, system-ui, sans-serif)" }}
        >
          {activeRole === "admin" ? "Masuk ke Dashboard Superadmin" : "Akses Member Studio"}
        </h1>
        <p className="mb-4 text-[13.5px] leading-relaxed text-[#555F6D]">
          {activeRole === "admin"
            ? "Kelola kurikulum video, formula prompt, harga CMS, dan data member."
            : "Masuk ke studio belajar, racik prompt, dan 88 resep gerak."}
        </p>

        {/* AUTH MODE TOGGLE (ONLY FOR MEMBER LMS) */}
        {activeRole === "member" && (
          <div className="mb-4 grid grid-cols-2 gap-1.5 rounded-xl border-[1.5px] border-[#1C2430] bg-[#FAF8F5] p-1">
            <button
              type="button"
              onClick={() => {
                setAuthMode("password");
                setError(null);
                setSuccessMsg(null);
              }}
              className={`flex min-h-[38px] cursor-pointer items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-extrabold transition-colors ${
                effectiveAuthMode === "password"
                  ? "bg-[#1C2430] text-white"
                  : "bg-transparent text-[#33425C] hover:bg-[#EBE6DC]"
              }`}
            >
              <KeyRound className="h-3.5 w-3.5 shrink-0" />
              <span>Kata Sandi</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthMode("magic");
                setError(null);
                setSuccessMsg(null);
              }}
              className={`flex min-h-[38px] cursor-pointer items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-extrabold transition-colors ${
                effectiveAuthMode === "magic"
                  ? "bg-[#1668E8] text-white"
                  : "bg-transparent text-[#33425C] hover:bg-[#EBE6DC]"
              }`}
            >
              <Mail className="h-3.5 w-3.5 shrink-0" />
              <span>Link Email</span>
            </button>
          </div>
        )}

        {/* FORM: PASSWORD OR MAGIC LINK */}
        {effectiveAuthMode === "password" ? (
          <form onSubmit={handleLoginSubmit} className="grid gap-3.5">
            <div>
              <label
                htmlFor="loginEmail"
                className="mb-1.5 block text-[13px] font-bold text-[#1C2430]"
              >
                Alamat Email Terdaftar
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-[#5E6E88]" />
                <input
                  id="loginEmail"
                  type="email"
                  required
                  autoComplete="email"
                  spellCheck={false}
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder={activeRole === "admin" ? "admin@domain.com" : "nama@emailkamu.com"}
                  className="min-h-[46px] w-full rounded-xl border-2 border-[#1C2430] bg-white pl-11 pr-4 text-base text-[#1C2430] shadow-[inset_2px_2px_0px_rgba(0,0,0,0.06)] outline-none placeholder:text-[#8694A8] focus:border-[#1668E8] sm:text-sm"
                />
              </div>
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <label htmlFor="loginPassword" className="text-[13px] font-bold text-[#1C2430]">
                  Kata Sandi
                </label>
                <Link
                  href="/lupa-sandi"
                  className="text-xs font-bold text-[#1668E8] hover:underline"
                >
                  Lupa kata sandi?
                </Link>
              </div>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-[#5E6E88]" />
                <input
                  id="loginPassword"
                  type={showLoginPassword ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  spellCheck={false}
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="Masukkan kata sandi..."
                  className="min-h-[46px] w-full rounded-xl border-2 border-[#1C2430] bg-white pl-11 pr-11 text-base text-[#1C2430] shadow-[inset_2px_2px_0px_rgba(0,0,0,0.06)] outline-none placeholder:text-[#8694A8] focus:border-[#1668E8] sm:text-sm"
                />
                <button
                  type="button"
                  aria-label={
                    showLoginPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"
                  }
                  onClick={() => setShowLoginPassword(!showLoginPassword)}
                  className="absolute right-3 top-1/2 grid h-8 w-8 -translate-y-1/2 cursor-pointer place-items-center rounded-lg text-[#5E6E88] hover:text-[#1C2430]"
                >
                  {showLoginPassword ? (
                    <EyeOff className="h-[18px] w-[18px]" />
                  ) : (
                    <Eye className="h-[18px] w-[18px]" />
                  )}
                </button>
              </div>
            </div>

            <TurnstileWidget onVerify={setTurnstileToken} resetSignal={turnstileReset} />

            <motion.button
              type="submit"
              disabled={loading}
              whileHover={{ scale: loading ? 1 : 1.01 }}
              whileTap={{ scale: loading ? 1 : 0.98, x: 2, y: 2 }}
              className={`mt-1 flex min-h-[48px] w-full items-center justify-center gap-2.5 rounded-[14px] border-[2.5px] border-[#1C2430] px-4 text-[14.5px] font-extrabold shadow-[4px_4px_0px_#1C2430] transition-opacity ${
                activeRole === "admin"
                  ? "bg-[#C3F53C] text-[#1C2430]"
                  : "bg-[#1C2430] text-white"
              } ${loading ? "cursor-not-allowed opacity-75" : "cursor-pointer"}`}
            >
              <span>
                {loading
                  ? "Memverifikasi Kredensial..."
                  : activeRole === "admin"
                    ? "Masuk Dashboard Superadmin"
                    : "Masuk ke Studio Sekarang"}
              </span>
              <ArrowRight className="h-[18px] w-[18px]" />
            </motion.button>
          </form>
        ) : (
          <form onSubmit={handleMagicLinkSubmit} className="grid gap-3.5">
            <div className="rounded-xl border-[1.5px] border-[#1C2430]/20 bg-[#FAF8F5] px-3.5 py-2.5 text-xs leading-relaxed text-[#33425C]">
              Masuk tanpa mengetik kata sandi. Kami kirim tautan aman sekali pakai langsung ke email
              member aktif Anda.
            </div>

            <div>
              <label
                htmlFor="magicEmail"
                className="mb-1.5 block text-[13px] font-bold text-[#1C2430]"
              >
                Alamat Email Member Terdaftar
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-[#5E6E88]" />
                <input
                  id="magicEmail"
                  type="email"
                  required
                  autoComplete="email"
                  spellCheck={false}
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="nama@emailkamu.com"
                  className="min-h-[46px] w-full rounded-xl border-2 border-[#1C2430] bg-white pl-11 pr-4 text-base text-[#1C2430] shadow-[inset_2px_2px_0px_rgba(0,0,0,0.06)] outline-none placeholder:text-[#8694A8] focus:border-[#1668E8] sm:text-sm"
                />
              </div>
            </div>

            <TurnstileWidget onVerify={setTurnstileToken} resetSignal={turnstileReset} />

            <motion.button
              type="submit"
              disabled={loading}
              whileHover={{ scale: loading ? 1 : 1.01 }}
              whileTap={{ scale: loading ? 1 : 0.98, x: 2, y: 2 }}
              className={`mt-1 flex min-h-[48px] w-full items-center justify-center gap-2.5 rounded-[14px] border-[2.5px] border-[#1C2430] bg-[#1668E8] px-4 text-[14.5px] font-extrabold text-white shadow-[4px_4px_0px_#1C2430] transition-opacity ${
                loading ? "cursor-not-allowed opacity-75" : "cursor-pointer"
              }`}
            >
              <Send className="h-4 w-4" />
              <span>{loading ? "Mengirim Link Masuk..." : "Kirim Link Masuk ke Email"}</span>
            </motion.button>
          </form>
        )}

        {/* BOTTOM LINK TO REGISTER */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t-[1.5px] border-dashed border-[#1C2430]/25 pt-4 text-[13px]">
          <span className="text-[#33425C]">Belum punya akun member?</span>
          <Link
            href="/register"
            className="inline-flex items-center gap-1 font-extrabold text-[#1668E8] underline"
          >
            <span>Daftar Akun Baru</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </motion.div>

      {/* MINIMAL CENTERED LEGAL FOOTER */}
      <footer className="mt-6 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-center text-xs font-semibold text-[#5E6E88]">
        <Link href="/terms" className="transition-colors hover:text-[#1C2430] hover:underline">
          Syarat &amp; Ketentuan
        </Link>
        <span aria-hidden="true">·</span>
        <Link href="/privacy" className="transition-colors hover:text-[#1C2430] hover:underline">
          Privasi
        </Link>
        <span aria-hidden="true">·</span>
        <Link href="/refund" className="transition-colors hover:text-[#1C2430] hover:underline">
          Refund
        </Link>
      </footer>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="grid min-h-[100dvh] place-items-center bg-[#FAF8F5] px-4 text-sm font-bold text-[#1C2430]">
          Memuat Portal Masuk...
        </div>
      }
    >
      <LoginPageContent />
    </Suspense>
  );
}
