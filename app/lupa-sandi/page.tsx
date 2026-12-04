"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { Mail, ArrowLeft, ArrowRight, CheckCircle2, ShieldCheck, KeyRound, AlertCircle } from "lucide-react";

export default function LupaSandiPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim();
    if (!cleanEmail) return;

    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: cleanEmail }),
      });

      const json = await res.json().catch(() => ({}));

      if (!res.ok || json.ok === false) {
        setError(json.message || "Gagal mencatat permintaan pemulihan kata sandi. Silakan coba lagi.");
        return;
      }

      setSuccessMessage(
        json.message ||
          "Permintaan pemulihan telah dicatat oleh sistem. Hubungi Superadmin atau tim support DentsWeb Motion jika Anda membutuhkan percepatan reset kata sandi."
      );
      setSubmitted(true);
    } catch {
      setError("Gagal menghubungi server. Periksa koneksi internet Anda lalu coba kembali.");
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
          maxWidth: "440px",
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
              Pemulihan Kata Sandi
            </h1>
            <p style={{ fontSize: "12.5px", color: "#555F6D", margin: 0 }}>
              DentsWeb Motion Security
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

        {submitted ? (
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
              Permintaan Pemulihan Dicatat
            </div>
            <p style={{ fontSize: "13px", color: "#166534", margin: 0, lineHeight: 1.5 }}>
              {successMessage}
            </p>
            <p style={{ fontSize: "12px", color: "#15803D", margin: "8px 0 0", lineHeight: 1.45 }}>
              Email tercatat: <strong>{email}</strong>. Hubungi Superadmin / tim support jika butuh percepatan reset kata sandi.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} style={{ display: "grid", gap: "14px", marginBottom: "18px" }}>
            <p style={{ fontSize: "13.5px", color: "#555F6D", margin: 0, lineHeight: 1.5 }}>
              Masukkan alamat email akun DentsWeb Motion Anda. Permintaan pemulihan akan dicatat untuk diproses oleh tim keamanan atau Superadmin.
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
                  autoComplete="email"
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
              {loading ? "Mengirim Permintaan..." : "Catat Permintaan Pemulihan"}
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
            Keamanan 256-bit
          </span>
        </div>
      </motion.div>
    </div>
  );
}
