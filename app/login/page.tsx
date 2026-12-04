"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { motion, AnimatePresence } from "motion/react";
import {
  Sparkles,
  Lock,
  Mail,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  Video,
  FileCode2,
  Database,
  Zap,
  UserPlus,
  LogIn,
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

function LoginPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [activeRole, setActiveRole] = useState<"member" | "admin">(
    searchParams.get("role") === "admin" ? "admin" : "member"
  );
  const [loginEmail, setLoginEmail] = useState(searchParams.get("email") || "");
  const [loginPassword, setLoginPassword] = useState("");
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [turnstileToken, setTurnstileToken] = useState("");
  const [turnstileReset, setTurnstileReset] = useState(0);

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

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "grid",
        placeItems: "center",
        padding: "32px 16px",
        background: "var(--bg, #F4F1EA)",
        color: "var(--ink, #1C2430)",
        fontFamily: "var(--f-body, system-ui, sans-serif)",
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: "1080px",
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))",
          gap: "28px",
          alignItems: "stretch",
        }}
      >
        {/* LEFT COLUMN: AUTH CARD */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: "easeOut" }}
          style={{
            background: "var(--surface, #EBE6DC)",
            borderRadius: "28px",
            border: "2.5px solid #1C2430",
            boxShadow: "6px 6px 0px #1C2430",
            padding: "28px 24px",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
          }}
        >
          <div>
            {/* BRAND HEADER */}
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "20px" }}>
              <Link
                href="/"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "10px",
                  fontWeight: 800,
                  fontSize: "20px",
                  letterSpacing: "-0.03em",
                  color: "#1C2430",
                  textDecoration: "none",
                }}
              >
                <span
                  style={{
                    width: "38px",
                    height: "38px",
                    borderRadius: "10px",
                    background: "#C3F53C",
                    border: "2px solid #1C2430",
                    display: "grid",
                    placeItems: "center",
                    boxShadow: "2px 2px 0px #1C2430",
                  }}
                >
                  <Video style={{ width: "20px", height: "20px", color: "#1C2430" }} />
                </span>
                <span>DentsWeb Motion</span>
              </Link>

              <span
                style={{
                  padding: "4px 10px",
                  borderRadius: "999px",
                  background: "#FFE500",
                  border: "1.5px solid #1C2430",
                  fontSize: "12px",
                  fontWeight: 700,
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "5px",
                }}
              >
                <Zap style={{ width: "13px", height: "13px" }} />
                Portal Masuk
              </span>
            </div>

            {/* TOP NAVIGATION SWITCHER: MASUK VS DAFTAR */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: "8px",
                background: "var(--well, #DCD6C9)",
                padding: "6px",
                borderRadius: "16px",
                border: "2px solid #1C2430",
                marginBottom: "20px",
              }}
            >
              <div
                style={{
                  padding: "10px 14px",
                  borderRadius: "12px",
                  border: "2px solid #1C2430",
                  background: "#FFFFFF",
                  boxShadow: "3px 3px 0px #1C2430",
                  fontWeight: 800,
                  fontSize: "13.5px",
                  color: "#1C2430",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "7px",
                }}
              >
                <LogIn style={{ width: "16px", height: "16px" }} />
                Masuk ke Studio
              </div>

              <Link
                href="/register"
                style={{
                  padding: "10px 14px",
                  borderRadius: "12px",
                  border: "2px solid transparent",
                  background: "transparent",
                  fontWeight: 800,
                  fontSize: "13.5px",
                  color: "#1C2430",
                  textDecoration: "none",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "7px",
                }}
              >
                <UserPlus style={{ width: "16px", height: "16px" }} />
                Daftar Akun Baru
              </Link>
            </div>

            {/* ALERTS */}
            <AnimatePresence>
              {error && (
                <motion.div
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  style={{
                    padding: "12px 14px",
                    borderRadius: "14px",
                    background: "#FEE2E2",
                    border: "2px solid #EF4444",
                    color: "#991B1B",
                    fontSize: "13px",
                    fontWeight: 600,
                    marginBottom: "16px",
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                  }}
                >
                  <Lock style={{ width: "16px", height: "16px", flexShrink: 0 }} />
                  <span>{error}</span>
                </motion.div>
              )}

              {successMsg && (
                <motion.div
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  style={{
                    padding: "12px 14px",
                    borderRadius: "14px",
                    background: "#DCFCE7",
                    border: "2px solid #22C55E",
                    color: "#166534",
                    fontSize: "13px",
                    fontWeight: 600,
                    marginBottom: "16px",
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                  }}
                >
                  <CheckCircle2 style={{ width: "16px", height: "16px", flexShrink: 0 }} />
                  <span>{successMsg}</span>
                </motion.div>
              )}
            </AnimatePresence>

            {/* ROLE TAB SELECTOR (Member vs Superadmin) */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: "8px",
                background: "rgba(0,0,0,0.04)",
                padding: "4px",
                borderRadius: "12px",
                border: "1.5px solid rgba(28,36,48,0.15)",
                marginBottom: "18px",
              }}
            >
              <button
                type="button"
                onClick={() => {
                  setActiveRole("member");
                  setError(null);
                }}
                style={{
                  padding: "8px 12px",
                  borderRadius: "10px",
                  border: activeRole === "member" ? "1.5px solid #1C2430" : "1.5px solid transparent",
                  background: activeRole === "member" ? "#FFFFFF" : "transparent",
                  boxShadow: activeRole === "member" ? "2px 2px 0px #1C2430" : "none",
                  fontWeight: 700,
                  fontSize: "13px",
                  color: "#1C2430",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "6px",
                }}
              >
                <Sparkles style={{ width: "14px", height: "14px", color: "#1C2430" }} />
                Member LMS
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveRole("admin");
                  setError(null);
                }}
                style={{
                  padding: "8px 12px",
                  borderRadius: "10px",
                  border: activeRole === "admin" ? "1.5px solid #1C2430" : "1.5px solid transparent",
                  background: activeRole === "admin" ? "#FFE500" : "transparent",
                  boxShadow: activeRole === "admin" ? "2px 2px 0px #1C2430" : "none",
                  fontWeight: 700,
                  fontSize: "13px",
                  color: "#1C2430",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "6px",
                }}
              >
                <ShieldCheck style={{ width: "14px", height: "14px", color: "#1C2430" }} />
                Superadmin
              </button>
            </div>

            {/* HEADINGS */}
            <h1
              style={{
                fontSize: "24px",
                fontWeight: 800,
                letterSpacing: "-0.03em",
                marginBottom: "6px",
                color: "#1C2430",
              }}
            >
              {activeRole === "admin" ? "Masuk ke Dashboard Superadmin" : "Akses Member Studio"}
            </h1>
            <p style={{ fontSize: "13.5px", color: "#555F6D", marginBottom: "20px" }}>
              {activeRole === "admin"
                ? "Kelola kurikulum video, formula prompt, harga CMS, dan data member."
                : "Masuk ke studio belajar, racik prompt, dan 88 resep gerak."}
            </p>

            {/* LOGIN FORM (EMAIL + PASSWORD REQUIRED) */}
            <form onSubmit={handleLoginSubmit} style={{ display: "grid", gap: "14px" }}>
              <div>
                <label
                  htmlFor="loginEmail"
                  style={{ display: "block", fontSize: "13px", fontWeight: 700, marginBottom: "5px" }}
                >
                  Alamat Email Terdaftar
                </label>
                <div style={{ position: "relative" }}>
                  <Mail
                    style={{
                      position: "absolute",
                      left: "14px",
                      top: "50%",
                      transform: "translateY(-50%)",
                      width: "18px",
                      height: "18px",
                      color: "#6B7280",
                    }}
                  />
                  <input
                    id="loginEmail"
                    type="email"
                    required
                    autoComplete="email"
                    spellCheck={false}
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder={activeRole === "admin" ? "admin@domain.com" : "nama@emailkamu.com"}
                    style={{
                      width: "100%",
                      height: "44px",
                      padding: "0 16px 0 44px",
                      borderRadius: "12px",
                      background: "#FFFFFF",
                      border: "2px solid #1C2430",
                      boxShadow: "inset 2px 2px 0px rgba(0,0,0,0.06)",
                      fontSize: "14px",
                      outline: "none",
                      color: "#1C2430",
                    }}
                  />
                </div>
              </div>

              <div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "5px" }}>
                  <label
                    htmlFor="loginPassword"
                    style={{ fontSize: "13px", fontWeight: 700 }}
                  >
                    Kata Sandi
                  </label>
                  <Link
                    href="/lupa-sandi"
                    style={{
                      fontSize: "12px",
                      fontWeight: 700,
                      color: "#1668E8",
                      textDecoration: "none",
                    }}
                  >
                    Lupa kata sandi?
                  </Link>
                </div>
                <div style={{ position: "relative" }}>
                  <Lock
                    style={{
                      position: "absolute",
                      left: "14px",
                      top: "50%",
                      transform: "translateY(-50%)",
                      width: "18px",
                      height: "18px",
                      color: "#6B7280",
                    }}
                  />
                  <input
                    id="loginPassword"
                    type={showLoginPassword ? "text" : "password"}
                    required
                    autoComplete="current-password"
                    spellCheck={false}
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Masukkan kata sandi..."
                    style={{
                      width: "100%",
                      height: "44px",
                      padding: "0 44px 0 44px",
                      borderRadius: "12px",
                      background: "#FFFFFF",
                      border: "2px solid #1C2430",
                      boxShadow: "inset 2px 2px 0px rgba(0,0,0,0.06)",
                      fontSize: "14px",
                      outline: "none",
                      color: "#1C2430",
                    }}
                  />
                  <button
                    type="button"
                    aria-label={showLoginPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
                    onClick={() => setShowLoginPassword(!showLoginPassword)}
                    style={{
                      position: "absolute",
                      right: "12px",
                      top: "50%",
                      transform: "translateY(-50%)",
                      background: "none",
                      border: "none",
                      cursor: "pointer",
                      color: "#6B7280",
                      display: "grid",
                      placeItems: "center",
                    }}
                  >
                    {showLoginPassword ? (
                      <EyeOff style={{ width: "18px", height: "18px" }} />
                    ) : (
                      <Eye style={{ width: "18px", height: "18px" }} />
                    )}
                  </button>
                </div>
              </div>

              {/* CLOUDFLARE TURNSTILE CHECKBOX */}
              <TurnstileWidget
                onVerify={setTurnstileToken}
                resetSignal={turnstileReset}
              />

              {/* ACTION BUTTON */}
              <motion.button
                type="submit"
                disabled={loading}
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.98, x: 2, y: 2 }}
                style={{
                  width: "100%",
                  height: "48px",
                  borderRadius: "14px",
                  background: activeRole === "admin" ? "#FFE500" : "#1C2430",
                  color: activeRole === "admin" ? "#1C2430" : "#FFFFFF",
                  border: "2.5px solid #1C2430",
                  boxShadow: "4px 4px 0px #1C2430",
                  fontWeight: 800,
                  fontSize: "14.5px",
                  cursor: loading ? "not-allowed" : "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "10px",
                  marginTop: "6px",
                }}
              >
                {loading
                  ? "Memverifikasi Kredensial..."
                  : activeRole === "admin"
                    ? "Masuk Dashboard Superadmin"
                    : "Masuk ke Studio Sekarang"}
                <ArrowRight style={{ width: "18px", height: "18px" }} />
              </motion.button>
            </form>
          </div>

          {/* BOTTOM LINK TO REGISTER */}
          <div
            style={{
              marginTop: "24px",
              paddingTop: "14px",
              borderTop: "1.5px dashed rgba(28,36,48,0.2)",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              fontSize: "13px",
              flexWrap: "wrap",
              gap: "8px",
            }}
          >
            <span>Belum punya akun member?</span>
            <Link
              href="/register"
              style={{
                fontWeight: 800,
                color: "#1668E8",
                display: "inline-flex",
                alignItems: "center",
                gap: "4px",
                textDecoration: "underline",
              }}
            >
              <span>Daftar Akun Baru</span>
              <ArrowRight style={{ width: "13px", height: "13px" }} />
            </Link>
          </div>
        </motion.div>

        {/* RIGHT COLUMN: SHOWCASE CARD */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.1, ease: "easeOut" }}
          style={{
            background: "#1C2430",
            color: "#FFFFFF",
            borderRadius: "28px",
            border: "2.5px solid #1C2430",
            boxShadow: "6px 6px 0px rgba(28,36,48,0.25)",
            padding: "36px 32px",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
          }}
        >
          <div>
            {/* FLOW BADGES */}
            <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap", marginBottom: "24px" }}>
              <span
                style={{
                  background: "#C3F53C",
                  color: "#1C2430",
                  padding: "6px 12px",
                  borderRadius: "8px",
                  fontWeight: 800,
                  fontSize: "12px",
                  fontFamily: "monospace",
                }}
              >
                brief
              </span>
              <span style={{ color: "#94A3B8", fontWeight: 700 }}>→</span>
              <span
                style={{
                  background: "#5CE1E6",
                  color: "#1C2430",
                  padding: "6px 12px",
                  borderRadius: "8px",
                  fontWeight: 800,
                  fontSize: "12px",
                  fontFamily: "monospace",
                }}
              >
                voiceover
              </span>
              <span style={{ color: "#94A3B8", fontWeight: 700 }}>→</span>
              <span
                style={{
                  background: "#FF6B6B",
                  color: "#FFFFFF",
                  padding: "6px 12px",
                  borderRadius: "8px",
                  fontWeight: 800,
                  fontSize: "12px",
                  fontFamily: "monospace",
                }}
              >
                render.mp4
              </span>
            </div>

            <h2
              style={{
                fontSize: "30px",
                fontWeight: 800,
                letterSpacing: "-0.03em",
                lineHeight: 1.2,
                marginBottom: "14px",
                color: "#FFFFFF",
              }}
            >
              Satu kalimat ide. <br />
              <span style={{ color: "#C3F53C" }}>Satu video gerak jadi.</span>
            </h2>

            <p style={{ color: "#94A3B8", fontSize: "15px", lineHeight: 1.6, marginBottom: "28px" }}>
              Platform generasi berikutnya untuk produksi video edukasi, konten kreator, dan motion graphics bertenaga AI.
              Terhubung langsung ke basis data cloud terenkripsi.
            </p>

            {/* HIGHLIGHT POINTS */}
            <div style={{ display: "grid", gap: "16px" }}>
              <div style={{ display: "flex", alignItems: "flex-start", gap: "14px" }}>
                <span
                  style={{
                    width: "36px",
                    height: "36px",
                    borderRadius: "10px",
                    background: "rgba(195, 245, 60, 0.15)",
                    border: "1.5px solid #C3F53C",
                    display: "grid",
                    placeItems: "center",
                    flexShrink: 0,
                  }}
                >
                  <Video style={{ width: "18px", height: "18px", color: "#C3F53C" }} />
                </span>
                <div>
                  <div style={{ fontWeight: 700, fontSize: "15px", color: "#FFFFFF" }}>
                    8 Modul & 25 Lesson Studio
                  </div>
                  <div style={{ color: "#94A3B8", fontSize: "13.5px" }}>
                    Kurikulum terstruktur dari persiapan, skill v2.3.0, hingga resep gaya lanjutan.
                  </div>
                </div>
              </div>

              <div style={{ display: "flex", alignItems: "flex-start", gap: "14px" }}>
                <span
                  style={{
                    width: "36px",
                    height: "36px",
                    borderRadius: "10px",
                    background: "rgba(92, 225, 230, 0.15)",
                    border: "1.5px solid #5CE1E6",
                    display: "grid",
                    placeItems: "center",
                    flexShrink: 0,
                  }}
                >
                  <FileCode2 style={{ width: "18px", height: "18px", color: "#5CE1E6" }} />
                </span>
                <div>
                  <div style={{ fontWeight: 700, fontSize: "15px", color: "#FFFFFF" }}>
                    56 Prompt Vault & Racik Studio
                  </div>
                  <div style={{ color: "#94A3B8", fontSize: "13.5px" }}>
                    Formula siap salin dan generator reaktif 6 tahap dengan live preview syntax.
                  </div>
                </div>
              </div>

              <div style={{ display: "flex", alignItems: "flex-start", gap: "14px" }}>
                <span
                  style={{
                    width: "36px",
                    height: "36px",
                    borderRadius: "10px",
                    background: "rgba(255, 107, 107, 0.15)",
                    border: "1.5px solid #FF6B6B",
                    display: "grid",
                    placeItems: "center",
                    flexShrink: 0,
                  }}
                >
                  <Database style={{ width: "18px", height: "18px", color: "#FF6B6B" }} />
                </span>
                <div>
                  <div style={{ fontWeight: 700, fontSize: "15px", color: "#FFFFFF" }}>
                    Sinkronisasi Cloud Upstash Redis
                  </div>
                  <div style={{ color: "#94A3B8", fontSize: "13.5px" }}>
                    Progres belajar, catatan, dan checklist tersimpan permanen di cloud storage.
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* FOOTER NOTICE */}
          <div
            style={{
              marginTop: "32px",
              padding: "14px 18px",
              borderRadius: "16px",
              background: "rgba(255,255,255,0.05)",
              border: "1px solid rgba(255,255,255,0.1)",
              fontSize: "12.5px",
              color: "#94A3B8",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <span>DentsWeb Motion v2.3.0 Engine</span>
            <span style={{ color: "#C3F53C", fontWeight: 700 }}>100% SVG · Zero Slop</span>
          </div>
        </motion.div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div
          style={{
            minHeight: "100vh",
            display: "grid",
            placeItems: "center",
            background: "var(--bg, #F4F1EA)",
            color: "var(--ink, #1C2430)",
            fontFamily: "var(--f-body, system-ui, sans-serif)",
            fontWeight: 700,
          }}
        >
          Memuat Portal Masuk...
        </div>
      }
    >
      <LoginPageContent />
    </Suspense>
  );
}
