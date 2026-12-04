"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ClipboardList,
  CreditCard,
  Database,
  DollarSign,
  Download,
  Edit3,
  HelpCircle,
  Mail,
  Moon,
  Plus,
  RefreshCw,
  Save,
  Search,
  Server,
  ShieldCheck,
  Sun,
  Tag,
  Trash2,
  X,
} from "lucide-react";
import type { CmsData, FaqItem } from "@/lib/db/schema";
import type { DiscountCoupon, PaymentRecord } from "@/lib/storage";

export interface AdminIntegrationsHealth {
  redisConfigured: boolean;
  redisEndpoint: string;
  smtpConfigured: boolean;
  turnstileConfigured: boolean;
  sumopodConfigured: boolean;
  sumopodWebhookSecured: boolean;
}

export interface AdminAuditLogEntry {
  id: string;
  actorEmail: string;
  action: string;
  target: string;
  detail: string;
  createdAt: string;
}

function escapeCsvCell(value: unknown): string {
  let str = value === null || value === undefined ? "" : String(value);
  str = str.replace(/\r?\n/g, " ");
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  return `"${str.replace(/"/g, '""')}"`;
}

const BANNER_STYLE: React.CSSProperties = {
  background: "var(--surface, #EBE6DC)",
  borderRadius: "24px",
  border: "2.5px solid #1C2430",
  boxShadow: "5px 5px 0px #1C2430",
  padding: "24px 28px",
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  flexWrap: "wrap",
  gap: "16px",
};

const SURFACE_CARD_STYLE: React.CSSProperties = {
  background: "#FFFFFF",
  borderRadius: "20px",
  border: "2.5px solid #1C2430",
  boxShadow: "4px 4px 0px #1C2430",
};

const INPUT_STYLE: React.CSSProperties = {
  width: "100%",
  padding: "10px 12px",
  borderRadius: "10px",
  border: "2px solid #1C2430",
  background: "#FAF8F5",
  fontSize: "13.5px",
  fontWeight: 600,
  color: "#1C2430",
  outline: "none",
};

const LABEL_STYLE: React.CSSProperties = {
  display: "block",
  fontSize: "12px",
  fontWeight: 800,
  color: "#1C2430",
  marginBottom: "6px",
};

const PRIMARY_BTN_STYLE: React.CSSProperties = {
  background: "#C3F53C",
  color: "#1C2430",
  border: "2px solid #1C2430",
  boxShadow: "3px 3px 0px #1C2430",
  padding: "10px 16px",
  borderRadius: "12px",
  fontWeight: 800,
  fontSize: "13px",
  cursor: "pointer",
  display: "inline-flex",
  alignItems: "center",
  gap: "6px",
};

const DARK_BTN_STYLE: React.CSSProperties = {
  background: "#1C2430",
  color: "#FFFFFF",
  border: "2px solid #1C2430",
  boxShadow: "3px 3px 0px #C3F53C",
  padding: "10px 16px",
  borderRadius: "12px",
  fontWeight: 800,
  fontSize: "13px",
  cursor: "pointer",
  display: "inline-flex",
  alignItems: "center",
  gap: "6px",
};

const SECONDARY_BTN_STYLE: React.CSSProperties = {
  background: "#FAF8F5",
  color: "#1C2430",
  border: "1.5px solid #1C2430",
  padding: "7px 12px",
  borderRadius: "9px",
  fontWeight: 700,
  fontSize: "12px",
  cursor: "pointer",
  display: "inline-flex",
  alignItems: "center",
  gap: "5px",
};

const DANGER_BTN_STYLE: React.CSSProperties = {
  background: "#FEE2E2",
  color: "#991B1B",
  border: "1.5px solid #1C2430",
  padding: "7px 12px",
  borderRadius: "9px",
  fontWeight: 700,
  fontSize: "12px",
  cursor: "pointer",
  display: "inline-flex",
  alignItems: "center",
  gap: "5px",
};

const idrFormatter = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 0 });

function formatIdr(amount: number): string {
  return `Rp ${idrFormatter.format(Math.round(Number.isFinite(amount) ? amount : 0))}`;
}

function formatDateTime(value?: string): string {
  if (!value) return "-";
  const parsed = Date.parse(value);
  if (Number.isNaN(parsed)) return value.slice(0, 16);
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(parsed));
}

function extractPayments(payload: unknown): PaymentRecord[] {
  if (!payload || typeof payload !== "object") return [];
  const rec = payload as Record<string, unknown>;
  if (Array.isArray(rec.data)) return rec.data as PaymentRecord[];
  if (Array.isArray(rec.payments)) return rec.payments as PaymentRecord[];
  if (rec.data && typeof rec.data === "object") {
    const nested = (rec.data as Record<string, unknown>).payments;
    if (Array.isArray(nested)) return nested as PaymentRecord[];
  }
  return [];
}

/* ============================================================================
 * 1. ADMIN TRANSACTIONS & COUPONS PANEL
 * ============================================================================ */

type PaymentFilter = "Semua" | "Lunas" | "Pending" | "Gagal/Expired";

