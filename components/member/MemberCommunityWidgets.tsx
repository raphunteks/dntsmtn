"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileText,
  Film,
  Heart,
  MessageSquare,
  Palette,
  Pin,
  Plus,
  RefreshCw,
  Save,
  Send,
  ShieldCheck,
  Sparkles,
  Users,
  Video,
  X,
} from "lucide-react";
import type { StyleItem } from "@/data/lms-data";

export type ShowcasePlatform = "YouTube" | "TikTok" | "Instagram" | "Lainnya";

export interface ShowcaseItem {
  id: string;
  title: string;
  authorEmail: string;
  authorName: string;
  platform: ShowcasePlatform;
  videoUrl: string;
  styleUsed: string;
  description: string;
  status: "pending" | "approved" | "rejected";
  pinned?: boolean;
  likes: string[];
  createdAt: string;
}

export interface LessonQaItem {
  id: string;
  lessonId: string;
  lessonTitle: string;
  authorEmail: string;
  authorName: string;
  question: string;
  answer?: string;
  answeredBy?: string;
  answeredAt?: string;
  createdAt: string;
}

const SHOWCASE_PLATFORMS: ShowcasePlatform[] = [
  "YouTube",
  "TikTok",
  "Instagram",
  "Lainnya",
];

function getSafeExternalUrl(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

function formatShortDate(iso?: string): string {
  if (!iso) return "";
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
    return d.toLocaleDateString("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return iso.slice(0, 10);
  }
}

/* ============================================================================
 * 1. MEMBER SHOWCASE KARYA TAB
 * ============================================================================ */

export interface MemberShowcaseTabProps {
  styles: StyleItem[];
  currentUserEmail: string;
  onNotify?: (msg: string) => void;
}

export function MemberShowcaseTab({
  styles,
  currentUserEmail,
  onNotify,
}: MemberShowcaseTabProps) {
  const [items, setItems] = useState<ShowcaseItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [platformFilter, setPlatformFilter] = useState<"Semua" | ShowcasePlatform>("Semua");

  // Submission Form State
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState("");
  const [platform, setPlatform] = useState<ShowcasePlatform>("YouTube");
  const [videoUrl, setVideoUrl] = useState("");
  const [styleUsed, setStyleUsed] = useState(() => styles[0]?.name || "3D Isometric Clean");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);
  const [likingIds, setLikingIds] = useState<Record<string, boolean>>({});

  const normalizedEmail = currentUserEmail.trim().toLowerCase();

  useEffect(() => {
    if (!styleUsed && styles.length > 0) {
      setStyleUsed(styles[0].name);
    }
  }, [styles, styleUsed]);

  const fetchShowcase = async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await fetch("/api/community/showcase", { cache: "no-store" });
      const json = await res.json().catch(() => null);
      if (res.ok && json?.ok && Array.isArray(json.data)) {
        setItems(json.data as ShowcaseItem[]);
      } else {
        setLoadError(json?.message || "Gagal memuat galeri showcase karya.");
      }
    } catch {
      setLoadError("Tidak dapat terhubung ke server galeri showcase.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchShowcase();
  }, []);

  const visibleItems = useMemo(() => {
    const allowed = items.filter((item) => {
      const isOwner = item.authorEmail?.trim().toLowerCase() === normalizedEmail;
      if (item.status === "approved") return true;
      if (item.status === "pending" && isOwner) return true;
      return false;
    });

    const filtered =
      platformFilter === "Semua"
        ? allowed
        : allowed.filter((item) => item.platform === platformFilter);

    return [...filtered].sort((a, b) => {
      const pinDiff = Number(Boolean(b.pinned)) - Number(Boolean(a.pinned));
      if (pinDiff !== 0) return pinDiff;
      return (b.createdAt || "").localeCompare(a.createdAt || "");
    });
  }, [items, platformFilter, normalizedEmail]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSubmitSuccess(null);

    const cleanTitle = title.trim();
    const cleanUrl = videoUrl.trim();
    const cleanStyle = styleUsed.trim() || "Custom Motion";
    const cleanDesc = description.trim();

    if (cleanTitle.length < 3) {
      setFormError("Judul karya minimal 3 karakter.");
      return;
    }
    if (!getSafeExternalUrl(cleanUrl)) {
      setFormError("Masukkan link video yang valid dengan awalan https:// atau http://.");
      return;
    }
    if (cleanDesc.length < 10) {
      setFormError("Deskripsi singkat minimal 10 karakter agar member lain bisa belajar dari karyamu.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/community/showcase", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "submit",
          title: cleanTitle,
          platform,
          videoUrl: cleanUrl,
          styleUsed: cleanStyle,
          description: cleanDesc,
        }),
      });
      const json = await res.json().catch(() => null);
      if (res.ok && json?.ok) {
        if (Array.isArray(json.data)) {
          setItems(json.data as ShowcaseItem[]);
        } else if (json.data && typeof json.data === "object" && "id" in json.data) {
          setItems((prev) => [json.data as ShowcaseItem, ...prev]);
        } else {
          await fetchShowcase();
        }
        setTitle("");
        setVideoUrl("");
        setDescription("");
        setShowForm(false);
        const msg = "Karya berhasil dikirim dan menunggu persetujuan admin.";
        setSubmitSuccess(msg);
        onNotify?.(msg);
      } else {
        setFormError(json?.message || "Gagal mengirim karya showcase.");
      }
    } catch {
      setFormError("Terjadi kesalahan jaringan saat mengirim karya.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleLike = async (item: ShowcaseItem) => {
    if (item.status !== "approved" || likingIds[item.id]) return;

    const currentLikes = Array.isArray(item.likes) ? item.likes : [];
    const alreadyLiked = currentLikes.some(
      (em) => em.trim().toLowerCase() === normalizedEmail
    );
    const optimisticLikes = alreadyLiked
      ? currentLikes.filter((em) => em.trim().toLowerCase() !== normalizedEmail)
      : [...currentLikes, normalizedEmail];

    setLikingIds((prev) => ({ ...prev, [item.id]: true }));
    setItems((prev) =>
      prev.map((it) => (it.id === item.id ? { ...it, likes: optimisticLikes } : it))
    );

    try {
      const res = await fetch("/api/community/showcase", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "toggle_like", id: item.id }),
      });
      const json = await res.json().catch(() => null);
      if (res.ok && json?.ok) {
        if (Array.isArray(json.data)) {
          setItems(json.data as ShowcaseItem[]);
        } else if (json.data && typeof json.data === "object" && "id" in json.data) {
          const updated = json.data as ShowcaseItem;
          setItems((prev) => prev.map((it) => (it.id === updated.id ? updated : it)));
        }
      } else {
        setItems((prev) =>
          prev.map((it) => (it.id === item.id ? { ...it, likes: currentLikes } : it))
        );
        onNotify?.(json?.message || "Gagal memperbarui apresiasi karya.");
      }
    } catch {
      setItems((prev) =>
        prev.map((it) => (it.id === item.id ? { ...it, likes: currentLikes } : it))
      );
      onNotify?.("Terjadi kesalahan jaringan saat memberi apresiasi.");
    } finally {
      setLikingIds((prev) => ({ ...prev, [item.id]: false }));
    }
  };

  const platformBadgeColor = (pf: ShowcasePlatform) => {
    if (pf === "YouTube") return { bg: "#FEE2E2", color: "#991B1B" };
    if (pf === "TikTok") return { bg: "#E0F2FE", color: "#075985" };
    if (pf === "Instagram") return { bg: "#FCE7F3", color: "#9D174D" };
    return { bg: "#FAF8F5", color: "#1C2430" };
  };

  return (
    <div style={{ display: "grid", gap: "22px" }}>
      {/* HEADER BANNER */}
      <div
        style={{
          background: "var(--surface, #EBE6DC)",
          borderRadius: "24px",
          border: "2.5px solid #1C2430",
          boxShadow: "5px 5px 0px #1C2430",
          padding: "26px 28px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: "18px",
        }}
      >
        <div style={{ maxWidth: "660px" }}>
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
              marginBottom: "10px",
            }}
          >
            <Users style={{ width: "14px", height: "14px" }} />
            <span>Komunitas Kreator DentsWeb</span>
          </div>
          <h2
            style={{
              fontSize: "26px",
              fontWeight: 800,
              letterSpacing: "-0.03em",
              color: "#1C2430",
              margin: "0 0 6px",
            }}
          >
            Galeri Showcase Karya Member
          </h2>
          <p style={{ fontSize: "14px", color: "#555F6D", lineHeight: 1.5, margin: 0 }}>
            Pamerkan hasil render video motion kamu, bagikan gaya visual yang dipakai, dan saling beri apresiasi bersama sesama kreator DentsWeb.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setShowForm((prev) => !prev);
            setFormError(null);
          }}
          style={{
            background: showForm ? "#FFFFFF" : "#1C2430",
            color: showForm ? "#1C2430" : "#FFFFFF",
            border: "2px solid #1C2430",
            boxShadow: showForm ? "3px 3px 0px #1C2430" : "3px 3px 0px #C3F53C",
            padding: "11px 18px",
            borderRadius: "12px",
            fontWeight: 800,
            fontSize: "13.5px",
            cursor: "pointer",
            display: "inline-flex",
            alignItems: "center",
            gap: "8px",
            whiteSpace: "nowrap",
          }}
        >
          {showForm ? (
            <>
              <X style={{ width: "16px", height: "16px" }} />
              <span>Tutup Form Submit</span>
            </>
          ) : (
            <>
              <Plus style={{ width: "16px", height: "16px", color: "#C3F53C" }} />
              <span>+ Submit Karya Videomu</span>
            </>
          )}
        </button>
      </div>

      {/* SUCCESS BANNER */}
      {submitSuccess && (
        <div
          style={{
            background: "#ECFDF5",
            color: "#065F46",
            border: "2px solid #1C2430",
            boxShadow: "3px 3px 0px #1C2430",
            borderRadius: "16px",
            padding: "14px 18px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "12px",
            fontWeight: 700,
            fontSize: "13.5px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <CheckCircle2 style={{ width: "18px", height: "18px", color: "#10B981", flexShrink: 0 }} />
            <span>{submitSuccess}</span>
          </div>
          <button
            type="button"
            onClick={() => setSubmitSuccess(null)}
            aria-label="Tutup notifikasi"
            style={{
              background: "transparent",
              border: "none",
              color: "#065F46",
              cursor: "pointer",
              padding: "2px",
            }}
          >
            <X style={{ width: "16px", height: "16px" }} />
          </button>
        </div>
      )}

      {/* INLINE SUBMISSION FORM */}
      {showForm && (
        <form
          onSubmit={handleSubmit}
          style={{
            background: "#FAF8F5",
            borderRadius: "22px",
            border: "2.5px solid #1C2430",
            boxShadow: "5px 5px 0px #1C2430",
            padding: "24px",
            display: "grid",
            gap: "16px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "10px", flexWrap: "wrap" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <Film style={{ width: "18px", height: "18px", color: "#1668E8" }} />
              <h3 style={{ fontSize: "17px", fontWeight: 800, color: "#1C2430", margin: 0 }}>
                Submit Karya Video ke Galeri Showcase
              </h3>
            </div>
            <span
              style={{
                fontSize: "11.5px",
                fontWeight: 800,
                color: "#33425C",
                background: "#EBE6DC",
                border: "1.5px solid #1C2430",
                borderRadius: "8px",
                padding: "3px 9px",
              }}
            >
              Moderasi Admin Sebelum Tayang Publik
            </span>
          </div>

          {formError && (
            <div
              style={{
                background: "#FEF2F2",
                color: "#991B1B",
                border: "1.5px solid #EF4444",
                borderRadius: "10px",
                padding: "10px 14px",
                fontSize: "13px",
                fontWeight: 700,
                display: "flex",
                alignItems: "center",
                gap: "8px",
              }}
            >
              <AlertCircle style={{ width: "16px", height: "16px", flexShrink: 0 }} />
              <span>{formError}</span>
            </div>
          )}

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))", gap: "14px" }}>
            <div>
              <label style={{ display: "block", fontSize: "13px", fontWeight: 800, color: "#1C2430", marginBottom: "6px" }}>
                Judul Karya
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Contoh: Explainer AI 30 Detik Gaya Clay Isometric"
                style={{
                  width: "100%",
                  height: "42px",
                  padding: "0 12px",
                  borderRadius: "10px",
                  border: "2px solid #1C2430",
                  background: "#FFFFFF",
                  fontSize: "13.5px",
                  fontWeight: 600,
                  color: "#1C2430",
                  outline: "none",
                }}
              />
            </div>

            <div>
              <label style={{ display: "block", fontSize: "13px", fontWeight: 800, color: "#1C2430", marginBottom: "6px" }}>
                Platform
              </label>
              <select
                value={platform}
                onChange={(e) => setPlatform(e.target.value as ShowcasePlatform)}
                style={{
                  width: "100%",
                  height: "42px",
                  padding: "0 12px",
                  borderRadius: "10px",
                  border: "2px solid #1C2430",
                  background: "#FFFFFF",
                  fontSize: "13.5px",
                  fontWeight: 700,
                  color: "#1C2430",
                  outline: "none",
                }}
              >
                {SHOWCASE_PLATFORMS.map((pf) => (
                  <option key={pf} value={pf}>
                    {pf}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))", gap: "14px" }}>
            <div>
              <label style={{ display: "block", fontSize: "13px", fontWeight: 800, color: "#1C2430", marginBottom: "6px" }}>
                Link Video (https://...)
              </label>
              <input
                type="url"
                required
                value={videoUrl}
                onChange={(e) => setVideoUrl(e.target.value)}
                placeholder="https://youtube.com/shorts/... atau https://tiktok.com/..."
                style={{
                  width: "100%",
                  height: "42px",
                  padding: "0 12px",
                  borderRadius: "10px",
                  border: "2px solid #1C2430",
                  background: "#FFFFFF",
                  fontSize: "13.5px",
                  fontWeight: 600,
                  color: "#1C2430",
                  outline: "none",
                }}
              />
            </div>

            <div>
              <label style={{ display: "block", fontSize: "13px", fontWeight: 800, color: "#1C2430", marginBottom: "6px" }}>
                Gaya Visual yang Dipakai
              </label>
              <input
                type="text"
                list="showcase-style-datalist"
                required
                value={styleUsed}
                onChange={(e) => setStyleUsed(e.target.value)}
                placeholder="Pilih atau ketik nama gaya visual..."
                style={{
                  width: "100%",
                  height: "42px",
                  padding: "0 12px",
                  borderRadius: "10px",
                  border: "2px solid #1C2430",
                  background: "#FFFFFF",
                  fontSize: "13.5px",
                  fontWeight: 600,
                  color: "#1C2430",
                  outline: "none",
                }}
              />
              <datalist id="showcase-style-datalist">
                {styles.map((st) => (
                  <option key={st.id} value={st.name} />
                ))}
              </datalist>
            </div>
          </div>

          <div>
            <label style={{ display: "block", fontSize: "13px", fontWeight: 800, color: "#1C2430", marginBottom: "6px" }}>
              Deskripsi Singkat
            </label>
            <textarea
              required
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ceritakan konsep video, formula prompt, atau trik beat-sync yang kamu pakai..."
              style={{
                width: "100%",
                padding: "10px 12px",
                borderRadius: "10px",
                border: "2px solid #1C2430",
                background: "#FFFFFF",
                fontSize: "13.5px",
                fontWeight: 500,
                color: "#1C2430",
                outline: "none",
                resize: "vertical",
                lineHeight: 1.5,
              }}
            />
          </div>

          <div style={{ display: "flex", alignItems: "center", justifyContent: "flex-end", gap: "10px", flexWrap: "wrap" }}>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              style={{
                background: "#FFFFFF",
                color: "#1C2430",
                border: "2px solid #1C2430",
                padding: "9px 16px",
                borderRadius: "10px",
                fontWeight: 700,
                fontSize: "13px",
                cursor: "pointer",
              }}
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting}
              style={{
                background: "#C3F53C",
                color: "#1C2430",
                border: "2px solid #1C2430",
                boxShadow: "3px 3px 0px #1C2430",
                padding: "9px 18px",
                borderRadius: "10px",
                fontWeight: 800,
                fontSize: "13.5px",
                cursor: submitting ? "not-allowed" : "pointer",
                opacity: submitting ? 0.7 : 1,
                display: "inline-flex",
                alignItems: "center",
                gap: "7px",
              }}
            >
              {submitting ? (
                <RefreshCw style={{ width: "15px", height: "15px" }} className="animate-spin" />
              ) : (
                <Send style={{ width: "15px", height: "15px" }} />
              )}
              <span>{submitting ? "Mengirim Karya..." : "Kirim Karya ke Showcase"}</span>
            </button>
          </div>
        </form>
      )}

      {/* PLATFORM FILTER PILLS */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "12px" }}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
          {(["Semua", ...SHOWCASE_PLATFORMS] as const).map((pf) => {
            const active = platformFilter === pf;
            return (
              <button
                key={pf}
                type="button"
                onClick={() => setPlatformFilter(pf)}
                style={{
                  padding: "7px 14px",
                  borderRadius: "10px",
                  border: active ? "2px solid #1C2430" : "1.5px solid rgba(28,36,48,0.22)",
                  background: active ? "#C3F53C" : "#FFFFFF",
                  color: "#1C2430",
                  boxShadow: active ? "2px 2px 0px #1C2430" : "none",
                  fontWeight: active ? 800 : 700,
                  fontSize: "12.5px",
                  cursor: "pointer",
                }}
              >
                {pf}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => void fetchShowcase()}
          style={{
            background: "#FFFFFF",
            color: "#1C2430",
            border: "1.5px solid #1C2430",
            borderRadius: "10px",
            padding: "6px 12px",
            fontSize: "12px",
            fontWeight: 700,
            cursor: "pointer",
            display: "inline-flex",
            alignItems: "center",
            gap: "6px",
          }}
        >
          <RefreshCw style={{ width: "13px", height: "13px" }} className={loading ? "animate-spin" : ""} />
          <span>Muat Ulang ({visibleItems.length})</span>
        </button>
      </div>

      {/* GALLERY CONTENT */}
      {loading ? (
        <div
          style={{
            background: "#FAF8F5",
            borderRadius: "20px",
            border: "2px solid #1C2430",
            padding: "40px 24px",
            textAlign: "center",
            color: "#555F6D",
            fontWeight: 700,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: "10px",
          }}
        >
          <RefreshCw style={{ width: "22px", height: "22px", color: "#1C2430" }} className="animate-spin" />
          <span>Memuat galeri karya member...</span>
        </div>
      ) : loadError ? (
        <div
          style={{
            background: "#FEF2F2",
            color: "#991B1B",
            borderRadius: "18px",
            border: "2px solid #1C2430",
            padding: "24px",
            textAlign: "center",
            fontWeight: 700,
            fontSize: "14px",
          }}
        >
          {loadError}
        </div>
      ) : visibleItems.length === 0 ? (
        <div
          style={{
            background: "#FAF8F5",
            borderRadius: "22px",
            border: "2.5px dashed rgba(28,36,48,0.35)",
            padding: "44px 24px",
            textAlign: "center",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: "12px",
          }}
        >
          <span
            style={{
              width: "52px",
              height: "52px",
              borderRadius: "14px",
              background: "#C3F53C",
              border: "2px solid #1C2430",
              boxShadow: "3px 3px 0px #1C2430",
              display: "grid",
              placeItems: "center",
            }}
          >
            <Video style={{ width: "24px", height: "24px", color: "#1C2430" }} />
          </span>
          <h3 style={{ fontSize: "18px", fontWeight: 800, color: "#1C2430", margin: 0 }}>
            {platformFilter === "Semua"
              ? "Jadilah Kreator Pertama di Galeri Showcase!"
              : `Belum Ada Karya untuk Platform ${platformFilter}`}
          </h3>
          <p style={{ fontSize: "13.5px", color: "#555F6D", maxWidth: "460px", lineHeight: 1.5, margin: 0 }}>
            Bagikan video motion pertamamu agar member lain bisa melihat eksplorasi gaya visualmu dan memberikan apresiasi.
          </p>
          <button
            type="button"
            onClick={() => setShowForm(true)}
            style={{
              background: "#1C2430",
              color: "#FFFFFF",
              border: "2px solid #1C2430",
              boxShadow: "3px 3px 0px #C3F53C",
              padding: "10px 18px",
              borderRadius: "12px",
              fontWeight: 800,
              fontSize: "13.5px",
              cursor: "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: "7px",
              marginTop: "4px",
            }}
          >
            <Plus style={{ width: "15px", height: "15px", color: "#C3F53C" }} />
            <span>Submit Karya Pertamamu</span>
          </button>
        </div>
      ) : (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
            gap: "18px",
          }}
        >
          {visibleItems.map((item) => {
            const likes = Array.isArray(item.likes) ? item.likes : [];
            const isLiked = likes.some(
              (em) => em.trim().toLowerCase() === normalizedEmail
            );
            const isPending = item.status === "pending";
            const safeUrl = getSafeExternalUrl(item.videoUrl);
            const pfColors = platformBadgeColor(item.platform);

            return (
              <div
                key={item.id}
                style={{
                  background: "var(--surface, #EBE6DC)",
                  borderRadius: "20px",
                  border: item.pinned ? "2.5px solid #1668E8" : "2px solid #1C2430",
                  boxShadow: item.pinned ? "4px 4px 0px #1668E8" : "4px 4px 0px #1C2430",
                  padding: "20px",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  gap: "14px",
                }}
              >
                <div style={{ display: "grid", gap: "10px" }}>
                  {/* TOP BADGES */}
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px", flexWrap: "wrap" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap" }}>
                      {item.pinned && (
                        <span
                          style={{
                            background: "#1668E8",
                            color: "#FFFFFF",
                            border: "1.5px solid #1C2430",
                            padding: "2px 8px",
                            borderRadius: "6px",
                            fontSize: "10.5px",
                            fontWeight: 800,
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "4px",
                          }}
                        >
                          <Pin style={{ width: "11px", height: "11px" }} />
                          <span>Pilihan Mentor</span>
                        </span>
                      )}
                      {isPending && (
                        <span
                          style={{
                            background: "#FEF3C7",
                            color: "#92400E",
                            border: "1.5px solid #1C2430",
                            padding: "2px 8px",
                            borderRadius: "6px",
                            fontSize: "10.5px",
                            fontWeight: 800,
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "4px",
                          }}
                        >
                          <Clock style={{ width: "11px", height: "11px" }} />
                          <span>Menunggu Persetujuan</span>
                        </span>
                      )}
                      <span
                        style={{
                          background: pfColors.bg,
                          color: pfColors.color,
                          border: "1.5px solid #1C2430",
                          padding: "2px 8px",
                          borderRadius: "6px",
                          fontSize: "10.5px",
                          fontWeight: 800,
                        }}
                      >
                        {item.platform}
                      </span>
                    </div>

                    {item.createdAt && (
                      <span style={{ fontSize: "11px", fontWeight: 700, color: "#555F6D" }}>
                        {formatShortDate(item.createdAt)}
                      </span>
                    )}
                  </div>

                  {/* TITLE & AUTHOR */}
                  <div>
                    <h3 style={{ fontSize: "17px", fontWeight: 800, color: "#1C2430", margin: "0 0 4px", lineHeight: 1.3 }}>
                      {item.title}
                    </h3>
                    <div style={{ fontSize: "12.5px", fontWeight: 700, color: "#33425C" }}>
                      Oleh {item.authorName || "Member DentsWeb"}
                    </div>
                  </div>

                  {/* STYLE USED PILL */}
                  <div>
                    <span
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "5px",
                        background: "#FAF8F5",
                        color: "#1C2430",
                        border: "1.5px solid #1C2430",
                        borderRadius: "8px",
                        padding: "3px 9px",
                        fontSize: "11.5px",
                        fontWeight: 800,
                      }}
                    >
                      <Palette style={{ width: "12px", height: "12px", color: "#1668E8" }} />
                      <span>{item.styleUsed}</span>
                    </span>
                  </div>

                  {/* DESCRIPTION */}
                  <p
                    style={{
                      fontSize: "13px",
                      color: "#33425C",
                      lineHeight: 1.5,
                      margin: 0,
                      background: "#FAF8F5",
                      border: "1px solid rgba(28,36,48,0.14)",
                      borderRadius: "10px",
                      padding: "10px 12px",
                    }}
                  >
                    {item.description}
                  </p>
                </div>

                {/* FOOTER ACTIONS */}
                <div style={{ display: "flex", alignItems: "center", gap: "8px", paddingTop: "4px" }}>
                  {safeUrl ? (
                    <a
                      href={safeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{
                        flex: 1,
                        background: "#1668E8",
                        color: "#FFFFFF",
                        border: "2px solid #1C2430",
                        boxShadow: "2px 2px 0px #1C2430",
                        borderRadius: "10px",
                        padding: "9px 12px",
                        fontSize: "12.5px",
                        fontWeight: 800,
                        textDecoration: "none",
                        display: "inline-flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: "6px",
                      }}
                    >
                      <ExternalLink style={{ width: "14px", height: "14px" }} />
                      <span>Tonton Karya</span>
                    </a>
                  ) : (
                    <span
                      style={{
                        flex: 1,
                        background: "#FAF8F5",
                        color: "#6B7280",
                        border: "1.5px solid #1C2430",
                        borderRadius: "10px",
                        padding: "9px 12px",
                        fontSize: "12px",
                        fontWeight: 700,
                        textAlign: "center",
                      }}
                    >
                      Tautan tidak valid
                    </span>
                  )}

                  <button
                    type="button"
                    disabled={isPending || Boolean(likingIds[item.id])}
                    onClick={() => void handleToggleLike(item)}
                    title={isPending ? "Apresiasi aktif setelah karya disetujui admin" : "Beri apresiasi karya ini"}
                    style={{
                      background: isLiked ? "#C3F53C" : "#FFFFFF",
                      color: "#1C2430",
                      border: "2px solid #1C2430",
                      boxShadow: isPending ? "none" : "2px 2px 0px #1C2430",
                      borderRadius: "10px",
                      padding: "9px 13px",
                      fontSize: "12.5px",
                      fontWeight: 800,
                      cursor: isPending ? "not-allowed" : "pointer",
                      opacity: isPending ? 0.55 : 1,
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "6px",
                      flexShrink: 0,
                    }}
                  >
                    <Heart
                      style={{
                        width: "14px",
                        height: "14px",
                        color: isLiked ? "#DC2626" : "#1C2430",
                        fill: isLiked ? "#DC2626" : "none",
                      }}
                    />
                    <span>{likes.length}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ============================================================================
 * 2. MEMBER LESSON NOTES & Q&A PANEL (INSIDE TAB KELAS)
 * ============================================================================ */

export interface MemberLessonNotesAndQaProps {
  lessonId: string;
  lessonTitle: string;
  initialNote: string;
  onNoteSaved: (lessonId: string, note: string) => void;
}

export function MemberLessonNotesAndQa({
  lessonId,
  lessonTitle,
  initialNote,
  onNoteSaved,
}: MemberLessonNotesAndQaProps) {
  const [activeSubTab, setActiveSubTab] = useState<"notes" | "qa">("notes");

  // Private Notes State
  const [noteDraft, setNoteDraft] = useState(initialNote);
  const [savingNote, setSavingNote] = useState(false);
  const [noteSavedCloud, setNoteSavedCloud] = useState(Boolean(initialNote));
  const [noteError, setNoteError] = useState<string | null>(null);

  // Lesson Q&A State
  const [qaItems, setQaItems] = useState<LessonQaItem[]>([]);
  const [loadingQa, setLoadingQa] = useState(false);
  const [qaError, setQaError] = useState<string | null>(null);
  const [questionText, setQuestionText] = useState("");
  const [submittingQa, setSubmittingQa] = useState(false);
  const [qaSuccess, setQaSuccess] = useState<string | null>(null);

  // Sync draft when lesson changes
  useEffect(() => {
    setNoteDraft(initialNote || "");
    setNoteSavedCloud(Boolean(initialNote && initialNote.trim().length > 0));
    setNoteError(null);
  }, [lessonId, initialNote]);

  // Fetch Lesson Q&A whenever lessonId changes
  useEffect(() => {
    let active = true;
    setLoadingQa(true);
    setQaError(null);
    setQaSuccess(null);

    fetch(`/api/community/qa?lessonId=${encodeURIComponent(lessonId)}`, {
      cache: "no-store",
    })
      .then((res) => res.json().catch(() => null).then((json) => ({ ok: res.ok, json })))
      .then(({ ok, json }) => {
        if (!active) return;
        if (ok && json?.ok && Array.isArray(json.data)) {
          setQaItems(json.data as LessonQaItem[]);
        } else {
          setQaItems([]);
          if (json?.message) setQaError(json.message);
        }
      })
      .catch(() => {
        if (active) {
          setQaItems([]);
          setQaError("Gagal memuat diskusi Q&A untuk materi ini.");
        }
      })
      .finally(() => {
        if (active) setLoadingQa(false);
      });

    return () => {
      active = false;
    };
  }, [lessonId]);

  const handleSaveNote = async () => {
    setSavingNote(true);
    setNoteError(null);
    try {
      const res = await fetch("/api/lms/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "save_lesson_note",
          lessonId,
          note: noteDraft,
        }),
      });
      const json = await res.json().catch(() => null);
      if (res.ok && json?.ok) {
        onNoteSaved(lessonId, noteDraft);
        setNoteSavedCloud(true);
      } else {
        setNoteError(json?.message || "Gagal menyimpan catatan ke cloud.");
      }
    } catch {
      setNoteError("Terjadi kesalahan jaringan saat menyimpan catatan.");
    } finally {
      setSavingNote(false);
    }
  };

  const handleSubmitQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanQ = questionText.trim();
    if (cleanQ.length < 5) {
      setQaError("Tulis pertanyaan minimal 5 karakter agar mentor mudah membantu.");
      return;
    }

    setSubmittingQa(true);
    setQaError(null);
    setQaSuccess(null);

    try {
      const res = await fetch("/api/community/qa", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lessonId,
          lessonTitle,
          question: cleanQ,
        }),
      });
      const json = await res.json().catch(() => null);
      if (res.ok && json?.ok) {
        if (Array.isArray(json.data)) {
          setQaItems(json.data as LessonQaItem[]);
        } else if (json.data && typeof json.data === "object" && "id" in json.data) {
          setQaItems((prev) => [json.data as LessonQaItem, ...prev]);
        } else {
          // Re-fetch to keep in sync
          const refetch = await fetch(
            `/api/community/qa?lessonId=${encodeURIComponent(lessonId)}`,
            { cache: "no-store" }
          );
          const refetchJson = await refetch.json().catch(() => null);
          if (refetch.ok && refetchJson?.ok && Array.isArray(refetchJson.data)) {
            setQaItems(refetchJson.data as LessonQaItem[]);
          }
        }
        setQuestionText("");
        setQaSuccess("Pertanyaanmu berhasil dikirim! Mentor akan membalas di materi ini.");
      } else {
        setQaError(json?.message || "Gagal mengirim pertanyaan.");
      }
    } catch {
      setQaError("Terjadi kesalahan jaringan saat mengirim pertanyaan.");
    } finally {
      setSubmittingQa(false);
    }
  };

  const isDirty = noteDraft !== (initialNote || "");

  return (
    <div
      style={{
        background: "#FAF8F5",
        borderRadius: "18px",
        border: "2px solid #1C2430",
        boxShadow: "3px 3px 0px #1C2430",
        overflow: "hidden",
      }}
    >
      {/* 2-SUB-TAB HEADER */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "8px",
          padding: "12px 14px",
          background: "#EBE6DC",
          borderBottom: "2px solid #1C2430",
          flexWrap: "wrap",
        }}
      >
        <button
          type="button"
          onClick={() => setActiveSubTab("notes")}
          style={{
            padding: "8px 14px",
            borderRadius: "10px",
            border: activeSubTab === "notes" ? "2px solid #1C2430" : "1.5px solid rgba(28,36,48,0.22)",
            background: activeSubTab === "notes" ? "#C3F53C" : "#FFFFFF",
            color: "#1C2430",
            boxShadow: activeSubTab === "notes" ? "2px 2px 0px #1C2430" : "none",
            fontWeight: 800,
            fontSize: "12.5px",
            cursor: "pointer",
            display: "inline-flex",
            alignItems: "center",
            gap: "6px",
          }}
        >
          <FileText style={{ width: "14px", height: "14px" }} />
          <span>Catatan Pribadi</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab("qa")}
          style={{
            padding: "8px 14px",
            borderRadius: "10px",
            border: activeSubTab === "qa" ? "2px solid #1C2430" : "1.5px solid rgba(28,36,48,0.22)",
            background: activeSubTab === "qa" ? "#C3F53C" : "#FFFFFF",
            color: "#1C2430",
            boxShadow: activeSubTab === "qa" ? "2px 2px 0px #1C2430" : "none",
            fontWeight: 800,
            fontSize: "12.5px",
            cursor: "pointer",
            display: "inline-flex",
            alignItems: "center",
            gap: "6px",
          }}
        >
          <MessageSquare style={{ width: "14px", height: "14px" }} />
          <span>Diskusi &amp; Q&amp;A Materi ({qaItems.length})</span>
        </button>
      </div>

      {/* SUB-TAB 1: CATATAN PRIBADI */}
      {activeSubTab === "notes" && (
        <div style={{ padding: "18px", display: "grid", gap: "12px" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "8px" }}>
            <div>
              <div style={{ fontSize: "14px", fontWeight: 800, color: "#1C2430" }}>
                Catatan Belajar — {lessonTitle}
              </div>
              <div style={{ fontSize: "12px", fontWeight: 600, color: "#555F6D" }}>
                Catatan pribadi ini hanya terlihat oleh akunmu dan tersinkronisasi lintas perangkat.
              </div>
            </div>

            {noteSavedCloud && !isDirty && (
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "5px",
                  background: "#DCFCE7",
                  color: "#166534",
                  border: "1.5px solid #1C2430",
                  borderRadius: "8px",
                  padding: "4px 10px",
                  fontSize: "11.5px",
                  fontWeight: 800,
                }}
              >
                <CheckCircle2 style={{ width: "13px", height: "13px" }} />
                <span>Tersimpan di Upstash Redis</span>
              </span>
            )}
          </div>

          {noteError && (
            <div
              style={{
                background: "#FEF2F2",
                color: "#991B1B",
                border: "1.5px solid #EF4444",
                borderRadius: "10px",
                padding: "8px 12px",
                fontSize: "12.5px",
                fontWeight: 700,
              }}
            >
              {noteError}
            </div>
          )}

          <textarea
            rows={4}
            value={noteDraft}
            onChange={(e) => {
              setNoteDraft(e.target.value);
              setNoteSavedCloud(false);
            }}
            placeholder="Tulis poin penting, timestamp favorit, atau ide prompt dari lesson ini..."
            style={{
              width: "100%",
              padding: "12px 14px",
              borderRadius: "12px",
              border: "2px solid #1C2430",
              background: "#FFFFFF",
              fontSize: "13.5px",
              fontWeight: 500,
              color: "#1C2430",
              lineHeight: 1.55,
              outline: "none",
              resize: "vertical",
            }}
          />

          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "10px" }}>
            <span style={{ fontSize: "12px", fontWeight: 600, color: "#555F6D" }}>
              {isDirty ? "Ada perubahan yang belum disimpan" : "Semua catatan sinkron dengan cloud"}
            </span>
            <button
              type="button"
              disabled={savingNote}
              onClick={() => void handleSaveNote()}
              style={{
                background: "#1C2430",
                color: "#FFFFFF",
                border: "2px solid #1C2430",
                boxShadow: "2px 2px 0px #C3F53C",
                padding: "9px 16px",
                borderRadius: "10px",
                fontWeight: 800,
                fontSize: "13px",
                cursor: savingNote ? "not-allowed" : "pointer",
                opacity: savingNote ? 0.7 : 1,
                display: "inline-flex",
                alignItems: "center",
                gap: "7px",
              }}
            >
              {savingNote ? (
                <RefreshCw style={{ width: "14px", height: "14px", color: "#C3F53C" }} className="animate-spin" />
              ) : (
                <Save style={{ width: "14px", height: "14px", color: "#C3F53C" }} />
              )}
              <span>{savingNote ? "Menyimpan..." : "Simpan Catatan ke Cloud"}</span>
            </button>
          </div>
        </div>
      )}

      {/* SUB-TAB 2: DISKUSI & Q&A MATERI */}
      {activeSubTab === "qa" && (
        <div style={{ padding: "18px", display: "grid", gap: "16px" }}>
          {/* ASK QUESTION FORM */}
          <form
            onSubmit={handleSubmitQuestion}
            style={{
              background: "#FFFFFF",
              borderRadius: "14px",
              border: "2px solid #1C2430",
              padding: "14px",
              display: "grid",
              gap: "10px",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "7px", fontSize: "13.5px", fontWeight: 800, color: "#1C2430" }}>
              <Sparkles style={{ width: "15px", height: "15px", color: "#1668E8" }} />
              <span>Ajukan Pertanyaan untuk Materi Ini</span>
            </div>

            {qaError && (
              <div
                style={{
                  background: "#FEF2F2",
                  color: "#991B1B",
                  border: "1.5px solid #EF4444",
                  borderRadius: "8px",
                  padding: "8px 10px",
                  fontSize: "12.5px",
                  fontWeight: 700,
                }}
              >
                {qaError}
              </div>
            )}

            {qaSuccess && (
              <div
                style={{
                  background: "#ECFDF5",
                  color: "#065F46",
                  border: "1.5px solid #10B981",
                  borderRadius: "8px",
                  padding: "8px 10px",
                  fontSize: "12.5px",
                  fontWeight: 700,
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                }}
              >
                <CheckCircle2 style={{ width: "15px", height: "15px", flexShrink: 0 }} />
                <span>{qaSuccess}</span>
              </div>
            )}

            <textarea
              rows={2}
              value={questionText}
              onChange={(e) => setQuestionText(e.target.value)}
              placeholder={`Tanyakan kendala teknis, prompt, atau praktik dari ${lessonTitle}...`}
              style={{
                width: "100%",
                padding: "10px 12px",
                borderRadius: "10px",
                border: "1.5px solid #1C2430",
                background: "#FAF8F5",
                fontSize: "13px",
                fontWeight: 500,
                color: "#1C2430",
                outline: "none",
                resize: "vertical",
              }}
            />

            <div style={{ display: "flex", justifyContent: "flex-end" }}>
              <button
                type="submit"
                disabled={submittingQa}
                style={{
                  background: "#1668E8",
                  color: "#FFFFFF",
                  border: "2px solid #1C2430",
                  boxShadow: "2px 2px 0px #1C2430",
                  padding: "8px 16px",
                  borderRadius: "10px",
                  fontWeight: 800,
                  fontSize: "12.5px",
                  cursor: submittingQa ? "not-allowed" : "pointer",
                  opacity: submittingQa ? 0.7 : 1,
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                }}
              >
                {submittingQa ? (
                  <RefreshCw style={{ width: "14px", height: "14px" }} className="animate-spin" />
                ) : (
                  <Send style={{ width: "14px", height: "14px" }} />
                )}
                <span>{submittingQa ? "Mengirim..." : "Kirim Pertanyaan"}</span>
              </button>
            </div>
          </form>

          {/* Q&A LIST */}
          {loadingQa ? (
            <div style={{ textAlign: "center", padding: "20px", fontSize: "13px", fontWeight: 700, color: "#555F6D" }}>
              Memuat diskusi materi...
            </div>
          ) : qaItems.length === 0 ? (
            <div
              style={{
                background: "#FFFFFF",
                border: "1.5px dashed rgba(28,36,48,0.3)",
                borderRadius: "14px",
                padding: "22px 16px",
                textAlign: "center",
                fontSize: "13px",
                fontWeight: 700,
                color: "#555F6D",
              }}
            >
              Belum ada pertanyaan untuk materi ini. Punya kendala saat praktik? Tanyakan lewat formulir di atas!
            </div>
          ) : (
            <div style={{ display: "grid", gap: "12px" }}>
              {qaItems.map((qa) => (
                <div
                  key={qa.id}
                  style={{
                    background: "#FFFFFF",
                    borderRadius: "14px",
                    border: "2px solid #1C2430",
                    boxShadow: "2px 2px 0px #1C2430",
                    padding: "14px 16px",
                    display: "grid",
                    gap: "10px",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px", flexWrap: "wrap" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                      <span style={{ fontSize: "13px", fontWeight: 800, color: "#1C2430" }}>
                        {qa.authorName || "Member"}
                      </span>
                      <span style={{ fontSize: "11.5px", fontWeight: 600, color: "#6B7280" }}>
                        {formatShortDate(qa.createdAt)}
                      </span>
                    </div>
                    <span
                      style={{
                        background: qa.answer ? "#C3F53C" : "#EBE6DC",
                        color: "#1C2430",
                        border: "1.5px solid #1C2430",
                        borderRadius: "6px",
                        padding: "2px 8px",
                        fontSize: "10.5px",
                        fontWeight: 800,
                      }}
                    >
                      {qa.answer ? "Dijawab Mentor" : "Menunggu Jawaban"}
                    </span>
                  </div>

                  <p style={{ fontSize: "13.5px", fontWeight: 600, color: "#1C2430", lineHeight: 1.5, margin: 0, whiteSpace: "pre-wrap" }}>
                    {qa.question}
                  </p>

                  {qa.answer && (
                    <div
                      style={{
                        background: "rgba(195, 245, 60, 0.24)",
                        border: "2px solid #C3F53C",
                        borderLeft: "4px solid #1C2430",
                        borderRadius: "12px",
                        padding: "12px 14px",
                        display: "grid",
                        gap: "6px",
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "6px" }}>
                        <span
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "5px",
                            background: "#1C2430",
                            color: "#C3F53C",
                            padding: "2px 8px",
                            borderRadius: "6px",
                            fontSize: "11px",
                            fontWeight: 800,
                          }}
                        >
                          <ShieldCheck style={{ width: "12px", height: "12px" }} />
                          <span>Jawaban Mentor{qa.answeredBy ? ` · ${qa.answeredBy}` : ""}</span>
                        </span>
                        {qa.answeredAt && (
                          <span style={{ fontSize: "11px", fontWeight: 700, color: "#33425C" }}>
                            {formatShortDate(qa.answeredAt)}
                          </span>
                        )}
                      </div>
                      <p style={{ fontSize: "13px", fontWeight: 600, color: "#1C2430", lineHeight: 1.55, margin: 0, whiteSpace: "pre-wrap" }}>
                        {qa.answer}
                      </p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
