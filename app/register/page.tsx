"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { motion, AnimatePresence } from "motion/react";
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Lock,
  Mail,
  Phone,
  QrCode,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Tag,
  User,
  Eye,
  EyeOff,
  Zap,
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

function formatRupiah(value: number): string {
  return `Rp ${Math.round(Number(value || 0)).toLocaleString("id-ID", {
    maximumFractionDigits: 0,
  })}`;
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

  // Mobile order summary accordion state
  const [mobileSummaryOpen, setMobileSummaryOpen] = useState(false);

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
            amount: json.amount !== undefined ? Math.round(Number(json.amount)) : undefined,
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
        json.message ||
          "Pendaftaran berhasil! Akun Member Anda telah aktif. Mengalihkan ke Studio LMS..."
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
      ? Math.round(verifiedOrder.amount)
      : pendingOrder?.amount !== undefined
        ? Math.round(pendingOrder.amount)
        : discountInfo?.valid && discountInfo.finalPrice !== undefined
          ? Math.round(discountInfo.finalPrice)
          : pricing?.salePrice !== undefined
            ? Math.round(pricing.salePrice)
            : undefined;

  const isUrlOrderUnpaidMode = Boolean(urlOrderId && !verifiedOrder && !pendingOrder);
  const couponLocked = Boolean(verifiedOrder || pendingOrder || urlOrderId);
  const packageTitle = pricingLoading
    ? "Memuat Paket..."
    : pricing?.title || "DentsWeb Motion All-Access";
  const packageBadge = pricingLoading ? "MEMUAT..." : pricing?.discountBadge || "HEMAT 75%";

  return (
    <div
      className="min-h-[100dvh] w-full overflow-x-hidden bg-[#FAF8F5] px-4 py-6 text-[#1C2430] sm:px-6 sm:py-10"
      style={{
        fontFamily: "var(--f-body, system-ui, sans-serif)",
        backgroundImage:
          "radial-gradient(circle at 12% 8%, rgba(235, 230, 220, 0.85) 0%, transparent 45%), radial-gradient(circle at 92% 90%, rgba(195, 245, 60, 0.14) 0%, transparent 42%)",
      }}
    >
      <div className="mx-auto w-full max-w-[1060px] space-y-5 lg:space-y-6">
        {/* MOBILE / TABLET COMPACT ORDER SUMMARY & COUPON ACCORDION (< 1024px) */}
        <div className="lg:hidden">
          <div className="overflow-hidden rounded-[22px] border-[2.5px] border-[#1C2430] bg-[#131B26] text-white shadow-[5px_5px_0px_#1C2430]">
            <div className="flex flex-wrap items-center justify-between gap-3 p-4">
              <div className="min-w-0 flex-1">
                <div className="mb-1 flex flex-wrap items-center gap-2">
                  <span className="rounded-md bg-[#C3F53C] px-2 py-0.5 text-[10.5px] font-extrabold tracking-wide text-[#1C2430]">
                    {packageBadge}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#94A3B8]">
                    <Zap className="h-3 w-3 text-[#C3F53C]" />
                    SumoPod QRIS
                  </span>
                </div>
                <div
                  className="truncate text-sm font-extrabold text-white sm:text-base"
                  style={{ fontFamily: "var(--f-display, system-ui, sans-serif)" }}
                >
                  {packageTitle}
                </div>
                <div className="mt-1 flex flex-wrap items-baseline gap-2">
                  {pricing &&
                    displayFinalPrice !== undefined &&
                    pricing.originalPrice > displayFinalPrice && (
                      <span className="text-xs text-[#94A3B8] line-through">
                        {formatRupiah(pricing.originalPrice)}
                      </span>
                    )}
                  <span className="text-xl font-black text-[#C3F53C]">
                    {displayFinalPrice !== undefined
                      ? formatRupiah(displayFinalPrice)
                      : "Memuat..."}
                  </span>
                </div>
              </div>

              <button
                type="button"
                aria-expanded={mobileSummaryOpen}
                onClick={() => setMobileSummaryOpen((prev) => !prev)}
                className="inline-flex min-h-[42px] shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border-[1.5px] border-white/25 bg-white/10 px-3.5 py-2 text-xs font-extrabold text-white transition-colors hover:bg-white/15"
              >
                <span>Kupon / Detail Paket</span>
                {mobileSummaryOpen ? (
                  <ChevronUp className="h-4 w-4 text-[#C3F53C]" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-[#C3F53C]" />
                )}
              </button>
            </div>

            <AnimatePresence initial={false}>
              {mobileSummaryOpen && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.22 }}
                  className="overflow-hidden border-t border-white/15"
                >
                  <div className="space-y-4 p-4">
                    {pricingError && (
                      <div className="text-xs font-semibold text-[#FCA5A5]">{pricingError}</div>
                    )}

                    {/* MOBILE COUPON INPUT */}
                    {!couponLocked && (
                      <div>
                        <label
                          htmlFor="mobileCouponCode"
                          className="mb-1.5 block text-xs font-bold text-[#CBD5E1]"
                        >
                          Punya Kode Kupon Diskon?
                        </label>
                        <div className="flex gap-2">
                          <div className="relative min-w-0 flex-1">
                            <Tag className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" />
                            <input
                              id="mobileCouponCode"
                              type="text"
                              value={couponCode}
                              onChange={(e) => setCouponCode(e.target.value)}
                              placeholder="KODE KUPON"
                              className="min-h-[44px] w-full rounded-xl border border-white/20 bg-white/10 pl-9 pr-3 text-base font-bold uppercase text-white outline-none placeholder:text-[#94A3B8] focus:border-[#C3F53C] sm:text-sm"
                            />
                          </div>
                          <button
                            type="button"
                            onClick={handleApplyCoupon}
                            disabled={checkingCoupon || !couponCode.trim()}
                            className="min-h-[44px] shrink-0 cursor-pointer rounded-xl bg-[#C3F53C] px-4 text-xs font-extrabold text-[#1C2430] disabled:cursor-not-allowed disabled:opacity-60"
                          >
                            {checkingCoupon ? "Cek..." : "Terapkan"}
                          </button>
                        </div>
                        {discountInfo && (
                          <div
                            className={`mt-1.5 text-xs font-semibold ${
                              discountInfo.valid ? "text-[#C3F53C]" : "text-[#FCA5A5]"
                            }`}
                          >
                            {discountInfo.valid
                              ? `Kupon berhasil diterapkan! Hemat ${discountInfo.discountPercent}%.`
                              : discountInfo.reason}
                          </div>
                        )}
                      </div>
                    )}

                    {/* ORDER BREAKDOWN */}
                    <div className="rounded-xl border border-white/15 bg-white/[0.06] p-3.5 text-xs">
                      <div className="flex items-center justify-between gap-2 font-bold text-white">
                        <span className="truncate">{packageTitle}</span>
                        <span className="shrink-0">
                          {pricing ? formatRupiah(pricing.salePrice) : "—"}
                        </span>
                      </div>
                      {discountInfo?.valid && (
                        <div className="mt-2 flex items-center justify-between gap-2 border-t border-dashed border-white/15 pt-2 font-bold text-[#C3F53C]">
                          <span>Diskon ({discountInfo.discountPercent}%)</span>
                          <span>- {formatRupiah(discountInfo.discountAmount || 0)}</span>
                        </div>
                      )}
                      {displayFinalPrice !== undefined && (
                        <div className="mt-2 flex items-center justify-between gap-2 border-t border-dashed border-white/15 pt-2 text-sm font-extrabold text-[#C3F53C]">
                          <span>{verifiedOrder ? "Total Dibayar" : "Total Tagihan"}</span>
                          <span>{formatRupiah(displayFinalPrice)}</span>
                        </div>
                      )}
                    </div>

                    {/* BENEFITS CHECKLIST */}
                    {pricing?.features && pricing.features.length > 0 && (
                      <div className="grid gap-2 text-xs text-[#E2E8F0]">
                        {pricing.features.map((feat, idx) => (
                          <div key={idx} className="flex items-start gap-2">
                            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#C3F53C]" />
                            <span>{feat}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* MAIN RESPONSIVE 12-COL GRID */}
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12 lg:gap-8">
          {/* LEFT COLUMN (7/12): 2-STAGE CHECKOUT & REGISTRATION CARD */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: "easeOut" }}
            className="min-w-0 rounded-[26px] border-[2.5px] border-[#1C2430] bg-[#EBE6DC] p-5 shadow-[6px_6px_0px_#1C2430] sm:p-7 lg:col-span-7"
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

              <span
                className={`inline-flex items-center gap-1.5 rounded-full border-[1.5px] border-[#1C2430] px-3 py-1 text-xs font-extrabold text-[#1C2430] ${
                  verifiedOrder ? "bg-[#DCFCE7]" : "bg-[#C3F53C]"
                }`}
              >
                <Sparkles className="h-3.5 w-3.5 shrink-0" />
                <span>
                  {verifiedOrder ? "Tahap 2/2 · Buat Sandi" : "Tahap 1/2 · Pembayaran QRIS"}
                </span>
              </span>
            </div>

            {/* 2-STEP PROGRESS PILLS */}
            <div className="mb-5 grid grid-cols-1 gap-2 sm:grid-cols-2">
              <div
                className={`flex items-center gap-2 rounded-xl border-[1.5px] border-[#1C2430] px-3 py-2.5 text-xs font-extrabold ${
                  verifiedOrder ? "bg-[#DCFCE7] text-[#166534]" : "bg-[#FAF8F5] text-[#1C2430]"
                }`}
              >
                {verifiedOrder ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                ) : (
                  <QrCode className="h-4 w-4 shrink-0" />
                )}
                <span>1. Bayar QRIS SumoPod</span>
              </div>

              <div
                className={`flex items-center gap-2 rounded-xl border-[1.5px] border-[#1C2430] px-3 py-2.5 text-xs font-extrabold text-[#1C2430] ${
                  verifiedOrder ? "bg-[#C3F53C] opacity-100" : "bg-[#FAF8F5]/50 opacity-65"
                }`}
              >
                <Lock className="h-4 w-4 shrink-0" />
                <span>2. Atur Kata Sandi</span>
              </div>
            </div>

            {/* HEADING */}
            <h1
              className="mb-1.5 text-2xl font-extrabold tracking-tight text-[#1C2430]"
              style={{ fontFamily: "var(--f-display, system-ui, sans-serif)" }}
            >
              {verifiedOrder
                ? "Buat Kata Sandi Akun Studio"
                : pendingOrder
                  ? "Selesaikan Pembayaran QRIS"
                  : urlStep === "set_password" && urlOrderId
                    ? "Verifikasi Pembayaran Pesanan"
                    : "Daftar & Bayar Akses Member"}
            </h1>
            <p className="mb-5 text-[13.5px] leading-relaxed text-[#555F6D]">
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
                  key="reg-error"
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="mb-4 flex items-start gap-2.5 rounded-[14px] border-2 border-[#EF4444] bg-[#FEE2E2] px-3.5 py-3 text-[13px] font-semibold leading-snug text-[#991B1B]"
                >
                  <Lock className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </motion.div>
              )}

              {successMsg && (
                <motion.div
                  key="reg-success"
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

            {/* CASE A: VERIFIED ORDER -> STAGE 2 PASSWORD CREATION FORM */}
            {verifiedOrder ? (
              <div>
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-[14px] border-2 border-[#16A34A] bg-[#DCFCE7] px-3.5 py-3">
                  <div className="flex items-center gap-2 text-[13px] font-extrabold text-[#166534]">
                    <CheckCircle2 className="h-[18px] w-[18px] shrink-0" />
                    <span>Pembayaran QRIS Terverifikasi</span>
                  </div>
                  <span
                    className="break-all text-xs font-bold text-[#166534]"
                    style={{ fontFamily: "var(--f-mono, monospace)" }}
                  >
                    {verifiedOrder.orderId}
                  </span>
                </div>

                <form onSubmit={handleRegisterSubmit} className="grid gap-3.5">
                  <div>
                    <label
                      htmlFor="stage2Name"
                      className="mb-1.5 block text-[13px] font-bold text-[#1C2430]"
                    >
                      Nama Lengkap
                    </label>
                    <div className="relative">
                      <User className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-[#5E6E88]" />
                      <input
                        id="stage2Name"
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Nama Lengkap Anda"
                        className="min-h-[46px] w-full rounded-xl border-2 border-[#1C2430] bg-white pl-11 pr-4 text-base text-[#1C2430] shadow-[inset_2px_2px_0px_rgba(0,0,0,0.06)] outline-none focus:border-[#1668E8]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="stage2Email"
                        className="mb-1.5 block text-[13px] font-bold text-[#1C2430]"
                      >
                        Email Terverifikasi (Terkunci)
                      </label>
                      <div className="relative">
                        <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-[17px] w-[17px] -translate-y-1/2 text-[#166534]" />
                        <input
                          id="stage2Email"
                          type="email"
                          required
                          readOnly={Boolean(verifiedOrder.email)}
                          value={verifiedOrder.email || email}
                          onChange={(e) => {
                            if (!verifiedOrder.email) setEmail(e.target.value);
                          }}
                          className={`min-h-[46px] w-full rounded-xl border-2 border-[#16A34A] pl-10 pr-3.5 text-base font-bold text-[#166534] outline-none ${
                            verifiedOrder.email
                              ? "cursor-not-allowed bg-[#F0FDF4]"
                              : "bg-white"
                          }`}
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="stage2Phone"
                        className="mb-1.5 block text-[13px] font-bold text-[#1C2430]"
                      >
                        No. WhatsApp
                      </label>
                      <div className="relative">
                        <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-[17px] w-[17px] -translate-y-1/2 text-[#5E6E88]" />
                        <input
                          id="stage2Phone"
                          type="tel"
                          required
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="0812-3456-7890"
                          className="min-h-[46px] w-full rounded-xl border-2 border-[#1C2430] bg-white pl-10 pr-3.5 text-base text-[#1C2430] shadow-[inset_2px_2px_0px_rgba(0,0,0,0.06)] outline-none focus:border-[#1668E8]"
                        />
                      </div>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="newPassword"
                      className="mb-1.5 block text-[13px] font-bold text-[#1C2430]"
                    >
                      Kata Sandi Baru
                    </label>
                    <div className="relative">
                      <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-[#5E6E88]" />
                      <input
                        id="newPassword"
                        type={showPassword ? "text" : "password"}
                        required
                        autoComplete="new-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Buat kata sandi kuat..."
                        className="min-h-[46px] w-full rounded-xl border-2 border-[#1C2430] bg-white pl-11 pr-11 text-base text-[#1C2430] shadow-[inset_2px_2px_0px_rgba(0,0,0,0.06)] outline-none focus:border-[#1668E8]"
                      />
                      <button
                        type="button"
                        aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 grid h-8 w-8 -translate-y-1/2 cursor-pointer place-items-center text-[#5E6E88]"
                      >
                        {showPassword ? (
                          <EyeOff className="h-[18px] w-[18px]" />
                        ) : (
                          <Eye className="h-[18px] w-[18px]" />
                        )}
                      </button>
                    </div>
                  </div>

                  {/* PASSWORD COMBINATION CHECKER */}
                  <div className="rounded-[14px] border-[1.5px] border-[#1C2430] bg-[#FAF8F5] p-3.5">
                    <div className="mb-2 text-xs font-extrabold text-[#1C2430]">
                      Harus berisi kombinasi dari:
                    </div>
                    <div className="grid grid-cols-1 gap-2 text-xs sm:grid-cols-2">
                      {[
                        { met: criteria.minLength, label: "Minimal 8 karakter" },
                        { met: criteria.hasUpper, label: "Huruf besar" },
                        { met: criteria.hasLower, label: "Huruf kecil" },
                        { met: criteria.hasNumber, label: "Angka" },
                        { met: criteria.hasSymbol, label: "Simbol (~!@#$%^&*)", full: true },
                      ].map((item) => (
                        <div
                          key={item.label}
                          className={`flex items-center gap-2 ${
                            item.full ? "sm:col-span-2" : ""
                          }`}
                        >
                          <span
                            className={`grid h-[17px] w-[17px] shrink-0 place-items-center rounded-full border-[1.5px] transition-colors ${
                              item.met
                                ? "border-[#10B981] bg-[#10B981]"
                                : "border-[#94A3B8] bg-transparent"
                            }`}
                          >
                            {item.met && <Check className="h-2.5 w-2.5 text-white" />}
                          </span>
                          <span
                            className={
                              item.met ? "font-bold text-[#065F46]" : "font-medium text-[#64748B]"
                            }
                          >
                            {item.label}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="confirmNewPassword"
                      className="mb-1.5 block text-[13px] font-bold text-[#1C2430]"
                    >
                      Konfirmasi Kata Sandi Baru
                    </label>
                    <div className="relative">
                      <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-[#5E6E88]" />
                      <input
                        id="confirmNewPassword"
                        type={showConfirmPassword ? "text" : "password"}
                        required
                        autoComplete="new-password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Ulangi kata sandi baru..."
                        className="min-h-[46px] w-full rounded-xl border-2 border-[#1C2430] bg-white pl-11 pr-11 text-base text-[#1C2430] shadow-[inset_2px_2px_0px_rgba(0,0,0,0.06)] outline-none focus:border-[#1668E8]"
                      />
                      <button
                        type="button"
                        aria-label={
                          showConfirmPassword ? "Sembunyikan konfirmasi" : "Tampilkan konfirmasi"
                        }
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        className="absolute right-3 top-1/2 grid h-8 w-8 -translate-y-1/2 cursor-pointer place-items-center text-[#5E6E88]"
                      >
                        {showConfirmPassword ? (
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
                    disabled={submittingRegister || !criteria.isValid}
                    whileHover={{ scale: criteria.isValid ? 1.01 : 1 }}
                    whileTap={{ scale: criteria.isValid ? 0.98 : 1, x: 2, y: 2 }}
                    className={`mt-1 flex min-h-[50px] w-full items-center justify-center gap-2.5 rounded-[14px] border-[2.5px] border-[#1C2430] px-4 text-[15px] font-extrabold text-[#1C2430] transition-opacity ${
                      criteria.isValid
                        ? "cursor-pointer bg-[#C3F53C] shadow-[4px_4px_0px_#1C2430]"
                        : "cursor-not-allowed bg-[#DCD6C9] opacity-70 shadow-none"
                    }`}
                  >
                    <span>
                      {submittingRegister
                        ? "Mengaktifkan Akun..."
                        : "Aktifkan Akun & Masuk Studio LMS"}
                    </span>
                    <ArrowRight className="h-[18px] w-[18px]" />
                  </motion.button>
                </form>
              </div>
            ) : isUrlOrderUnpaidMode ? (
              /* CASE B: URL HAD orderId BUT NOT PAID YET */
              <div className="grid gap-3.5">
                <div
                  className={`rounded-2xl border-2 p-4 text-[13.5px] leading-relaxed ${
                    verifyingPayment
                      ? "border-[#3B82F6] bg-[#EFF6FF] text-[#1E40AF]"
                      : "border-[#D97706] bg-[#FEF3C7] text-[#92400E]"
                  }`}
                >
                  <div className="mb-1.5 flex items-center gap-2 font-extrabold">
                    <AlertTriangle className="h-[18px] w-[18px] shrink-0" />
                    <span className="break-all">
                      {verifyingPayment
                        ? `Memeriksa status pembayaran ${urlOrderId}...`
                        : `Pembayaran Pesanan ${urlOrderId} Belum Terverifikasi`}
                    </span>
                  </div>
                  <p className="text-[13px]">
                    {unpaidWarning ||
                      "Sedang melakukan sinkronisasi dengan SumoPod Payment Gateway. Jika Anda sudah membayar QRIS, klik tombol periksa ulang di bawah."}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={verifyingPayment}
                  onClick={() => checkOrderStatus(urlOrderId, false)}
                  className="flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-[14px] border-[2.5px] border-[#1C2430] bg-[#C3F53C] px-4 text-sm font-extrabold text-[#1C2430] shadow-[4px_4px_0px_#1C2430] disabled:cursor-not-allowed disabled:opacity-70"
                >
                  <RefreshCw className={`h-4 w-4 ${verifyingPayment ? "animate-spin" : ""}`} />
                  <span>
                    {verifyingPayment
                      ? "Memeriksa ke SumoPod..."
                      : "Periksa Ulang Status Pembayaran"}
                  </span>
                </button>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <Link
                    href="/#harga"
                    className="flex min-h-[44px] items-center justify-center rounded-xl border-2 border-[#1C2430] bg-[#FAF8F5] px-4 text-[13px] font-extrabold text-[#1C2430]"
                  >
                    Kembali ke /#harga
                  </Link>
                  <Link
                    href="/register"
                    className="flex min-h-[44px] items-center justify-center rounded-xl border-2 border-[#1C2430] bg-[#1C2430] px-4 text-[13px] font-extrabold text-white"
                  >
                    Buat Pesanan Baru
                  </Link>
                </div>
              </div>
            ) : pendingOrder ? (
              /* CASE C: QRIS CREATED DIRECTLY ON /register -> SHOW QR + AUTO-POLLING */
              <div className="grid gap-3.5 text-center">
                <div className="rounded-[18px] border-2 border-[#1C2430] bg-white p-4 shadow-[4px_4px_0px_#1C2430] sm:p-5">
                  {pendingOrder.paymentLinkUrl && (
                    <div className="mb-3 inline-block rounded-xl border-2 border-[#1C2430] bg-white p-2">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(
                          pendingOrder.paymentLinkUrl
                        )}`}
                        alt="QRIS SumoPod"
                        className="block h-[170px] w-[170px]"
                      />
                    </div>
                  )}

                  <div className="mb-1 text-[13px] font-bold text-[#555F6D]">
                    Order ID:{" "}
                    <span
                      className="break-all text-[#1C2430]"
                      style={{ fontFamily: "var(--f-mono, monospace)" }}
                    >
                      {pendingOrder.orderId}
                    </span>
                  </div>

                  <div className="mb-1 text-2xl font-black text-[#1668E8]">
                    {formatRupiah(pendingOrder.amount)}
                  </div>

                  {pendingOrder.fee && pendingOrder.fee > 0 ? (
                    <div className="mb-2.5 text-[11.5px] font-semibold text-[#64748B]">
                      Termasuk biaya layanan QRIS {formatRupiah(pendingOrder.fee)}
                    </div>
                  ) : null}

                  <div className="mt-2 rounded-[10px] border-[1.5px] border-[#D97706] bg-[#FEF3C7] px-3 py-2 text-xs font-bold text-[#92400E]">
                    Menunggu pembayaran QRIS... Status dicek otomatis
                  </div>

                  {unpaidWarning && (
                    <div className="mt-2.5 rounded-[10px] border-[1.5px] border-[#EF4444] bg-[#FEE2E2] px-3 py-2 text-xs font-semibold text-[#991B1B]">
                      {unpaidWarning}
                    </div>
                  )}
                </div>

                {pendingOrder.paymentLinkUrl && (
                  <a
                    href={pendingOrder.paymentLinkUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border-2 border-[#1C2430] bg-[#1668E8] px-4 text-sm font-extrabold text-white shadow-[3px_3px_0px_#1C2430]"
                  >
                    <span>Buka Halaman Pembayaran SumoPod</span>
                    <ExternalLink className="h-4 w-4 shrink-0" />
                  </a>
                )}

                <button
                  type="button"
                  disabled={verifyingPayment}
                  onClick={() => checkOrderStatus(pendingOrder.orderId, false)}
                  className="flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-[#1C2430] bg-[#C3F53C] px-4 text-sm font-extrabold text-[#1C2430] shadow-[3px_3px_0px_#1C2430] disabled:cursor-not-allowed disabled:opacity-70"
                >
                  <RefreshCw className={`h-4 w-4 ${verifyingPayment ? "animate-spin" : ""}`} />
                  <span>
                    {verifyingPayment
                      ? "Memverifikasi ke SumoPod..."
                      : "Saya Sudah Bayar · Cek Status"}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setPendingOrder(null);
                    setUnpaidWarning(null);
                  }}
                  className="min-h-[36px] cursor-pointer text-[12.5px] font-bold text-[#555F6D] underline"
                >
                  Ubah Data Pemesan / Kupon
                </button>
              </div>
            ) : (
              /* CASE D: NO orderId YET -> STAGE 1 CUSTOMER DETAILS FORM */
              <form onSubmit={handleCreateOrder} className="grid gap-3.5">
                <div>
                  <label
                    htmlFor="regName"
                    className="mb-1.5 block text-[13px] font-bold text-[#1C2430]"
                  >
                    Nama Lengkap
                  </label>
                  <div className="relative">
                    <User className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-[#5E6E88]" />
                    <input
                      id="regName"
                      type="text"
                      required
                      autoComplete="name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Nama Lengkap Anda"
                      className="min-h-[46px] w-full rounded-xl border-2 border-[#1C2430] bg-white pl-11 pr-4 text-base text-[#1C2430] shadow-[inset_2px_2px_0px_rgba(0,0,0,0.06)] outline-none placeholder:text-[#8694A8] focus:border-[#1668E8]"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="regEmail"
                    className="mb-1.5 block text-[13px] font-bold text-[#1C2430]"
                  >
                    Alamat Email Aktif
                  </label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-[#5E6E88]" />
                    <input
                      id="regEmail"
                      type="email"
                      required
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="nama@emailkamu.com"
                      className="min-h-[46px] w-full rounded-xl border-2 border-[#1C2430] bg-white pl-11 pr-4 text-base text-[#1C2430] shadow-[inset_2px_2px_0px_rgba(0,0,0,0.06)] outline-none placeholder:text-[#8694A8] focus:border-[#1668E8]"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="regPhone"
                    className="mb-1.5 block text-[13px] font-bold text-[#1C2430]"
                  >
                    No. WhatsApp
                  </label>
                  <div className="relative">
                    <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-[#5E6E88]" />
                    <input
                      id="regPhone"
                      type="tel"
                      required
                      autoComplete="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="0812-3456-7890"
                      className="min-h-[46px] w-full rounded-xl border-2 border-[#1C2430] bg-white pl-11 pr-4 text-base text-[#1C2430] shadow-[inset_2px_2px_0px_rgba(0,0,0,0.06)] outline-none placeholder:text-[#8694A8] focus:border-[#1668E8]"
                    />
                  </div>
                </div>

                <TurnstileWidget onVerify={setTurnstileToken} resetSignal={turnstileReset} />

                <motion.button
                  type="submit"
                  disabled={creatingOrder || pricingLoading || !pricing}
                  whileHover={{ scale: creatingOrder ? 1 : 1.01 }}
                  whileTap={{ scale: creatingOrder ? 1 : 0.98, x: 2, y: 2 }}
                  className={`mt-1 flex min-h-[50px] w-full items-center justify-center gap-2.5 rounded-[14px] border-[2.5px] border-[#1C2430] bg-[#1668E8] px-4 text-[14.5px] font-extrabold text-white shadow-[4px_4px_0px_#1C2430] transition-opacity ${
                    creatingOrder || pricingLoading || !pricing
                      ? "cursor-not-allowed opacity-70"
                      : "cursor-pointer"
                  }`}
                >
                  <span>
                    {creatingOrder
                      ? "Menyiapkan QRIS SumoPod..."
                      : "Buat Pesanan & Bayar QRIS SumoPod"}
                  </span>
                  <ArrowRight className="h-[18px] w-[18px] shrink-0" />
                </motion.button>
              </form>
            )}

            {/* FOOTER SWITCH TO LOGIN */}
            <div className="mt-6 border-t-2 border-dashed border-[#1C2430]/20 pt-4 text-center text-[13.5px]">
              <span className="text-[#33425C]">Sudah memiliki akun terdaftar? </span>
              <Link href="/login" className="font-extrabold text-[#1668E8] underline">
                Masuk di sini
              </Link>
            </div>
          </motion.div>

          {/* RIGHT COLUMN (5/12, DESKTOP ONLY): DARK CHARCOAL ORDER SUMMARY, COUPON & BENEFITS */}
          <motion.aside
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: 0.08, ease: "easeOut" }}
            className="hidden min-w-0 flex-col justify-between rounded-[26px] border-[2.5px] border-[#1C2430] bg-[#131B26] p-7 text-white shadow-[6px_6px_0px_rgba(28,36,48,0.28)] lg:sticky lg:top-8 lg:col-span-5 lg:flex"
          >
            <div>
              {/* BADGE SUMOPOD QRIS */}
              <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
                <span className="rounded-lg bg-[#C3F53C] px-3 py-1 text-[11px] font-extrabold tracking-wider text-[#1C2430]">
                  {packageBadge}
                </span>
                <span className="inline-flex items-center gap-1.5 text-xs text-[#94A3B8]">
                  <Zap className="h-3.5 w-3.5 text-[#C3F53C]" />
                  <span>SumoPod QRIS Realtime</span>
                </span>
              </div>

              <h2
                className="mb-2 text-[26px] font-extrabold leading-tight tracking-tight text-white"
                style={{ fontFamily: "var(--f-display, system-ui, sans-serif)" }}
              >
                {packageTitle}
              </h2>

              {pricingError ? (
                <div className="mb-4 text-[13px] text-[#FCA5A5]">{pricingError}</div>
              ) : (
                <div className="mb-3 flex flex-wrap items-baseline gap-2.5">
                  {pricing &&
                    displayFinalPrice !== undefined &&
                    pricing.originalPrice > displayFinalPrice && (
                      <span className="text-[15px] text-[#94A3B8] line-through">
                        {formatRupiah(pricing.originalPrice)}
                      </span>
                    )}
                  <span className="text-4xl font-black text-white">
                    {displayFinalPrice !== undefined
                      ? formatRupiah(displayFinalPrice)
                      : "Memuat harga..."}
                  </span>
                </div>
              )}

              <p className="mb-6 text-[13px] text-[#94A3B8]">
                {pricing?.guaranteeText || "Sekali bayar · Akses selamanya · Update materi gratis."}
              </p>

              {/* ORDER SUMMARY BOX */}
              <div className="mb-5 rounded-2xl border border-white/15 bg-white/[0.06] p-4">
                <div className="mb-2.5 text-xs font-bold uppercase tracking-wider text-[#94A3B8]">
                  Pesananmu
                </div>
                <div className="flex items-center justify-between gap-3 text-sm font-extrabold">
                  <span>{pricing?.title || "Paket Akses Kelas"}</span>
                  <span className="shrink-0">
                    {pricing ? formatRupiah(pricing.salePrice) : "—"}
                  </span>
                </div>

                {discountInfo?.valid && (
                  <div className="mt-3 flex items-center justify-between gap-2 border-t border-dashed border-white/15 pt-2.5 text-[13px] font-extrabold text-[#C3F53C]">
                    <span>Diskon Kupon ({discountInfo.discountPercent}%)</span>
                    <span>- {formatRupiah(discountInfo.discountAmount || 0)}</span>
                  </div>
                )}

                {(verifiedOrder || pendingOrder) && displayFinalPrice !== undefined && (
                  <div className="mt-3 flex items-center justify-between gap-2 border-t border-dashed border-white/15 pt-2.5 text-[13.5px] font-extrabold text-[#C3F53C]">
                    <span>{verifiedOrder ? "Total Dibayar" : "Total Tagihan QRIS"}</span>
                    <span>{formatRupiah(displayFinalPrice)}</span>
                  </div>
                )}
              </div>

              {/* DESKTOP COUPON INPUT */}
              {!couponLocked && (
                <div className="mb-6">
                  <label
                    htmlFor="desktopCouponCode"
                    className="mb-1.5 block text-xs font-bold text-[#CBD5E1]"
                  >
                    Punya Kode Kupon Diskon?
                  </label>
                  <div className="flex gap-2">
                    <div className="relative min-w-0 flex-1">
                      <Tag className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" />
                      <input
                        id="desktopCouponCode"
                        type="text"
                        value={couponCode}
                        onChange={(e) => setCouponCode(e.target.value)}
                        placeholder="Masukkan kode kupon"
                        className="h-10 w-full rounded-[10px] border border-white/20 bg-white/[0.08] pl-9 pr-3 text-[13px] font-bold uppercase text-white outline-none placeholder:text-[#94A3B8] focus:border-[#C3F53C]"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleApplyCoupon}
                      disabled={checkingCoupon || !couponCode.trim()}
                      className="h-10 shrink-0 cursor-pointer rounded-[10px] bg-[#C3F53C] px-4 text-[13px] font-extrabold text-[#1C2430] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {checkingCoupon ? "Cek..." : "Terapkan"}
                    </button>
                  </div>
                  {discountInfo && (
                    <div
                      className={`mt-1.5 text-xs ${
                        discountInfo.valid ? "text-[#C3F53C]" : "text-[#FCA5A5]"
                      }`}
                    >
                      {discountInfo.valid
                        ? `Kupon berhasil diterapkan! Hemat ${discountInfo.discountPercent}%.`
                        : discountInfo.reason}
                    </div>
                  )}
                </div>
              )}

              {/* CHECKLIST FITUR DARI LIVE CMS */}
              {pricing?.features && pricing.features.length > 0 && (
                <div className="grid gap-2.5 text-[13px] text-[#E2E8F0]">
                  {pricing.features.map((feat, idx) => (
                    <div key={idx} className="flex items-start gap-2.5">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#C3F53C]" />
                      <span>{feat}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* TRUST BADGE */}
            <div className="mt-6 flex items-center gap-2.5 border-t border-white/10 pt-4 text-xs text-[#94A3B8]">
              <ShieldCheck className="h-[18px] w-[18px] shrink-0 text-[#C3F53C]" />
              <span>Akses lifetime terenkripsi dengan verifikasi pembayaran QRIS SumoPod</span>
            </div>
          </motion.aside>
        </div>

        {/* CLEAN LEGAL FOOTER */}
        <footer className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 pt-2 text-center text-xs font-semibold text-[#5E6E88]">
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
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense
      fallback={
        <div className="grid min-h-[100dvh] place-items-center bg-[#FAF8F5] px-4 text-sm font-bold text-[#1C2430]">
          Memuat Halaman Pendaftaran...
        </div>
      }
    >
      <RegisterPageContent />
    </Suspense>
  );
}