export function AdminTransactionsCouponsPanel({
  onNotify,
}: {
  onNotify: (msg: { type: "success" | "error"; text: string }) => void;
}) {
  const [subTab, setSubTab] = useState<"transactions" | "coupons">("transactions");

  // Payments state
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [loadingPayments, setLoadingPayments] = useState(true);
  const [deletingOrderId, setDeletingOrderId] = useState<string | null>(null);
  const [paymentFilter, setPaymentFilter] = useState<PaymentFilter>("Semua");
  const [paymentQuery, setPaymentQuery] = useState("");

  // Coupons state
  const [coupons, setCoupons] = useState<DiscountCoupon[]>([]);
  const [loadingCoupons, setLoadingCoupons] = useState(true);
  const [savingCoupon, setSavingCoupon] = useState(false);
  const [togglingCouponId, setTogglingCouponId] = useState<string | null>(null);
  const [newCoupon, setNewCoupon] = useState({
    code: "",
    discountPercent: 20,
    startDate: new Date().toISOString().slice(0, 10),
    endDate: "2026-12-31",
    maxUsage: "100",
  });

  const notifyRef = useRef(onNotify);
  notifyRef.current = onNotify;

  const fetchPayments = useCallback(async (showToast = false) => {
    setLoadingPayments(true);
    try {
      const res = await fetch("/api/admin/payments", { cache: "no-store" });
      const json = (await res.json().catch(() => null)) as Record<string, unknown> | null;
      if (!res.ok || !json?.ok) {
        const msg =
          typeof json?.message === "string"
            ? json.message
            : "Gagal memuat daftar transaksi QRIS SumoPod.";
        throw new Error(msg);
      }
      const list = extractPayments(json);
      setPayments(list);
      if (showToast) {
        notifyRef.current({ type: "success", text: `Berhasil memuat ulang ${list.length} transaksi QRIS.` });
      }
    } catch (err: unknown) {
      notifyRef.current({
        type: "error",
        text: err instanceof Error ? err.message : "Gagal memuat transaksi QRIS SumoPod.",
      });
    } finally {
      setLoadingPayments(false);
    }
  }, []);

  const fetchCoupons = useCallback(async () => {
    setLoadingCoupons(true);
    try {
      const res = await fetch("/api/discounts", { cache: "no-store" });
      const json = (await res.json().catch(() => null)) as { ok?: boolean; data?: DiscountCoupon[]; message?: string } | null;
      if (!res.ok || !json?.ok) {
        throw new Error(json?.message || "Gagal memuat kupon diskon.");
      }
      setCoupons(Array.isArray(json.data) ? json.data : []);
    } catch (err: unknown) {
      notifyRef.current({
        type: "error",
        text: err instanceof Error ? err.message : "Gagal memuat kupon diskon.",
      });
    } finally {
      setLoadingCoupons(false);
    }
  }, []);

  useEffect(() => {
    void Promise.all([fetchPayments(false), fetchCoupons()]);
  }, [fetchPayments, fetchCoupons]);

  const paymentStats = useMemo(() => {
    let completed = 0;
    let pending = 0;
    let netRevenue = 0;

    for (const p of payments) {
      if (p.status === "completed") {
        completed += 1;
        netRevenue += typeof p.netAmount === "number" ? p.netAmount : p.amount - (p.fee ?? 0);
      } else if (p.status === "pending") {
        pending += 1;
      }
    }

    return {
      total: payments.length,
      completed,
      pending,
      netRevenue,
    };
  }, [payments]);

  const filteredPayments = useMemo(() => {
    const q = paymentQuery.trim().toLowerCase();
    return payments.filter((p) => {
      if (paymentFilter === "Lunas" && p.status !== "completed") return false;
      if (paymentFilter === "Pending" && p.status !== "pending") return false;
      if (paymentFilter === "Gagal/Expired" && p.status !== "failed" && p.status !== "expired") return false;

      if (!q) return true;
      return (
        p.orderId.toLowerCase().includes(q) ||
        (p.paymentId ?? "").toLowerCase().includes(q) ||
        p.email.toLowerCase().includes(q) ||
        p.customerName.toLowerCase().includes(q) ||
        (p.couponCode ?? "").toLowerCase().includes(q)
      );
    });
  }, [payments, paymentFilter, paymentQuery]);

  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCoupon.code.trim()) {
      notifyRef.current({ type: "error", text: "Kode kupon wajib diisi." });
      return;
    }

    setSavingCoupon(true);
    try {
      const res = await fetch("/api/discounts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: newCoupon.code.trim().toUpperCase(),
          discountPercent: Number(newCoupon.discountPercent),
          startDate: newCoupon.startDate,
          endDate: newCoupon.endDate,
          maxUsage: newCoupon.maxUsage ? Number(newCoupon.maxUsage) : undefined,
        }),
      });
      const json = (await res.json().catch(() => null)) as { ok?: boolean; data?: DiscountCoupon; message?: string } | null;
      if (!res.ok || !json?.ok || !json.data) {
        throw new Error(json?.message || "Gagal membuat kupon diskon.");
      }
      const created = json.data;
      setCoupons((prev) => [created, ...prev.filter((c) => c.id !== created.id)]);
      setNewCoupon({
        code: "",
        discountPercent: 20,
        startDate: new Date().toISOString().slice(0, 10),
        endDate: "2026-12-31",
        maxUsage: "100",
      });
      notifyRef.current({
        type: "success",
        text: json.message || `Kupon ${created.code} (${created.discountPercent}%) berhasil disimpan.`,
      });
    } catch (err: unknown) {
      notifyRef.current({
        type: "error",
        text: err instanceof Error ? err.message : "Gagal membuat kupon diskon.",
      });
    } finally {
      setSavingCoupon(false);
    }
  };

  const handleToggleCoupon = async (coupon: DiscountCoupon) => {
    setTogglingCouponId(coupon.id);
    const payload = {
      id: coupon.id,
      code: coupon.code,
      discountPercent: coupon.discountPercent,
      startDate: coupon.startDate,
      endDate: coupon.endDate,
      active: !coupon.active,
      usageCount: coupon.usageCount,
      maxUsage: coupon.maxUsage,
    };

    try {
      let res = await fetch("/api/discounts", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      // Fallback to POST upsert if backend route only exposes POST
      if (res.status === 405) {
        res = await fetch("/api/discounts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
      }

      const json = (await res.json().catch(() => null)) as { ok?: boolean; data?: DiscountCoupon; message?: string } | null;
      if (!res.ok || !json?.ok) {
        throw new Error(json?.message || "Gagal mengubah status kupon.");
      }

      const updated: DiscountCoupon = json.data ?? { ...coupon, active: !coupon.active };
      setCoupons((prev) => prev.map((c) => (c.id === coupon.id ? updated : c)));
      notifyRef.current({
        type: "success",
        text: `Kupon ${updated.code} kini ${updated.active ? "AKTIF" : "NONAKTIF"}.`,
      });
    } catch (err: unknown) {
      notifyRef.current({
        type: "error",
        text: err instanceof Error ? err.message : "Gagal mengubah status kupon.",
      });
    } finally {
      setTogglingCouponId(null);
    }
  };

  const handleDeletePayment = async (payment: PaymentRecord) => {
    if (
      !window.confirm(
        `Hapus transaksi "${payment.orderId}" (${payment.customerName || payment.email}) dari database?`
      )
    ) {
      return;
    }
    setDeletingOrderId(payment.orderId);
    try {
      const res = await fetch(`/api/admin/payments?orderId=${encodeURIComponent(payment.orderId)}`, {
        method: "DELETE",
      });
      const json = (await res.json().catch(() => null)) as { ok?: boolean; message?: string } | null;
      if (!res.ok || !json?.ok) {
        throw new Error(json?.message || "Gagal menghapus transaksi.");
      }
      setPayments((prev) => prev.filter((item) => item.orderId !== payment.orderId));
      notifyRef.current({
        type: "success",
        text: json.message || `Transaksi ${payment.orderId} berhasil dihapus dari database.`,
      });
    } catch (err: unknown) {
      notifyRef.current({
        type: "error",
        text: err instanceof Error ? err.message : "Gagal menghapus transaksi.",
      });
    } finally {
      setDeletingOrderId(null);
    }
  };

  const handleDeleteCoupon = async (coupon: DiscountCoupon) => {
    if (!window.confirm(`Hapus kupon diskon "${coupon.code}"?`)) return;
    try {
      const res = await fetch(`/api/discounts?id=${encodeURIComponent(coupon.id)}`, { method: "DELETE" });
      const json = (await res.json().catch(() => null)) as { ok?: boolean; message?: string } | null;
      if (!res.ok || !json?.ok) {
        throw new Error(json?.message || "Gagal menghapus kupon diskon.");
      }
      setCoupons((prev) => prev.filter((c) => c.id !== coupon.id));
      notifyRef.current({
        type: "success",
        text: json.message || `Kupon ${coupon.code} berhasil dihapus.`,
      });
    } catch (err: unknown) {
      notifyRef.current({
        type: "error",
        text: err instanceof Error ? err.message : "Gagal menghapus kupon.",
      });
    }
  };

  const handleExportCsv = () => {
    if (filteredPayments.length === 0) {
      notifyRef.current({ type: "error", text: "Tidak ada data transaksi untuk diekspor ke CSV." });
      return;
    }

    const headers = [
      "Order ID",
      "Tanggal",
      "Nama",
      "Email",
      "Gross (Rp)",
      "Fee QRIS (Rp)",
      "Net (Rp)",
      "Kupon",
      "Status",
      "Klaim Akun",
    ];

    const rows = filteredPayments.map((p) => {
      const gross = Math.round(Number.isFinite(p.amount) ? p.amount : 0);
      const fee = Math.round(typeof p.fee === "number" && Number.isFinite(p.fee) ? p.fee : 0);
      const net = Math.round(
        typeof p.netAmount === "number" && Number.isFinite(p.netAmount) ? p.netAmount : gross - fee
      );
      const statusLabel =
        p.status === "completed"
          ? "Lunas"
          : p.status === "pending"
          ? "Pending"
          : p.status === "failed"
          ? "Gagal"
          : "Expired";
      const claimLabel = p.claimedAt || p.claimedByEmail ? `Sudah Diklaim (${p.claimedByEmail || p.email})` : "Belum Diklaim";

      return [
        p.orderId,
        p.paidAt || p.createdAt || "",
        p.customerName || "",
        p.email || "",
        gross,
        fee,
        net,
        p.couponCode || "",
        statusLabel,
        claimLabel,
      ]
        .map(escapeCsvCell)
        .join(",");
    });

    const csvContent = `\uFEFF${headers.map(escapeCsvCell).join(",")}\r\n${rows.join("\r\n")}`;
    const today = new Date().toISOString().slice(0, 10);
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `transaksi-qris-dentsweb-${today}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    notifyRef.current({
      type: "success",
      text: `Berhasil mengekspor ${filteredPayments.length} transaksi ke transaksi-qris-dentsweb-${today}.csv.`,
    });
  };

  return (
    <div style={{ display: "grid", gap: "20px" }}>
      {/* Header Banner + Sub-Tabs */}
      <div style={{ ...BANNER_STYLE, flexDirection: "column", alignItems: "stretch" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "14px" }}>
          <div>
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                background: "#C3F53C",
                color: "#1C2430",
                border: "1.5px solid #1C2430",
                padding: "4px 10px",
                borderRadius: "8px",
                fontSize: "12px",
                fontWeight: 800,
                marginBottom: "8px",
              }}
            >
              <CreditCard style={{ width: "14px", height: "14px" }} />
              SumoPod QRIS &amp; Promosi
            </div>
            <h1 style={{ fontSize: "26px", fontWeight: 800, letterSpacing: "-0.03em", color: "#1C2430", margin: 0 }}>
              Transaksi Pembayaran &amp; Kupon Diskon
            </h1>
            <p style={{ fontSize: "14px", color: "#555F6D", marginTop: "4px", marginBottom: 0 }}>
              Pantau order QRIS SumoPod secara real-time, status klaim akun member, dan kelola kode promo aktif.
            </p>
          </div>

          {subTab === "transactions" && (
            <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
              <button
                type="button"
                onClick={handleExportCsv}
                disabled={loadingPayments || filteredPayments.length === 0}
                style={{
                  ...DARK_BTN_STYLE,
                  opacity: loadingPayments || filteredPayments.length === 0 ? 0.6 : 1,
                }}
              >
                <Download style={{ width: "15px", height: "15px" }} />
                Export CSV
              </button>
              <button
                type="button"
                onClick={() => void fetchPayments(true)}
                disabled={loadingPayments}
                style={PRIMARY_BTN_STYLE}
              >
                <RefreshCw style={{ width: "15px", height: "15px" }} />
                {loadingPayments ? "Memuat..." : "Refresh Transaksi"}
              </button>
            </div>
          )}
        </div>

        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", paddingTop: "6px" }}>
          <button
            type="button"
            onClick={() => setSubTab("transactions")}
            style={{
              padding: "10px 16px",
              borderRadius: "12px",
              border: "2px solid #1C2430",
              background: subTab === "transactions" ? "#1C2430" : "#FFFFFF",
              color: subTab === "transactions" ? "#C3F53C" : "#1C2430",
              boxShadow: subTab === "transactions" ? "3px 3px 0px #C3F53C" : "2px 2px 0px #1C2430",
              fontWeight: 800,
              fontSize: "13.5px",
              cursor: "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: "7px",
            }}
          >
            <CreditCard style={{ width: "15px", height: "15px" }} />
            Transaksi QRIS SumoPod ({payments.length})
          </button>

          <button
            type="button"
            onClick={() => setSubTab("coupons")}
            style={{
              padding: "10px 16px",
              borderRadius: "12px",
              border: "2px solid #1C2430",
              background: subTab === "coupons" ? "#1C2430" : "#FFFFFF",
              color: subTab === "coupons" ? "#C3F53C" : "#1C2430",
              boxShadow: subTab === "coupons" ? "3px 3px 0px #C3F53C" : "2px 2px 0px #1C2430",
              fontWeight: 800,
              fontSize: "13.5px",
              cursor: "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: "7px",
            }}
          >
            <Tag style={{ width: "15px", height: "15px" }} />
            Kupon Diskon ({coupons.length})
          </button>
        </div>
      </div>

      {/* SUB-TAB 1: TRANSAKSI QRIS SUMOPOD */}
      {subTab === "transactions" && (
        <div style={{ display: "grid", gap: "18px" }}>
          {/* 4 Real KPI Cards */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: "14px" }}>
            <div style={{ ...SURFACE_CARD_STYLE, padding: "18px 20px" }}>
              <div style={{ fontSize: "12px", fontWeight: 800, color: "#6B7280", textTransform: "uppercase" }}>
                Total Order
              </div>
              <div style={{ fontSize: "28px", fontWeight: 900, color: "#1C2430", marginTop: "6px" }}>
                {paymentStats.total}
              </div>
              <div style={{ fontSize: "12px", color: "#555F6D", marginTop: "2px" }}>Semua invoice tercatat</div>
            </div>

            <div style={{ ...SURFACE_CARD_STYLE, padding: "18px 20px", background: "#F0FDF4" }}>
              <div style={{ fontSize: "12px", fontWeight: 800, color: "#166534", textTransform: "uppercase" }}>
                Order Lunas
              </div>
              <div style={{ fontSize: "28px", fontWeight: 900, color: "#14532D", marginTop: "6px" }}>
                {paymentStats.completed}
              </div>
              <div style={{ fontSize: "12px", color: "#166534", marginTop: "2px" }}>Pembayaran terverifikasi</div>
            </div>

            <div style={{ ...SURFACE_CARD_STYLE, padding: "18px 20px", background: "#FEFCE8" }}>
              <div style={{ fontSize: "12px", fontWeight: 800, color: "#854D0E", textTransform: "uppercase" }}>
                Pending
              </div>
              <div style={{ fontSize: "28px", fontWeight: 900, color: "#713F12", marginTop: "6px" }}>
                {paymentStats.pending}
              </div>
              <div style={{ fontSize: "12px", color: "#854D0E", marginTop: "2px" }}>Menunggu pembayaran QRIS</div>
            </div>

            <div style={{ ...SURFACE_CARD_STYLE, padding: "18px 20px", background: "#C3F53C" }}>
              <div style={{ fontSize: "12px", fontWeight: 800, color: "#1C2430", textTransform: "uppercase" }}>
                Total Omzet Bersih
              </div>
              <div style={{ fontSize: "26px", fontWeight: 900, color: "#1C2430", marginTop: "6px" }}>
                {formatIdr(paymentStats.netRevenue)}
              </div>
              <div style={{ fontSize: "12px", color: "#1C2430", fontWeight: 700, marginTop: "2px" }}>
                Akumulasi order lunas setelah fee
              </div>
            </div>
          </div>

          {/* Filter Pills & Search */}
          <div
            style={{
              background: "#FFFFFF",
              borderRadius: "18px",
              border: "2px solid #1C2430",
              boxShadow: "3px 3px 0px #1C2430",
              padding: "16px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: "12px",
            }}
          >
            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
              {(["Semua", "Lunas", "Pending", "Gagal/Expired"] as const).map((pill) => {
                const active = paymentFilter === pill;
                return (
                  <button
                    key={pill}
                    type="button"
                    onClick={() => setPaymentFilter(pill)}
                    style={{
                      padding: "6px 13px",
                      borderRadius: "999px",
                      border: "1.5px solid #1C2430",
                      background: active ? "#1C2430" : "#FAF8F5",
                      color: active ? "#C3F53C" : "#1C2430",
                      fontSize: "12px",
                      fontWeight: 800,
                      cursor: "pointer",
                    }}
                  >
                    {pill}
                  </button>
                );
              })}
            </div>

            <div style={{ position: "relative", minWidth: "240px", flex: "1 1 260px", maxWidth: "380px" }}>
              <Search
                style={{
                  position: "absolute",
                  left: "12px",
                  top: "50%",
                  transform: "translateY(-50%)",
                  width: "16px",
                  height: "16px",
                  color: "#6B7280",
                }}
              />
              <input
                type="text"
                value={paymentQuery}
                onChange={(e) => setPaymentQuery(e.target.value)}
                placeholder="Cari Order ID, email, atau nama..."
                style={{ ...INPUT_STYLE, paddingLeft: "38px" }}
              />
            </div>
          </div>

          {/* Transactions Table */}
          <div style={{ ...SURFACE_CARD_STYLE, overflow: "hidden" }}>
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: "13px" }}>
                <thead>
                  <tr style={{ background: "#EBE6DC", borderBottom: "2px solid #1C2430" }}>
                    <th style={{ padding: "12px 16px", fontWeight: 800 }}>Order ID</th>
                    <th style={{ padding: "12px 16px", fontWeight: 800 }}>Customer</th>
                    <th style={{ padding: "12px 16px", fontWeight: 800 }}>Nominal Bayar</th>
                    <th style={{ padding: "12px 16px", fontWeight: 800 }}>Kupon</th>
                    <th style={{ padding: "12px 16px", fontWeight: 800 }}>Status</th>
                    <th style={{ padding: "12px 16px", fontWeight: 800 }}>Status Klaim Akun</th>
                    <th style={{ padding: "12px 16px", fontWeight: 800 }}>Tanggal</th>
                    <th style={{ padding: "12px 16px", fontWeight: 800, textAlign: "right" }}>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {loadingPayments ? (
                    <tr>
                      <td colSpan={8} style={{ padding: "28px", textAlign: "center", color: "#555F6D", fontWeight: 700 }}>
                        Memuat data transaksi QRIS SumoPod...
                      </td>
                    </tr>
                  ) : filteredPayments.length === 0 ? (
                    <tr>
                      <td colSpan={8} style={{ padding: "28px", textAlign: "center", color: "#555F6D", fontWeight: 700 }}>
                        Tidak ada transaksi yang sesuai filter.
                      </td>
                    </tr>
                  ) : (
                    filteredPayments.map((p) => {
                      const statusMeta =
                        p.status === "completed"
                          ? { label: "Lunas", bg: "#DCFCE7", color: "#166534" }
                          : p.status === "pending"
                          ? { label: "Pending", bg: "#FEF3C7", color: "#92400E" }
                          : p.status === "failed"
                          ? { label: "Gagal", bg: "#FEE2E2", color: "#991B1B" }
                          : { label: "Expired", bg: "#E5E7EB", color: "#374151" };

                      const isClaimed = Boolean(p.claimedAt || p.claimedByEmail);

                      return (
                        <tr key={p.orderId} style={{ borderBottom: "1px solid rgba(28,36,48,0.12)" }}>
                          <td style={{ padding: "14px 16px", fontFamily: "var(--f-mono, monospace)", fontWeight: 800, color: "#1C2430" }}>
                            <div>{p.orderId}</div>
                            {p.paymentId && (
                              <div style={{ fontSize: "11px", color: "#6B7280", fontWeight: 600 }}>
                                Ref: {p.paymentId}
                              </div>
                            )}
                          </td>

                          <td style={{ padding: "14px 16px" }}>
                            <div style={{ fontWeight: 800, color: "#1C2430" }}>{p.customerName || "-"}</div>
                            <div style={{ fontSize: "12px", color: "#555F6D", fontFamily: "var(--f-mono, monospace)" }}>
                              {p.email}
                            </div>
                          </td>

                          <td style={{ padding: "14px 16px" }}>
                            <div style={{ fontWeight: 800, color: "#1C2430" }}>{formatIdr(p.amount)}</div>
                            {typeof p.fee === "number" && p.fee > 0 && (
                              <div style={{ fontSize: "11px", color: "#6B7280" }}>
                                Fee QRIS: {formatIdr(p.fee)}
                              </div>
                            )}
                          </td>

                          <td style={{ padding: "14px 16px" }}>
                            {p.couponCode ? (
                              <span
                                style={{
                                  background: "#FFE500",
                                  border: "1.5px solid #1C2430",
                                  padding: "2px 8px",
                                  borderRadius: "6px",
                                  fontSize: "11.5px",
                                  fontWeight: 800,
                                  fontFamily: "var(--f-mono, monospace)",
                                }}
                              >
                                {p.couponCode}
                              </span>
                            ) : (
                              <span style={{ color: "#9CA3AF" }}>-</span>
                            )}
                          </td>

                          <td style={{ padding: "14px 16px" }}>
                            <span
                              style={{
                                background: statusMeta.bg,
                                color: statusMeta.color,
                                border: "1.5px solid #1C2430",
                                padding: "3px 9px",
                                borderRadius: "999px",
                                fontSize: "11.5px",
                                fontWeight: 800,
                              }}
                            >
                              {statusMeta.label}
                            </span>
                          </td>

                          <td style={{ padding: "14px 16px" }}>
                            {isClaimed ? (
                              <div>
                                <span
                                  style={{
                                    display: "inline-flex",
                                    alignItems: "center",
                                    gap: "4px",
                                    background: "#DCFCE7",
                                    color: "#166534",
                                    border: "1px solid #166534",
                                    padding: "2px 8px",
                                    borderRadius: "6px",
                                    fontSize: "11.5px",
                                    fontWeight: 800,
                                  }}
                                >
                                  <CheckCircle2 style={{ width: "12px", height: "12px" }} />
                                  Sudah Diklaim
                                </span>
                                {p.claimedByEmail && (
                                  <div style={{ fontSize: "11px", color: "#555F6D", marginTop: "3px" }}>
                                    {p.claimedByEmail}
                                  </div>
                                )}
                              </div>
                            ) : (
                              <span
                                style={{
                                  display: "inline-block",
                                  background: "#FAF8F5",
                                  color: "#555F6D",
                                  border: "1px solid rgba(28,36,48,0.25)",
                                  padding: "2px 8px",
                                  borderRadius: "6px",
                                  fontSize: "11.5px",
                                  fontWeight: 700,
                                }}
                              >
                                Belum Diklaim
                              </span>
                            )}
                          </td>

                          <td style={{ padding: "14px 16px", fontSize: "12px", color: "#555F6D", whiteSpace: "nowrap" }}>
                            {formatDateTime(p.paidAt || p.createdAt)}
                          </td>

                          <td style={{ padding: "14px 16px", textAlign: "right", whiteSpace: "nowrap" }}>
                            <button
                              type="button"
                              onClick={() => void handleDeletePayment(p)}
                              disabled={deletingOrderId === p.orderId}
                              title={`Hapus transaksi ${p.orderId}`}
                              style={{
                                ...DANGER_BTN_STYLE,
                                opacity: deletingOrderId === p.orderId ? 0.6 : 1,
                              }}
                            >
                              <Trash2 style={{ width: "13px", height: "13px" }} />
                              {deletingOrderId === p.orderId ? "Menghapus..." : "Hapus"}
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 2: KUPON DISKON */}
      {subTab === "coupons" && (
        <div style={{ display: "grid", gap: "20px" }}>
          {/* Create Coupon Form */}
          <div style={{ ...SURFACE_CARD_STYLE, padding: "22px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "16px" }}>
              <Tag style={{ width: "18px", height: "18px", color: "#1C2430" }} />
              <h2 style={{ fontSize: "17px", fontWeight: 800, color: "#1C2430", margin: 0 }}>
                Buat Kupon Diskon Baru
              </h2>
            </div>

            <form
              onSubmit={handleCreateCoupon}
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))",
                gap: "14px",
                alignItems: "end",
              }}
            >
              <div>
                <label style={LABEL_STYLE} htmlFor="coupon-code">Kode Kupon *</label>
                <input
                  id="coupon-code"
                  type="text"
                  required
                  value={newCoupon.code}
                  onChange={(e) =>
                    setNewCoupon({ ...newCoupon, code: e.target.value.toUpperCase().replace(/\s+/g, "") })
                  }
                  placeholder="DENTSWEB50"
                  style={{ ...INPUT_STYLE, textTransform: "uppercase", fontFamily: "var(--f-mono, monospace)" }}
                />
              </div>

              <div>
                <label style={LABEL_STYLE} htmlFor="coupon-percent">Diskon (%) *</label>
                <input
                  id="coupon-percent"
                  type="number"
                  min={1}
                  max={100}
                  required
                  value={newCoupon.discountPercent}
                  onChange={(e) => setNewCoupon({ ...newCoupon, discountPercent: Number(e.target.value) })}
                  style={INPUT_STYLE}
                />
              </div>

              <div>
                <label style={LABEL_STYLE} htmlFor="coupon-start">Tanggal Mulai</label>
                <input
                  id="coupon-start"
                  type="date"
                  value={newCoupon.startDate}
                  onChange={(e) => setNewCoupon({ ...newCoupon, startDate: e.target.value })}
                  style={INPUT_STYLE}
                />
              </div>

              <div>
                <label style={LABEL_STYLE} htmlFor="coupon-end">Tanggal Berakhir</label>
                <input
                  id="coupon-end"
                  type="date"
                  value={newCoupon.endDate}
                  onChange={(e) => setNewCoupon({ ...newCoupon, endDate: e.target.value })}
                  style={INPUT_STYLE}
                />
              </div>

              <div>
                <label style={LABEL_STYLE} htmlFor="coupon-max">Kuota Maksimal</label>
                <input
                  id="coupon-max"
                  type="number"
                  min={1}
                  value={newCoupon.maxUsage}
                  onChange={(e) => setNewCoupon({ ...newCoupon, maxUsage: e.target.value })}
                  placeholder="100"
                  style={INPUT_STYLE}
                />
              </div>

              <div>
                <button
                  type="submit"
                  disabled={savingCoupon}
                  style={{ ...PRIMARY_BTN_STYLE, width: "100%", justifyContent: "center", opacity: savingCoupon ? 0.65 : 1 }}
                >
                  <Plus style={{ width: "16px", height: "16px" }} />
                  {savingCoupon ? "Menyimpan..." : "Simpan Kupon"}
                </button>
              </div>
            </form>
          </div>

          {/* Coupons Table */}
          <div style={{ ...SURFACE_CARD_STYLE, overflow: "hidden" }}>
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: "13px" }}>
                <thead>
                  <tr style={{ background: "#EBE6DC", borderBottom: "2px solid #1C2430" }}>
                    <th style={{ padding: "12px 16px", fontWeight: 800 }}>Kode Kupon</th>
                    <th style={{ padding: "12px 16px", fontWeight: 800 }}>Potongan</th>
                    <th style={{ padding: "12px 16px", fontWeight: 800 }}>Periode Aktif</th>
                    <th style={{ padding: "12px 16px", fontWeight: 800 }}>Pemakaian</th>
                    <th style={{ padding: "12px 16px", fontWeight: 800 }}>Status</th>
                    <th style={{ padding: "12px 16px", fontWeight: 800, textAlign: "right" }}>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {loadingCoupons ? (
                    <tr>
                      <td colSpan={6} style={{ padding: "28px", textAlign: "center", color: "#555F6D", fontWeight: 700 }}>
                        Memuat daftar kupon diskon...
                      </td>
                    </tr>
                  ) : coupons.length === 0 ? (
                    <tr>
                      <td colSpan={6} style={{ padding: "28px", textAlign: "center", color: "#555F6D", fontWeight: 700 }}>
                        Belum ada kupon diskon yang dibuat.
                      </td>
                    </tr>
                  ) : (
                    coupons.map((coupon) => (
                      <tr key={coupon.id} style={{ borderBottom: "1px solid rgba(28,36,48,0.12)" }}>
                        <td style={{ padding: "14px 16px", fontFamily: "var(--f-mono, monospace)", fontWeight: 900, fontSize: "14px", color: "#1C2430" }}>
                          {coupon.code}
                        </td>
                        <td style={{ padding: "14px 16px" }}>
                          <span
                            style={{
                              background: "#C3F53C",
                              border: "1.5px solid #1C2430",
                              padding: "2px 9px",
                              borderRadius: "6px",
                              fontWeight: 800,
                              fontSize: "12px",
                            }}
                          >
                            {coupon.discountPercent}% OFF
                          </span>
                        </td>
                        <td style={{ padding: "14px 16px", fontFamily: "var(--f-mono, monospace)", fontSize: "12px", color: "#555F6D" }}>
                          {coupon.startDate} → {coupon.endDate}
                        </td>
                        <td style={{ padding: "14px 16px", fontWeight: 700, color: "#1C2430" }}>
                          {coupon.usageCount} / {coupon.maxUsage ?? "∞"}
                        </td>
                        <td style={{ padding: "14px 16px" }}>
                          <span
                            style={{
                              background: coupon.active ? "#DCFCE7" : "#F3F4F6",
                              color: coupon.active ? "#166534" : "#4B5563",
                              border: "1.5px solid #1C2430",
                              padding: "3px 9px",
                              borderRadius: "999px",
                              fontSize: "11.5px",
                              fontWeight: 800,
                            }}
                          >
                            {coupon.active ? "AKTIF" : "NONAKTIF"}
                          </span>
                        </td>
                        <td style={{ padding: "14px 16px", textAlign: "right" }}>
                          <div style={{ display: "inline-flex", gap: "8px" }}>
                            <button
                              type="button"
                              disabled={togglingCouponId === coupon.id}
                              onClick={() => void handleToggleCoupon(coupon)}
                              style={{
                                ...SECONDARY_BTN_STYLE,
                                background: coupon.active ? "#FEF3C7" : "#DCFCE7",
                                color: coupon.active ? "#92400E" : "#166534",
                                opacity: togglingCouponId === coupon.id ? 0.6 : 1,
                              }}
                            >
                              {coupon.active ? "Nonaktifkan" : "Aktifkan"}
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleDeleteCoupon(coupon)}
                              style={DANGER_BTN_STYLE}
                            >
                              <Trash2 style={{ width: "13px", height: "13px" }} />
                              Hapus
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ============================================================================
 * 2. ADMIN LANDING CMS PANEL (Pricing + Copy + FAQ CRUD)
 * ============================================================================ */

export function AdminLandingCmsPanel({
  data,
  setData,
  saving,
  onSaveCms,
  onNotify,
}: {
  data: CmsData;
  setData: React.Dispatch<React.SetStateAction<CmsData>>;
  saving: boolean;
  onSaveCms: () => Promise<void>;
  onNotify: (msg: { type: "success" | "error"; text: string }) => void;
}) {
  const [newFaq, setNewFaq] = useState({ question: "", answer: "" });
  const [editingFaqId, setEditingFaqId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState({ question: "", answer: "" });

  const handleAddFaq = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFaq.question.trim() || !newFaq.answer.trim()) {
      onNotify({ type: "error", text: "Pertanyaan dan jawaban FAQ wajib diisi." });
      return;
    }

    const created: FaqItem = {
      id: `faq-${Date.now()}`,
      question: newFaq.question.trim(),
      answer: newFaq.answer.trim(),
      order: data.faqs.length + 1,
    };

    setData((prev) => ({ ...prev, faqs: [...prev.faqs, created] }));
    setNewFaq({ question: "", answer: "" });
    onNotify({
      type: "success",
      text: 'FAQ ditambahkan ke draf. Klik "Simpan Perubahan" untuk menyimpan ke database.',
    });
  };

  const startEditFaq = (faq: FaqItem) => {
    setEditingFaqId(faq.id);
    setEditDraft({ question: faq.question, answer: faq.answer });
  };

  const commitEditFaq = (faqId: string) => {
    if (!editDraft.question.trim() || !editDraft.answer.trim()) {
      onNotify({ type: "error", text: "Pertanyaan dan jawaban FAQ tidak boleh kosong." });
      return;
    }
    setData((prev) => ({
      ...prev,
      faqs: prev.faqs.map((item) =>
        item.id === faqId
          ? { ...item, question: editDraft.question.trim(), answer: editDraft.answer.trim() }
          : item
      ),
    }));
    setEditingFaqId(null);
    onNotify({
      type: "success",
      text: 'FAQ diperbarui di draf. Klik "Simpan Perubahan" untuk menyimpan ke database.',
    });
  };

  const handleDeleteFaq = (faq: FaqItem) => {
    if (!window.confirm(`Hapus FAQ "${faq.question}"?`)) return;
    setData((prev) => ({
      ...prev,
      faqs: prev.faqs.filter((item) => item.id !== faq.id),
    }));
    if (editingFaqId === faq.id) {
      setEditingFaqId(null);
    }
    onNotify({
      type: "success",
      text: 'FAQ dihapus dari draf. Klik "Simpan Perubahan" untuk menyimpan ke database.',
    });
  };

  return (
    <div style={{ display: "grid", gap: "24px" }}>
      {/* TOP SECTION: PAKET & DISKON LANDING PAGE */}
      <section style={{ background: "var(--surface, #EBE6DC)", borderRadius: "24px", border: "2.5px solid #1C2430", boxShadow: "5px 5px 0px #1C2430", padding: "24px 28px", display: "grid", gap: "20px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "14px" }}>
          <div>
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                background: "#C3F53C",
                color: "#1C2430",
                border: "1.5px solid #1C2430",
                padding: "4px 10px",
                borderRadius: "8px",
                fontSize: "12px",
                fontWeight: 800,
                marginBottom: "8px",
              }}
            >
              <DollarSign style={{ width: "14px", height: "14px" }} />
              Landing Page CMS
            </div>
            <h1 style={{ fontSize: "24px", fontWeight: 800, color: "#1C2430", margin: 0 }}>
              Paket &amp; Diskon Landing Page
            </h1>
            <p style={{ fontSize: "13.5px", color: "#555F6D", marginTop: "4px", marginBottom: 0 }}>
              Kelola harga normal, harga promo, badge diskon, serta headline &amp; subheadline utama landing page.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void onSaveCms()}
            disabled={saving}
            style={{ ...DARK_BTN_STYLE, opacity: saving ? 0.65 : 1 }}
          >
            <Save style={{ width: "15px", height: "15px" }} />
            {saving ? "Menyimpan..." : "Simpan Perubahan"}
          </button>
        </div>

        {/* Pricing Inputs — exact adjacent <label> + <input> structure */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "16px" }}>
          <div style={{ background: "#FFFFFF", padding: "16px", borderRadius: "14px", border: "2px solid #1C2430", boxShadow: "3px 3px 0px #1C2430" }}>
            <label style={LABEL_STYLE}>Harga Normal (Rp)</label>
            <input
              type="number"
              value={data.pricing.originalPrice}
              onChange={(e) =>
                setData((prev) => ({
                  ...prev,
                  pricing: { ...prev.pricing, originalPrice: Number(e.target.value) },
                }))
              }
              style={INPUT_STYLE}
            />
          </div>

          <div style={{ background: "#FFFFFF", padding: "16px", borderRadius: "14px", border: "2px solid #1C2430", boxShadow: "3px 3px 0px #1C2430" }}>
            <label style={LABEL_STYLE}>Harga Promo (Rp)</label>
            <input
              type="number"
              value={data.pricing.salePrice}
              onChange={(e) =>
                setData((prev) => ({
                  ...prev,
                  pricing: { ...prev.pricing, salePrice: Number(e.target.value) },
                }))
              }
              style={INPUT_STYLE}
            />
          </div>

          <div style={{ background: "#FFFFFF", padding: "16px", borderRadius: "14px", border: "2px solid #1C2430", boxShadow: "3px 3px 0px #1C2430" }}>
            <label style={LABEL_STYLE}>Badge Diskon</label>
            <input
              type="text"
              value={data.pricing.discountBadge}
              onChange={(e) =>
                setData((prev) => ({
                  ...prev,
                  pricing: { ...prev.pricing, discountBadge: e.target.value },
                }))
              }
              style={INPUT_STYLE}
            />
          </div>
        </div>

        {/* Hero Headline (tagline in SiteSettingsSchema) & Subheadline */}
        <div style={{ display: "grid", gap: "14px", background: "#FFFFFF", padding: "18px", borderRadius: "16px", border: "2px solid #1C2430", boxShadow: "3px 3px 0px #1C2430" }}>
          <div>
            <label style={LABEL_STYLE}>Headline</label>
            <input
              type="text"
              value={data.settings.tagline}
              onChange={(e) =>
                setData((prev) => ({
                  ...prev,
                  settings: { ...prev.settings, tagline: e.target.value },
                }))
              }
              placeholder="Satu kalimat jadi video bergerak dan bersuara"
              style={INPUT_STYLE}
            />
          </div>

          <div>
            <label style={LABEL_STYLE}>Subheadline</label>
            <textarea
              rows={3}
              value={data.settings.subheadline}
              onChange={(e) =>
                setData((prev) => ({
                  ...prev,
                  settings: { ...prev.settings, subheadline: e.target.value },
                }))
              }
              placeholder="Deskripsi singkat di bawah headline utama..."
              style={{ ...INPUT_STYLE, resize: "vertical" }}
            />
          </div>
        </div>
      </section>

      {/* BOTTOM SECTION: FAQ LANDING PAGE CRUD */}
      <section style={{ background: "var(--surface, #EBE6DC)", borderRadius: "24px", border: "2.5px solid #1C2430", boxShadow: "5px 5px 0px #1C2430", padding: "24px 28px", display: "grid", gap: "18px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "14px" }}>
          <div>
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                background: "#FFE500",
                color: "#1C2430",
                border: "1.5px solid #1C2430",
                padding: "4px 10px",
                borderRadius: "8px",
                fontSize: "12px",
                fontWeight: 800,
                marginBottom: "8px",
              }}
            >
              <HelpCircle style={{ width: "14px", height: "14px" }} />
              FAQ Landing Page ({data.faqs.length} Item)
            </div>
            <h2 style={{ fontSize: "21px", fontWeight: 800, color: "#1C2430", margin: 0 }}>
              Pertanyaan Umum (FAQ) Landing Page
            </h2>
            <p style={{ fontSize: "13.5px", color: "#555F6D", marginTop: "4px", marginBottom: 0 }}>
              Tambah, edit langsung, atau hapus pertanyaan FAQ lalu simpan ke database CMS.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void onSaveCms()}
            disabled={saving}
            style={{ ...DARK_BTN_STYLE, opacity: saving ? 0.65 : 1 }}
          >
            <Save style={{ width: "15px", height: "15px" }} />
            {saving ? "Menyimpan..." : "Simpan Perubahan"}
          </button>
        </div>

        {/* Add New FAQ Form */}
        <form
          onSubmit={handleAddFaq}
          style={{
            background: "#FFFFFF",
            borderRadius: "16px",
            border: "2px solid #1C2430",
            boxShadow: "3px 3px 0px #1C2430",
            padding: "18px",
            display: "grid",
            gap: "12px",
          }}
        >
          <div style={{ fontSize: "14px", fontWeight: 800, color: "#1C2430" }}>Tambah FAQ Baru</div>
          <div>
            <label style={LABEL_STYLE} htmlFor="new-faq-q">Pertanyaan *</label>
            <input
              id="new-faq-q"
              type="text"
              required
              value={newFaq.question}
              onChange={(e) => setNewFaq({ ...newFaq, question: e.target.value })}
              placeholder="Contoh: Apakah perlu laptop spek tinggi?"
              style={INPUT_STYLE}
            />
          </div>
          <div>
            <label style={LABEL_STYLE} htmlFor="new-faq-a">Jawaban *</label>
            <textarea
              id="new-faq-a"
              rows={2}
              required
              value={newFaq.answer}
              onChange={(e) => setNewFaq({ ...newFaq, answer: e.target.value })}
              placeholder="Tuliskan jawaban ringkas dan jelas..."
              style={{ ...INPUT_STYLE, resize: "vertical" }}
            />
          </div>
          <div style={{ display: "flex", justifyContent: "flex-end" }}>
            <button type="submit" style={PRIMARY_BTN_STYLE}>
              <Plus style={{ width: "15px", height: "15px" }} />
              Tambah FAQ
            </button>
          </div>
        </form>

        {/* Existing FAQs List */}
        <div style={{ display: "grid", gap: "12px" }}>
          {data.faqs.length === 0 ? (
            <div style={{ background: "#FFFFFF", padding: "24px", borderRadius: "14px", border: "2px solid #1C2430", textAlign: "center", color: "#555F6D", fontWeight: 700 }}>
              Belum ada FAQ terdaftar.
            </div>
          ) : (
            data.faqs.map((faq, idx) => {
              const isEditing = editingFaqId === faq.id;
              return (
                <div
                  key={faq.id}
                  style={{
                    background: "#FFFFFF",
                    padding: "16px 18px",
                    borderRadius: "16px",
                    border: "2px solid #1C2430",
                    boxShadow: "3px 3px 0px #1C2430",
                    display: "grid",
                    gap: "10px",
                  }}
                >
                  {isEditing ? (
                    <div style={{ display: "grid", gap: "10px" }}>
                      <div>
                        <label style={LABEL_STYLE}>Pertanyaan</label>
                        <input
                          type="text"
                          value={editDraft.question}
                          onChange={(e) => setEditDraft({ ...editDraft, question: e.target.value })}
                          style={INPUT_STYLE}
                        />
                      </div>
                      <div>
                        <label style={LABEL_STYLE}>Jawaban</label>
                        <textarea
                          rows={3}
                          value={editDraft.answer}
                          onChange={(e) => setEditDraft({ ...editDraft, answer: e.target.value })}
                          style={{ ...INPUT_STYLE, resize: "vertical" }}
                        />
                      </div>
                      <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px" }}>
                        <button type="button" onClick={() => setEditingFaqId(null)} style={SECONDARY_BTN_STYLE}>
                          <X style={{ width: "13px", height: "13px" }} />
                          Batal
                        </button>
                        <button type="button" onClick={() => commitEditFaq(faq.id)} style={{ ...PRIMARY_BTN_STYLE, padding: "7px 14px" }}>
                          <Check style={{ width: "14px", height: "14px" }} />
                          Terapkan
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: "14px" }}>
                      <div style={{ flex: 1 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "4px" }}>
                          <span
                            style={{
                              background: "#1C2430",
                              color: "#C3F53C",
                              padding: "1px 7px",
                              borderRadius: "5px",
                              fontSize: "11px",
                              fontWeight: 800,
                              fontFamily: "var(--f-mono, monospace)",
                            }}
                          >
                            #{idx + 1}
                          </span>
                          <span style={{ fontWeight: 800, fontSize: "14.5px", color: "#1C2430" }}>{faq.question}</span>
                        </div>
                        <p style={{ fontSize: "13px", color: "#555F6D", lineHeight: 1.5, margin: 0 }}>{faq.answer}</p>
                      </div>

                      <div style={{ display: "flex", gap: "6px", flexShrink: 0 }}>
                        <button type="button" onClick={() => startEditFaq(faq)} style={SECONDARY_BTN_STYLE}>
                          <Edit3 style={{ width: "13px", height: "13px" }} />
                          Edit
                        </button>
                        <button type="button" onClick={() => handleDeleteFaq(faq)} style={DANGER_BTN_STYLE}>
                          <Trash2 style={{ width: "13px", height: "13px" }} />
                          Hapus
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </section>
    </div>
  );
}

/* ============================================================================
 * 3. ADMIN SYSTEM PANEL (Real Live Integrations & Preferences — Zero Fake Metrics)
 * ============================================================================ */

export function AdminSystemPanel({
  integrations,
  auditLogs = [],
  sessionEmail,
  theme,
  setTheme,
  onRefreshHealth,
}: {
  integrations: AdminIntegrationsHealth | null;
  auditLogs?: AdminAuditLogEntry[];
  sessionEmail?: string;
  theme: "light" | "dark";
  setTheme: (t: "light" | "dark") => void;
  onRefreshHealth: () => Promise<void>;
}) {
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await onRefreshHealth();
    } finally {
      setRefreshing(false);
    }
  };

  const statusBadge = (ok: boolean | undefined, okText = "Terhubung", failText = "Belum Dikonfigurasi") => {
    if (integrations === null) {
      return (
        <span
          style={{
            background: "#F3F4F6",
            color: "#4B5563",
            border: "1.5px solid #1C2430",
            padding: "3px 9px",
            borderRadius: "999px",
            fontSize: "11.5px",
            fontWeight: 800,
          }}
        >
          Memuat...
        </span>
      );
    }
    return (
      <span
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: "5px",
          background: ok ? "#DCFCE7" : "#FEF3C7",
          color: ok ? "#166534" : "#92400E",
          border: "1.5px solid #1C2430",
          padding: "3px 10px",
          borderRadius: "999px",
          fontSize: "11.5px",
          fontWeight: 800,
        }}
      >
        {ok ? (
          <CheckCircle2 style={{ width: "13px", height: "13px" }} />
        ) : (
          <AlertTriangle style={{ width: "13px", height: "13px" }} />
        )}
        {ok ? okText : failText}
      </span>
    );
  };

  return (
    <div style={{ display: "grid", gap: "22px" }}>
      {/* Header Banner */}
      <div style={BANNER_STYLE}>
        <div>
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              background: "#1C2430",
              color: "#C3F53C",
              border: "1.5px solid #1C2430",
              padding: "4px 10px",
              borderRadius: "8px",
              fontSize: "12px",
              fontWeight: 800,
              marginBottom: "8px",
            }}
          >
            <Server style={{ width: "14px", height: "14px" }} />
            Status Integrasi Live &amp; Pengaturan
          </div>
          <h1 style={{ fontSize: "26px", fontWeight: 800, letterSpacing: "-0.03em", color: "#1C2430", margin: 0 }}>
            Kesehatan Sistem &amp; Preferensi Panel
          </h1>
          <p style={{ fontSize: "14px", color: "#555F6D", marginTop: "4px", marginBottom: 0 }}>
            Status koneksi infrastruktur nyata dari environment server serta pengaturan tampilan Superadmin.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void handleRefresh()}
          disabled={refreshing}
          style={{ ...PRIMARY_BTN_STYLE, opacity: refreshing ? 0.65 : 1 }}
        >
          <RefreshCw style={{ width: "15px", height: "15px" }} />
          {refreshing ? "Memeriksa..." : "Refresh Status"}
        </button>
      </div>

      {/* Real Integration Status Cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(290px, 1fr))", gap: "16px" }}>
        {/* 1. Upstash Redis Cluster */}
        <div style={{ ...SURFACE_CARD_STYLE, padding: "20px", display: "grid", gap: "10px" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "10px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "8px", fontWeight: 800, fontSize: "15px", color: "#1C2430" }}>
              <Database style={{ width: "18px", height: "18px" }} />
              Upstash Redis Cluster
            </div>
            {statusBadge(integrations?.redisConfigured, "Aktif", "Fallback Lokal")}
          </div>
          <div
            style={{
              background: "#FAF8F5",
              border: "1.5px solid rgba(28,36,48,0.2)",
              borderRadius: "10px",
              padding: "10px 12px",
              fontFamily: "var(--f-mono, monospace)",
              fontSize: "12px",
              color: "#1C2430",
              wordBreak: "break-all",
            }}
          >
            Endpoint: {integrations?.redisEndpoint || "Belum terkonfigurasi"}
          </div>
        </div>

        {/* 2. Gmail SMTP Port 465 */}
        <div style={{ ...SURFACE_CARD_STYLE, padding: "20px", display: "grid", gap: "10px" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "10px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "8px", fontWeight: 800, fontSize: "15px", color: "#1C2430" }}>
              <Mail style={{ width: "18px", height: "18px" }} />
              Gmail SMTP Port 465
            </div>
            {statusBadge(integrations?.smtpConfigured, "Siap Kirim", "Nonaktif")}
          </div>
          <p style={{ fontSize: "13px", color: "#555F6D", margin: 0, lineHeight: 1.5 }}>
            Digunakan untuk pengiriman email transaksional aktivasi akun member, notifikasi sandi, dan konfirmasi akses.
          </p>
        </div>

        {/* 3. Cloudflare Turnstile Anti-Bot */}
        <div style={{ ...SURFACE_CARD_STYLE, padding: "20px", display: "grid", gap: "10px" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "10px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "8px", fontWeight: 800, fontSize: "15px", color: "#1C2430" }}>
              <ShieldCheck style={{ width: "18px", height: "18px" }} />
              Cloudflare Turnstile Anti-Bot
            </div>
            {statusBadge(integrations?.turnstileConfigured, "Aktif", "Belum Aktif")}
          </div>
          <p style={{ fontSize: "13px", color: "#555F6D", margin: 0, lineHeight: 1.5 }}>
            Proteksi verifikasi bot pada halaman login, pendaftaran, dan formulir checkout publik.
          </p>
        </div>

        {/* 4. SumoPod API & Webhook Signing */}
        <div style={{ ...SURFACE_CARD_STYLE, padding: "20px", display: "grid", gap: "10px" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "10px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "8px", fontWeight: 800, fontSize: "15px", color: "#1C2430" }}>
              <CreditCard style={{ width: "18px", height: "18px" }} />
              SumoPod API &amp; Webhook Signing
            </div>
            {statusBadge(integrations?.sumopodConfigured, "API Aktif", "Belum Diatur")}
          </div>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: "12.5px", background: "#FAF8F5", border: "1.5px solid rgba(28,36,48,0.2)", borderRadius: "10px", padding: "8px 12px" }}>
            <span style={{ fontWeight: 700, color: "#1C2430" }}>Webhook Signature Verification</span>
            {statusBadge(integrations?.sumopodWebhookSecured, "Terlindungi", "Belum Diset")}
          </div>
        </div>
      </div>

      {/* Audit Log Aktivitas Superadmin */}
      <div style={{ ...SURFACE_CARD_STYLE, overflow: "hidden" }}>
        <div
          style={{
            padding: "16px 20px",
            background: "#EBE6DC",
            borderBottom: "2px solid #1C2430",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "10px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <ClipboardList style={{ width: "18px", height: "18px", color: "#1C2430" }} />
            <h2 style={{ fontSize: "16px", fontWeight: 800, color: "#1C2430", margin: 0 }}>
              Audit Log Aktivitas Superadmin
            </h2>
          </div>
          <span
            style={{
              background: "#FAF8F5",
              color: "#1C2430",
              border: "1.5px solid #1C2430",
              borderRadius: "999px",
              padding: "2px 10px",
              fontSize: "11.5px",
              fontWeight: 800,
            }}
          >
            {auditLogs.length} Catatan
          </span>
        </div>

        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: "12.5px" }}>
            <thead>
              <tr style={{ background: "#FAF8F5", borderBottom: "1.5px solid #1C2430" }}>
                <th style={{ padding: "10px 16px", fontWeight: 800 }}>Waktu</th>
                <th style={{ padding: "10px 16px", fontWeight: 800 }}>Aktor</th>
                <th style={{ padding: "10px 16px", fontWeight: 800 }}>Aksi</th>
                <th style={{ padding: "10px 16px", fontWeight: 800 }}>Target</th>
                <th style={{ padding: "10px 16px", fontWeight: 800 }}>Detail</th>
              </tr>
            </thead>
            <tbody>
              {auditLogs.length === 0 ? (
                <tr>
                  <td colSpan={5} style={{ padding: "24px", textAlign: "center", color: "#555F6D", fontWeight: 700 }}>
                    Belum ada catatan audit aktivitas Superadmin yang tercatat.
                  </td>
                </tr>
              ) : (
                auditLogs.map((log) => (
                  <tr key={log.id} style={{ borderBottom: "1px solid rgba(28,36,48,0.12)" }}>
                    <td style={{ padding: "11px 16px", color: "#555F6D", whiteSpace: "nowrap" }}>
                      {formatDateTime(log.createdAt)}
                    </td>
                    <td
                      style={{
                        padding: "11px 16px",
                        fontFamily: "var(--f-mono, monospace)",
                        fontWeight: 700,
                        color: "#1C2430",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {log.actorEmail}
                    </td>
                    <td style={{ padding: "11px 16px", whiteSpace: "nowrap" }}>
                      <span
                        style={{
                          background: "#C3F53C",
                          color: "#1C2430",
                          border: "1.5px solid #1C2430",
                          padding: "2px 8px",
                          borderRadius: "6px",
                          fontSize: "11px",
                          fontWeight: 800,
                          fontFamily: "var(--f-mono, monospace)",
                        }}
                      >
                        {log.action}
                      </span>
                    </td>
                    <td
                      style={{
                        padding: "11px 16px",
                        fontFamily: "var(--f-mono, monospace)",
                        fontWeight: 700,
                        color: "#1668E8",
                      }}
                    >
                      {log.target}
                    </td>
                    <td style={{ padding: "11px 16px", color: "#374151", lineHeight: 1.45 }}>
                      {log.detail}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Superadmin Session + UI Theme Switcher */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(290px, 1fr))", gap: "16px" }}>
        <div style={{ ...SURFACE_CARD_STYLE, padding: "22px", display: "grid", gap: "10px" }}>
          <div style={{ fontSize: "12px", fontWeight: 800, color: "#6B7280", textTransform: "uppercase" }}>
            Sesi Superadmin Aktif
          </div>
          <div
            style={{
              fontFamily: "var(--f-mono, monospace)",
              fontSize: "14px",
              fontWeight: 800,
              color: "#1C2430",
              background: "#FAF8F5",
              border: "1.5px solid #1C2430",
              borderRadius: "10px",
              padding: "10px 12px",
              wordBreak: "break-all",
            }}
          >
            {sessionEmail || "-"}
          </div>
          <div style={{ fontSize: "12px", color: "#555F6D" }}>
            Akses penuh ke manajemen konten LMS, transaksi QRIS, kupon, dan konfigurasi CMS.
          </div>
        </div>

        <div style={{ ...SURFACE_CARD_STYLE, padding: "22px", display: "grid", gap: "12px" }}>
          <div style={{ fontSize: "12px", fontWeight: 800, color: "#6B7280", textTransform: "uppercase" }}>
            Tema Antarmuka Superadmin
          </div>
          <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
            <button
              type="button"
              onClick={() => setTheme("light")}
              style={{
                padding: "10px 16px",
                borderRadius: "12px",
                border: "2px solid #1C2430",
                background: theme === "light" ? "#C3F53C" : "#FAF8F5",
                color: "#1C2430",
                boxShadow: theme === "light" ? "3px 3px 0px #1C2430" : "none",
                fontWeight: 800,
                fontSize: "13px",
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: "7px",
              }}
            >
              <Sun style={{ width: "15px", height: "15px" }} />
              Porcelain Clay (Light)
            </button>

            <button
              type="button"
              onClick={() => setTheme("dark")}
              style={{
                padding: "10px 16px",
                borderRadius: "12px",
                border: "2px solid #1C2430",
                background: theme === "dark" ? "#1C2430" : "#FAF8F5",
                color: theme === "dark" ? "#C3F53C" : "#1C2430",
                boxShadow: theme === "dark" ? "3px 3px 0px #C3F53C" : "none",
                fontWeight: 800,
                fontSize: "13px",
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: "7px",
              }}
            >
              <Moon style={{ width: "15px", height: "15px" }} />
              Deep Obsidian (Dark)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
