"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Award,
  Check,
  CheckCircle2,
  ExternalLink,
  Eye,
  Heart,
  HelpCircle,
  Pin,
  PinOff,
  Plus,
  RefreshCw,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
  Video,
  X,
} from "lucide-react";
import {
  OfficialCertificateCard,
  type OfficialCertificateData,
} from "@/components/certificate/OfficialCertificateCard";

interface ShowcaseItem {
  id: string;
  title: string;
  authorName?: string;
  author?: string;
  authorEmail?: string;
  email?: string;
  platform?: string;
  styleUsed?: string;
  description?: string;
  videoUrl?: string;
  url?: string;
  likes?: number;
  likesCount?: number;
  status: "pending" | "approved" | "rejected";
  pinned?: boolean;
  createdAt?: string;
}

interface LessonQaItem {
  id: string;
  lessonId?: string;
  lessonTitle?: string;
  authorName?: string;
  memberName?: string;
  authorEmail?: string;
  email?: string;
  question: string;
  reply?: string;
  mentorReply?: string;
  repliedBy?: string;
  repliedAt?: string;
  createdAt?: string;
}

interface CertificateItem {
  code: string;
  email: string;
  recipientName: string;
  courseTitle?: string;
  totalLessons?: number;
  completedLessons?: number;
  issuedAt: string;
  memberId?: string;
  status: "valid" | "revoked";
}

