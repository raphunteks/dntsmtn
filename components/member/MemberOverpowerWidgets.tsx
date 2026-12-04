"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  Award,
  BookA,
  Check,
  CheckCircle2,
  ChevronRight,
  Code2,
  Copy,
  Download,
  ExternalLink,
  Film,
  Flame,
  FolderHeart,
  History,
  Home,
  Layers,
  Palette,
  Search,
  Sparkles,
  Star,
  Terminal,
  User,
  X,
  Zap,
} from "lucide-react";
import type {
  EffectItem,
  KamusItem,
  LessonItem,
  ModuleItem,
  PromptItem,
  StyleItem,
  UpdateItem,
} from "@/data/lms-data";

const DEFAULT_INSTALL_PROMPT = `Pasang dan aktifkan skill resmi DentsWeb Motion (Remotion Beat-Sync Engine) di workspace ini.
1. Verifikasi Node.js >= 18 dan FFmpeg tersedia di terminal.
2. Inisialisasi template komposisi Remotion 1080p 60fps dengan spring physics dan beat-sync.
3. Konfirmasi perintah /video-gerak siap dijalankan dengan daftar 88 gaya visual & 51 VFX.`;

/* ============================================================================
 * 1. MEMBER CMD+K GLOBAL SEARCH MODAL
 * ============================================================================ */

export interface MemberCmdKModalProps {
  open: boolean;
  onClose: () => void;
  modules: ModuleItem[];
  prompts: PromptItem[];
  styles: StyleItem[];
  kamus: KamusItem[];
  effects: EffectItem[];
  onSelectTab: (tabId: string) => void;
  onSelectLesson: (lesson: LessonItem) => void;
}

interface CmdKResult {
  id: string;
  category: "Navigasi" | "Lesson" | "Prompt" | "Style" | "Kamus" | "VFX";
  title: string;
  subtitle: string;
  tabId: string;
  lesson?: LessonItem;
}

const MEMBER_QUICK_TABS: { id: string; label: string; subtitle: string }[] = [
  { id: "beranda", label: "Beranda", subtitle: "Ringkasan progres, streak, dan peta jalan belajar" },
  { id: "kelas", label: "Kurikulum (8 Modul)", subtitle: "Video pembelajaran, ringkasan, dan checklist praktik" },
  { id: "kamus", label: "Kamus Motion", subtitle: "Glosarium istilah animasi dan fisika gerak Remotion" },
  { id: "racik", label: "Racik Studio", subtitle: "Generator formula prompt dan My Library pribadi" },
  { id: "prompts", label: "56 Prompts Vault", subtitle: "Koleksi prompt siap pakai + pengisian variabel instan" },
  { id: "styles", label: "88 Styles Lab", subtitle: "Katalog preset gaya visual 3D, analog, anime, editorial" },
  { id: "efek", label: "51 VFX Pustaka", subtitle: "Preset efek visual dan sound effect video pendek" },
  { id: "showcase", label: "Showcase Karya", subtitle: "Galeri karya video member & komunitas" },
  { id: "unduh", label: "Download Skill", subtitle: "Panduan instalasi 3 langkah & install prompt terbaru" },
  { id: "updates", label: "Changelog & Update", subtitle: "Riwayat rilis fitur, modul, dan pembaruan engine" },
  { id: "akun", label: "Akun Saya", subtitle: "Profil member, sertifikat resmi, kata sandi, dan HWID" },
];

