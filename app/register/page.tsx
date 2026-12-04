"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { motion, AnimatePresence } from "motion/react";
import {
  Sparkles,
  Lock,
  Mail,
  User,
  Phone,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  Video,
  Check,
  Tag,
  Zap,
  ExternalLink,
  RefreshCw,
  AlertTriangle,
  QrCode,
} from "lucide-react";
import { validatePasswordCriteria } from "@/lib/password-rules";
import { TurnstileWidget, isTurnstileClientEnabled } from "@/components/security/TurnstileWidget";

interface LivePricing {
  title: string;
  originalPrice: number;
  salePrice: number;
  discountBadge: string;
  guaranteeText: string;
  features: string[];
}

interface DiscountState {
  valid: boolean;
  code?: string;
  discountPercent?: number;
  finalPrice?: number;
  discountAmount?: number;
  reason?: string;
}

interface PendingOrder {
  orderId: string;
  paymentId?: string;
  amount: number;
  fee?: number;
  netAmount?: number;
  paymentLinkUrl?: string;
  status: string;
}

interface VerifiedOrder {
  orderId: string;
  amount?: number;
  email: string;
  name?: string;
  phone?: string;
  paidAt?: string;
}

function RegisterPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const urlOrderId = (searchParams.get("orderId") || searchParams.get("order_id") || "").trim();
  const urlEmail = (searchParams.get("email") || "").trim();
  const urlName = (searchParams.get("name") || "").trim();
  const urlPhone = (searchParams.get("phone") || "").trim();
  const urlStep = (searchParams.get("step") || "").trim();

  // Live CMS pricing state (zero hardcoded prices)
  const [pricing, setPricing] = useState<LivePricing | null>(null);
  const [pricingLoading, setPricingLoading] = useState(true);
  const [pricingError, setPricingError] = useState<string | null>(null);

  // Customer & account form fields
  const [name, setName] = useState(urlName);
  const [email, setEmail] = useState(urlEmail);
  const [phone, setPhone] = useState(urlPhone);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Discount coupon state
  const [couponCode, setCouponCode] = useState("");
  const [checkingCoupon, setCheckingCoupon] = useState(false);
  const [discountInfo, setDiscountInfo] = useState<DiscountState | null>(null);

  // 2-stage payment verification state
  const [pendingOrder, setPendingOrder] = useState<PendingOrder | null>(null);
  const [verifiedOrder, setVerifiedOrder] = useState<VerifiedOrder | null>(null);
  const [verifyingPayment, setVerifyingPayment] = useState(Boolean(urlOrderId));
  const [unpaidWarning, setUnpaidWarning] = useState<string | null>(null);
  const [creatingOrder, setCreatingOrder] = useState(false);

  // Account registration submit state
  const [submittingRegister, setSubmittingRegister] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [turnstileToken, setTurnstileToken] = useState("");
  const [turnstileReset, setTurnstileReset] = useState(0);

  const criteria = validatePasswordCriteria(password);

  // Fetch live pricing from GET /api/cms
  useEffect(() => {
    let cancelled = false;
    const loadCms = async () => {
      try {
        const res = await fetch("/api/cms", { cache: "no-store" });
        const json = await res.json();
        if (!cancelled && json.ok && json.data?.pricing) {
          setPricing(json.data.pricing);
          setPricingError(null);
        } else if (!cancelled) {
          setPricingError("Gagal memuat informasi harga paket dari server.");
        }
      } catch {
        if (!cancelled) {
          setPricingError("Gagal terhubung ke server CMS untuk memuat harga terbaru.");
        }
      } finally {
        if (!cancelled) setPricingLoading(false);
      }
    };
    loadCms();
    return () => {
      cancelled = true;
    };
  }, []);

  // Verify order payment status via GET /api/payment/status
  const checkOrderStatus = useCallback(
    async (orderIdToCheck: string, silent = false) => {
      if (!orderIdToCheck) return false;
      if (!silent) {
        setVerifyingPayment(true);
        setError(null);
      }

      try {
        const res = await fetch(
          `/api/payment/status?orderId=${encodeURIComponent(orderIdToCheck)}`,
          { cache: "no-store" }
        );
        const json = await res.json().catch(() => ({}));

        if (json.ok && json.isPaid === true) {
          const resolvedEmail = (json.email || urlEmail || email).trim();
          const resolvedName = (json.name || urlName || name).trim();
          const resolvedPhone = (json.phone || urlPhone || phone).trim();

          if (resolvedEmail) setEmail(resolvedEmail);
          if (resolvedName) setName(resolvedName);
          if (resolvedPhone) setPhone(resolvedPhone);

          setVerifiedOrder({
            orderId: json.orderId || orderIdToCheck,
            amount: json.amount,
            email: resolvedEmail,
            name: resolvedName,
            phone: resolvedPhone,
            paidAt: json.paidAt,
          });
          setPendingOrder(null);
          setUnpaidWarning(null);
          return true;
        }

        const msg =
          json.status === "not_found"
            ? `Pesanan ${orderIdToCheck} tidak ditemukan. Pastikan Order ID benar atau buat pesanan baru.`
            : json.message ||
              `Pembayaran QRIS untuk pesanan ${orderIdToCheck} belum terkonfirmasi oleh SumoPod. Selesaikan pembayaran QRIS lalu periksa ulang.`;

        if (!silent) {
          setUnpaidWarning(msg);
        }
        return false;
      } catch {
        if (!silent) {
          setUnpaidWarning("Gagal memeriksa status pembayaran ke server. Silakan coba lagi.");
        }
        return false;
      } finally {
        if (!silent) setVerifyingPayment(false);
      }
    },
    [email, name, phone, urlEmail, urlName, urlPhone]
  );

  // If URL already contains orderId / order_id, check payment status on mount
  useEffect(() => {
    if (!urlOrderId) return;
    checkOrderStatus(urlOrderId, false);
  }, [urlOrderId, checkOrderStatus]);

  // Auto-poll payment status while waiting for QRIS confirmation
  const activePollOrderId = verifiedOrder ? null : pendingOrder?.orderId || urlOrderId || null;

  useEffect(() => {
    if (!activePollOrderId) return;

    const timer = setInterval(() => {
      checkOrderStatus(activePollOrderId, true);
    }, 3500);

    return () => clearInterval(timer);
  }, [activePollOrderId, checkOrderStatus]);

  const handleApplyCoupon = async () => {
    if (!couponCode.trim()) return;
    setCheckingCoupon(true);
    setError(null);
    try {
      const res = await fetch(`/api/discounts?code=${encodeURIComponent(couponCode.trim())}`);
      const json = await res.json();
      if (json.ok) {
        setDiscountInfo({
          ...json,
          valid: true,
          code: couponCode.trim().toUpperCase(),
        });
      } else {
        setDiscountInfo({ valid: false, reason: json.reason || "Kupon diskon tidak berlaku." });
      }
    } catch {
      setDiscountInfo({ valid: false, reason: "Gagal memverifikasi kupon." });
    } finally {
      setCheckingCoupon(false);
    }
  };

  // Stage 1: Create SumoPod QRIS order
  const handleCreateOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setUnpaidWarning(null);

    if (!name.trim() || !email.trim()) {
      setError("Nama lengkap dan alamat email wajib diisi sebelum membuat pesanan QRIS.");
      return;
    }

    if (isTurnstileClientEnabled() && !turnstileToken) {
      setError("Harap centang verifikasi keamanan Cloudflare terlebih dahulu.");
      return;
    }

    setCreatingOrder(true);
    try {
      const res = await fetch("/api/payment/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim(),
          couponCode: discountInfo?.valid ? discountInfo.code : undefined,
          turnstileToken: turnstileToken || undefined,
        }),
      });

      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.ok || !json.data) {
        setError(json.message || "Gagal membuat pesanan pembayaran QRIS SumoPod.");
        setTurnstileToken("");
        setTurnstileReset((n) => n + 1);
        return;
      }
      setTurnstileToken("");
      setTurnstileReset((n) => n + 1);

      const orderData = json.data;
      if (orderData.status === "completed") {
        await checkOrderStatus(orderData.orderId, false);
      } else {
        setPendingOrder({
          orderId: orderData.orderId,
          paymentId: orderData.paymentId,
          amount: Math.round(Number(orderData.amount || 0)),
          fee: Math.round(Number(orderData.fee || 0)),
          netAmount: Math.round(Number(orderData.netAmount || orderData.amount || 0)),
          paymentLinkUrl: orderData.paymentLinkUrl,
          status: orderData.status || "pending",
        });
      }
    } catch {
      setError("Gagal menghubungi server pembayaran. Periksa koneksi Anda.");
    } finally {
      setCreatingOrder(false);
    }
  };

  // Stage 2: Submit password creation + verified orderId to POST /api/auth/register
  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    if (!verifiedOrder?.orderId) {
      setError("Pembayaran QRIS harus terverifikasi terlebih dahulu sebelum membuat akun.");
      return;
    }

    if (!criteria.isValid) {
      setError("Pastikan kata sandi telah memenuhi seluruh 5 kriteria kombinasi keamanan di bawah.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Konfirmasi kata sandi tidak cocok dengan kata sandi baru.");
      return;
    }

    if (isTurnstileClientEnabled() && !turnstileToken) {
      setError("Harap centang verifikasi keamanan Cloudflare terlebih dahulu.");
      return;
    }

    setSubmittingRegister(true);

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          email: (verifiedOrder.email || email).trim(),
          phone: phone.trim(),
          password,
          confirmPassword,
          orderId: verifiedOrder.orderId,
          turnstileToken: turnstileToken || undefined,
        }),
      });

      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.ok) {
        setError(json.message || "Pendaftaran akun gagal.");
        setTurnstileToken("");
        setTurnstileReset((n) => n + 1);
        setSubmittingRegister(false);
        return;
      }

      setSuccessMsg(
        json.message || "Pendaftaran berhasil! Akun Member Anda telah aktif. Mengalihkan ke Studio LMS..."
      );
      setTimeout(() => {
        router.push(json.redirectUrl || "/kelas");
        router.refresh();
      }, 600);
    } catch {
      setError("Gagal menghubungi server pendaftaran. Periksa koneksi Anda.");
      setSubmittingRegister(false);
    }
  };

  const displayFinalPrice =
    verifiedOrder?.amount !== undefined
      ? verifiedOrder.amount
      : pendingOrder?.amount !== undefined
        ? pendingOrder.amount
        : discountInfo?.valid && discountInfo.finalPrice !== undefined
          ? discountInfo.finalPrice
          : pricing?.salePrice;

  const isUrlOrderUnpaidMode = Boolean(urlOrderId && !verifiedOrder && !pendingOrder);
  const couponLocked = Boolean(verifiedOrder || pendingOrder || urlOrderId);

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "grid",
        placeItems: "center",
        padding: "36px 16px",
        background: "var(--bg, #F4F1EA)",
        color: "var(--ink, #1C2430)",
        fontFamily: "var(--f-body, system-ui, sans-serif)",
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: "1120px",
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))",
          gap: "28px",
          alignItems: "stretch",
        }}
      >
        {/* LEFT COLUMN: 2-STAGE CHECKOUT & REGISTRATION */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: "easeOut" }}
          style={{
            background: "var(--surface, #EBE6DC)",
            borderRadius: "28px",
            border: "2.5px solid #1C2430",
            boxShadow: "6px 6px 0px #1C2430",
            padding: "32px 28px",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
          }}
        >
          <div>
            {/* BRAND HEADER */}
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "20px", gap: "10px", flexWrap: "wrap" }}>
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
                  background: verifiedOrder ? "#DCFCE7" : "#C3F53C",
                  border: "1.5px solid #1C2430",
                  fontSize: "12px",
                  fontWeight: 800,
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "5px",
                  color: "#1C2430",
                }}
              >
                <Sparkles style={{ width: "13px", height: "13px" }} />
                {verifiedOrder ? "Tahap 2/2 · Buat Sandi" : "Tahap 1/2 · Pembayaran QRIS"}
              </span>
            </div>

            {/* 2-STEP PROGRESS PILLS */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: "8px",
                marginBottom: "20px",
              }}
            >
              <div
                style={{
                  padding: "9px 12px",
                  borderRadius: "12px",
                  background: verifiedOrder ? "#DCFCE7" : "#FFFFFF",
                  border: "1.5px solid #1C2430",
                  fontSize: "12px",
                  fontWeight: 800,
                  display: "flex",
                  alignItems: "center",
                  gap: "7px",
                  color: verifiedOrder ? "#166534" : "#1C2430",
                }}
              >
                {verifiedOrder ? (
                  <CheckCircle2 style={{ width: "15px", height: "15px", flexShrink: 0 }} />
                ) : (
                  <QrCode style={{ width: "15px", height: "15px", flexShrink: 0 }} />
                )}
                <span>1. Bayar QRIS SumoPod</span>
              </div>

              <div
                style={{
                  padding: "9px 12px",
                  borderRadius: "12px",
                  background: verifiedOrder ? "#C3F53C" : "rgba(255,255,255,0.45)",
                  border: "1.5px solid #1C2430",
                  fontSize: "12px",
                  fontWeight: 800,
                  display: "flex",
                  alignItems: "center",
                  gap: "7px",
                  color: "#1C2430",
                  opacity: verifiedOrder ? 1 : 0.65,
                }}
              >
                <Lock style={{ width: "15px", height: "15px", flexShrink: 0 }} />
                <span>2. Atur Kata Sandi</span>
              </div>
            </div>

            {/* HEADING */}
            <h1
              style={{
                fontSize: "24px",
                fontWeight: 800,
                letterSpacing: "-0.03em",
                marginBottom: "6px",
                color: "#1C2430",
              }}
            >
              {verifiedOrder
                ? "Buat Kata Sandi Akun Studio"
                : pendingOrder
                  ? "Selesaikan Pembayaran QRIS"
                  : urlStep === "set_password" && urlOrderId
                    ? "Verifikasi Pembayaran Pesanan"
                    : "Daftar & Bayar Akses Member"}
            </h1>
            <p style={{ fontSize: "13.5px", color: "#555F6D", marginBottom: "18px" }}>
              {verifiedOrder
                ? "Pembayaran telah terkonfirmasi. Tetapkan kata sandi akun Anda untuk langsung masuk ke Studio LMS."
                : pendingOrder
                  ? "Scan QRIS di bawah via m-banking atau e-wallet. Halaman otomatis membuka pembuatan sandi setelah lunas."
                  : "Lengkapi data pemesan untuk membuat QRIS SumoPod, lalu atur kata sandi akun member Anda."}
            </p>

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

            {/* CASE A: VERIFIED ORDER -> STAGE 2 PASSWORD CREATION FORM */}
            {verifiedOrder ? (
              <div>
                <div
                  style={{
                    background: "#DCFCE7",
                    border: "2px solid #16A34A",
                    borderRadius: "14px",
                    padding: "12px 14px",
                    marginBottom: "18px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: "10px",
                    flexWrap: "wrap",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "8px", color: "#166534", fontWeight: 800, fontSize: "13px" }}>
                    <CheckCircle2 style={{ width: "18px", height: "18px", flexShrink: 0 }} />
                    <span>Pembayaran QRIS Terverifikasi</span>
                  </div>
                  <span style={{ fontSize: "12px", fontWeight: 700, color: "#166534", fontFamily: "monospace" }}>
                    {verifiedOrder.orderId}
                  </span>
                </div>

                <form onSubmit={handleRegisterSubmit} style={{ display: "grid", gap: "14px" }}>
                  {/* NAMA LENGKAP */}
                  <div>
                    <label style={{ display: "block", fontSize: "13px", fontWeight: 700, marginBottom: "5px" }}>
                      Nama Lengkap
                    </label>
                    <div style={{ position: "relative" }}>
                      <User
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
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Nama Lengkap Anda"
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

                  {/* VERIFIED LOCKED EMAIL & PHONE */}
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "12px" }}>
                    <div>
                      <label style={{ display: "block", fontSize: "13px", fontWeight: 700, marginBottom: "5px" }}>
                        Email Terverifikasi (Terkunci)
                      </label>
                      <div style={{ position: "relative" }}>
                        <Mail
                          style={{
                            position: "absolute",
                            left: "14px",
                            top: "50%",
                            transform: "translateY(-50%)",
                            width: "17px",
                            height: "17px",
                            color: "#166534",
                          }}
                        />
                        <input
                          type="email"
                          required
                          readOnly={Boolean(verifiedOrder.email)}
                          value={verifiedOrder.email || email}
                          onChange={(e) => {
                            if (!verifiedOrder.email) setEmail(e.target.value);
                          }}
                          style={{
                            width: "100%",
                            height: "44px",
                            padding: "0 14px 0 42px",
                            borderRadius: "12px",
                            background: verifiedOrder.email ? "#F0FDF4" : "#FFFFFF",
                            border: "2px solid #16A34A",
                            fontSize: "13.5px",
                            fontWeight: 700,
                            outline: "none",
                            color: "#166534",
                            cursor: verifiedOrder.email ? "not-allowed" : "text",
                          }}
                        />
                      </div>
                    </div>

                    <div>
                      <label style={{ display: "block", fontSize: "13px", fontWeight: 700, marginBottom: "5px" }}>
                        No. WhatsApp
                      </label>
                      <div style={{ position: "relative" }}>
                        <Phone
                          style={{
                            position: "absolute",
                            left: "14px",
                            top: "50%",
                            transform: "translateY(-50%)",
                            width: "17px",
                            height: "17px",
                            color: "#6B7280",
                          }}
                        />
                        <input
                          type="tel"
                          required
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="0812-3456-7890"
                          style={{
                            width: "100%",
                            height: "44px",
                            padding: "0 14px 0 42px",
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
                  </div>

                  {/* KATA SANDI */}
                  <div>
                    <label style={{ display: "block", fontSize: "13px", fontWeight: 700, marginBottom: "5px" }}>
                      Kata Sandi Baru
                    </label>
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
                        type={showPassword ? "text" : "password"}
                        required
                        autoComplete="new-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Buat kata sandi kuat..."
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
                        aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
                        onClick={() => setShowPassword(!showPassword)}
                        style={{
                          position: "absolute",
                          right: "12px",
                          top: "50%",
                          transform: "translateY(-50%)",
                          background: "none",
                          border: "none",
                          cursor: "pointer",
                          color: "#6B7280",
                        }}
                      >
                        {showPassword ? <EyeOff style={{ width: "18px", height: "18px" }} /> : <Eye style={{ width: "18px", height: "18px" }} />}
                      </button>
                    </div>
                  </div>

                  {/* PASSWORD COMBINATION CHECKER */}
                  <div
                    style={{
                      background: "var(--well, #FFFFFF)",
                      borderRadius: "14px",
                      border: "1.5px solid #1C2430",
                      padding: "12px 14px",
                    }}
                  >
                    <div style={{ fontSize: "12.5px", fontWeight: 800, color: "var(--ink, #1C2430)", marginBottom: "8px" }}>
                      Harus berisi kombinasi dari:
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "7px 12px", fontSize: "12px" }}>
                      {[
                        { met: criteria.minLength, label: "Minimal 8 karakter" },
                        { met: criteria.hasUpper, label: "Huruf besar" },
                        { met: criteria.hasLower, label: "Huruf kecil" },
                        { met: criteria.hasNumber, label: "Angka" },
                        { met: criteria.hasSymbol, label: "Simbol (~!@#$%^&*)", full: true },
                      ].map((item) => (
                        <div
                          key={item.label}
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "7px",
                            gridColumn: item.full ? "1 / -1" : undefined,
                          }}
                        >
                          <span
                            style={{
                              width: "17px",
                              height: "17px",
                              borderRadius: "50%",
                              border: item.met ? "1.5px solid #10B981" : "1.5px solid #94A3B8",
                              background: item.met ? "#10B981" : "transparent",
                              display: "grid",
                              placeItems: "center",
                              transition: "all 0.2s ease",
                              flexShrink: 0,
                            }}
                          >
                            {item.met && <Check style={{ width: "11px", height: "11px", color: "#FFFFFF" }} />}
                          </span>
                          <span style={{ color: item.met ? "#065F46" : "#64748B", fontWeight: item.met ? 700 : 500 }}>
                            {item.label}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* KONFIRMASI KATA SANDI */}
                  <div>
                    <label style={{ display: "block", fontSize: "13px", fontWeight: 700, marginBottom: "5px" }}>
                      Konfirmasi Kata Sandi Baru
                    </label>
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
                        type={showConfirmPassword ? "text" : "password"}
                        required
                        autoComplete="new-password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Ulangi kata sandi baru..."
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
                        aria-label={showConfirmPassword ? "Sembunyikan konfirmasi" : "Tampilkan konfirmasi"}
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        style={{
                          position: "absolute",
                          right: "12px",
                          top: "50%",
                          transform: "translateY(-50%)",
                          background: "none",
                          border: "none",
                          cursor: "pointer",
                          color: "#6B7280",
                        }}
                      >
                        {showConfirmPassword ? <EyeOff style={{ width: "18px", height: "18px" }} /> : <Eye style={{ width: "18px", height: "18px" }} />}
                      </button>
                    </div>
                  </div>

                  <TurnstileWidget
                    onVerify={setTurnstileToken}
                    resetSignal={turnstileReset}
                  />

                  {/* SUBMIT REGISTER BUTTON */}
                  <motion.button
                    type="submit"
                    disabled={submittingRegister || !criteria.isValid}
                    whileHover={{ scale: 1.01 }}
                    whileTap={{ scale: 0.98, x: 2, y: 2 }}
                    style={{
                      width: "100%",
                      height: "50px",
                      borderRadius: "14px",
                      background: criteria.isValid ? "#C3F53C" : "var(--well, #DCD6C9)",
                      color: "#1C2430",
                      border: "2.5px solid #1C2430",
                      boxShadow: criteria.isValid ? "4px 4px 0px #1C2430" : "none",
                      fontWeight: 800,
                      fontSize: "15px",
                      cursor: criteria.isValid && !submittingRegister ? "pointer" : "not-allowed",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "10px",
                      marginTop: "4px",
                      opacity: criteria.isValid ? 1 : 0.7,
                    }}
                  >
                    {submittingRegister ? "Mengaktifkan Akun..." : "Aktifkan Akun & Masuk Studio LMS"}
                    <ArrowRight style={{ width: "18px", height: "18px" }} />
                  </motion.button>
                </form>
              </div>
            ) : isUrlOrderUnpaidMode ? (
              /* CASE B: URL HAD orderId BUT NOT PAID YET */
              <div style={{ display: "grid", gap: "14px" }}>
                <div
                  style={{
                    background: verifyingPayment ? "#EFF6FF" : "#FEF3C7",
                    border: verifyingPayment ? "2px solid #3B82F6" : "2px solid #D97706",
                    borderRadius: "16px",
                    padding: "16px",
                    color: verifyingPayment ? "#1E40AF" : "#92400E",
                    fontSize: "13.5px",
                    lineHeight: 1.5,
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "8px", fontWeight: 800, marginBottom: "6px" }}>
                    <AlertTriangle style={{ width: "18px", height: "18px", flexShrink: 0 }} />
                    <span>
                      {verifyingPayment
                        ? `Memeriksa status pembayaran ${urlOrderId}...`
                        : `Pembayaran Pesanan ${urlOrderId} Belum Terverifikasi`}
                    </span>
                  </div>
                  <p style={{ margin: 0, fontSize: "13px" }}>
                    {unpaidWarning ||
                      "Sedang melakukan sinkronisasi dengan SumoPod Payment Gateway. Jika Anda sudah membayar QRIS, klik tombol periksa ulang di bawah."}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={verifyingPayment}
                  onClick={() => checkOrderStatus(urlOrderId, false)}
                  style={{
                    width: "100%",
                    height: "48px",
                    borderRadius: "14px",
                    background: "#C3F53C",
                    color: "#1C2430",
                    border: "2.5px solid #1C2430",
                    boxShadow: "4px 4px 0px #1C2430",
                    fontWeight: 800,
                    fontSize: "14px",
                    cursor: verifyingPayment ? "not-allowed" : "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "8px",
                  }}
                >
                  <RefreshCw style={{ width: "16px", height: "16px" }} />
                  {verifyingPayment ? "Memeriksa ke SumoPod..." : "Periksa Ulang Status Pembayaran"}
                </button>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                  <Link
                    href="/#harga"
                    style={{
                      height: "42px",
                      borderRadius: "12px",
                      background: "#FFFFFF",
                      color: "#1C2430",
                      border: "2px solid #1C2430",
                      fontWeight: 800,
                      fontSize: "13px",
                      textDecoration: "none",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    Kembali ke /#harga
                  </Link>
                  <Link
                    href="/register"
                    style={{
                      height: "42px",
                      borderRadius: "12px",
                      background: "#1C2430",
                      color: "#FFFFFF",
                      border: "2px solid #1C2430",
                      fontWeight: 800,
                      fontSize: "13px",
                      textDecoration: "none",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    Buat Pesanan Baru
                  </Link>
                </div>
              </div>
            ) : pendingOrder ? (
              /* CASE C: QRIS CREATED DIRECTLY ON /register -> SHOW QR + AUTO-POLLING */
              <div style={{ display: "grid", gap: "14px", textAlign: "center" }}>
                <div
                  style={{
                    background: "#FFFFFF",
                    borderRadius: "18px",
                    border: "2px solid #1C2430",
                    boxShadow: "4px 4px 0px #1C2430",
                    padding: "18px",
                  }}
                >
                  {pendingOrder.paymentLinkUrl && (
                    <div
                      style={{
                        display: "inline-block",
                        background: "#FFFFFF",
                        padding: "8px",
                        borderRadius: "12px",
                        border: "2px solid #1C2430",
                        marginBottom: "12px",
                      }}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(pendingOrder.paymentLinkUrl)}`}
                        alt="QRIS SumoPod"
                        style={{ width: "170px", height: "170px", display: "block" }}
                      />
                    </div>
                  )}

                  <div style={{ fontSize: "13px", fontWeight: 700, color: "#555F6D", marginBottom: "4px" }}>
                    Order ID: <span style={{ color: "#1C2430", fontFamily: "monospace" }}>{pendingOrder.orderId}</span>
                  </div>
                  <div style={{ fontSize: "24px", fontWeight: 900, color: "#1668E8", marginBottom: pendingOrder.fee ? "4px" : "10px" }}>
                    Rp {Math.round(pendingOrder.amount).toLocaleString("id-ID", { maximumFractionDigits: 0 })}
                  </div>
                  {pendingOrder.fee && pendingOrder.fee > 0 ? (
                    <div style={{ fontSize: "11.5px", fontWeight: 600, color: "#64748B", marginBottom: "10px" }}>
                      Termasuk biaya layanan QRIS Rp {Math.round(pendingOrder.fee).toLocaleString("id-ID", { maximumFractionDigits: 0 })}
                    </div>
                  ) : null}

                  <div
                    style={{
                      background: "#FEF3C7",
                      border: "1.5px solid #D97706",
                      borderRadius: "10px",
                      padding: "8px 12px",
                      fontSize: "12.5px",
                      fontWeight: 700,
                      color: "#92400E",
                    }}
                  >
                    Menunggu pembayaran QRIS... Status dicek otomatis
                  </div>

                  {unpaidWarning && (
                    <div
                      style={{
                        marginTop: "10px",
                        background: "#FEE2E2",
                        border: "1.5px solid #EF4444",
                        borderRadius: "10px",
                        padding: "8px 10px",
                        fontSize: "12px",
                        fontWeight: 600,
                        color: "#991B1B",
                      }}
                    >
                      {unpaidWarning}
                    </div>
                  )}
                </div>

                {pendingOrder.paymentLinkUrl && (
                  <a
                    href={pendingOrder.paymentLinkUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      width: "100%",
                      height: "46px",
                      borderRadius: "12px",
                      background: "#1668E8",
                      color: "#FFFFFF",
                      border: "2px solid #1C2430",
                      boxShadow: "3px 3px 0px #1C2430",
                      fontWeight: 800,
                      fontSize: "13.5px",
                      textDecoration: "none",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "8px",
                    }}
                  >
                    <span>Buka Halaman Pembayaran SumoPod</span>
                    <ExternalLink style={{ width: "15px", height: "15px" }} />
                  </a>
                )}

                <button
                  type="button"
                  disabled={verifyingPayment}
                  onClick={() => checkOrderStatus(pendingOrder.orderId, false)}
                  style={{
                    width: "100%",
                    height: "46px",
                    borderRadius: "12px",
                    background: "#C3F53C",
                    color: "#1C2430",
                    border: "2px solid #1C2430",
                    boxShadow: "3px 3px 0px #1C2430",
                    fontWeight: 800,
                    fontSize: "13.5px",
                    cursor: verifyingPayment ? "not-allowed" : "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "8px",
                  }}
                >
                  <RefreshCw style={{ width: "15px", height: "15px" }} />
                  {verifyingPayment ? "Memverifikasi ke SumoPod..." : "Saya Sudah Bayar · Cek Status"}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setPendingOrder(null);
                    setUnpaidWarning(null);
                  }}
                  style={{
                    background: "none",
                    border: "none",
                    color: "#555F6D",
                    fontSize: "12.5px",
                    fontWeight: 700,
                    cursor: "pointer",
                    textDecoration: "underline",
                  }}
                >
                  Ubah Data Pemesan / Kupon
                </button>
              </div>
            ) : (
              /* CASE D: NO orderId YET -> STAGE 1 CUSTOMER DETAILS FORM */
              <form onSubmit={handleCreateOrder} style={{ display: "grid", gap: "14px" }}>
                <div>
                  <label style={{ display: "block", fontSize: "13px", fontWeight: 700, marginBottom: "5px" }}>
                    Nama Lengkap
                  </label>
                  <div style={{ position: "relative" }}>
                    <User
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
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Nama Lengkap Anda"
                      style={{
                        width: "100%",
                        height: "46px",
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
                  <label style={{ display: "block", fontSize: "13px", fontWeight: 700, marginBottom: "5px" }}>
                    Alamat Email Aktif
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
                      type="email"
                      required
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="nama@emailkamu.com"
                      style={{
                        width: "100%",
                        height: "46px",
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
                  <label style={{ display: "block", fontSize: "13px", fontWeight: 700, marginBottom: "5px" }}>
                    No. WhatsApp
                  </label>
                  <div style={{ position: "relative" }}>
                    <Phone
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
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="0812-3456-7890"
                      style={{
                        width: "100%",
                        height: "46px",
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

                <TurnstileWidget
                  onVerify={setTurnstileToken}
                  resetSignal={turnstileReset}
                />

                <motion.button
                  type="submit"
                  disabled={creatingOrder || pricingLoading || !pricing}
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.98, x: 2, y: 2 }}
                  style={{
                    width: "100%",
                    height: "50px",
                    borderRadius: "14px",
                    background: "#1668E8",
                    color: "#FFFFFF",
                    border: "2.5px solid #1C2430",
                    boxShadow: "4px 4px 0px #1C2430",
                    fontWeight: 800,
                    fontSize: "14.5px",
                    cursor: creatingOrder || pricingLoading || !pricing ? "not-allowed" : "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "10px",
                    marginTop: "6px",
                    opacity: pricingLoading || !pricing ? 0.7 : 1,
                  }}
                >
                  {creatingOrder
                    ? "Menyiapkan QRIS SumoPod..."
                    : "Buat Pesanan & Bayar QRIS SumoPod"}
                  <ArrowRight style={{ width: "18px", height: "18px" }} />
                </motion.button>
              </form>
            )}
          </div>

          {/* FOOTER SWITCH TO LOGIN */}
          <div
            style={{
              marginTop: "24px",
              paddingTop: "16px",
              borderTop: "2px dashed rgba(28,36,48,0.2)",
              textAlign: "center",
              fontSize: "13.5px",
            }}
          >
            <span>Sudah memiliki akun terdaftar? </span>
            <Link href="/login" style={{ fontWeight: 800, color: "#1668E8", textDecoration: "underline" }}>
              Masuk di sini
            </Link>
          </div>
        </motion.div>

        {/* RIGHT COLUMN: LIVE CMS PRICING & ORDER SUMMARY */}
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
            {/* BADGE SUMOPOD QRIS */}
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "20px", gap: "8px", flexWrap: "wrap" }}>
              <span
                style={{
                  background: "#C3F53C",
                  color: "#1C2430",
                  padding: "4px 12px",
                  borderRadius: "8px",
                  fontWeight: 800,
                  fontSize: "11px",
                  letterSpacing: "0.04em",
                }}
              >
                {pricingLoading ? "MEMUAT..." : pricing?.discountBadge || "AKSES LIFETIME"}
              </span>
              <span style={{ fontSize: "12px", color: "#94A3B8", display: "flex", alignItems: "center", gap: "6px" }}>
                <Zap style={{ width: "13px", height: "13px", color: "#C3F53C" }} />
                SumoPod QRIS Realtime
              </span>
            </div>

            <h2 style={{ fontSize: "28px", fontWeight: 800, letterSpacing: "-0.03em", marginBottom: "8px" }}>
              {pricingLoading ? "Memuat Paket..." : pricing?.title || "DentsWeb Motion Class"}
            </h2>

            {pricingError ? (
              <div style={{ fontSize: "13px", color: "#FCA5A5", marginBottom: "18px" }}>
                {pricingError}
              </div>
            ) : (
              <div style={{ display: "flex", alignItems: "baseline", gap: "10px", marginBottom: "14px", flexWrap: "wrap" }}>
                {pricing && pricing.originalPrice > (displayFinalPrice ?? pricing.salePrice) && (
                  <span style={{ fontSize: "15px", color: "#94A3B8", textDecoration: "line-through" }}>
                    Rp {pricing.originalPrice.toLocaleString("id-ID")}
                  </span>
                )}
                <span style={{ fontSize: "36px", fontWeight: 900, color: "#FFFFFF" }}>
                  {displayFinalPrice !== undefined
                    ? `Rp ${displayFinalPrice.toLocaleString("id-ID")}`
                    : "Memuat harga..."}
                </span>
              </div>
            )}

            <p style={{ fontSize: "13px", color: "#94A3B8", marginBottom: "24px" }}>
              {pricing?.guaranteeText || "Sekali bayar · Akses selamanya · Update materi gratis."}
            </p>

            {/* ORDER BOX */}
            <div
              style={{
                background: "rgba(255,255,255,0.06)",
                border: "1px solid rgba(255,255,255,0.12)",
                borderRadius: "16px",
                padding: "18px",
                marginBottom: "20px",
              }}
            >
              <div style={{ fontSize: "13px", fontWeight: 700, color: "#94A3B8", marginBottom: "10px" }}>
                Pesananmu:
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontWeight: 800, fontSize: "14.5px", gap: "10px" }}>
                <span>{pricing?.title || "Paket Akses Kelas"}</span>
                <span>
                  {pricing ? `Rp ${pricing.salePrice.toLocaleString("id-ID")}` : "—"}
                </span>
              </div>

              {discountInfo?.valid && (
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", color: "#C3F53C", fontWeight: 800, fontSize: "13px", marginTop: "12px", paddingTop: "10px", borderTop: "1px dashed rgba(255,255,255,0.15)" }}>
                  <span>Diskon Kupon ({discountInfo.discountPercent}%)</span>
                  <span>- Rp {(discountInfo.discountAmount || 0).toLocaleString("id-ID")}</span>
                </div>
              )}

              {(verifiedOrder || pendingOrder) && displayFinalPrice !== undefined && (
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", color: "#C3F53C", fontWeight: 800, fontSize: "13.5px", marginTop: "12px", paddingTop: "10px", borderTop: "1px dashed rgba(255,255,255,0.15)" }}>
                  <span>{verifiedOrder ? "Total Dibayar" : "Total Tagihan QRIS"}</span>
                  <span>Rp {displayFinalPrice.toLocaleString("id-ID")}</span>
                </div>
              )}
            </div>

            {/* KUPON DISKON INPUT (ACTIVE BEFORE ORDER CREATION) */}
            {!couponLocked && (
              <div style={{ marginBottom: "22px" }}>
                <label style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#CBD5E1", marginBottom: "6px" }}>
                  Punya Kode Kupon Diskon?
                </label>
                <div style={{ display: "flex", gap: "8px" }}>
                  <div style={{ position: "relative", flex: 1 }}>
                    <Tag style={{ position: "absolute", left: "12px", top: "50%", transform: "translateY(-50%)", width: "16px", height: "16px", color: "#94A3B8" }} />
                    <input
                      type="text"
                      value={couponCode}
                      onChange={(e) => setCouponCode(e.target.value)}
                      placeholder="Masukkan kode kupon"
                      style={{
                        width: "100%",
                        height: "40px",
                        padding: "0 12px 0 38px",
                        borderRadius: "10px",
                        background: "rgba(255,255,255,0.08)",
                        border: "1px solid rgba(255,255,255,0.2)",
                        color: "#FFFFFF",
                        fontSize: "13px",
                        fontWeight: 700,
                        outline: "none",
                        textTransform: "uppercase",
                      }}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleApplyCoupon}
                    disabled={checkingCoupon || !couponCode.trim()}
                    style={{
                      background: "#C3F53C",
                      color: "#1C2430",
                      border: "none",
                      borderRadius: "10px",
                      padding: "0 16px",
                      fontWeight: 800,
                      fontSize: "13px",
                      cursor: checkingCoupon || !couponCode.trim() ? "not-allowed" : "pointer",
                    }}
                  >
                    {checkingCoupon ? "Cek..." : "Terapkan"}
                  </button>
                </div>
                {discountInfo && (
                  <div style={{ fontSize: "12px", marginTop: "6px", color: discountInfo.valid ? "#C3F53C" : "#FCA5A5" }}>
                    {discountInfo.valid
                      ? `Kupon berhasil diterapkan! Hemat ${discountInfo.discountPercent}%.`
                      : discountInfo.reason}
                  </div>
                )}
              </div>
            )}

            {/* CHECKLIST FITUR DARI LIVE CMS */}
            {pricing?.features && pricing.features.length > 0 && (
              <div style={{ display: "grid", gap: "10px", fontSize: "13px", color: "#E2E8F0" }}>
                {pricing.features.map((feat, idx) => (
                  <div key={idx} style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                    <CheckCircle2 style={{ width: "16px", height: "16px", color: "#C3F53C", flexShrink: 0 }} />
                    <span>{feat}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* TRUST BADGE */}
          <div
            style={{
              marginTop: "24px",
              paddingTop: "16px",
              borderTop: "1px solid rgba(255,255,255,0.1)",
              display: "flex",
              alignItems: "center",
              gap: "10px",
              fontSize: "12px",
              color: "#94A3B8",
            }}
          >
            <ShieldCheck style={{ width: "18px", height: "18px", color: "#C3F53C", flexShrink: 0 }} />
            <span>Akses lifetime terenkripsi dengan verifikasi pembayaran QRIS SumoPod</span>
          </div>
        </motion.div>
      </div>
    </div>
  );
}

export default function RegisterPage() {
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
          Memuat Halaman Pendaftaran...
        </div>
      }
    >
      <RegisterPageContent />
    </Suspense>
  );
}