const BANNER_STYLE: React.CSSProperties = {
  background: "var(--surface, #EBE6DC)",
  borderRadius: "24px",
  border: "2.5px solid #1C2430",
  boxShadow: "5px 5px 0px #1C2430",
  padding: "24px 28px",
  display: "flex",
  flexDirection: "column",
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

const PRIMARY_BTN_STYLE: React.CSSProperties = {
  background: "#C3F53C",
  color: "#1C2430",
  border: "2px solid #1C2430",
  boxShadow: "3px 3px 0px #1C2430",
  padding: "9px 15px",
  borderRadius: "12px",
  fontWeight: 800,
  fontSize: "13px",
  cursor: "pointer",
  display: "inline-flex",
  alignItems: "center",
  gap: "6px",
};

const COBALT_BTN_STYLE: React.CSSProperties = {
  background: "#1668E8",
  color: "#FFFFFF",
  border: "2px solid #1C2430",
  boxShadow: "2px 2px 0px #1C2430",
  padding: "8px 13px",
  borderRadius: "10px",
  fontWeight: 800,
  fontSize: "12.5px",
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

function safeExternalUrl(raw?: string): string | null {
  if (!raw || typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return null;
}

type ShowcaseFilter = "Semua" | "Pending" | "Disetujui" | "Ditolak";
type QaFilter = "Belum Dijawab" | "Sudah Dijawab" | "Semua";

export function AdminCommunityPanel({
  onNotify,
}: {
  onNotify: (msg: { type: "success" | "error"; text: string }) => void;
}) {
  const [subTab, setSubTab] = useState<"showcase" | "qa" | "certificates">("showcase");

  // Showcase state
  const [showcases, setShowcases] = useState<ShowcaseItem[]>([]);
  const [showcaseFilter, setShowcaseFilter] = useState<ShowcaseFilter>("Semua");
  const [busyShowcaseId, setBusyShowcaseId] = useState<string | null>(null);

  // Q&A state
  const [qaList, setQaList] = useState<LessonQaItem[]>([]);
  const [qaFilter, setQaFilter] = useState<QaFilter>("Belum Dijawab");
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [busyQaId, setBusyQaId] = useState<string | null>(null);

  // Certificates state
  const [certs, setCerts] = useState<CertificateItem[]>([]);
  const [manualEmail, setManualEmail] = useState("");
  const [issuingCert, setIssuingCert] = useState(false);
  const [busyCertCode, setBusyCertCode] = useState<string | null>(null);
  const [certPreviewModal, setCertPreviewModal] = useState<
    { mode: "sample" } | { mode: "issued"; cert: CertificateItem } | null
  >(null);
  const [samplePreviewName, setSamplePreviewName] = useState("Nama Member DentsWeb");
  const [sampleIssuedAt] = useState(() => new Date().toISOString());

  useEffect(() => {
    if (!certPreviewModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setCertPreviewModal(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [certPreviewModal]);

  const [loading, setLoading] = useState(true);
  const notifyRef = useRef(onNotify);
  notifyRef.current = onNotify;

  const fetchAll = useCallback(async (showToast = false) => {
    setLoading(true);
    try {
      const [scRes, qaRes, certRes] = await Promise.all([
        fetch("/api/community/showcase", { cache: "no-store" }),
        fetch("/api/community/qa", { cache: "no-store" }),
        fetch("/api/admin/certificates", { cache: "no-store" }),
      ]);

      const [scJson, qaJson, certJson] = await Promise.all([
        scRes.json().catch(() => null),
        qaRes.json().catch(() => null),
        certRes.json().catch(() => null),
      ]);

      if (scRes.ok && scJson?.ok && Array.isArray(scJson.data)) {
        setShowcases(scJson.data as ShowcaseItem[]);
      }
      if (qaRes.ok && qaJson?.ok && Array.isArray(qaJson.data)) {
        const items = qaJson.data as LessonQaItem[];
        setQaList(items);
        setReplyDrafts((prev) => {
          const next = { ...prev };
          for (const item of items) {
            if (next[item.id] === undefined) {
              next[item.id] = item.reply ?? item.mentorReply ?? "";
            }
          }
          return next;
        });
      }
      if (certRes.ok && certJson?.ok && Array.isArray(certJson.data)) {
        setCerts(certJson.data as CertificateItem[]);
      }

      if (showToast) {
        notifyRef.current({
          type: "success",
          text: "Data showcase, Q&A lesson, dan registry sertifikat berhasil dimuat ulang.",
        });
      }
    } catch (err: unknown) {
      notifyRef.current({
        type: "error",
        text: err instanceof Error ? err.message : "Gagal memuat data komunitas & sertifikat.",
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchAll(false);
  }, [fetchAll]);

  const pendingShowcasesCount = useMemo(
    () => showcases.filter((s) => s.status === "pending").length,
    [showcases]
  );

  const unansweredQaCount = useMemo(
    () => qaList.filter((q) => !(q.reply ?? q.mentorReply ?? "").trim()).length,
    [qaList]
  );

  const filteredShowcases = useMemo(() => {
    return showcases.filter((item) => {
      if (showcaseFilter === "Pending") return item.status === "pending";
      if (showcaseFilter === "Disetujui") return item.status === "approved";
      if (showcaseFilter === "Ditolak") return item.status === "rejected";
      return true;
    });
  }, [showcases, showcaseFilter]);

  const filteredQa = useMemo(() => {
    return qaList.filter((item) => {
      const answered = Boolean((item.reply ?? item.mentorReply ?? "").trim());
      if (qaFilter === "Belum Dijawab") return !answered;
      if (qaFilter === "Sudah Dijawab") return answered;
      return true;
    });
  }, [qaList, qaFilter]);

  // Showcase handlers
  const handleModerateShowcase = async (
    item: ShowcaseItem,
    nextStatus: "approved" | "rejected" | "pending",
    nextPinned?: boolean
  ) => {
    setBusyShowcaseId(item.id);
    try {
      const res = await fetch("/api/community/showcase", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "moderate",
          id: item.id,
          status: nextStatus,
          ...(nextPinned !== undefined ? { pinned: nextPinned } : {}),
        }),
      });
      const json = (await res.json().catch(() => null)) as { ok?: boolean; message?: string; data?: ShowcaseItem } | null;
      if (!res.ok || !json?.ok) {
        throw new Error(json?.message || "Gagal memperbarui status karya showcase.");
      }

      setShowcases((prev) =>
        prev.map((s) =>
          s.id === item.id
            ? {
                ...s,
                ...(json.data ?? {}),
                status: nextStatus,
                pinned: nextPinned !== undefined ? nextPinned : s.pinned,
              }
            : s
        )
      );
      notifyRef.current({
        type: "success",
        text: json.message || `Karya "${item.title}" berhasil diperbarui.`,
      });
    } catch (err: unknown) {
      notifyRef.current({
        type: "error",
        text: err instanceof Error ? err.message : "Gagal memoderasi karya showcase.",
      });
    } finally {
      setBusyShowcaseId(null);
    }
  };

  const handleDeleteShowcase = async (item: ShowcaseItem) => {
    if (!window.confirm(`Hapus permanen karya showcase "${item.title}"?`)) return;
    setBusyShowcaseId(item.id);
    try {
      const res = await fetch("/api/community/showcase", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "delete", id: item.id }),
      });
      const json = (await res.json().catch(() => null)) as { ok?: boolean; message?: string } | null;
      if (!res.ok || !json?.ok) {
        throw new Error(json?.message || "Gagal menghapus karya showcase.");
      }
      setShowcases((prev) => prev.filter((s) => s.id !== item.id));
      notifyRef.current({
        type: "success",
        text: json.message || `Karya "${item.title}" berhasil dihapus.`,
      });
    } catch (err: unknown) {
      notifyRef.current({
        type: "error",
        text: err instanceof Error ? err.message : "Gagal menghapus karya showcase.",
      });
    } finally {
      setBusyShowcaseId(null);
    }
  };

  // Q&A handlers
  const handleReplyQa = async (item: LessonQaItem) => {
    const text = (replyDrafts[item.id] || "").trim();
    if (!text) {
      notifyRef.current({ type: "error", text: "Tuliskan jawaban mentor sebelum mengirim." });
      return;
    }
    setBusyQaId(item.id);
    try {
      const res = await fetch("/api/community/qa", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "reply", id: item.id, reply: text }),
      });
      const json = (await res.json().catch(() => null)) as { ok?: boolean; message?: string; data?: LessonQaItem } | null;
      if (!res.ok || !json?.ok) {
        throw new Error(json?.message || "Gagal mengirim jawaban mentor.");
      }
      setQaList((prev) =>
        prev.map((q) =>
          q.id === item.id
            ? {
                ...q,
                ...(json.data ?? {}),
                reply: text,
                mentorReply: text,
                repliedAt: json.data?.repliedAt ?? new Date().toISOString(),
              }
            : q
        )
      );
      notifyRef.current({
        type: "success",
        text: json.message || "Jawaban mentor berhasil disimpan.",
      });
    } catch (err: unknown) {
      notifyRef.current({
        type: "error",
        text: err instanceof Error ? err.message : "Gagal mengirim jawaban mentor.",
      });
    } finally {
      setBusyQaId(null);
    }
  };

  const handleDeleteQa = async (item: LessonQaItem) => {
    if (!window.confirm("Hapus pertanyaan Q&A ini dari lesson?")) return;
    setBusyQaId(item.id);
    try {
      const res = await fetch("/api/community/qa", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "delete", id: item.id }),
      });
      const json = (await res.json().catch(() => null)) as { ok?: boolean; message?: string } | null;
      if (!res.ok || !json?.ok) {
        throw new Error(json?.message || "Gagal menghapus pertanyaan Q&A.");
      }
      setQaList((prev) => prev.filter((q) => q.id !== item.id));
      notifyRef.current({
        type: "success",
        text: json.message || "Pertanyaan Q&A berhasil dihapus.",
      });
    } catch (err: unknown) {
      notifyRef.current({
        type: "error",
        text: err instanceof Error ? err.message : "Gagal menghapus pertanyaan Q&A.",
      });
    } finally {
      setBusyQaId(null);
    }
  };

  // Certificate handlers
  const handleIssueManualCert = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = manualEmail.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes("@")) {
      notifyRef.current({ type: "error", text: "Masukkan email member yang valid." });
      return;
    }
    setIssuingCert(true);
    try {
      const res = await fetch("/api/admin/certificates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "issue_manual", email: cleanEmail }),
      });
      const json = (await res.json().catch(() => null)) as {
        ok?: boolean;
        message?: string;
        data?: CertificateItem;
      } | null;
      if (!res.ok || !json?.ok) {
        throw new Error(json?.message || "Gagal menerbitkan sertifikat manual.");
      }
      if (json.data) {
        const issued = json.data;
        setCerts((prev) => [issued, ...prev.filter((c) => c.code !== issued.code)]);
      } else {
        void fetchAll(false);
      }
      setManualEmail("");
      notifyRef.current({
        type: "success",
        text: json.message || `Sertifikat untuk ${cleanEmail} berhasil diterbitkan.`,
      });
    } catch (err: unknown) {
      notifyRef.current({
        type: "error",
        text: err instanceof Error ? err.message : "Gagal menerbitkan sertifikat manual.",
      });
    } finally {
      setIssuingCert(false);
    }
  };

  const handleToggleCertStatus = async (cert: CertificateItem) => {
    const nextStatus: "valid" | "revoked" = cert.status === "valid" ? "revoked" : "valid";
    setBusyCertCode(cert.code);
    try {
      const res = await fetch("/api/admin/certificates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "set_status", code: cert.code, status: nextStatus }),
      });
      const json = (await res.json().catch(() => null)) as { ok?: boolean; message?: string } | null;
      if (!res.ok || !json?.ok) {
        throw new Error(json?.message || "Gagal memperbarui status sertifikat.");
      }
      setCerts((prev) =>
        prev.map((c) => (c.code === cert.code ? { ...c, status: nextStatus } : c))
      );
      notifyRef.current({
        type: "success",
        text:
          json.message ||
          `Sertifikat ${cert.code} kini berstatus ${nextStatus === "valid" ? "VALID" : "REVOKED"}.`,
      });
    } catch (err: unknown) {
      notifyRef.current({
        type: "error",
        text: err instanceof Error ? err.message : "Gagal mengubah status sertifikat.",
      });
    } finally {
      setBusyCertCode(null);
    }
  };

  return (
    <div style={{ display: "grid", gap: "20px" }}>
      {/* HEADER BANNER + SUB-TABS */}
      <div style={BANNER_STYLE}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "14px",
          }}
        >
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
              <Award style={{ width: "14px", height: "14px" }} />
              Moderasi Komunitas &amp; Kredensial Resmi
            </div>
            <h1
              style={{
                fontSize: "26px",
                fontWeight: 800,
                letterSpacing: "-0.03em",
                color: "#1C2430",
                margin: 0,
              }}
            >
              Komunitas, Q&amp;A &amp; Registry Sertifikat
            </h1>
            <p style={{ fontSize: "14px", color: "#555F6D", marginTop: "4px", marginBottom: 0 }}>
              Kurasi showcase karya motion member, jawab pertanyaan diskusi lesson, dan kelola validasi kredensial sertifikat.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void fetchAll(true)}
            disabled={loading}
            style={{ ...PRIMARY_BTN_STYLE, opacity: loading ? 0.65 : 1 }}
          >
            <RefreshCw style={{ width: "15px", height: "15px" }} />
            {loading ? "Memuat..." : "Refresh Data"}
          </button>
        </div>

        {/* 3 SUB-TABS */}
        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", paddingTop: "4px" }}>
          <button
            type="button"
            onClick={() => setSubTab("showcase")}
            style={{
              padding: "10px 16px",
              borderRadius: "12px",
              border: "2px solid #1C2430",
              background: subTab === "showcase" ? "#1C2430" : "#FFFFFF",
              color: subTab === "showcase" ? "#C3F53C" : "#1C2430",
              boxShadow: subTab === "showcase" ? "3px 3px 0px #C3F53C" : "2px 2px 0px #1C2430",
              fontWeight: 800,
              fontSize: "13.5px",
              cursor: "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: "8px",
            }}
          >
            <Video style={{ width: "15px", height: "15px" }} />
            <span>Showcase Karya ({showcases.length})</span>
            {pendingShowcasesCount > 0 && (
              <span
                style={{
                  background: "#FFE500",
                  color: "#1C2430",
                  border: "1.5px solid #1C2430",
                  borderRadius: "999px",
                  padding: "1px 7px",
                  fontSize: "11px",
                  fontWeight: 900,
                }}
              >
                {pendingShowcasesCount} pending
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setSubTab("qa")}
            style={{
              padding: "10px 16px",
              borderRadius: "12px",
              border: "2px solid #1C2430",
              background: subTab === "qa" ? "#1C2430" : "#FFFFFF",
              color: subTab === "qa" ? "#C3F53C" : "#1C2430",
              boxShadow: subTab === "qa" ? "3px 3px 0px #C3F53C" : "2px 2px 0px #1C2430",
              fontWeight: 800,
              fontSize: "13.5px",
              cursor: "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: "8px",
            }}
          >
            <HelpCircle style={{ width: "15px", height: "15px" }} />
            <span>Q&amp;A Lesson ({qaList.length})</span>
            {unansweredQaCount > 0 && (
              <span
                style={{
                  background: "#FEE2E2",
                  color: "#991B1B",
                  border: "1.5px solid #1C2430",
                  borderRadius: "999px",
                  padding: "1px 7px",
                  fontSize: "11px",
                  fontWeight: 900,
                }}
              >
                {unansweredQaCount} belum dijawab
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setSubTab("certificates")}
            style={{
              padding: "10px 16px",
              borderRadius: "12px",
              border: "2px solid #1C2430",
              background: subTab === "certificates" ? "#1C2430" : "#FFFFFF",
              color: subTab === "certificates" ? "#C3F53C" : "#1C2430",
              boxShadow: subTab === "certificates" ? "3px 3px 0px #C3F53C" : "2px 2px 0px #1C2430",
              fontWeight: 800,
              fontSize: "13.5px",
              cursor: "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: "8px",
            }}
          >
            <Award style={{ width: "15px", height: "15px" }} />
            <span>Registry Sertifikat ({certs.length})</span>
          </button>
        </div>
      </div>

      {/* ================================================================= */}
      {/* SUB-TAB 1: SHOWCASE KARYA                                         */}
      {/* ================================================================= */}
      {subTab === "showcase" && (
        <div style={{ display: "grid", gap: "16px" }}>
          <div
            style={{
              background: "#FFFFFF",
              borderRadius: "16px",
              border: "2px solid #1C2430",
              boxShadow: "3px 3px 0px #1C2430",
              padding: "14px 16px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: "10px",
            }}
          >
            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
              {(["Semua", "Pending", "Disetujui", "Ditolak"] as const).map((pill) => {
                const active = showcaseFilter === pill;
                return (
                  <button
                    key={pill}
                    type="button"
                    onClick={() => setShowcaseFilter(pill)}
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
            <span style={{ fontSize: "12px", fontWeight: 700, color: "#555F6D" }}>
              Menampilkan {filteredShowcases.length} dari {showcases.length} karya
            </span>
          </div>

          {loading ? (
            <div style={{ ...SURFACE_CARD_STYLE, padding: "28px", textAlign: "center", color: "#555F6D", fontWeight: 700 }}>
              Memuat daftar showcase karya member...
            </div>
          ) : filteredShowcases.length === 0 ? (
            <div style={{ ...SURFACE_CARD_STYLE, padding: "32px", textAlign: "center", color: "#555F6D", fontWeight: 700 }}>
              Tidak ada karya showcase untuk filter &ldquo;{showcaseFilter}&rdquo;.
            </div>
          ) : (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))", gap: "16px" }}>
              {filteredShowcases.map((item) => {
                const busy = busyShowcaseId === item.id;
                const videoHref = safeExternalUrl(item.videoUrl ?? item.url);
                const authorLabel = item.authorName || item.author || "Member DentsWeb";
                const authorEmail = item.authorEmail || item.email || "-";
                const likesCount = item.likes ?? item.likesCount ?? 0;

                const statusMeta =
                  item.status === "approved"
                    ? { label: "Disetujui", bg: "#DCFCE7", color: "#166534" }
                    : item.status === "rejected"
                    ? { label: "Ditolak", bg: "#FEE2E2", color: "#991B1B" }
                    : { label: "Pending", bg: "#FEF3C7", color: "#92400E" };

                return (
                  <div
                    key={item.id}
                    style={{
                      ...SURFACE_CARD_STYLE,
                      padding: "18px 20px",
                      display: "flex",
                      flexDirection: "column",
                      justifyContent: "space-between",
                      gap: "14px",
                      opacity: busy ? 0.7 : 1,
                    }}
                  >
                    <div style={{ display: "grid", gap: "10px" }}>
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px", flexWrap: "wrap" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap" }}>
                          <span
                            style={{
                              background: statusMeta.bg,
                              color: statusMeta.color,
                              border: "1.5px solid #1C2430",
                              padding: "2px 9px",
                              borderRadius: "999px",
                              fontSize: "11px",
                              fontWeight: 800,
                            }}
                          >
                            {statusMeta.label}
                          </span>
                          {item.pinned && (
                            <span
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "4px",
                                background: "#1668E8",
                                color: "#FFFFFF",
                                border: "1.5px solid #1C2430",
                                padding: "2px 8px",
                                borderRadius: "999px",
                                fontSize: "11px",
                                fontWeight: 800,
                              }}
                            >
                              <Pin style={{ width: "11px", height: "11px" }} />
                              Pinned
                            </span>
                          )}
                          {item.platform && (
                            <span
                              style={{
                                background: "#EBE6DC",
                                color: "#1C2430",
                                border: "1px solid #1C2430",
                                padding: "2px 8px",
                                borderRadius: "6px",
                                fontSize: "11px",
                                fontWeight: 800,
                              }}
                            >
                              {item.platform}
                            </span>
                          )}
                        </div>

                        <span
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "4px",
                            fontSize: "12px",
                            fontWeight: 800,
                            color: "#991B1B",
                            background: "#FAF8F5",
                            border: "1px solid rgba(28,36,48,0.2)",
                            padding: "2px 8px",
                            borderRadius: "8px",
                          }}
                        >
                          <Heart style={{ width: "12px", height: "12px" }} />
                          {likesCount}
                        </span>
                      </div>

                      <div>
                        <h3 style={{ fontSize: "16px", fontWeight: 800, color: "#1C2430", margin: 0 }}>
                          {item.title}
                        </h3>
                        <div style={{ fontSize: "12px", color: "#555F6D", marginTop: "4px" }}>
                          <strong>{authorLabel}</strong> ·{" "}
                          <span style={{ fontFamily: "var(--f-mono, monospace)" }}>{authorEmail}</span>
                        </div>
                      </div>

                      {item.styleUsed && (
                        <div
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "5px",
                            width: "fit-content",
                            background: "#FAF8F5",
                            border: "1.5px solid #1C2430",
                            borderRadius: "8px",
                            padding: "3px 9px",
                            fontSize: "11.5px",
                            fontWeight: 800,
                            color: "#1C2430",
                          }}
                        >
                          <Sparkles style={{ width: "12px", height: "12px", color: "#1668E8" }} />
                          Style: {item.styleUsed}
                        </div>
                      )}

                      {item.description && (
                        <p style={{ fontSize: "13px", color: "#374151", lineHeight: 1.5, margin: 0 }}>
                          {item.description}
                        </p>
                      )}

                      {videoHref && (
                        <div>
                          <a
                            href={videoHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{
                              ...COBALT_BTN_STYLE,
                              textDecoration: "none",
                              padding: "6px 11px",
                              fontSize: "12px",
                            }}
                          >
                            <ExternalLink style={{ width: "13px", height: "13px" }} />
                            Buka Video
                          </a>
                        </div>
                      )}
                    </div>

                    <div
                      style={{
                        display: "flex",
                        gap: "6px",
                        flexWrap: "wrap",
                        paddingTop: "12px",
                        borderTop: "1.5px dashed rgba(28,36,48,0.18)",
                      }}
                    >
                      <button
                        type="button"
                        disabled={busy || item.status === "approved"}
                        onClick={() => void handleModerateShowcase(item, "approved")}
                        style={{
                          ...SECONDARY_BTN_STYLE,
                          background: item.status === "approved" ? "#DCFCE7" : "#C3F53C",
                          color: "#1C2430",
                          opacity: busy || item.status === "approved" ? 0.55 : 1,
                        }}
                      >
                        <Check style={{ width: "13px", height: "13px" }} />
                        Setujui
                      </button>

                      <button
                        type="button"
                        disabled={busy || item.status === "rejected"}
                        onClick={() => void handleModerateShowcase(item, "rejected")}
                        style={{
                          ...SECONDARY_BTN_STYLE,
                          background: "#FEF3C7",
                          color: "#92400E",
                          opacity: busy || item.status === "rejected" ? 0.55 : 1,
                        }}
                      >
                        <X style={{ width: "13px", height: "13px" }} />
                        Tolak
                      </button>

                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleModerateShowcase(item, item.status, !item.pinned)}
                        style={{
                          ...SECONDARY_BTN_STYLE,
                          background: item.pinned ? "#E0E7FF" : "#FAF8F5",
                          color: "#1C2430",
                        }}
                      >
                        {item.pinned ? (
                          <>
                            <PinOff style={{ width: "13px", height: "13px" }} />
                            Unpin
                          </>
                        ) : (
                          <>
                            <Pin style={{ width: "13px", height: "13px" }} />
                            Pin
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleDeleteShowcase(item)}
                        style={DANGER_BTN_STYLE}
                      >
                        <Trash2 style={{ width: "13px", height: "13px" }} />
                        Hapus
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* SUB-TAB 2: Q&A LESSON                                             */}
      {/* ================================================================= */}
      {subTab === "qa" && (
        <div style={{ display: "grid", gap: "16px" }}>
          <div
            style={{
              background: "#FFFFFF",
              borderRadius: "16px",
              border: "2px solid #1C2430",
              boxShadow: "3px 3px 0px #1C2430",
              padding: "14px 16px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: "10px",
            }}
          >
            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
              {(["Belum Dijawab", "Sudah Dijawab", "Semua"] as const).map((pill) => {
                const active = qaFilter === pill;
                return (
                  <button
                    key={pill}
                    type="button"
                    onClick={() => setQaFilter(pill)}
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
            <span style={{ fontSize: "12px", fontWeight: 700, color: "#555F6D" }}>
              Menampilkan {filteredQa.length} dari {qaList.length} pertanyaan
            </span>
          </div>

          {loading ? (
            <div style={{ ...SURFACE_CARD_STYLE, padding: "28px", textAlign: "center", color: "#555F6D", fontWeight: 700 }}>
              Memuat diskusi Q&amp;A lesson...
            </div>
          ) : filteredQa.length === 0 ? (
            <div style={{ ...SURFACE_CARD_STYLE, padding: "32px", textAlign: "center", color: "#555F6D", fontWeight: 700 }}>
              Tidak ada pertanyaan Q&amp;A untuk filter &ldquo;{qaFilter}&rdquo;.
            </div>
          ) : (
            <div style={{ display: "grid", gap: "14px" }}>
              {filteredQa.map((item) => {
                const busy = busyQaId === item.id;
                const existingReply = (item.reply ?? item.mentorReply ?? "").trim();
                const memberName = item.authorName || item.memberName || "Member";
                const memberEmail = item.authorEmail || item.email;

                return (
                  <div
                    key={item.id}
                    style={{
                      ...SURFACE_CARD_STYLE,
                      padding: "18px 20px",
                      display: "grid",
                      gap: "12px",
                      opacity: busy ? 0.7 : 1,
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        flexWrap: "wrap",
                        gap: "8px",
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                        <span
                          style={{
                            background: "#EBE6DC",
                            color: "#1C2430",
                            border: "1.5px solid #1C2430",
                            padding: "3px 9px",
                            borderRadius: "8px",
                            fontSize: "11.5px",
                            fontWeight: 800,
                          }}
                        >
                          {item.lessonTitle || item.lessonId || "Lesson Kurikulum"}
                        </span>
                        <span
                          style={{
                            background: existingReply ? "#DCFCE7" : "#FEF3C7",
                            color: existingReply ? "#166534" : "#92400E",
                            border: "1.5px solid #1C2430",
                            padding: "2px 9px",
                            borderRadius: "999px",
                            fontSize: "11px",
                            fontWeight: 800,
                          }}
                        >
                          {existingReply ? "Sudah Dijawab" : "Belum Dijawab"}
                        </span>
                      </div>

                      <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                        <span style={{ fontSize: "12px", color: "#555F6D" }}>
                          {formatDateTime(item.createdAt)}
                        </span>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleDeleteQa(item)}
                          style={DANGER_BTN_STYLE}
                        >
                          <Trash2 style={{ width: "13px", height: "13px" }} />
                          Hapus
                        </button>
                      </div>
                    </div>

                    <div
                      style={{
                        background: "#FAF8F5",
                        border: "1.5px solid rgba(28,36,48,0.22)",
                        borderRadius: "12px",
                        padding: "12px 14px",
                      }}
                    >
                      <div style={{ fontSize: "12px", fontWeight: 800, color: "#1C2430", marginBottom: "4px" }}>
                        {memberName}
                        {memberEmail && (
                          <span
                            style={{
                              fontWeight: 600,
                              color: "#555F6D",
                              marginLeft: "6px",
                              fontFamily: "var(--f-mono, monospace)",
                            }}
                          >
                            ({memberEmail})
                          </span>
                        )}
                      </div>
                      <p style={{ fontSize: "13.5px", color: "#1C2430", lineHeight: 1.5, margin: 0 }}>
                        {item.question}
                      </p>
                    </div>

                    {existingReply && (
                      <div
                        style={{
                          background: "#F0FDF4",
                          border: "1.5px solid #166534",
                          borderRadius: "12px",
                          padding: "12px 14px",
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            gap: "8px",
                            marginBottom: "4px",
                            fontSize: "11.5px",
                            fontWeight: 800,
                            color: "#166534",
                          }}
                        >
                          <span style={{ display: "inline-flex", alignItems: "center", gap: "5px" }}>
                            <CheckCircle2 style={{ width: "13px", height: "13px" }} />
                            Jawaban Mentor {item.repliedBy ? `(${item.repliedBy})` : ""}
                          </span>
                          {item.repliedAt && <span>{formatDateTime(item.repliedAt)}</span>}
                        </div>
                        <p style={{ fontSize: "13px", color: "#14532D", lineHeight: 1.5, margin: 0, whiteSpace: "pre-wrap" }}>
                          {existingReply}
                        </p>
                      </div>
                    )}

                    <div style={{ display: "grid", gap: "8px" }}>
                      <textarea
                        rows={2}
                        value={replyDrafts[item.id] ?? ""}
                        onChange={(e) =>
                          setReplyDrafts((prev) => ({ ...prev, [item.id]: e.target.value }))
                        }
                        placeholder="Tulis jawaban mentor untuk membantu member ini..."
                        style={{ ...INPUT_STYLE, resize: "vertical" }}
                      />
                      <div style={{ display: "flex", justifyContent: "flex-end" }}>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleReplyQa(item)}
                          style={{ ...PRIMARY_BTN_STYLE, opacity: busy ? 0.65 : 1 }}
                        >
                          <Send style={{ width: "14px", height: "14px" }} />
                          {busy ? "Mengirim..." : "Kirim Jawaban Mentor"}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* SUB-TAB 3: REGISTRY SERTIFIKAT                                    */}
      {/* ================================================================= */}
      {subTab === "certificates" && (
        <div style={{ display: "grid", gap: "18px" }}>
          {/* Quick Manual Issue Form & Preview Toolbar */}
          <div style={{ ...SURFACE_CARD_STYLE, padding: "20px 22px" }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                flexWrap: "wrap",
                gap: "12px",
                marginBottom: "12px",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <Award style={{ width: "18px", height: "18px", color: "#1668E8" }} />
                <h2 style={{ fontSize: "16.5px", fontWeight: 800, color: "#1C2430", margin: 0 }}>
                  Terbitkan Sertifikat Manual
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setCertPreviewModal({ mode: "sample" })}
                style={COBALT_BTN_STYLE}
              >
                <Eye style={{ width: "15px", height: "15px" }} />
                <span>Preview Desain Sertifikat</span>
              </button>
            </div>
            <form
              onSubmit={handleIssueManualCert}
              style={{
                display: "flex",
                gap: "12px",
                flexWrap: "wrap",
                alignItems: "center",
              }}
            >
              <input
                type="email"
                required
                value={manualEmail}
                onChange={(e) => setManualEmail(e.target.value)}
                placeholder="email.member@domain.com"
                style={{ ...INPUT_STYLE, flex: "1 1 260px", maxWidth: "420px" }}
              />
              <button
                type="submit"
                disabled={issuingCert}
                style={{ ...PRIMARY_BTN_STYLE, opacity: issuingCert ? 0.65 : 1 }}
              >
                <Plus style={{ width: "15px", height: "15px" }} />
                {issuingCert ? "Menerbitkan..." : "Terbitkan Sertifikat Manual"}
              </button>
            </form>
          </div>

          {/* Certificates Registry Table */}
          <div style={{ ...SURFACE_CARD_STYLE, overflow: "hidden" }}>
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: "13px" }}>
                <thead>
                  <tr style={{ background: "#EBE6DC", borderBottom: "2px solid #1C2430" }}>
                    <th style={{ padding: "12px 16px", fontWeight: 800 }}>Kode Sertifikat</th>
                    <th style={{ padding: "12px 16px", fontWeight: 800 }}>Penerima</th>
                    <th style={{ padding: "12px 16px", fontWeight: 800 }}>Email</th>
                    <th style={{ padding: "12px 16px", fontWeight: 800 }}>Tanggal Terbit</th>
                    <th style={{ padding: "12px 16px", fontWeight: 800 }}>Status</th>
                    <th style={{ padding: "12px 16px", fontWeight: 800, textAlign: "right" }}>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={6} style={{ padding: "28px", textAlign: "center", color: "#555F6D", fontWeight: 700 }}>
                        Memuat registry sertifikat resmi...
                      </td>
                    </tr>
                  ) : certs.length === 0 ? (
                    <tr>
                      <td colSpan={6} style={{ padding: "28px", textAlign: "center", color: "#555F6D", fontWeight: 700 }}>
                        Belum ada sertifikat yang diterbitkan.
                      </td>
                    </tr>
                  ) : (
                    certs.map((cert) => {
                      const busy = busyCertCode === cert.code;
                      const isValid = cert.status === "valid";
                      return (
                        <tr key={cert.code} style={{ borderBottom: "1px solid rgba(28,36,48,0.12)" }}>
                          <td
                            style={{
                              padding: "14px 16px",
                              fontFamily: "var(--f-mono, monospace)",
                              fontWeight: 900,
                              color: "#1C2430",
                              whiteSpace: "nowrap",
                            }}
                          >
                            {cert.code}
                          </td>
                          <td style={{ padding: "14px 16px", fontWeight: 800, color: "#1C2430" }}>
                            {cert.recipientName}
                          </td>
                          <td
                            style={{
                              padding: "14px 16px",
                              fontFamily: "var(--f-mono, monospace)",
                              fontSize: "12px",
                              color: "#555F6D",
                            }}
                          >
                            {cert.email}
                          </td>
                          <td style={{ padding: "14px 16px", fontSize: "12px", color: "#555F6D", whiteSpace: "nowrap" }}>
                            {formatDateTime(cert.issuedAt)}
                          </td>
                          <td style={{ padding: "14px 16px" }}>
                            <span
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "4px",
                                background: isValid ? "#DCFCE7" : "#FEE2E2",
                                color: isValid ? "#166534" : "#991B1B",
                                border: "1.5px solid #1C2430",
                                padding: "3px 9px",
                                borderRadius: "999px",
                                fontSize: "11px",
                                fontWeight: 800,
                              }}
                            >
                              {isValid ? (
                                <ShieldCheck style={{ width: "12px", height: "12px" }} />
                              ) : (
                                <ShieldAlert style={{ width: "12px", height: "12px" }} />
                              )}
                              {isValid ? "VALID" : "REVOKED"}
                            </span>
                          </td>
                          <td style={{ padding: "14px 16px", textAlign: "right" }}>
                            <div style={{ display: "inline-flex", gap: "8px", flexWrap: "wrap", justifyContent: "flex-end" }}>
                              <button
                                type="button"
                                onClick={() => setCertPreviewModal({ mode: "issued", cert })}
                                style={{
                                  ...SECONDARY_BTN_STYLE,
                                  background: "#C3F53C",
                                  color: "#1C2430",
                                }}
                              >
                                <Eye style={{ width: "12px", height: "12px" }} />
                                Preview
                              </button>
                              <a
                                href={`/verify/${encodeURIComponent(cert.code)}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                style={{
                                  ...SECONDARY_BTN_STYLE,
                                  textDecoration: "none",
                                  background: "#FAF8F5",
                                  color: "#1668E8",
                                }}
                              >
                                <ExternalLink style={{ width: "12px", height: "12px" }} />
                                Buka Verifikasi
                              </a>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => void handleToggleCertStatus(cert)}
                                style={{
                                  ...SECONDARY_BTN_STYLE,
                                  background: isValid ? "#FEE2E2" : "#DCFCE7",
                                  color: isValid ? "#991B1B" : "#166534",
                                  opacity: busy ? 0.6 : 1,
                                }}
                              >
                                {busy ? "..." : isValid ? "Cabut" : "Aktifkan"}
                              </button>
                            </div>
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

      {/* ================================================================= */}
      {/* MODAL: PREVIEW DESAIN / SERTIFIKAT RESMI                          */}
      {/* ================================================================= */}
      {certPreviewModal && (() => {
        const isSample = certPreviewModal.mode === "sample";
        const previewCert: OfficialCertificateData = isSample
          ? {
              code: "DWM-CERT-SAMPLE",
              recipientName: samplePreviewName.trim() || "Nama Member DentsWeb",
              courseTitle:
                "DentsWeb Motion All-Access: AI Motion Graphics & Visual Storytelling Mastery",
              totalLessons: 25,
              completedLessons: 25,
              issuedAt: sampleIssuedAt,
              memberId: "DWM-SAMPLE-001",
              status: "valid",
            }
          : {
              code: certPreviewModal.cert.code,
              recipientName: certPreviewModal.cert.recipientName,
              courseTitle:
                certPreviewModal.cert.courseTitle ||
                "DentsWeb Motion All-Access: AI Motion Graphics & Visual Storytelling Mastery",
              totalLessons: certPreviewModal.cert.totalLessons ?? 25,
              completedLessons:
                certPreviewModal.cert.completedLessons ?? certPreviewModal.cert.totalLessons ?? 25,
              issuedAt: certPreviewModal.cert.issuedAt,
              memberId: certPreviewModal.cert.memberId || certPreviewModal.cert.email,
              status: certPreviewModal.cert.status,
            };

        const isRevoked = !isSample && previewCert.status === "revoked";

        return (
          <div
            onClick={() => setCertPreviewModal(null)}
            style={{
              position: "fixed",
              inset: 0,
              background: "rgba(28, 36, 48, 0.72)",
              zIndex: 9999,
              display: "grid",
              placeItems: "center",
              padding: "16px",
            }}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              style={{
                width: "100%",
                maxWidth: "980px",
                maxHeight: "92vh",
                overflowY: "auto",
                background: "#FAF8F5",
                borderRadius: "24px",
                border: "3px solid #1C2430",
                boxShadow: "8px 8px 0px #1C2430",
                padding: "22px 24px",
                display: "grid",
                gap: "16px",
              }}
            >
              {/* MODAL HEADER */}
              <div
                style={{
                  display: "flex",
                  alignItems: "flex-start",
                  justifyContent: "space-between",
                  gap: "12px",
                  flexWrap: "wrap",
                }}
              >
                <div style={{ display: "grid", gap: "6px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                    <span
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "6px",
                        background: isSample ? "#C3F53C" : isRevoked ? "#FEE2E2" : "#DCFCE7",
                        color: isSample ? "#1C2430" : isRevoked ? "#991B1B" : "#166534",
                        border: "1.5px solid #1C2430",
                        borderRadius: "999px",
                        padding: "3px 10px",
                        fontSize: "11.5px",
                        fontWeight: 800,
                      }}
                    >
                      {isSample ? (
                        <Eye style={{ width: "13px", height: "13px" }} />
                      ) : isRevoked ? (
                        <ShieldAlert style={{ width: "13px", height: "13px" }} />
                      ) : (
                        <ShieldCheck style={{ width: "13px", height: "13px" }} />
                      )}
                      {isSample
                        ? "Preview Desain Sertifikat Resmi"
                        : isRevoked
                        ? `Sertifikat Dicabut · REVOKED (${previewCert.code})`
                        : `Sertifikat Resmi Terbit · VALID (${previewCert.code})`}
                    </span>
                  </div>
                  <h3 style={{ fontSize: "19px", fontWeight: 800, color: "#1C2430", margin: 0 }}>
                    {isSample
                      ? "Inspeksi Live Template Neo-Brutalist + Clay"
                      : `Pratinjau Sertifikat: ${previewCert.recipientName}`}
                  </h3>
                  {!isSample && (
                    <div
                      style={{
                        fontSize: "12.5px",
                        color: "#555F6D",
                        fontFamily: "var(--f-mono, monospace)",
                      }}
                    >
                      {certPreviewModal.cert.email} · Diterbitkan {formatDateTime(certPreviewModal.cert.issuedAt)}
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setCertPreviewModal(null)}
                  aria-label="Tutup pratinjau sertifikat"
                  style={{
                    ...SECONDARY_BTN_STYLE,
                    padding: "8px",
                    background: "#FFFFFF",
                  }}
                >
                  <X style={{ width: "16px", height: "16px" }} />
                </button>
              </div>

              {/* SAMPLE NAME INPUT */}
              {isSample && (
                <div
                  style={{
                    background: "#FFFFFF",
                    borderRadius: "14px",
                    border: "2px solid #1C2430",
                    padding: "12px 14px",
                    display: "flex",
                    alignItems: "center",
                    gap: "12px",
                    flexWrap: "wrap",
                  }}
                >
                  <label
                    htmlFor="cert-sample-preview-name"
                    style={{
                      fontSize: "12.5px",
                      fontWeight: 800,
                      color: "#1C2430",
                      whiteSpace: "nowrap",
                    }}
                  >
                    Nama Sampel Preview
                  </label>
                  <input
                    id="cert-sample-preview-name"
                    type="text"
                    value={samplePreviewName}
                    onChange={(e) => setSamplePreviewName(e.target.value)}
                    placeholder="Nama Member DentsWeb"
                    style={{ ...INPUT_STYLE, flex: "1 1 240px", maxWidth: "420px", padding: "8px 12px" }}
                  />
                  <span style={{ fontSize: "11.5px", color: "#555F6D", fontWeight: 600 }}>
                    Ketik nama panjang/pendek untuk menguji tata letak tipografi secara real-time.
                  </span>
                </div>
              )}

              {/* OFFICIAL CERTIFICATE LIVE CARD */}
              <OfficialCertificateCard
                recipientName={previewCert.recipientName}
                memberId={previewCert.memberId}
                completedCount={previewCert.completedLessons}
                totalLessons={previewCert.totalLessons}
                certificate={previewCert}
                readOnly={true}
              />

              {/* MODAL FOOTER */}
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  flexWrap: "wrap",
                  gap: "10px",
                  paddingTop: "8px",
                  borderTop: "1.5px dashed rgba(28,36,48,0.22)",
                }}
              >
                <span style={{ fontSize: "12px", color: "#555F6D", fontWeight: 600 }}>
                  {isSample
                    ? "Mode pratinjau desain — tidak menerbitkan atau mengubah data di registry."
                    : "Kredensial terdaftar di registry resmi dan dapat diverifikasi publik."}
                </span>

                <div style={{ display: "inline-flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                  {!isSample && (
                    <a
                      href={`/verify/${encodeURIComponent(previewCert.code)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ ...COBALT_BTN_STYLE, textDecoration: "none" }}
                    >
                      <ExternalLink style={{ width: "14px", height: "14px" }} />
                      <span>Buka Halaman Verifikasi (/verify/{previewCert.code})</span>
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => setCertPreviewModal(null)}
                    style={{ ...SECONDARY_BTN_STYLE, background: "#FFFFFF", padding: "8px 16px", fontSize: "13px" }}
                  >
                    Tutup
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