export function MemberCmdKModal({
  open,
  onClose,
  modules,
  prompts,
  styles,
  kamus,
  effects,
  onSelectTab,
  onSelectLesson,
}: MemberCmdKModalProps) {
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQuery("");
      setActiveIndex(0);
      const timer = setTimeout(() => {
        inputRef.current?.focus();
      }, 20);
      return () => clearTimeout(timer);
    }
  }, [open]);

  const results = useMemo<CmdKResult[]>(() => {
    const q = query.trim().toLowerCase();
    const list: CmdKResult[] = [];

    // 1. Member Tabs
    for (const tab of MEMBER_QUICK_TABS) {
      if (
        !q ||
        tab.label.toLowerCase().includes(q) ||
        tab.subtitle.toLowerCase().includes(q) ||
        tab.id.toLowerCase().includes(q)
      ) {
        list.push({
          id: `tab-${tab.id}`,
          category: "Navigasi",
          title: tab.label,
          subtitle: tab.subtitle,
          tabId: tab.id,
        });
      }
    }

    if (!q) {
      // Show first 4 lessons as quick resume suggestions when query is empty
      let added = 0;
      for (const mod of modules) {
        for (const lesson of mod.lessons) {
          if (added >= 4) break;
          list.push({
            id: `les-${lesson.id}`,
            category: "Lesson",
            title: `${lesson.code} · ${lesson.title}`,
            subtitle: `Modul ${mod.code}: ${mod.title} (${lesson.duration})`,
            tabId: "kelas",
            lesson,
          });
          added += 1;
        }
        if (added >= 4) break;
      }
      return list;
    }

    // 2. Lessons
    let lessonCount = 0;
    for (const mod of modules) {
      for (const lesson of mod.lessons) {
        if (lessonCount >= 6) break;
        if (
          lesson.title.toLowerCase().includes(q) ||
          lesson.code.toLowerCase().includes(q) ||
          mod.title.toLowerCase().includes(q)
        ) {
          list.push({
            id: `les-${lesson.id}`,
            category: "Lesson",
            title: `${lesson.code} · ${lesson.title}`,
            subtitle: `Modul ${mod.code}: ${mod.title} · ${lesson.duration}`,
            tabId: "kelas",
            lesson,
          });
          lessonCount += 1;
        }
      }
    }

    // 3. Prompts
    let promptCount = 0;
    for (const pr of prompts) {
      if (promptCount >= 6) break;
      if (
        pr.title.toLowerCase().includes(q) ||
        pr.text.toLowerCase().includes(q) ||
        pr.stage.toLowerCase().includes(q) ||
        pr.number.toLowerCase().includes(q) ||
        pr.tags.some((t) => t.toLowerCase().includes(q))
      ) {
        list.push({
          id: `pr-${pr.id}`,
          category: "Prompt",
          title: `#${pr.number} ${pr.title}`,
          subtitle: `Tahap ${pr.stage} · ${pr.text.slice(0, 72)}`,
          tabId: "prompts",
        });
        promptCount += 1;
      }
    }

    // 4. Styles
    let styleCount = 0;
    for (const st of styles) {
      if (styleCount >= 6) break;
      if (
        st.name.toLowerCase().includes(q) ||
        st.category.toLowerCase().includes(q) ||
        st.useCase.toLowerCase().includes(q)
      ) {
        list.push({
          id: `st-${st.id}`,
          category: "Style",
          title: st.name,
          subtitle: `${st.category} · ${st.useCase}`,
          tabId: "styles",
        });
        styleCount += 1;
      }
    }

    // 5. Kamus
    let kamusCount = 0;
    for (const km of kamus) {
      if (kamusCount >= 5) break;
      if (
        km.term.toLowerCase().includes(q) ||
        km.category.toLowerCase().includes(q) ||
        km.definition.toLowerCase().includes(q)
      ) {
        list.push({
          id: `km-${km.id}`,
          category: "Kamus",
          title: km.term,
          subtitle: `${km.category} · ${km.definition.slice(0, 72)}`,
          tabId: "kamus",
        });
        kamusCount += 1;
      }
    }

    // 6. VFX Effects
    let effectCount = 0;
    for (const ef of effects) {
      if (effectCount >= 5) break;
      if (
        ef.name.toLowerCase().includes(q) ||
        ef.category.toLowerCase().includes(q) ||
        ef.description.toLowerCase().includes(q) ||
        ef.promptSyntax.toLowerCase().includes(q)
      ) {
        list.push({
          id: `ef-${ef.id}`,
          category: "VFX",
          title: ef.name,
          subtitle: `${ef.category} · ${ef.description.slice(0, 72)}`,
          tabId: "efek",
        });
        effectCount += 1;
      }
    }

    return list.slice(0, 32);
  }, [query, modules, prompts, styles, kamus, effects]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  const handleChoose = (item: CmdKResult) => {
    if (item.lesson) {
      onSelectLesson(item.lesson);
      onSelectTab("kelas");
    } else {
      onSelectTab(item.tabId);
    }
    onClose();
  };

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setActiveIndex((prev) => (results.length > 0 ? (prev + 1) % results.length : 0));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setActiveIndex((prev) => (results.length > 0 ? (prev - 1 + results.length) % results.length : 0));
      } else if (e.key === "Enter" && results[activeIndex]) {
        e.preventDefault();
        handleChoose(results[activeIndex]);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, results, activeIndex, onClose]);

  if (!open) return null;

  const categoryColor: Record<CmdKResult["category"], { bg: string; text: string }> = {
    Navigasi: { bg: "#C3F53C", text: "#1C2430" },
    Lesson: { bg: "#FFE500", text: "#1C2430" },
    Prompt: { bg: "#BAE6FD", text: "#0C4A6E" },
    Style: { bg: "#DDD6FE", text: "#4C1D95" },
    Kamus: { bg: "#FED7AA", text: "#7C2D12" },
    VFX: { bg: "#FECACA", text: "#991B1B" },
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Pencarian Cepat Studio Member"
      onClick={onClose}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 120,
        background: "rgba(28, 36, 48, 0.56)",
        backdropFilter: "blur(4px)",
        display: "flex",
        alignItems: "flex-start",
        justifyContent: "center",
        padding: "10vh 16px 24px",
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "100%",
          maxWidth: "660px",
          background: "#FAF8F5",
          borderRadius: "22px",
          border: "2.5px solid #1C2430",
          boxShadow: "7px 7px 0px #1C2430",
          overflow: "hidden",
          display: "flex",
          flexDirection: "column",
          maxHeight: "76vh",
        }}
      >
        {/* Search Input Header */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "12px",
            padding: "14px 18px",
            borderBottom: "2px solid #1C2430",
            background: "#FFFFFF",
          }}
        >
          <Search style={{ width: "18px", height: "18px", color: "#1C2430", flexShrink: 0 }} />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari tab, modul lesson, prompt, style, kamus, atau VFX..."
            style={{
              flex: 1,
              border: "none",
              outline: "none",
              background: "transparent",
              fontSize: "15px",
              fontWeight: 700,
              color: "#1C2430",
            }}
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pencarian cepat"
            style={{
              width: "30px",
              height: "30px",
              borderRadius: "8px",
              border: "1.5px solid #1C2430",
              background: "#FAF8F5",
              display: "grid",
              placeItems: "center",
              cursor: "pointer",
              color: "#1C2430",
              flexShrink: 0,
            }}
          >
            <X style={{ width: "15px", height: "15px" }} />
          </button>
        </div>

        {/* Result List */}
        <div style={{ overflowY: "auto", padding: "12px", display: "grid", gap: "6px" }}>
          {results.length === 0 ? (
            <div style={{ padding: "28px 16px", textAlign: "center", color: "#555F6D", fontWeight: 700, fontSize: "14px" }}>
              Tidak ditemukan hasil untuk &ldquo;{query}&rdquo;. Coba kata kunci lain seperti modul, spring, atau clay.
            </div>
          ) : (
            results.map((item, idx) => {
              const isSelected = idx === activeIndex;
              const badgeStyle = categoryColor[item.category];
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => handleChoose(item)}
                  style={{
                    width: "100%",
                    textAlign: "left",
                    padding: "10px 12px",
                    borderRadius: "12px",
                    border: isSelected ? "2px solid #1C2430" : "1.5px solid rgba(28, 36, 48, 0.14)",
                    background: isSelected ? "#C3F53C" : "#FFFFFF",
                    boxShadow: isSelected ? "2px 2px 0px #1C2430" : "none",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: "12px",
                  }}
                >
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "2px" }}>
                      <span
                        style={{
                          background: isSelected ? "#1C2430" : badgeStyle.bg,
                          color: isSelected ? "#C3F53C" : badgeStyle.text,
                          border: "1px solid #1C2430",
                          borderRadius: "6px",
                          padding: "1px 7px",
                          fontSize: "10.5px",
                          fontWeight: 800,
                          flexShrink: 0,
                        }}
                      >
                        {item.category}
                      </span>
                      <span
                        style={{
                          fontSize: "14px",
                          fontWeight: 800,
                          color: "#1C2430",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {item.title}
                      </span>
                    </div>
                    <p
                      style={{
                        fontSize: "12px",
                        fontWeight: 600,
                        color: isSelected ? "#1C2430" : "#555F6D",
                        margin: 0,
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {item.subtitle}
                    </p>
                  </div>
                  <ChevronRight style={{ width: "16px", height: "16px", color: "#1C2430", flexShrink: 0 }} />
                </button>
              );
            })
          )}
        </div>

        {/* Footer Shortcut Legend */}
        <div
          style={{
            padding: "10px 16px",
            borderTop: "1.5px solid rgba(28, 36, 48, 0.14)",
            background: "#EBE6DC",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            fontSize: "11.5px",
            fontWeight: 700,
            color: "#33425C",
            flexWrap: "wrap",
            gap: "8px",
          }}
        >
          <span>Gunakan panah atas/bawah + Enter untuk lompat cepat</span>
          <span>Tekan Esc untuk tutup</span>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 2. MEMBER MOBILE BOTTOM NAVIGATION (md:hidden)
 * ============================================================================ */

