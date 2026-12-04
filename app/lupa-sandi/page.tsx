"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { motion } from "motion/react";
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  Check,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ShieldCheck,
  KeyRound,
  AlertCircle,
} from "lucide-react";
import { validatePasswordCriteria } from "@/lib/password-rules";
import { TurnstileWidget, isTurnstileClientEnabled } from "@/components/security/TurnstileWidget";

function LupaSandiContent() {
  const searchParams = useSearchParams();
  const resetToken = (searchParams.get("token") || "").trim();

  // Mode 1: Request reset link
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [turnstileToken, setTurnstileToken] = useState("");
  const [turnstileReset, setTurnstileReset] = useState(0);

  // Mode 2: Set new password via email token
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [resetDone, setResetDone] = useState(false);

  const criteria = validatePasswordCriteria(password);

  const handleRequestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim();
    if (!cleanEmail) return;

    if (isTurnstileClientEnabled() && !turnstileToken) {
      setError("Harap centang verifikasi keamanan Cloudflare terlebih dahulu.");
      return;
    }

    setLoading(true);
    setError(null);
    setSuccessMessage(null);

    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: cleanEmail,
          turnstileToken: turnstileToken || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setError(json.message || "Gagal mengirim tautan pemulihan kata sandi.");
        setTurnstileToken("");
        setTurnstileReset((n) => n + 1);
        return;
      }
      setSuccessMessage(
        json.message ||
          "Jika email terdaftar, tautan reset kata sandi telah dikirimkan ke inbox Anda."
      );
      setSubmitted(true);
    } catch {
      setError("Gagal menghubungi server. Periksa koneksi internet Anda lalu coba lagi.");
    } finally {
      setLoading(false);
    }
  };

  const handleResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!criteria.isValid) {
      setError("Pastikan kata sandi baru memenuhi seluruh 5 kriteria keamanan.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Konfirmasi kata sandi baru tidak cocok.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: resetToken, password, confirmPassword }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setError(json.message || "Gagal memperbarui kata sandi.");
        return;
      }
      setSuccessMessage(json.message || "Kata sandi berhasil diperbarui!");
      setResetDone(true);
    } catch {
      setError("Gagal menghubungi server. Coba sesaat lagi.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "grid",
        placeItems: "center",
        padding: "24px 16px",
        background: "var(--bg, #F4F1EA)",
        color: "var(--ink, #1C2430)",
        fontFamily: "var(--f-body, system-ui, sans-serif)",
      }}
    >
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        style={{
          width: "100%",
          maxWidth: "460px",
          background: "var(--surface, #EBE6DC)",
          borderRadius: "24px",
          border: "2.5px solid #1C2430",
          boxShadow: "5px 5px 0px #1C2430",
          padding: "28px 24px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "16px" }}>
          <span
            style={{
              width: "36px",
              height: "36px",
              borderRadius: "10px",
              background: "#FFE500",
              border: "2px solid #1C2430",
              display: "grid",
              placeItems: "center",
              boxShadow: "2px 2px 0px #1C2430",
            }}
          >
            <KeyRound style={{ width: "18px", height: "18px", color: "#1C2430" }} />
          </span>
          <div>
            <h1 style={{ fontSize: "19px", fontWeight: 800, margin: 0, color: "#1C2430" }}>
              {resetToken ? "Buat Kata Sandi Baru" : "Pemulihan Kata Sandi"}
            </h1>
            <p style={{ fontSize: "12.5px", color: "#555F6D", margin: 0 }}>
              DentsWeb Motion Security · SMTP TLS 465
            </p>
          </div>
        </div>

        {error && (
          <div
            style={{
              background: "#FEE2E2",
              border: "2px solid #EF4444",
              borderRadius: "14px",
              padding: "12px 14px",
              marginBottom: "16px",
              color: "#991B1B",
              fontSize: "13px",
              fontWeight: 600,
              display: "flex",
              alignItems: "center",
              gap: "8px",
            }}
          >
            <AlertCircle style={{ width: "16px", height: "16px", flexShrink: 0 }} />
            <span>{error}</span>
          </div>
        )}

        {resetToken ? (
          resetDone ? (
            <div
              style={{
                background: "#DCFCE7",
                border: "2px solid #22C55E",
                borderRadius: "14px",
                padding: "16px",
                marginBottom: "20px",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "8px", color: "#166534", fontWeight: 800, fontSize: "14px", marginBottom: "6px" }}>
                <CheckCircle2 style={{ width: "18px", height: "18px", flexShrink: 0 }} />
                Kata Sandi Berhasil Diperbarui
              </div>
              <p style={{ fontSize: "13px", color: "#166534", margin: "0 0 12px", lineHeight: 1.45 }}>
                {successMessage}
              </p>
              <Link
                href="/login"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                  background: "#1C2430",
                  color: "#FFFFFF",
                  padding: "9px 14px",
                  borderRadius: "10px",
                  fontSize: "13px",
                  fontWeight: 800,
                  textDecoration: "none",
                }}
              >
                Masuk Sekarang
                <ArrowRight style={{ width: "15px", height: "15px" }} />
              </Link>
            </div>
          ) : (
            <form onSubmit={handleResetSubmit} style={{ display: "grid", gap: "14px", marginBottom: "18px" }}>
              <p style={{ fontSize: "13.5px", color: "#555F6D", margin: 0, lineHeight: 1.5 }}>
                Masukkan kata sandi baru yang kuat untuk akun DentsWeb Motion Anda.
              </p>

              <div>
                <label htmlFor="newPass" style={{ display: "block", fontSize: "13px", fontWeight: 700, marginBottom: "5px" }}>
                  Kata Sandi Baru
                </label>
                <div style={{ position: "relative" }}>
                  <Lock style={{ position: "absolute", left: "14px", top: "50%", transform: "translateY(-50%)", width: "18px", height: "18px", color: "#6B7280" }} />
                  <input
                    id="newPass"
                    type={showPassword ? "text" : "password"}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimal 8 karakter kombinasi..."
                    style={{
                      width: "100%",
                      height: "44px",
                      padding: "0 44px 0 42px",
                      borderRadius: "12px",
                      background: "#FFFFFF",
                      border: "2px solid #1C2430",
                      fontSize: "14px",
                      outline: "none",
                      color: "#1C2430",
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    style={{ position: "absolute", right: "12px", top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", color: "#6B7280" }}
                  >
                    {showPassword ? <EyeOff style={{ width: "18px", height: "18px" }} /> : <Eye style={{ width: "18px", height: "18px" }} />}
                  </button>
                </div>
              </div>

              <div style={{ background: "#FFFFFF", borderRadius: "12px", border: "1.5px solid #1C2430", padding: "12px 14px", display: "grid", gridTemplateColumns: "1fr 1fr", gap: "6px 10px", fontSize: "12px" }}>
                {[
                  { ok: criteria.minLength, label: "Min. 8 karakter" },
                  { ok: criteria.hasUpper, label: "Huruf besar" },
                  { ok: criteria.hasLower, label: "Huruf kecil" },
                  { ok: criteria.hasNumber, label: "Angka" },
                  { ok: criteria.hasSymbol, label: "Simbol (!@#$)" },
                ].map((c) => (
                  <div key={c.label} style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                    <span
                      style={{
                        width: "16px",
                        height: "16px",
                        borderRadius: "50%",
                        background: c.ok ? "#10B981" : "transparent",
                        border: c.ok ? "1.5px solid #10B981" : "1.5px solid #94A3B8",
                        display: "grid",
                        placeItems: "center",
                      }}
                    >
                      {c.ok && <Check style={{ width: "10px", height: "10px", color: "#FFFFFF" }} />}
                    </span>
                    <span style={{ color: c.ok ? "#065F46" : "#64748B", fontWeight: c.ok ? 700 : 500 }}>{c.label}</span>
                  </div>
                ))}
              </div>

              <div>
                <label htmlFor="confirmNewPass" style={{ display: "block", fontSize: "13px", fontWeight: 700, marginBottom: "5px" }}>
                  Konfirmasi Kata Sandi Baru
                </label>
                <input
                  id="confirmNewPass"
                  type={showPassword ? "text" : "password"}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Ulangi kata sandi baru..."
                  style={{
                    width: "100%",
                    height: "44px",
                    padding: "0 14px",
                    borderRadius: "12px",
                    background: "#FFFFFF",
                    border: "2px solid #1C2430",
                    fontSize: "14px",
                    outline: "none",
                    color: "#1C2430",
                  }}
                />
              </div>

              <button
                type="submit"
                disabled={loading || !criteria.isValid}
                style={{
                  width: "100%",
                  height: "44px",
                  borderRadius: "12px",
                  background: criteria.isValid ? "#C3F53C" : "#DCD6C9",
                  color: "#1C2430",
                  border: "2px solid #1C2430",
                  boxShadow: criteria.isValid ? "3px 3px 0px #1C2430" : "none",
                  fontWeight: 800,
                  fontSize: "14px",
                  cursor: loading || !criteria.isValid ? "not-allowed" : "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "8px",
                }}
              >
                {loading ? "Menyimpan Sandi..." : "Simpan Kata Sandi Baru"}
                <ArrowRight style={{ width: "16px", height: "16px" }} />
              </button>
            </form>
          )
        ) : submitted ? (
          <div
            style={{
              background: "#DCFCE7",
              border: "2px solid #22C55E",
              borderRadius: "14px",
              padding: "16px",
              marginBottom: "20px",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "8px", color: "#166534", fontWeight: 800, fontSize: "14px", marginBottom: "6px" }}>
              <CheckCircle2 style={{ width: "18px", height: "18px", flexShrink: 0 }} />
              Tautan Pemulihan Dikirim
            </div>
            <p style={{ fontSize: "13px", color: "#166534", margin: 0, lineHeight: 1.45 }}>
              {successMessage} (Target: <strong>{email}</strong>)
            </p>
          </div>
        ) : (
          <form onSubmit={handleRequestSubmit} style={{ display: "grid", gap: "14px", marginBottom: "18px" }}>
            <p style={{ fontSize: "13.5px", color: "#555F6D", margin: 0, lineHeight: 1.5 }}>
              Masukkan alamat email akun Member DentsWeb Motion Anda. Kami akan mengirimkan tautan aman sekali pakai (berlaku 30 menit) untuk membuat kata sandi baru.
            </p>

            <div>
              <label
                htmlFor="resetEmail"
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
                  id="resetEmail"
                  type="email"
                  required
                  autoComplete="off"
                  spellCheck={false}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@emailkamu.com"
                  style={{
                    width: "100%",
                    height: "44px",
                    padding: "0 16px 0 42px",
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

            <TurnstileWidget
              onVerify={setTurnstileToken}
              resetSignal={turnstileReset}
            />

            <button
              type="submit"
              disabled={loading}
              style={{
                width: "100%",
                height: "44px",
                borderRadius: "12px",
                background: "#C3F53C",
                color: "#1C2430",
                border: "2px solid #1C2430",
                boxShadow: "3px 3px 0px #1C2430",
                fontWeight: 800,
                fontSize: "14px",
                cursor: loading ? "not-allowed" : "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "8px",
              }}
            >
              {loading ? "Mengirim Email..." : "Kirim Tautan Reset ke Email"}
              <ArrowRight style={{ width: "16px", height: "16px" }} />
            </button>
          </form>
        )}

        <div style={{ paddingTop: "14px", borderTop: "1.5px dashed rgba(28,36,48,0.2)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <Link
            href="/login"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              fontSize: "13px",
              fontWeight: 700,
              color: "#1C2430",
              textDecoration: "none",
            }}
          >
            <ArrowLeft style={{ width: "15px", height: "15px" }} />
            Kembali ke Halaman Masuk
          </Link>
          <span style={{ fontSize: "11.5px", color: "#6B7280", display: "inline-flex", alignItems: "center", gap: "4px" }}>
            <ShieldCheck style={{ width: "13px", height: "13px", color: "#166534" }} />
            Enkripsi TLS 465
          </span>
        </div>
      </motion.div>
    </div>
  );
}

export default function LupaSandiPage() {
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
          Memuat halaman pemulihan...
        </div>
      }
    >
      <LupaSandiContent />
    </Suspense>
  );
}