export interface MemberMobileBottomNavProps {
  activeTab: string;
  onSelectTab: (tabId: string) => void;
  hasUnreadUpdates?: boolean;
}

const MOBILE_NAV_ITEMS = [
  { id: "beranda", label: "Beranda", icon: Home },
  { id: "kelas", label: "Kelas", icon: Layers },
  { id: "racik", label: "Racik", icon: Sparkles },
  { id: "unduh", label: "Unduh", icon: Download },
  { id: "akun", label: "Akun", icon: User },
] as const;

export function MemberMobileBottomNav({
  activeTab,
  onSelectTab,
  hasUnreadUpdates = false,
}: MemberMobileBottomNavProps) {
  return (
    <nav
      aria-label="Navigasi Mobile Member"
      className="fixed bottom-0 left-0 right-0 z-50 md:hidden pb-[env(safe-area-inset-bottom)]"
      style={{
        background: "#FAF8F5",
        borderTop: "2px solid #1C2430",
        boxShadow: "0 -4px 16px rgba(28, 36, 48, 0.12)",
      }}
    >
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(5, minmax(0, 1fr))",
          gap: "4px",
          padding: "8px 8px 10px",
        }}
      >
        {MOBILE_NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              style={{
                position: "relative",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: "3px",
                padding: "7px 4px",
                borderRadius: "12px",
                border: active ? "1.5px solid #1C2430" : "1.5px solid transparent",
                background: active ? "#C3F53C" : "transparent",
                boxShadow: active ? "2px 2px 0px #1C2430" : "none",
                color: "#1C2430",
                cursor: "pointer",
              }}
            >
              <Icon style={{ width: "18px", height: "18px" }} />
              <span style={{ fontSize: "11px", fontWeight: active ? 900 : 700, lineHeight: 1 }}>
                {item.label}
              </span>
              {item.id === "unduh" && hasUnreadUpdates && (
                <span
                  aria-label="Ada pembaruan baru"
                  style={{
                    position: "absolute",
                    top: "5px",
                    right: "14px",
                    width: "8px",
                    height: "8px",
                    borderRadius: "50%",
                    background: "#EF4444",
                    border: "1.5px solid #1C2430",
                  }}
                />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
}

/* ============================================================================
 * 3. MEMBER SMART DASHBOARD WIDGETS (BERANDA)
 * ============================================================================ */

export interface MemberSmartDashboardProps {
  userName: string;
  modules: ModuleItem[];
  completedLessons: string[];
  checkedTasks: string[];
  copiedPromptsCount: number;
  activityDays: { day: string; active: boolean; count: number }[];
  activityLog?: Record<string, number>;
  kamus: KamusItem[];
  prompts: PromptItem[];
  favoritePrompts: string[];
  savedPromptsCount: number;
  latestUpdate?: UpdateItem | null;
  hasUnreadUpdates: boolean;
  onOpenTab: (tabId: string) => void;
  onOpenLesson: (lesson: LessonItem) => void;
  onCopyPrompt?: (text: string, label?: string) => void;
  onOpenFavoritePrompts?: () => void;
}

function getDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function computeStreak(
  activityLog?: Record<string, number>,
  activityDays?: { day: string; active: boolean; count: number }[]
): number {
  if (activityLog && Object.keys(activityLog).length > 0) {
    const cursor = new Date();
    cursor.setHours(12, 0, 0, 0);

    const todayKey = getDateKey(cursor);
    if (!activityLog[todayKey] || activityLog[todayKey] <= 0) {
      cursor.setDate(cursor.getDate() - 1);
    }

    let streak = 0;
    while (streak < 365) {
      const key = getDateKey(cursor);
      if ((activityLog[key] || 0) > 0) {
        streak += 1;
        cursor.setDate(cursor.getDate() - 1);
      } else {
        break;
      }
    }
    return streak;
  }

  if (activityDays && activityDays.length > 0) {
    let streak = 0;
    for (let i = activityDays.length - 1; i >= 0; i -= 1) {
      if (activityDays[i].active || activityDays[i].count > 0) {
        streak += 1;
      } else if (i < activityDays.length - 1) {
        break;
      }
    }
    return streak;
  }

  return 0;
}

function getLevelInfo(xp: number): {
  label: "Starter" | "Builder" | "Motion Creator" | "Studio Pro" | "Master";
  nextThreshold: number;
  floor: number;
} {
  if (xp < 300) return { label: "Starter", floor: 0, nextThreshold: 300 };
  if (xp < 800) return { label: "Builder", floor: 300, nextThreshold: 800 };
  if (xp < 1600) return { label: "Motion Creator", floor: 800, nextThreshold: 1600 };
  if (xp < 2600) return { label: "Studio Pro", floor: 1600, nextThreshold: 2600 };
  return { label: "Master", floor: 2600, nextThreshold: 2600 };
}

export function MemberSmartDashboard({
  userName,
  modules,
  completedLessons,
  checkedTasks,
  copiedPromptsCount,
  activityDays,
  activityLog,
  kamus,
  prompts,
  favoritePrompts,
  savedPromptsCount,
  latestUpdate,
  hasUnreadUpdates,
  onOpenTab,
  onOpenLesson,
  onCopyPrompt,
  onOpenFavoritePrompts,
}: MemberSmartDashboardProps) {
  const [copiedTerm, setCopiedTerm] = useState(false);

  const xp = completedLessons.length * 100 + checkedTasks.length * 15 + copiedPromptsCount * 5;
  const levelInfo = getLevelInfo(xp);
  const levelProgress =
    levelInfo.label === "Master"
      ? 100
      : Math.min(
          100,
          Math.round(((xp - levelInfo.floor) / Math.max(1, levelInfo.nextThreshold - levelInfo.floor)) * 100)
        );

  const streak = useMemo(
    () => computeStreak(activityLog, activityDays),
    [activityLog, activityDays]
  );

  const chartDays = useMemo(() => {
    if (activityDays && activityDays.length > 0) {
      return activityDays.slice(-7);
    }
    return ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"].map((day) => ({
      day,
      active: false,
      count: 0,
    }));
  }, [activityDays]);

  const maxCount = Math.max(1, ...chartDays.map((d) => d.count));

  const dailyTerm = useMemo<KamusItem | null>(() => {
    if (!kamus || kamus.length === 0) return null;
    const now = new Date();
    const startOfYear = new Date(now.getFullYear(), 0, 0);
    const dayOfYear = Math.floor((now.getTime() - startOfYear.getTime()) / 86400000);
    return kamus[Math.abs(dayOfYear) % kamus.length];
  }, [kamus]);

  const favoritePromptPreview = useMemo(() => {
    const favSet = new Set(favoritePrompts);
    return prompts.filter((p) => favSet.has(p.id)).slice(0, 2);
  }, [prompts, favoritePrompts]);

  const handleCopyDailyTerm = async () => {
    if (!dailyTerm) return;
    const textToCopy = dailyTerm.promptSyntax || dailyTerm.term;
    if (onCopyPrompt) {
      onCopyPrompt(textToCopy, `Syntax ${dailyTerm.term}`);
    } else if (typeof navigator !== "undefined" && navigator.clipboard) {
      await navigator.clipboard.writeText(textToCopy);
    }
    setCopiedTerm(true);
    setTimeout(() => setCopiedTerm(false), 2000);
  };

  return (
    <div style={{ display: "grid", gap: "20px" }}>
      {/* UNREAD UPDATE BANNER */}
      {hasUnreadUpdates && latestUpdate && (
        <div
          style={{
            background: "#C3F53C",
            borderRadius: "20px",
            border: "2.5px solid #1C2430",
            boxShadow: "4px 4px 0px #1C2430",
            padding: "16px 20px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "14px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "12px", minWidth: 0, flex: 1 }}>
            <span
              style={{
                width: "40px",
                height: "40px",
                borderRadius: "12px",
                background: "#1C2430",
                color: "#C3F53C",
                display: "grid",
                placeItems: "center",
                flexShrink: 0,
              }}
            >
              <Sparkles style={{ width: "20px", height: "20px" }} />
            </span>
            <div style={{ minWidth: 0 }}>
              <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap", marginBottom: "2px" }}>
                <span
                  style={{
                    background: "#1C2430",
                    color: "#FFFFFF",
                    padding: "2px 8px",
                    borderRadius: "6px",
                    fontSize: "10.5px",
                    fontWeight: 900,
                    letterSpacing: "0.04em",
                  }}
                >
                  RILIS BARU · {latestUpdate.version || latestUpdate.tag}
                </span>
                <span style={{ fontSize: "12px", fontWeight: 700, color: "#1C2430" }}>
                  {latestUpdate.date}
                </span>
              </div>
              <div style={{ fontSize: "15px", fontWeight: 800, color: "#1C2430" }}>
                {latestUpdate.title}
              </div>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
            <button
              type="button"
              onClick={() => onOpenTab("unduh")}
              style={{
                background: "#1C2430",
                color: "#FFFFFF",
                border: "2px solid #1C2430",
                padding: "8px 14px",
                borderRadius: "10px",
                fontWeight: 800,
                fontSize: "12.5px",
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
              }}
            >
              <Download style={{ width: "14px", height: "14px", color: "#C3F53C" }} />
              <span>Download Skill</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenTab("updates")}
              style={{
                background: "#FFFFFF",
                color: "#1C2430",
                border: "2px solid #1C2430",
                padding: "8px 14px",
                borderRadius: "10px",
                fontWeight: 800,
                fontSize: "12.5px",
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
              }}
            >
              <History style={{ width: "14px", height: "14px" }} />
              <span>Lihat Changelog</span>
            </button>
          </div>
        </div>
      )}

      {/* LEARNING PATH STEPPER (8 MODUL) */}
      <div
        style={{
          background: "var(--surface, #EBE6DC)",
          borderRadius: "22px",
          border: "2.5px solid #1C2430",
          boxShadow: "4px 4px 0px #1C2430",
          padding: "20px 22px",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "10px",
            marginBottom: "14px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <Layers style={{ width: "18px", height: "18px", color: "#1C2430" }} />
            <h2 style={{ fontSize: "17px", fontWeight: 800, color: "#1C2430", margin: 0 }}>
              Learning Path Stepper ({modules.length} Modul)
            </h2>
          </div>
          <span style={{ fontSize: "12px", fontWeight: 700, color: "#555F6D" }}>
            Halo {userName || "Member"} — klik modul untuk langsung masuk ke lesson
          </span>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(126px, 1fr))",
            gap: "10px",
          }}
        >
          {modules.map((mod) => {
            const total = mod.lessons.length;
            const done = mod.lessons.filter((l) => completedLessons.includes(l.id)).length;
            const pct = total > 0 ? Math.round((done / total) * 100) : 0;
            const isComplete = total > 0 && done === total;
            const isStarted = done > 0 && !isComplete;
            const nextLesson =
              mod.lessons.find((l) => !completedLessons.includes(l.id)) || mod.lessons[0];

            return (
              <button
                key={mod.id}
                type="button"
                onClick={() => {
                  if (nextLesson) onOpenLesson(nextLesson);
                  onOpenTab("kelas");
                }}
                style={{
                  textAlign: "left",
                  background: isComplete ? "#DCFCE7" : isStarted ? "#FEFCE8" : "#FFFFFF",
                  border: "2px solid #1C2430",
                  boxShadow: "2px 2px 0px #1C2430",
                  borderRadius: "14px",
                  padding: "11px 12px",
                  cursor: "pointer",
                  display: "flex",
                  flexDirection: "column",
                  gap: "6px",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "6px" }}>
                  <span
                    style={{
                      width: "26px",
                      height: "26px",
                      borderRadius: "8px",
                      background: isComplete ? "#22C55E" : isStarted ? "#C3F53C" : "#FAF8F5",
                      color: isComplete ? "#FFFFFF" : "#1C2430",
                      border: "1.5px solid #1C2430",
                      display: "grid",
                      placeItems: "center",
                      fontSize: "12px",
                      fontWeight: 900,
                      flexShrink: 0,
                    }}
                  >
                    {isComplete ? <Check style={{ width: "14px", height: "14px" }} /> : mod.code}
                  </span>
                  <span
                    style={{
                      fontSize: "11px",
                      fontWeight: 800,
                      color: isComplete ? "#166534" : "#33425C",
                      fontFamily: "var(--f-mono, monospace)",
                    }}
                  >
                    {pct}%
                  </span>
                </div>
                <div
                  style={{
                    fontSize: "12.5px",
                    fontWeight: 800,
                    color: "#1C2430",
                    lineHeight: 1.25,
                    display: "-webkit-box",
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: "vertical",
                    overflow: "hidden",
                  }}
                >
                  {mod.title}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* ANALYTICS + DAILY TERM + LIBRARY SUMMARY GRID */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* 7-DAY ACTIVITY + STREAK & XP */}
        <div
          className="lg:col-span-7"
          style={{
            background: "var(--surface, #EBE6DC)",
            borderRadius: "22px",
            border: "2.5px solid #1C2430",
            boxShadow: "4px 4px 0px #1C2430",
            padding: "20px 22px",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            gap: "18px",
          }}
        >
          <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", flexWrap: "wrap", gap: "12px" }}>
            <div>
              <h3 style={{ fontSize: "17px", fontWeight: 800, color: "#1C2430", margin: 0 }}>
                Aktivitas 7 Hari &amp; Level XP
              </h3>
              <p style={{ fontSize: "12.5px", color: "#555F6D", marginTop: "3px" }}>
                Tercatat otomatis dari progres lesson, checklist, dan prompt yang disalin.
              </p>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
              <span
                style={{
                  background: "#FFE500",
                  color: "#1C2430",
                  border: "1.5px solid #1C2430",
                  borderRadius: "10px",
                  padding: "5px 10px",
                  fontSize: "12px",
                  fontWeight: 900,
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "5px",
                }}
              >
                <Flame style={{ width: "14px", height: "14px", color: "#DC2626" }} />
                <span>{streak} Hari Streak</span>
              </span>
              <span
                style={{
                  background: "#1C2430",
                  color: "#C3F53C",
                  border: "1.5px solid #1C2430",
                  borderRadius: "10px",
                  padding: "5px 10px",
                  fontSize: "12px",
                  fontWeight: 900,
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "5px",
                }}
              >
                <Award style={{ width: "14px", height: "14px" }} />
                <span>{levelInfo.label}</span>
              </span>
            </div>
          </div>

          {/* 7-Day Real Activity Bars */}
          <div
            style={{
              background: "#FFFFFF",
              borderRadius: "16px",
              border: "2px solid #1C2430",
              padding: "16px 14px 12px",
              display: "grid",
              gridTemplateColumns: "repeat(7, minmax(0, 1fr))",
              gap: "8px",
              alignItems: "end",
              minHeight: "148px",
            }}
          >
            {chartDays.map((d, idx) => {
              const heightPct = d.count > 0 ? Math.max(18, Math.round((d.count / maxCount) * 100)) : 8;
              return (
                <div
                  key={`${d.day}-${idx}`}
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: "6px",
                    height: "100%",
                    justifyContent: "flex-end",
                  }}
                >
                  <span
                    style={{
                      fontSize: "11px",
                      fontWeight: 800,
                      color: d.count > 0 ? "#1C2430" : "#94A3B8",
                      fontFamily: "var(--f-mono, monospace)",
                    }}
                  >
                    {d.count}
                  </span>
                  <div
                    style={{
                      width: "100%",
                      maxWidth: "34px",
                      height: "78px",
                      background: "#FAF8F5",
                      borderRadius: "8px",
                      border: "1.5px solid rgba(28, 36, 48, 0.16)",
                      display: "flex",
                      alignItems: "flex-end",
                      padding: "2px",
                    }}
                  >
                    <div
                      style={{
                        width: "100%",
                        height: `${heightPct}%`,
                        borderRadius: "5px",
                        background: d.count > 0 ? "#C3F53C" : "#E2E8F0",
                        border: d.count > 0 ? "1.5px solid #1C2430" : "none",
                        transition: "height 0.25s ease",
                      }}
                    />
                  </div>
                  <span style={{ fontSize: "11px", fontWeight: 800, color: "#33425C" }}>
                    {d.day}
                  </span>
                </div>
              );
            })}
          </div>

          {/* XP Progress Bar */}
          <div>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: "12px", fontWeight: 800, color: "#1C2430", marginBottom: "6px" }}>
              <span style={{ display: "inline-flex", alignItems: "center", gap: "5px" }}>
                <Zap style={{ width: "14px", height: "14px", color: "#926315" }} />
                <span>Total {xp.toLocaleString("id-ID")} XP</span>
              </span>
              <span style={{ color: "#555F6D" }}>
                {levelInfo.label === "Master"
                  ? "Level Tertinggi Tercapai"
                  : `${levelInfo.nextThreshold - xp} XP ke level berikutnya`}
              </span>
            </div>
            <div
              style={{
                width: "100%",
                height: "12px",
                background: "#FFFFFF",
                border: "2px solid #1C2430",
                borderRadius: "999px",
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  width: `${levelProgress}%`,
                  height: "100%",
                  background: "#C3F53C",
                  transition: "width 0.3s ease",
                }}
              />
            </div>
          </div>
        </div>

        {/* RIGHT STACK: ISTILAH HARI INI + FAVORIT & MY LIBRARY */}
        <div className="lg:col-span-5" style={{ display: "grid", gap: "18px" }}>
          {/* Istilah Motion Hari Ini */}
          <div
            style={{
              background: "#FFFFFF",
              borderRadius: "20px",
              border: "2.5px solid #1C2430",
              boxShadow: "4px 4px 0px #1C2430",
              padding: "18px 20px",
              display: "grid",
              gap: "10px",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px" }}>
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                  background: "#FFE500",
                  color: "#1C2430",
                  border: "1.5px solid #1C2430",
                  padding: "3px 9px",
                  borderRadius: "8px",
                  fontSize: "11px",
                  fontWeight: 900,
                }}
              >
                <BookA style={{ width: "13px", height: "13px" }} />
                <span>Istilah Motion Hari Ini</span>
              </span>
              {dailyTerm && (
                <span style={{ fontSize: "11px", fontWeight: 800, color: "#555F6D" }}>
                  {dailyTerm.category}
                </span>
              )}
            </div>

            {dailyTerm ? (
              <>
                <div>
                  <h4 style={{ fontSize: "16px", fontWeight: 800, color: "#1C2430", margin: "0 0 4px" }}>
                    {dailyTerm.term}
                  </h4>
                  <p style={{ fontSize: "13px", color: "#555F6D", lineHeight: 1.45, margin: 0 }}>
                    {dailyTerm.definition}
                  </p>
                </div>
                {dailyTerm.promptSyntax && (
                  <div
                    style={{
                      background: "#FAF8F5",
                      border: "1.5px solid #1C2430",
                      borderRadius: "10px",
                      padding: "8px 10px",
                      fontFamily: "var(--f-mono, monospace)",
                      fontSize: "11.5px",
                      color: "#1C2430",
                      lineHeight: 1.4,
                    }}
                  >
                    {dailyTerm.promptSyntax}
                  </div>
                )}
                <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                  <button
                    type="button"
                    onClick={() => void handleCopyDailyTerm()}
                    style={{
                      flex: 1,
                      background: copiedTerm ? "#22C55E" : "#1C2430",
                      color: "#FFFFFF",
                      border: "1.5px solid #1C2430",
                      borderRadius: "10px",
                      padding: "8px 12px",
                      fontSize: "12px",
                      fontWeight: 800,
                      cursor: "pointer",
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "6px",
                    }}
                  >
                    {copiedTerm ? (
                      <CheckCircle2 style={{ width: "14px", height: "14px" }} />
                    ) : (
                      <Copy style={{ width: "14px", height: "14px" }} />
                    )}
                    <span>{copiedTerm ? "Syntax Disalin" : "Salin Prompt Syntax"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenTab("kamus")}
                    style={{
                      background: "#FAF8F5",
                      color: "#1C2430",
                      border: "1.5px solid #1C2430",
                      borderRadius: "10px",
                      padding: "8px 12px",
                      fontSize: "12px",
                      fontWeight: 800,
                      cursor: "pointer",
                    }}
                  >
                    Semua Istilah
                  </button>
                </div>
              </>
            ) : (
              <p style={{ fontSize: "13px", color: "#555F6D", margin: 0 }}>
                Belum ada data kamus motion yang dimuat.
              </p>
            )}
          </div>

          {/* Prompt Favorit & My Library Summary */}
          <div
            style={{
              background: "#FFFFFF",
              borderRadius: "20px",
              border: "2.5px solid #1C2430",
              boxShadow: "4px 4px 0px #1C2430",
              padding: "18px 20px",
              display: "grid",
              gap: "12px",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <FolderHeart style={{ width: "18px", height: "18px", color: "#926315" }} />
              <h4 style={{ fontSize: "15.5px", fontWeight: 800, color: "#1C2430", margin: 0 }}>
                Prompt Favorit &amp; My Library
              </h4>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
              <div
                style={{
                  background: "#FAF8F5",
                  border: "1.5px solid #1C2430",
                  borderRadius: "12px",
                  padding: "10px 12px",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "5px", fontSize: "11.5px", fontWeight: 700, color: "#555F6D" }}>
                  <Star style={{ width: "13px", height: "13px", color: "#D97706", fill: "#F59E0B" }} />
                  <span>Prompt Favorit</span>
                </div>
                <div style={{ fontSize: "22px", fontWeight: 900, color: "#1C2430", marginTop: "2px" }}>
                  {favoritePrompts.length}
                </div>
              </div>

              <div
                style={{
                  background: "#FAF8F5",
                  border: "1.5px solid #1C2430",
                  borderRadius: "12px",
                  padding: "10px 12px",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "5px", fontSize: "11.5px", fontWeight: 700, color: "#555F6D" }}>
                  <Terminal style={{ width: "13px", height: "13px", color: "#1C2430" }} />
                  <span>My Library</span>
                </div>
                <div style={{ fontSize: "22px", fontWeight: 900, color: "#1C2430", marginTop: "2px" }}>
                  {savedPromptsCount}
                </div>
              </div>
            </div>

            {favoritePromptPreview.length > 0 && (
              <div style={{ display: "grid", gap: "5px" }}>
                {favoritePromptPreview.map((pr) => (
                  <div
                    key={pr.id}
                    style={{
                      fontSize: "12px",
                      fontWeight: 700,
                      color: "#33425C",
                      background: "#FEFCE8",
                      border: "1px solid rgba(28, 36, 48, 0.2)",
                      borderRadius: "8px",
                      padding: "5px 9px",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                  >
                    #{pr.number} · {pr.title}
                  </div>
                ))}
              </div>
            )}

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
              <button
                type="button"
                onClick={() => (onOpenFavoritePrompts ? onOpenFavoritePrompts() : onOpenTab("prompts"))}
                style={{
                  background: "#C3F53C",
                  color: "#1C2430",
                  border: "1.5px solid #1C2430",
                  borderRadius: "10px",
                  padding: "8px 10px",
                  fontSize: "12px",
                  fontWeight: 800,
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "5px",
                }}
              >
                <Star style={{ width: "13px", height: "13px" }} />
                <span>Favorit Vault</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenTab("racik")}
                style={{
                  background: "#1C2430",
                  color: "#FFFFFF",
                  border: "1.5px solid #1C2430",
                  borderRadius: "10px",
                  padding: "8px 10px",
                  fontSize: "12px",
                  fontWeight: 800,
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "5px",
                }}
              >
                <Sparkles style={{ width: "13px", height: "13px", color: "#C3F53C" }} />
                <span>My Library</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 4. MEMBER DOWNLOAD SKILL TAB (SINGLE SOURCE OF TRUTH FROM UPDATES)
 * ============================================================================ */

export interface MemberDownloadSkillTabProps {
  updates: UpdateItem[];
  onCopyPrompt: (text: string, label?: string) => void;
  onOpenUpdates: () => void;
}

export function MemberDownloadSkillTab({
  updates,
  onCopyPrompt,
  onOpenUpdates,
}: MemberDownloadSkillTabProps) {
  const latestUpdate = updates[0] || null;
  const latestVersion =
    updates.find((u) => u.version && u.version.trim())?.version?.trim() || "v2.4.0";
  const latestDownloadUrl =
    updates.find((u) => u.downloadUrl && u.downloadUrl.trim())?.downloadUrl?.trim() || "";
  const latestInstallPrompt =
    updates.find((u) => u.installPrompt && u.installPrompt.trim())?.installPrompt?.trim() ||
    DEFAULT_INSTALL_PROMPT;

  const steps = [
    {
      num: "01",
      title: "Siapkan Claude Code / CLI Workspace",
      desc: "Buka folder proyek Anda di terminal atau Claude Code CLI. Pastikan Node.js v18+ dan FFmpeg sudah terpasang agar render MP4 1080p berjalan mulus.",
      badge: "Persiapan Engine",
    },
    {
      num: "02",
      title: "Pasang Paket & Salin Install Prompt",
      desc: "Unduh paket skill terbaru jika tersedia, lalu tempel Install Prompt resmi di bawah langsung ke sesi Claude Code untuk mengaktifkan perintah /video-gerak.",
      badge: "Aktivasi Skill",
    },
    {
      num: "03",
      title: "Verifikasi Beat-Sync & Render Pertama",
      desc: "Jalankan uji komposisi pertama lewat Racik Studio atau 56 Prompts Vault. Cek pratinjau animasi spring physics lalu render langsung ke MP4 60fps.",
      badge: "Siap Produksi",
    },
  ];

  return (
    <div style={{ maxWidth: "1060px", margin: "0 auto", display: "grid", gap: "24px" }}>
      {/* HERO HEADER CARD */}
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
          gap: "20px",
        }}
      >
        <div style={{ maxWidth: "620px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap", marginBottom: "10px" }}>
            <span
              style={{
                background: "#C3F53C",
                color: "#1C2430",
                border: "1.5px solid #1C2430",
                padding: "4px 10px",
                borderRadius: "8px",
                fontSize: "12px",
                fontWeight: 900,
                fontFamily: "var(--f-mono, monospace)",
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
              }}
            >
              <Download style={{ width: "14px", height: "14px" }} />
              <span>Skill Engine {latestVersion}</span>
            </span>
            {latestUpdate?.date && (
              <span
                style={{
                  background: "#FFFFFF",
                  color: "#1C2430",
                  border: "1.5px solid #1C2430",
                  padding: "4px 10px",
                  borderRadius: "8px",
                  fontSize: "12px",
                  fontWeight: 700,
                }}
              >
                Rilis {latestUpdate.date}
              </span>
            )}
          </div>

          <h2 style={{ fontSize: "26px", fontWeight: 800, letterSpacing: "-0.03em", color: "#1C2430", margin: "0 0 8px" }}>
            Download &amp; Pasang Skill DentsWeb Motion
          </h2>
          <p style={{ fontSize: "14.5px", color: "#33425C", lineHeight: 1.55, margin: 0 }}>
            Versi, tautan unduhan, dan install prompt di halaman ini tersinkronisasi otomatis dengan rilisan terbaru di Changelog Superadmin.
          </p>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "10px", minWidth: "240px" }}>
          {latestDownloadUrl ? (
            <a
              href={latestDownloadUrl}
              target="_blank"
              rel="noopener noreferrer"
              download
              style={{
                background: "#1C2430",
                color: "#FFFFFF",
                border: "2px solid #1C2430",
                boxShadow: "3px 3px 0px #C3F53C",
                padding: "12px 18px",
                borderRadius: "12px",
                fontWeight: 800,
                fontSize: "14px",
                textDecoration: "none",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "8px",
              }}
            >
              <Download style={{ width: "16px", height: "16px", color: "#C3F53C" }} />
              <span>Unduh Paket Skill {latestVersion}</span>
              <ExternalLink style={{ width: "14px", height: "14px" }} />
            </a>
          ) : (
            <div
              style={{
                background: "#FFFFFF",
                color: "#1C2430",
                border: "2px solid #1C2430",
                borderRadius: "12px",
                padding: "12px 14px",
                fontSize: "12.5px",
                fontWeight: 700,
                lineHeight: 1.45,
              }}
            >
              Instalasi versi <strong style={{ fontFamily: "var(--f-mono, monospace)" }}>{latestVersion}</strong> aktif langsung via Claude Code CLI menggunakan Install Prompt di bawah.
            </div>
          )}

          <button
            type="button"
            onClick={onOpenUpdates}
            style={{
              background: "#FFFFFF",
              color: "#1C2430",
              border: "2px solid #1C2430",
              boxShadow: "2px 2px 0px #1C2430",
              padding: "9px 14px",
              borderRadius: "12px",
              fontWeight: 800,
              fontSize: "13px",
              cursor: "pointer",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "6px",
            }}
          >
            <History style={{ width: "15px", height: "15px" }} />
            <span>Lihat Catatan Rilis ({updates.length})</span>
            <ArrowRight style={{ width: "14px", height: "14px" }} />
          </button>
        </div>
      </div>

      {/* HIGH-CONTRAST 3-STEP INSTALL GUIDE */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {steps.map((step) => (
          <div
            key={step.num}
            style={{
              background: "#FFFFFF",
              borderRadius: "20px",
              border: "2px solid #1C2430",
              boxShadow: "4px 4px 0px #1C2430",
              padding: "20px",
              display: "flex",
              flexDirection: "column",
              gap: "12px",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px" }}>
              <span
                style={{
                  background: "#C3F53C",
                  color: "#1C2430",
                  border: "1.5px solid #1C2430",
                  borderRadius: "10px",
                  padding: "4px 10px",
                  fontSize: "13px",
                  fontWeight: 900,
                  fontFamily: "var(--f-mono, monospace)",
                }}
              >
                STEP {step.num}
              </span>
              <span
                style={{
                  background: "#FAF8F5",
                  color: "#1C2430",
                  border: "1.5px solid #1C2430",
                  borderRadius: "8px",
                  padding: "3px 8px",
                  fontSize: "11px",
                  fontWeight: 800,
                }}
              >
                {step.badge}
              </span>
            </div>

            <h3 style={{ fontSize: "17px", fontWeight: 800, color: "#1C2430", margin: 0, lineHeight: 1.25 }}>
              {step.title}
            </h3>
            <p style={{ fontSize: "13.5px", color: "#33425C", lineHeight: 1.55, margin: 0 }}>
              {step.desc}
            </p>
          </div>
        ))}
      </div>

      {/* COPYABLE INSTALL PROMPT BOX */}
      <div
        style={{
          background: "#1C2430",
          color: "#FFFFFF",
          borderRadius: "22px",
          border: "2.5px solid #1C2430",
          boxShadow: "5px 5px 0px rgba(28, 36, 48, 0.25)",
          padding: "22px 24px",
          display: "grid",
          gap: "14px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "10px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <Code2 style={{ width: "18px", height: "18px", color: "#C3F53C" }} />
            <span style={{ fontSize: "14px", fontWeight: 800, letterSpacing: "0.04em", textTransform: "uppercase" }}>
              Install Prompt Resmi ({latestVersion})
            </span>
          </div>

          <button
            type="button"
            onClick={() => onCopyPrompt(latestInstallPrompt, `Install Prompt ${latestVersion}`)}
            style={{
              background: "#C3F53C",
              color: "#1C2430",
              border: "2px solid #1C2430",
              padding: "8px 14px",
              borderRadius: "10px",
              fontWeight: 800,
              fontSize: "12.5px",
              cursor: "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
            }}
          >
            <Copy style={{ width: "14px", height: "14px" }} />
            <span>Salin Install Prompt</span>
          </button>
        </div>

        <pre
          style={{
            margin: 0,
            background: "#0F141C",
            border: "1.5px solid rgba(255, 255, 255, 0.14)",
            borderRadius: "14px",
            padding: "16px",
            fontFamily: "var(--f-mono, monospace)",
            fontSize: "13px",
            lineHeight: 1.65,
            color: "#E2E8F0",
            whiteSpace: "pre-wrap",
            overflowX: "auto",
          }}
        >
          {latestInstallPrompt}
        </pre>

        <div style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "12.5px", color: "#CBD5E1", fontWeight: 600 }}>
          <Terminal style={{ width: "15px", height: "15px", color: "#C3F53C", flexShrink: 0 }} />
          <span>Tempel prompt ini di Claude Code CLI untuk instalasi atau pembaruan otomatis ke {latestVersion}.</span>
        </div>
      </div>
    </div>
  );
}
