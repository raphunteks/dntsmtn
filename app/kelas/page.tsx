"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BookOpen,
  Sparkles,
  Palette,
  BookA,
  Clapperboard,
  Download,
  User,
  Search,
  Moon,
  Sun,
  ChevronRight,
  Check,
  CheckCircle2,
  ExternalLink,
  ShieldCheck,
  Terminal,
  ArrowRight,
  Clock,
  Settings,
  Copy,
  Star,
  Play,
  RotateCcw,
  Sliders,
  Layers,
  FileText,
  Volume2,
  Film,
  HelpCircle,
  X,
  History,
  Video,
  Database,
  Zap,
  Code2,
  Minimize2,
  Maximize2,
  AlertCircle,
  PlusCircle,
  KeyRound,
  Upload,
  Camera,
  Smartphone,
  Laptop,
  Award,
  Building,
  MapPin,
  Phone,
  Mail,
  RefreshCw,
  Trash2,
  LogOut,
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { AppSidebar } from "@/components/dashboard/AppSidebar";
import type { ModuleItem, LessonItem, PromptItem, StyleItem, KamusItem, EffectItem, UpdateItem } from "@/data/lms-data";
import { lmsModules, lmsPrompts, lmsStyles, lmsKamus, lmsEffects, lmsUpdates } from "@/data/lms-data";

export default function MemberLmsPage() {
  const router = useRouter();
  const [authChecked, setAuthChecked] = useState(false);

  // Theme & State
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [activeTab, setActiveTab] = useState<string>("beranda");

  // Dynamic Data from Upstash Redis / API
  const [modules, setModules] = useState<ModuleItem[]>(lmsModules);
  const [prompts, setPrompts] = useState<PromptItem[]>(lmsPrompts);
  const [styles, setStyles] = useState<StyleItem[]>(lmsStyles);
  const [kamus, setKamus] = useState<KamusItem[]>(lmsKamus);
  const [effects, setEffects] = useState<EffectItem[]>(lmsEffects);
  const [updates, setUpdates] = useState<UpdateItem[]>(lmsUpdates);
  const [loadingData, setLoadingData] = useState(true);

  // User & Progress State
  const [userEmail, setUserEmail] = useState("");
  const [userName, setUserName] = useState("");
  const [userRole, setUserRole] = useState<"superadmin" | "member">("member");
  const [completedLessons, setCompletedLessons] = useState<string[]>([]);
  const [checkedTasks, setCheckedTasks] = useState<string[]>([]);
  const [copiedPromptsCount, setCopiedPromptsCount] = useState(0);
  const [activeLesson, setActiveLesson] = useState<LessonItem | null>(null);

  // Profile Management State (Tab Akun Saya)
  const [profile, setProfile] = useState<{
    name: string;
    email: string;
    phone: string;
    profession: string;
    clinic: string;
    city: string;
    avatar: string;
    memberId: string;
    licenseType: string;
    joinedDate: string;
    devices: {
      id: string;
      deviceName: string;
      os: string;
      browser: string;
      lastActive: string;
      isCurrent: boolean;
    }[];
  }>({
    name: "",
    email: "",
    phone: "",
    profession: "",
    clinic: "",
    city: "",
    avatar: "",
    memberId: "",
    licenseType: "",
    joinedDate: "",
    devices: [],
  });
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [passwords, setPasswords] = useState({ old: "", new: "", confirm: "" });
  const [updatingPassword, setUpdatingPassword] = useState(false);
  const [passMsg, setPassMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const avatarInputRef = useRef<HTMLInputElement>(null);

  // Search & Filter
  const [searchQuery, setSearchQuery] = useState("");
  const [styleFilter, setStyleFilter] = useState("Semua");
  const [promptFilter, setPromptFilter] = useState("Semua");

  // Video Player & Docking
  const [isPlayerDocked, setIsPlayerDocked] = useState(false);
  const playerRef = useRef<HTMLDivElement>(null);

  // Copy Feedback Toast
  const [copyFeedback, setCopyFeedback] = useState<string | null>(null);

  // Fetch Live Data from Backend / Upstash Redis with Auth Gate
  useEffect(() => {
    let active = true;

    async function loadProtectedLms() {
      try {
        const [lmsRes, profileRes] = await Promise.all([
          fetch("/api/lms/data", { cache: "no-store" }),
          fetch("/api/member/profile", { cache: "no-store" }),
        ]);

        if (
          lmsRes.status === 401 ||
          lmsRes.status === 403 ||
          profileRes.status === 401 ||
          profileRes.status === 403
        ) {
          router.replace("/login?next=/kelas");
          return;
        }

        const [lmsJson, profileJson] = await Promise.all([
          lmsRes.json().catch(() => null),
          profileRes.json().catch(() => null),
        ]);

        if (!active) return;

        if (lmsJson?.ok && lmsJson.data) {
          if (lmsJson.data.curriculum && lmsJson.data.curriculum.length > 0) {
            setModules(lmsJson.data.curriculum);
          }
          if (lmsJson.data.styles && lmsJson.data.styles.length > 0) {
            setStyles(lmsJson.data.styles);
          }
          if (lmsJson.data.prompts && lmsJson.data.prompts.length > 0) {
            setPrompts(lmsJson.data.prompts);
          }
          if (lmsJson.data.dictionary && lmsJson.data.dictionary.length > 0) {
            setKamus(lmsJson.data.dictionary);
          }
          if (lmsJson.data.vfx && lmsJson.data.vfx.length > 0) {
            setEffects(lmsJson.data.vfx);
          }
          if (Array.isArray(lmsJson.data.updates)) {
            setUpdates(lmsJson.data.updates);
          }
          if (lmsJson.data.progress) {
            setCompletedLessons(lmsJson.data.progress.completedLessons || []);
            setCheckedTasks(lmsJson.data.progress.checkedTasks || []);
            setCopiedPromptsCount(lmsJson.data.progress.copiedPromptsCount || 0);
          }
          if (lmsJson.data.user) {
            if (lmsJson.data.user.email) setUserEmail(lmsJson.data.user.email);
            if (lmsJson.data.user.name) setUserName(lmsJson.data.user.name);
            setUserRole(lmsJson.data.user.role === "superadmin" ? "superadmin" : "member");
          }
        }

        if (profileJson?.ok && profileJson.data) {
          setProfile((prev) => ({
            ...prev,
            ...profileJson.data,
            devices: Array.isArray(profileJson.data.devices) ? profileJson.data.devices : [],
          }));
          if (profileJson.data.name) setUserName(profileJson.data.name);
          if (profileJson.data.email) setUserEmail(profileJson.data.email);
        }

        setAuthChecked(true);
      } catch (err) {
        console.warn("Gagal memuat data LMS:", err);
        if (active) {
          router.replace("/login?next=/kelas");
        }
      } finally {
        if (active) setLoadingData(false);
      }
    }

    loadProtectedLms();
    return () => {
      active = false;
    };
  }, [router]);

  // Member Logout Handler
  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      router.replace("/login");
      router.refresh();
    }
  };

  // Save profile handler
  const handleSaveProfile = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setSavingProfile(true);
    setProfileMsg(null);
    try {
      const res = await fetch("/api/member/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: profile.name,
          phone: profile.phone,
          profession: profile.profession,
          clinic: profile.clinic,
          city: profile.city,
          avatar: profile.avatar,
        }),
      });
      const json = await res.json();
      if (json.ok) {
        setProfileMsg({ type: "success", text: "Profil berhasil diperbarui dan tersimpan di Upstash Redis!" });
        setUserName(profile.name);
      } else {
        setProfileMsg({ type: "error", text: json.message || "Gagal menyimpan perubahan." });
      }
    } catch {
      setProfileMsg({ type: "error", text: "Terjadi kesalahan jaringan." });
    } finally {
      setSavingProfile(false);
    }
  };

  // Avatar upload handler
  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      alert("Ukuran gambar maksimal 2MB");
      return;
    }
    const reader = new FileReader();
    reader.onload = (event) => {
      const base64 = event.target?.result as string;
      setProfile((prev) => ({ ...prev, avatar: base64 }));
    };
    reader.readAsDataURL(file);
  };

  // Password update handler (wired to real backend API)
  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPassMsg(null);
    if (!passwords.old) {
      setPassMsg({ type: "error", text: "Masukkan kata sandi saat ini." });
      return;
    }
    if (!passwords.new || passwords.new.length < 8) {
      setPassMsg({ type: "error", text: "Kata sandi baru minimal 8 karakter." });
      return;
    }
    if (passwords.new !== passwords.confirm) {
      setPassMsg({ type: "error", text: "Konfirmasi kata sandi baru tidak cocok." });
      return;
    }

    setUpdatingPassword(true);
    try {
      const res = await fetch("/api/member/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_password",
          oldPassword: passwords.old,
          newPassword: passwords.new,
          confirmPassword: passwords.confirm,
        }),
      });
      if (res.status === 401 || res.status === 403) {
        router.replace("/login?next=/kelas");
        return;
      }
      const json = await res.json().catch(() => ({ ok: false, message: "Respon server tidak valid." }));
      if (res.ok && json.ok) {
        setPassMsg({ type: "success", text: json.message || "Kata sandi berhasil diperbarui dengan aman!" });
        setPasswords({ old: "", new: "", confirm: "" });
      } else {
        setPassMsg({ type: "error", text: json.message || "Gagal memperbarui kata sandi." });
      }
    } catch {
      setPassMsg({ type: "error", text: "Terjadi kesalahan jaringan saat memperbarui kata sandi." });
    } finally {
      setUpdatingPassword(false);
    }
  };

  // Reset device HWID slot handler
  const handleResetDevice = async (deviceId: string) => {
    if (!confirm("Apakah Anda yakin ingin melepas perangkat ini dari lisensi akun?")) return;
    try {
      const res = await fetch("/api/member/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "reset_device", deviceId }),
      });
      const json = await res.json();
      if (json.ok && json.data) {
        setProfile(json.data);
        alert("Slot perangkat berhasil direset!");
      }
    } catch {
      alert("Gagal mereset slot perangkat.");
    }
  };

  // Set default initial active lesson
  useEffect(() => {
    if (modules.length > 0 && !activeLesson) {
      const firstMod = modules[0];
      if (firstMod.lessons.length > 0) {
        setActiveLesson(firstMod.lessons[0]);
      }
    }
  }, [modules, activeLesson]);

  // Scroll listener for sticky dockable video player
  useEffect(() => {
    const handleScroll = () => {
      if (!playerRef.current) return;
      const rect = playerRef.current.getBoundingClientRect();
      if (rect.bottom < 0 && !isPlayerDocked) {
        setIsPlayerDocked(true);
      } else if (rect.bottom >= 0 && isPlayerDocked) {
        setIsPlayerDocked(false);
      }
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [isPlayerDocked]);

  // Toggle Lesson Completion
  const handleToggleLesson = async (lessonId: string) => {
    const isCompleted = completedLessons.includes(lessonId);
    const updated = isCompleted
      ? completedLessons.filter((id) => id !== lessonId)
      : [...completedLessons, lessonId];
    setCompletedLessons(updated);

    try {
      await fetch("/api/lms/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "toggle_lesson", lessonId }),
      });
    } catch (err) {
      console.error("Gagal sinkron progres ke cloud:", err);
    }
  };

  // Toggle Task Check
  const handleToggleTask = async (taskId: string) => {
    const isChecked = checkedTasks.includes(taskId);
    const updated = isChecked
      ? checkedTasks.filter((id) => id !== taskId)
      : [...checkedTasks, taskId];
    setCheckedTasks(updated);

    try {
      await fetch("/api/lms/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "toggle_task", taskId }),
      });
    } catch (err) {
      console.error("Gagal sinkron checklist ke cloud:", err);
    }
  };

  // Copy Prompt to Clipboard
  const handleCopyPrompt = async (text: string, label: string = "Prompt") => {
    await navigator.clipboard.writeText(text);
    setCopyFeedback(`${label} berhasil disalin!`);
    setCopiedPromptsCount((prev) => prev + 1);
    setTimeout(() => setCopyFeedback(null), 2500);

    try {
      await fetch("/api/lms/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "increment_prompt_copy" }),
      });
    } catch (err) {
      console.error("Error copy telemetry:", err);
    }
  };

  // Overall Stats
  const totalLessons = modules.reduce((acc, m) => acc + m.lessons.length, 0);
  const progressPercent = totalLessons > 0 ? Math.round((completedLessons.length / totalLessons) * 100) : 0;

  // Racik Prompt State
  const [racikTopic, setRacikTopic] = useState("cara kerja teknologi AI untuk pemula");
  const [racikRatio, setRacikRatio] = useState<"16:9" | "9:16">("9:16");
  const [racikDuration, setRacikDuration] = useState("30s");
  const [racikTone, setRacikTone] = useState("Edukasi Elegan");
  const [racikStyle, setRacikStyle] = useState("3D Isometric Clean");

  const generatedRacikPrompt = `/video-gerak
topik: ${racikTopic}
durasi: ${racikDuration}
rasio: ${racikRatio}
nada: ${racikTone}
gaya_visual: ${racikStyle}
aturan:
- 1 kalimat per adegan dengan beat-sync Remotion v2.3.0
- Transisi spring physics, micro-motion interaktif
- Efek kamera smooth easing tanpa frame drop
- Render resolusi 1080p 60fps siap tayang`;

  const displayName = profile.name || userName || userEmail || "Member";

  if (!authChecked) {
    return (
      <div
        style={{
          minHeight: "100vh",
          background: "var(--bg, #F4F1EA)",
          color: "var(--ink, #1C2430)",
          display: "grid",
          placeItems: "center",
          padding: "24px",
          fontFamily: "var(--f-body, system-ui, sans-serif)",
        }}
      >
        <div
          style={{
            background: "var(--surface, #EBE6DC)",
            border: "2.5px solid #1C2430",
            boxShadow: "5px 5px 0px #1C2430",
            borderRadius: "20px",
            padding: "28px 36px",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: "12px",
            textAlign: "center",
          }}
        >
          <RefreshCw style={{ width: "26px", height: "26px", color: "#926315" }} className="animate-spin" />
          <div style={{ fontSize: "16px", fontWeight: 800 }}>Memverifikasi Sesi Member LMS...</div>
          <div style={{ fontSize: "13px", color: "#555F6D" }}>Menghubungkan ke Studio DentsWeb Motion</div>
        </div>
      </div>
    );
  }

  return (
    <div
      className={theme === "dark" ? "theme-dark" : "theme-light"}
      style={{
        minHeight: "100vh",
        background: "var(--bg, #F4F1EA)",
        color: "var(--ink, #1C2430)",
        fontFamily: "var(--f-body, system-ui, sans-serif)",
      }}
    >
      {/* MODERN COLLAPSIBLE SIDEBAR PERSIS GBR 1 & 2 */}
      <AppSidebar
        role="member"
        activeTab={activeTab}
        onSelectTab={(tab) => {
          if (tab === "presets") setActiveTab("styles");
          else if (tab === "voices" || tab === "editor") setActiveTab("racik");
          else if (tab === "projects") setActiveTab("prompts");
          else if (tab === "render" || tab === "progress") setActiveTab("beranda");
          else if (tab === "pengaturan") setActiveTab("akun");
          else if (tab === "faqs") setActiveTab("kamus");
          else setActiveTab(tab);
        }}
        userEmail={userEmail}
        userName={displayName}
        theme={theme}
        onToggleTheme={() => setTheme(theme === "light" ? "dark" : "light")}
        isCollapsed={sidebarCollapsed}
        onToggleCollapsed={() => setSidebarCollapsed(!sidebarCollapsed)}
        onLogout={handleLogout}
      />

      {/* MAIN CONTENT WRAPPER WITH DYNAMIC MARGIN */}
      <div
        style={{
          marginLeft: sidebarCollapsed ? "72px" : "268px",
          transition: "margin-left 0.22s cubic-bezier(0.16, 1, 0.3, 1)",
          minHeight: "100vh",
        }}
      >
        {/* TOAST NOTIFICATION */}
      <AnimatePresence>
        {copyFeedback && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            style={{
              position: "fixed",
              bottom: "24px",
              right: "24px",
              zIndex: 9999,
              background: "#1C2430",
              color: "#FFFFFF",
              border: "2px solid #C3F53C",
              borderRadius: "14px",
              boxShadow: "4px 4px 0px #1C2430",
              padding: "12px 18px",
              display: "flex",
              alignItems: "center",
              gap: "10px",
              fontWeight: 700,
              fontSize: "13.5px",
            }}
          >
            <CheckCircle2 style={{ width: "18px", height: "18px", color: "#C3F53C" }} />
            <span>{copyFeedback}</span>
          </motion.div>
        )}
      </AnimatePresence>



      {/* DOCKED STICKY MINI VIDEO PLAYER */}
      <AnimatePresence>
        {isPlayerDocked && activeLesson && (
          <motion.div
            initial={{ opacity: 0, y: 40, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 40, scale: 0.9 }}
            style={{
              position: "fixed",
              bottom: "20px",
              right: "20px",
              width: "340px",
              zIndex: 50,
              background: "#1C2430",
              color: "#FFFFFF",
              borderRadius: "18px",
              border: "2.5px solid #1C2430",
              boxShadow: "6px 6px 0px #C3F53C",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                padding: "8px 12px",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                background: "#283344",
                borderBottom: "1.5px solid rgba(255,255,255,0.1)",
              }}
            >
              <span style={{ fontSize: "12px", fontWeight: 700, color: "#C3F53C", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {activeLesson.code} · {activeLesson.title}
              </span>
              <button
                type="button"
                onClick={() => setIsPlayerDocked(false)}
                style={{ background: "none", border: "none", color: "#FFFFFF", cursor: "pointer" }}
              >
                <X style={{ width: "14px", height: "14px" }} />
              </button>
            </div>
            <div style={{ aspectRatio: "16/9", background: "#000000" }}>
              {activeLesson.youtubeId ? (
                <iframe
                  src={`https://www.youtube-nocookie.com/embed/${activeLesson.youtubeId}?rel=0&modestbranding=1`}
                  title={activeLesson.title}
                  style={{ width: "100%", height: "100%", border: 0 }}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              ) : (
                <div style={{ display: "grid", placeItems: "center", height: "100%", padding: "12px", textAlign: "center" }}>
                  <span style={{ fontSize: "11px", color: "#94A3B8" }}>Video YouTube belum diatur superadmin</span>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* MAIN CONTAINER */}
      <main style={{ maxWidth: "1400px", margin: "0 auto", padding: "28px 20px 80px" }}>
        {/* DESKTOP STATUS & BREADCRUMB HEADER (MENGGANTIKAN HEADER GANDA) */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: "24px",
            flexWrap: "wrap",
            gap: "12px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <span
              style={{
                width: "36px",
                height: "36px",
                borderRadius: "10px",
                background: "#C3F53C",
                border: "2px solid #1C2430",
                display: "grid",
                placeItems: "center",
                boxShadow: "2px 2px 0px #1C2430",
              }}
            >
              <Video style={{ width: "18px", height: "18px", color: "#1C2430" }} />
            </span>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span style={{ fontSize: "16px", fontWeight: 800, color: "var(--ink, #1C2430)", lineHeight: 1.2 }}>
                DentsWeb Motion · Studio Member LMS
              </span>
              <span style={{ fontSize: "12px", fontWeight: 700, color: "var(--muted, #6B7280)" }}>
                Platform Belajar & Generator Prompt Motion AI
              </span>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                background: "var(--surface, #FFFFFF)",
                padding: "6px 14px",
                borderRadius: "12px",
                border: "2px solid #1C2430",
                boxShadow: "2px 2px 0px #1C2430",
                fontSize: "12.5px",
                fontWeight: 800,
              }}
            >
              <div
                style={{
                  width: "10px",
                  height: "10px",
                  borderRadius: "50%",
                  background: progressPercent === 100 ? "#22C55E" : "#C3F53C",
                  border: "1.5px solid #1C2430",
                }}
              />
              <span>{completedLessons.length} / {totalLessons} Selesai ({progressPercent}%)</span>
            </div>

            {userRole === "superadmin" && (
              <Link
                href="/admin"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                  background: "#C3F53C",
                  color: "#1C2430",
                  padding: "6px 14px",
                  borderRadius: "12px",
                  border: "2px solid #1C2430",
                  boxShadow: "2px 2px 0px #1C2430",
                  fontSize: "12.5px",
                  fontWeight: 800,
                  textDecoration: "none",
                }}
              >
                <ShieldCheck style={{ width: "14px", height: "14px" }} />
                <span>Konsol Superadmin</span>
              </Link>
            )}

            <button
              type="button"
              onClick={handleLogout}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                background: "#FEE2E2",
                color: "#991B1B",
                padding: "6px 14px",
                borderRadius: "12px",
                border: "2px solid #1C2430",
                boxShadow: "2px 2px 0px #1C2430",
                fontSize: "12.5px",
                fontWeight: 800,
                cursor: "pointer",
              }}
            >
              <LogOut style={{ width: "14px", height: "14px" }} />
              <span>Keluar</span>
            </button>
          </div>
        </div>
        {/* ========================================================= */}
        {/* TAB 1: BERANDA                                           */}
        {/* ========================================================= */}
        {activeTab === "beranda" && (
          <div style={{ display: "grid", gap: "28px" }}>
            {/* HERO RESUME BANNER */}
            <div
              style={{
                background: "var(--surface, #EBE6DC)",
                borderRadius: "24px",
                border: "2.5px solid #1C2430",
                boxShadow: "5px 5px 0px #1C2430",
                padding: "28px 32px",
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
                gap: "24px",
                alignItems: "center",
              }}
            >
              <div>
                <div style={{ display: "inline-flex", alignItems: "center", gap: "6px", background: "#C3F53C", border: "1.5px solid #1C2430", padding: "4px 10px", borderRadius: "8px", fontSize: "12px", fontWeight: 800, marginBottom: "12px" }}>
                  <Zap style={{ width: "13px", height: "13px" }} />
                  Lanjut Belajar
                </div>
                <h1 style={{ fontSize: "28px", fontWeight: 800, letterSpacing: "-0.03em", marginBottom: "8px", color: "#1C2430" }}>
                  Selamat Datang di DentsWeb Motion
                </h1>
                <p style={{ color: "#555F6D", fontSize: "15px", lineHeight: 1.5, marginBottom: "20px" }}>
                  Studio motion graphics bertenaga AI dengan beat-sync Remotion v2.3.0. Seluruh kurikulum dan video tersinkronisasi via Upstash Redis.
                </p>
                <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
                  <button
                    type="button"
                    onClick={() => setActiveTab("kelas")}
                    style={{
                      background: "#1C2430",
                      color: "#FFFFFF",
                      padding: "10px 18px",
                      borderRadius: "12px",
                      border: "2px solid #1C2430",
                      boxShadow: "3px 3px 0px #1C2430",
                      fontWeight: 800,
                      fontSize: "14px",
                      cursor: "pointer",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "8px",
                    }}
                  >
                    <Play style={{ width: "16px", height: "16px", fill: "#C3F53C", color: "#C3F53C" }} />
                    Buka Modul Pembelajaran
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveTab("racik")}
                    style={{
                      background: "#FFFFFF",
                      color: "#1C2430",
                      padding: "10px 18px",
                      borderRadius: "12px",
                      border: "2px solid #1C2430",
                      boxShadow: "3px 3px 0px #1C2430",
                      fontWeight: 800,
                      fontSize: "14px",
                      cursor: "pointer",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "8px",
                    }}
                  >
                    <Sparkles style={{ width: "16px", height: "16px", color: "#1C2430" }} />
                    Racik Prompt Instan
                  </button>
                </div>
              </div>

              {/* STATS MATRIX */}
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: "14px",
                  background: "var(--well, #DCD6C9)",
                  padding: "18px",
                  borderRadius: "20px",
                  border: "2px solid #1C2430",
                }}
              >
                <div style={{ background: "#FFFFFF", padding: "14px", borderRadius: "14px", border: "2px solid #1C2430", boxShadow: "2px 2px 0px #1C2430" }}>
                  <span style={{ fontSize: "12px", fontWeight: 700, color: "#6B7280" }}>Lesson Tuntas</span>
                  <div style={{ fontSize: "24px", fontWeight: 800, color: "#1C2430", marginTop: "4px" }}>
                    {completedLessons.length} / {totalLessons}
                  </div>
                </div>

                <div style={{ background: "#FFFFFF", padding: "14px", borderRadius: "14px", border: "2px solid #1C2430", boxShadow: "2px 2px 0px #1C2430" }}>
                  <span style={{ fontSize: "12px", fontWeight: 700, color: "#6B7280" }}>Rasio Selesai</span>
                  <div style={{ fontSize: "24px", fontWeight: 800, color: "#166534", marginTop: "4px" }}>
                    {progressPercent}%
                  </div>
                </div>

                <div style={{ background: "#FFFFFF", padding: "14px", borderRadius: "14px", border: "2px solid #1C2430", boxShadow: "2px 2px 0px #1C2430" }}>
                  <span style={{ fontSize: "12px", fontWeight: 700, color: "#6B7280" }}>Checklist Beres</span>
                  <div style={{ fontSize: "24px", fontWeight: 800, color: "#1C2430", marginTop: "4px" }}>
                    {checkedTasks.length} Aksi
                  </div>
                </div>

                <div style={{ background: "#FFFFFF", padding: "14px", borderRadius: "14px", border: "2px solid #1C2430", boxShadow: "2px 2px 0px #1C2430" }}>
                  <span style={{ fontSize: "12px", fontWeight: 700, color: "#6B7280" }}>Prompt Tersalin</span>
                  <div style={{ fontSize: "24px", fontWeight: 800, color: "#1C2430", marginTop: "4px" }}>
                    {copiedPromptsCount} Kali
                  </div>
                </div>
              </div>
            </div>

            {/* ROADMAP GRID (8 MODUL) */}
            <div>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "16px" }}>
                <div>
                  <h2 style={{ fontSize: "22px", fontWeight: 800, letterSpacing: "-0.02em" }}>
                    Peta Jalan Pembelajaran (8 Modul)
                  </h2>
                  <p style={{ fontSize: "14px", color: "#555F6D" }}>
                    Urutan langkah terstruktur dari pemula hingga pembuatan video motion profesional.
                  </p>
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "16px" }}>
                {modules.map((mod) => {
                  const modLessonsDone = mod.lessons.filter((l) => completedLessons.includes(l.id)).length;
                  const isModDone = modLessonsDone === mod.lessons.length && mod.lessons.length > 0;

                  return (
                    <div
                      key={mod.id}
                      onClick={() => {
                        setActiveTab("kelas");
                        if (mod.lessons.length > 0) setActiveLesson(mod.lessons[0]);
                      }}
                      style={{
                        background: "var(--surface, #EBE6DC)",
                        borderRadius: "20px",
                        border: "2px solid #1C2430",
                        boxShadow: "4px 4px 0px #1C2430",
                        padding: "20px",
                        cursor: "pointer",
                        display: "flex",
                        flexDirection: "column",
                        justifyContent: "space-between",
                        transition: "transform 0.1s ease",
                      }}
                    >
                      <div>
                        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "12px" }}>
                          <span
                            style={{
                              background: isModDone ? "#DCFCE7" : "#FFFFFF",
                              color: isModDone ? "#166534" : "#1C2430",
                              border: "1.5px solid #1C2430",
                              padding: "4px 10px",
                              borderRadius: "8px",
                              fontSize: "12px",
                              fontWeight: 800,
                            }}
                          >
                            Modul {mod.code}
                          </span>
                          <span style={{ fontSize: "12px", fontWeight: 700, color: "#6B7280" }}>
                            {modLessonsDone} / {mod.lessons.length} Lesson
                          </span>
                        </div>

                        <h3 style={{ fontSize: "17px", fontWeight: 800, marginBottom: "6px", color: "#1C2430" }}>
                          {mod.title}
                        </h3>
                        <p style={{ fontSize: "13.5px", color: "#555F6D", lineHeight: 1.4, marginBottom: "16px" }}>
                          {mod.subtitle || mod.description}
                        </p>
                      </div>

                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          paddingTop: "12px",
                          borderTop: "1.5px dashed rgba(28,36,48,0.15)",
                          fontSize: "12.5px",
                          fontWeight: 700,
                        }}
                      >
                        <span style={{ color: "#1C2430" }}>Buka Materi Lesson</span>
                        <ChevronRight style={{ width: "16px", height: "16px", color: "#1C2430" }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB 2: KURIKULUM & MATERI (DOCKABLE VIDEO + CHECKLIST)   */}
        {/* ========================================================= */}
        {activeTab === "kelas" && (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: "24px" }}>
            {/* LEFT / TOP: ACTIVE LESSON VIEWER (VIDEO PLAYER + DETAILS) */}
            <div style={{ gridColumn: "span 2" }}>
              {activeLesson ? (
                <div
                  style={{
                    background: "var(--surface, #EBE6DC)",
                    borderRadius: "24px",
                    border: "2.5px solid #1C2430",
                    boxShadow: "5px 5px 0px #1C2430",
                    padding: "24px",
                    display: "grid",
                    gap: "20px",
                  }}
                >
                  {/* LESSON HEADER */}
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "10px" }}>
                    <div>
                      <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "6px" }}>
                        <span style={{ background: "#C3F53C", border: "1.5px solid #1C2430", padding: "2px 8px", borderRadius: "6px", fontSize: "12px", fontWeight: 800 }}>
                          Lesson {activeLesson.code}
                        </span>
                        <span style={{ background: "#FFFFFF", border: "1.5px solid #1C2430", padding: "2px 8px", borderRadius: "6px", fontSize: "12px", fontWeight: 700 }}>
                          {activeLesson.duration}
                        </span>
                        <span style={{ background: "#FFE500", border: "1.5px solid #1C2430", padding: "2px 8px", borderRadius: "6px", fontSize: "12px", fontWeight: 700 }}>
                          Tipe: {activeLesson.type}
                        </span>
                      </div>
                      <h2 style={{ fontSize: "24px", fontWeight: 800, letterSpacing: "-0.03em" }}>
                        {activeLesson.title}
                      </h2>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleToggleLesson(activeLesson.id)}
                      style={{
                        padding: "8px 16px",
                        borderRadius: "12px",
                        border: "2px solid #1C2430",
                        background: completedLessons.includes(activeLesson.id) ? "#22C55E" : "#FFFFFF",
                        color: completedLessons.includes(activeLesson.id) ? "#FFFFFF" : "#1C2430",
                        boxShadow: "2px 2px 0px #1C2430",
                        fontWeight: 800,
                        fontSize: "13px",
                        cursor: "pointer",
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "6px",
                      }}
                    >
                      <CheckCircle2 style={{ width: "16px", height: "16px" }} />
                      <span>{completedLessons.includes(activeLesson.id) ? "Tuntas Selesai" : "Tandai Selesai"}</span>
                    </button>
                  </div>

                  {/* YOUTUBE EMBED PLAYER OR EMPTY PLACEHOLDER */}
                  <div
                    ref={playerRef}
                    style={{
                      width: "100%",
                      aspectRatio: "16/9",
                      borderRadius: "18px",
                      border: "2.5px solid #1C2430",
                      boxShadow: "4px 4px 0px #1C2430",
                      background: "#000000",
                      overflow: "hidden",
                    }}
                  >
                    {activeLesson.youtubeId ? (
                      <iframe
                        src={`https://www.youtube-nocookie.com/embed/${activeLesson.youtubeId}?rel=0&modestbranding=1`}
                        title={activeLesson.title}
                        style={{ width: "100%", height: "100%", border: 0 }}
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      />
                    ) : (
                      <div
                        style={{
                          width: "100%",
                          height: "100%",
                          background: "#1C2430",
                          color: "#FFFFFF",
                          display: "flex",
                          flexDirection: "column",
                          alignItems: "center",
                          justifyContent: "center",
                          padding: "28px",
                          textAlign: "center",
                        }}
                      >
                        <span
                          style={{
                            width: "56px",
                            height: "56px",
                            borderRadius: "16px",
                            background: "rgba(195, 245, 60, 0.15)",
                            border: "2px solid #C3F53C",
                            display: "grid",
                            placeItems: "center",
                            marginBottom: "14px",
                          }}
                        >
                          <Video style={{ width: "28px", height: "28px", color: "#C3F53C" }} />
                        </span>
                        <div style={{ fontSize: "18px", fontWeight: 800, marginBottom: "6px" }}>
                          Video YouTube Belum Disematkan
                        </div>
                        <p style={{ fontSize: "14px", color: "#94A3B8", maxWidth: "460px", lineHeight: 1.5, marginBottom: "16px" }}>
                          Superadmin belum menambahkan URL video YouTube untuk lesson ini. Tautan video dapat dikonfigurasi langsung dari Dashboard Superadmin.
                        </p>
                        {userRole === "superadmin" && (
                          <Link
                            href="/admin"
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "8px",
                              padding: "8px 14px",
                              borderRadius: "10px",
                              background: "#C3F53C",
                              color: "#1C2430",
                              fontWeight: 800,
                              fontSize: "13px",
                              textDecoration: "none",
                            }}
                          >
                            <Settings style={{ width: "15px", height: "15px" }} />
                            <span>Buka Pengaturan Video di Superadmin</span>
                          </Link>
                        )}
                      </div>
                    )}
                  </div>

                  {/* SUMMARY & CHECKLIST */}
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "18px" }}>
                    {/* Ringkasan */}
                    <div style={{ background: "var(--well, #DCD6C9)", padding: "16px", borderRadius: "16px", border: "2px solid #1C2430" }}>
                      <div style={{ fontSize: "13px", fontWeight: 800, textTransform: "uppercase", color: "#1C2430", marginBottom: "10px", display: "flex", alignItems: "center", gap: "6px" }}>
                        <FileText style={{ width: "15px", height: "15px" }} />
                        Ringkasan Poin Kunci
                      </div>
                      <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: "8px" }}>
                        {activeLesson.summary.map((point, i) => (
                          <li key={i} style={{ fontSize: "13px", color: "#1C2430", display: "flex", alignItems: "flex-start", gap: "8px", lineHeight: 1.4 }}>
                            <span style={{ width: "18px", height: "18px", borderRadius: "50%", background: "#FFFFFF", border: "1.5px solid #1C2430", display: "grid", placeItems: "center", fontSize: "10px", fontWeight: 800, flexShrink: 0, marginTop: "1px" }}>
                              {i + 1}
                            </span>
                            <span>{point}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* Checklist Aksi Praktik */}
                    <div style={{ background: "var(--well, #DCD6C9)", padding: "16px", borderRadius: "16px", border: "2px solid #1C2430" }}>
                      <div style={{ fontSize: "13px", fontWeight: 800, textTransform: "uppercase", color: "#1C2430", marginBottom: "10px", display: "flex", alignItems: "center", gap: "6px" }}>
                        <CheckCircle2 style={{ width: "15px", height: "15px" }} />
                        Sekarang Giliranmu (Checklist)
                      </div>
                      <div style={{ display: "grid", gap: "8px" }}>
                        {activeLesson.tasks.map((task, i) => {
                          const taskId = `${activeLesson.id}-t${i}`;
                          const isDone = checkedTasks.includes(taskId);
                          return (
                            <label
                              key={i}
                              style={{
                                display: "flex",
                                alignItems: "center",
                                gap: "10px",
                                background: isDone ? "#DCFCE7" : "#FFFFFF",
                                padding: "8px 12px",
                                borderRadius: "10px",
                                border: "1.5px solid #1C2430",
                                cursor: "pointer",
                                fontSize: "13px",
                                fontWeight: 600,
                                color: isDone ? "#166534" : "#1C2430",
                              }}
                            >
                              <input
                                type="checkbox"
                                checked={isDone}
                                onChange={() => handleToggleTask(taskId)}
                                style={{ width: "16px", height: "16px", cursor: "pointer" }}
                              />
                              <span style={{ textDecoration: isDone ? "line-through" : "none" }}>{task}</span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div style={{ padding: "48px", textAlign: "center", background: "var(--surface)", borderRadius: "20px", border: "2px solid #1C2430" }}>
                  Pilih salah satu materi di samping untuk mulai menonton.
                </div>
              )}
            </div>

            {/* RIGHT: ACCORDION LESSON DRAWER */}
            <div>
              <div
                style={{
                  background: "var(--surface, #EBE6DC)",
                  borderRadius: "24px",
                  border: "2.5px solid #1C2430",
                  boxShadow: "5px 5px 0px #1C2430",
                  padding: "20px",
                }}
              >
                <div style={{ fontSize: "16px", fontWeight: 800, marginBottom: "14px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <span>Daftar Seluruh Modul</span>
                  <span style={{ fontSize: "12px", background: "#FFFFFF", border: "1.5px solid #1C2430", padding: "2px 8px", borderRadius: "6px" }}>
                    8 Modul
                  </span>
                </div>

                <div style={{ display: "grid", gap: "12px", maxHeight: "800px", overflowY: "auto", paddingRight: "4px" }}>
                  {modules.map((mod) => (
                    <div
                      key={mod.id}
                      style={{
                        background: "#FFFFFF",
                        borderRadius: "16px",
                        border: "2px solid #1C2430",
                        boxShadow: "2px 2px 0px #1C2430",
                        overflow: "hidden",
                      }}
                    >
                      <div
                        style={{
                          padding: "12px 14px",
                          background: "var(--well, #DCD6C9)",
                          borderBottom: "1.5px solid #1C2430",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                        }}
                      >
                        <span style={{ fontWeight: 800, fontSize: "13px" }}>
                          Modul {mod.code} · {mod.title}
                        </span>
                        <span style={{ fontSize: "11px", fontWeight: 700, color: "#6B7280" }}>
                          {mod.lessons.length} Lesson
                        </span>
                      </div>

                      <div style={{ padding: "8px" }}>
                        {mod.lessons.map((les) => {
                          const isCurrent = activeLesson?.id === les.id;
                          const isDone = completedLessons.includes(les.id);

                          return (
                            <button
                              key={les.id}
                              type="button"
                              onClick={() => setActiveLesson(les)}
                              style={{
                                width: "100%",
                                padding: "8px 10px",
                                borderRadius: "10px",
                                border: isCurrent ? "2px solid #1C2430" : "1.5px solid transparent",
                                background: isCurrent ? "#C3F53C" : isDone ? "#F0FDF4" : "transparent",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "space-between",
                                gap: "8px",
                                cursor: "pointer",
                                textAlign: "left",
                                marginBottom: "4px",
                              }}
                            >
                              <div style={{ display: "flex", alignItems: "center", gap: "8px", overflow: "hidden" }}>
                                <span
                                  style={{
                                    width: "20px",
                                    height: "20px",
                                    borderRadius: "6px",
                                    background: isDone ? "#22C55E" : "#FFFFFF",
                                    color: isDone ? "#FFFFFF" : "#1C2430",
                                    border: "1px solid #1C2430",
                                    display: "grid",
                                    placeItems: "center",
                                    fontSize: "10px",
                                    fontWeight: 800,
                                    flexShrink: 0,
                                  }}
                                >
                                  {isDone ? <Check style={{ width: "12px", height: "12px" }} /> : les.code.split("-")[1]}
                                </span>
                                <span style={{ fontSize: "12.5px", fontWeight: 700, color: "#1C2430", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                                  {les.title}
                                </span>
                              </div>
                              <span style={{ fontSize: "11px", color: "#6B7280", flexShrink: 0 }}>
                                {les.duration}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB 3: RACIK PROMPT STUDIO (6-STEP REAKSI INSTAN)        */}
        {/* ========================================================= */}
        {activeTab === "racik" && (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))", gap: "28px" }}>
            {/* BUILDER CONTROLS */}
            <div
              style={{
                background: "var(--surface, #EBE6DC)",
                borderRadius: "24px",
                border: "2.5px solid #1C2430",
                boxShadow: "5px 5px 0px #1C2430",
                padding: "28px",
                display: "grid",
                gap: "20px",
              }}
            >
              <div>
                <div style={{ display: "inline-flex", alignItems: "center", gap: "6px", background: "#FFE500", border: "1.5px solid #1C2430", padding: "4px 10px", borderRadius: "8px", fontSize: "12px", fontWeight: 800, marginBottom: "8px" }}>
                  <Sparkles style={{ width: "13px", height: "13px" }} />
                  Generator Formula 6 Tahap
                </div>
                <h2 style={{ fontSize: "24px", fontWeight: 800, letterSpacing: "-0.03em" }}>
                  Racik Prompt Video Studio
                </h2>
                <p style={{ fontSize: "14px", color: "#555F6D" }}>
                  Pilih parameter ide, gaya gerak, dan rasio untuk menghasilkan syntax prompt resmi DentsWeb Motion.
                </p>
              </div>

              {/* 1. TOPIK */}
              <div>
                <label style={{ display: "block", fontSize: "13.5px", fontWeight: 700, marginBottom: "6px" }}>
                  1. Topik / Subjek Video
                </label>
                <input
                  type="text"
                  value={racikTopic}
                  onChange={(e) => setRacikTopic(e.target.value)}
                  style={{
                    width: "100%",
                    height: "44px",
                    padding: "0 14px",
                    borderRadius: "12px",
                    border: "2px solid #1C2430",
                    background: "#FFFFFF",
                    fontSize: "14px",
                    outline: "none",
                  }}
                />
              </div>

              {/* 2. RASIO & DURASI */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                <div>
                  <label style={{ display: "block", fontSize: "13.5px", fontWeight: 700, marginBottom: "6px" }}>
                    2. Rasio Video
                  </label>
                  <div style={{ display: "flex", gap: "8px" }}>
                    {(["9:16", "16:9"] as const).map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => setRacikRatio(r)}
                        style={{
                          flex: 1,
                          padding: "8px",
                          borderRadius: "10px",
                          border: racikRatio === r ? "2px solid #1C2430" : "1.5px solid #6B7280",
                          background: racikRatio === r ? "#C3F53C" : "#FFFFFF",
                          fontWeight: 700,
                          fontSize: "13px",
                          cursor: "pointer",
                        }}
                      >
                        {r === "9:16" ? "9:16 (Shorts/Reels)" : "16:9 (Landscape)"}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "13.5px", fontWeight: 700, marginBottom: "6px" }}>
                    3. Target Durasi
                  </label>
                  <select
                    value={racikDuration}
                    onChange={(e) => setRacikDuration(e.target.value)}
                    style={{
                      width: "100%",
                      height: "40px",
                      borderRadius: "10px",
                      border: "2px solid #1C2430",
                      background: "#FFFFFF",
                      padding: "0 10px",
                      fontWeight: 700,
                      fontSize: "13.5px",
                    }}
                  >
                    <option value="15s">15 Detik (Micro Explainer)</option>
                    <option value="30s">30 Detik (SaaS Promo)</option>
                    <option value="60s">60 Detik (Deep Dive)</option>
                    <option value="90s">90 Detik (Full Narrative)</option>
                  </select>
                </div>
              </div>

              {/* 4. GAYA VISUAL */}
              <div>
                <label style={{ display: "block", fontSize: "13.5px", fontWeight: 700, marginBottom: "6px" }}>
                  4. Gaya Visual Gerak
                </label>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                  {[
                    "3D Isometric Clean",
                    "Clay Stopmotion Tactile",
                    "Vox Dark Explainer",
                    "Kurzgesagt Vector Story",
                    "Retro VHS 1995 Glitch",
                    "SaaS Clean Minimalist",
                  ].map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setRacikStyle(st)}
                      style={{
                        padding: "6px 12px",
                        borderRadius: "8px",
                        border: racikStyle === st ? "2px solid #1C2430" : "1.5px solid rgba(28,36,48,0.2)",
                        background: racikStyle === st ? "#5CE1E6" : "#FFFFFF",
                        fontWeight: 700,
                        fontSize: "12.5px",
                        cursor: "pointer",
                      }}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>

              {/* 5. NADA & TONE */}
              <div>
                <label style={{ display: "block", fontSize: "13.5px", fontWeight: 700, marginBottom: "6px" }}>
                  5. Tone & Nada Penyampaian
                </label>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                  {["Edukasi Elegan", "Sinematik & Dramatis", "Cepat & Enerjik (Hype)", "Santai & Bersahabat"].map((tn) => (
                    <button
                      key={tn}
                      type="button"
                      onClick={() => setRacikTone(tn)}
                      style={{
                        padding: "6px 12px",
                        borderRadius: "8px",
                        border: racikTone === tn ? "2px solid #1C2430" : "1.5px solid rgba(28,36,48,0.2)",
                        background: racikTone === tn ? "#FFE500" : "#FFFFFF",
                        fontWeight: 700,
                        fontSize: "12.5px",
                        cursor: "pointer",
                      }}
                    >
                      {tn}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* LIVE SYNTAX PREVIEW OUTPUT */}
            <div
              style={{
                background: "#1C2430",
                color: "#FFFFFF",
                borderRadius: "24px",
                border: "2.5px solid #1C2430",
                boxShadow: "5px 5px 0px rgba(28,36,48,0.2)",
                padding: "28px",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
              }}
            >
              <div>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "16px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <Code2 style={{ width: "18px", height: "18px", color: "#C3F53C" }} />
                    <span style={{ fontWeight: 800, fontSize: "14px", textTransform: "uppercase", letterSpacing: "0.05em" }}>
                      Live Syntax Prompt Output
                    </span>
                  </div>
                  <span style={{ fontSize: "12px", color: "#C3F53C", fontFamily: "monospace" }}>Remotion v2.3.0 Ready</span>
                </div>

                <div
                  style={{
                    background: "#0F141C",
                    borderRadius: "14px",
                    border: "1.5px solid rgba(255,255,255,0.1)",
                    padding: "16px",
                    fontFamily: "monospace",
                    fontSize: "13.5px",
                    lineHeight: 1.6,
                    color: "#E2E8F0",
                    whiteSpace: "pre-wrap",
                    minHeight: "240px",
                  }}
                >
                  {generatedRacikPrompt}
                </div>
              </div>

              <div style={{ marginTop: "24px", display: "grid", gap: "10px" }}>
                <button
                  type="button"
                  onClick={() => handleCopyPrompt(generatedRacikPrompt, "Prompt Racikan")}
                  style={{
                    width: "100%",
                    height: "48px",
                    borderRadius: "12px",
                    background: "#C3F53C",
                    color: "#1C2430",
                    border: "2px solid #1C2430",
                    boxShadow: "3px 3px 0px #1C2430",
                    fontWeight: 800,
                    fontSize: "14px",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "8px",
                  }}
                >
                  <Copy style={{ width: "16px", height: "16px" }} />
                  <span>Salin Syntax Prompt ke Clipboard</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB 4: 56 PROMPTS VAULT                                   */}
        {/* ========================================================= */}
        {activeTab === "prompts" && (
          <div>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "20px", flexWrap: "wrap", gap: "12px" }}>
              <div>
                <h2 style={{ fontSize: "24px", fontWeight: 800, letterSpacing: "-0.03em" }}>
                  Vault 56 Prompt Siap Pakai
                </h2>
                <p style={{ fontSize: "14px", color: "#555F6D" }}>
                  Koleksi formula prompt produksi dari briefing, naskah suara, animasi gerak, hingga revisi.
                </p>
              </div>

              <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                {["Semua", "Brief", "Naskah", "Suara", "Animasi", "Revisi", "Render"].map((stg) => (
                  <button
                    key={stg}
                    type="button"
                    onClick={() => setPromptFilter(stg)}
                    style={{
                      padding: "6px 12px",
                      borderRadius: "8px",
                      border: promptFilter === stg ? "2px solid #1C2430" : "1.5px solid rgba(28,36,48,0.2)",
                      background: promptFilter === stg ? "#C3F53C" : "#FFFFFF",
                      fontWeight: 700,
                      fontSize: "12.5px",
                      cursor: "pointer",
                    }}
                  >
                    {stg}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: "16px" }}>
              {prompts
                .filter((p) => promptFilter === "Semua" || p.stage === promptFilter)
                .map((pr) => (
                  <div
                    key={pr.id}
                    style={{
                      background: "var(--surface, #EBE6DC)",
                      borderRadius: "18px",
                      border: "2px solid #1C2430",
                      boxShadow: "3px 3px 0px #1C2430",
                      padding: "18px",
                      display: "flex",
                      flexDirection: "column",
                      justifyContent: "space-between",
                    }}
                  >
                    <div>
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "10px" }}>
                        <span style={{ background: "#FFE500", border: "1.5px solid #1C2430", padding: "2px 8px", borderRadius: "6px", fontSize: "11px", fontWeight: 800 }}>
                          Tahap: {pr.stage} #{pr.number}
                        </span>
                        <div style={{ display: "flex", gap: "4px" }}>
                          {pr.tags.map((tg, idx) => (
                            <span key={idx} style={{ background: "#FFFFFF", border: "1px solid #1C2430", padding: "2px 6px", borderRadius: "4px", fontSize: "10px", fontWeight: 700 }}>
                              {tg}
                            </span>
                          ))}
                        </div>
                      </div>

                      <h3 style={{ fontSize: "16px", fontWeight: 800, marginBottom: "8px", color: "#1C2430" }}>
                        {pr.title}
                      </h3>

                      <div
                        style={{
                          background: "var(--well, #DCD6C9)",
                          padding: "10px",
                          borderRadius: "10px",
                          border: "1px solid rgba(28,36,48,0.15)",
                          fontFamily: "monospace",
                          fontSize: "12px",
                          lineHeight: 1.4,
                          color: "#1C2430",
                          marginBottom: "14px",
                          maxHeight: "100px",
                          overflowY: "auto",
                        }}
                      >
                        {pr.text}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleCopyPrompt(pr.text, pr.title)}
                      style={{
                        padding: "8px 12px",
                        borderRadius: "10px",
                        background: "#1C2430",
                        color: "#FFFFFF",
                        border: "1.5px solid #1C2430",
                        boxShadow: "2px 2px 0px #1C2430",
                        fontWeight: 700,
                        fontSize: "12.5px",
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: "6px",
                      }}
                    >
                      <Copy style={{ width: "14px", height: "14px" }} />
                      <span>Salin Prompt #{pr.number}</span>
                    </button>
                  </div>
                ))}
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB 5: 88 STYLES GALLERY                                  */}
        {/* ========================================================= */}
        {activeTab === "styles" && (
          <div>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "20px", flexWrap: "wrap", gap: "12px" }}>
              <div>
                <h2 style={{ fontSize: "24px", fontWeight: 800, letterSpacing: "-0.03em" }}>
                  Laboratorium 88 Resep Gaya Visual
                </h2>
                <p style={{ fontSize: "14px", color: "#555F6D" }}>
                  Eksplorasi preset visual dari 3D isometric, stopmotion, clay, cyberpunk, anime, hingga minimalis.
                </p>
              </div>

              <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                {["Semua", "3D & Isometric", "Traditional & Analog", "Illustration & Anime", "Editorial & Minimal"].map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setStyleFilter(cat)}
                    style={{
                      padding: "6px 12px",
                      borderRadius: "8px",
                      border: styleFilter === cat ? "2px solid #1C2430" : "1.5px solid rgba(28,36,48,0.2)",
                      background: styleFilter === cat ? "#5CE1E6" : "#FFFFFF",
                      fontWeight: 700,
                      fontSize: "12.5px",
                      cursor: "pointer",
                    }}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "16px" }}>
              {styles
                .filter((s) => styleFilter === "Semua" || s.category.includes(styleFilter) || styleFilter.includes(s.category))
                .map((st) => (
                  <div
                    key={st.id}
                    style={{
                      background: "var(--surface, #EBE6DC)",
                      borderRadius: "18px",
                      border: "2px solid #1C2430",
                      boxShadow: "3px 3px 0px #1C2430",
                      padding: "18px",
                      display: "flex",
                      flexDirection: "column",
                      justifyContent: "space-between",
                    }}
                  >
                    <div>
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "10px" }}>
                        <span style={{ background: "#C3F53C", border: "1.5px solid #1C2430", padding: "2px 8px", borderRadius: "6px", fontSize: "11px", fontWeight: 800 }}>
                          {st.category}
                        </span>
                      </div>

                      <h3 style={{ fontSize: "17px", fontWeight: 800, marginBottom: "6px", color: "#1C2430" }}>
                        {st.name}
                      </h3>
                      <p style={{ fontSize: "13px", color: "#555F6D", lineHeight: 1.4, marginBottom: "12px" }}>
                        {st.useCase}
                      </p>

                      <div
                        style={{
                          background: "var(--well, #DCD6C9)",
                          padding: "10px",
                          borderRadius: "10px",
                          border: "1px solid rgba(28,36,48,0.15)",
                          fontFamily: "monospace",
                          fontSize: "12px",
                          lineHeight: 1.4,
                          color: "#1C2430",
                          marginBottom: "14px",
                          maxHeight: "80px",
                          overflowY: "auto",
                        }}
                      >
                        {st.prompt}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleCopyPrompt(st.prompt, st.name)}
                      style={{
                        padding: "8px 12px",
                        borderRadius: "10px",
                        background: "#1C2430",
                        color: "#FFFFFF",
                        border: "1.5px solid #1C2430",
                        boxShadow: "2px 2px 0px #1C2430",
                        fontWeight: 700,
                        fontSize: "12.5px",
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: "6px",
                      }}
                    >
                      <Copy style={{ width: "14px", height: "14px" }} />
                      <span>Salin Formula Gaya</span>
                    </button>
                  </div>
                ))}
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB 6: KAMUS MOTION (29 ISTILAH)                          */}
        {/* ========================================================= */}
        {activeTab === "kamus" && (
          <div>
            <div style={{ marginBottom: "20px" }}>
              <h2 style={{ fontSize: "24px", fontWeight: 800, letterSpacing: "-0.03em" }}>
                Glosarium & Kamus Motion Physics (29 Istilah)
              </h2>
              <p style={{ fontSize: "14px", color: "#555F6D" }}>
                Panduan terminologi resmi animasi, fisika pegas, dan parameter engine Remotion.
              </p>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "16px" }}>
              {kamus.map((km) => (
                <div
                  key={km.id}
                  style={{
                    background: "var(--surface, #EBE6DC)",
                    borderRadius: "18px",
                    border: "2px solid #1C2430",
                    boxShadow: "3px 3px 0px #1C2430",
                    padding: "18px",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "8px" }}>
                    <span style={{ fontSize: "16px", fontWeight: 800, color: "#1C2430" }}>
                      {km.term}
                    </span>
                    <span style={{ background: "#FFE500", border: "1.5px solid #1C2430", padding: "2px 8px", borderRadius: "6px", fontSize: "11px", fontWeight: 700 }}>
                      {km.category}
                    </span>
                  </div>
                  <p style={{ fontSize: "13.5px", color: "#555F6D", lineHeight: 1.5 }}>
                    {km.definition}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB 7: 51 VFX & AUDIO EFFECTS                             */}
        {/* ========================================================= */}
        {activeTab === "efek" && (
          <div>
            <div style={{ marginBottom: "20px" }}>
              <h2 style={{ fontSize: "24px", fontWeight: 800, letterSpacing: "-0.03em" }}>
                Pustaka 51 Preset VFX & Audio SFX
              </h2>
              <p style={{ fontSize: "14px", color: "#555F6D" }}>
                Aset filter visual dan sound effect untuk memperkaya ritme video pendek.
              </p>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "16px" }}>
              {effects.map((ef) => (
                <div
                  key={ef.id}
                  style={{
                    background: "var(--surface, #EBE6DC)",
                    borderRadius: "18px",
                    border: "2px solid #1C2430",
                    boxShadow: "3px 3px 0px #1C2430",
                    padding: "18px",
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                  }}
                >
                  <div>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "8px" }}>
                      <span style={{ fontSize: "16px", fontWeight: 800, color: "#1C2430" }}>
                        {ef.name}
                      </span>
                      <span style={{ background: "#FF6B6B", color: "#FFFFFF", border: "1.5px solid #1C2430", padding: "2px 8px", borderRadius: "6px", fontSize: "11px", fontWeight: 700 }}>
                        {ef.category}
                      </span>
                    </div>
                    <p style={{ fontSize: "13px", color: "#555F6D", lineHeight: 1.4, marginBottom: "12px" }}>
                      {ef.description}
                    </p>
                    <div style={{ background: "var(--well)", padding: "8px", borderRadius: "8px", fontFamily: "monospace", fontSize: "12px", color: "#1C2430", marginBottom: "12px" }}>
                      {ef.promptSyntax}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleCopyPrompt(ef.promptSyntax, ef.name)}
                    style={{
                      padding: "8px",
                      borderRadius: "10px",
                      background: "#1C2430",
                      color: "#FFFFFF",
                      border: "1.5px solid #1C2430",
                      fontWeight: 700,
                      fontSize: "12px",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "6px",
                    }}
                  >
                    <Copy style={{ width: "13px", height: "13px" }} />
                    <span>Salin Syntax Efek</span>
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB 8: CHANGELOG & UPDATE                                 */}
        {/* ========================================================= */}
        {activeTab === "updates" && (
          <div style={{ maxWidth: "800px", margin: "0 auto", display: "grid", gap: "18px" }}>
            <div style={{ marginBottom: "8px" }}>
              <h2 style={{ fontSize: "24px", fontWeight: 800, letterSpacing: "-0.03em" }}>
                Changelog &amp; Update DentsWeb Motion ({updates.length} Rilis)
              </h2>
              <p style={{ fontSize: "14px", color: "#555F6D" }}>
                Pembaruan fitur studio, skill engine, kurikulum, dan perbaikan performa terbaru.
              </p>
            </div>

            {updates.map((up) => (
              <div
                key={up.id}
                style={{
                  background: "var(--surface, #EBE6DC)",
                  borderRadius: "20px",
                  border: "2px solid #1C2430",
                  boxShadow: "4px 4px 0px #1C2430",
                  padding: "22px",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "8px" }}>
                  <span style={{ background: "#C3F53C", border: "1.5px solid #1C2430", padding: "2px 8px", borderRadius: "6px", fontSize: "11px", fontWeight: 800 }}>
                    {up.tag}
                  </span>
                  <span style={{ fontSize: "13px", fontWeight: 700, color: "#6B7280" }}>
                    {up.date}
                  </span>
                </div>
                <h3 style={{ fontSize: "18px", fontWeight: 800, marginBottom: "8px", color: "#1C2430" }}>
                  {up.title}
                </h3>
                <p style={{ fontSize: "14px", color: "#555F6D", lineHeight: 1.6 }}>
                  {up.description}
                </p>
              </div>
            ))}
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB 9: AKUN SAYA & PENGATURAN PROFIL MEMBER              */}
        {/* ========================================================= */}
        {activeTab === "akun" && (
          <div style={{ maxWidth: "1100px", margin: "0 auto", display: "grid", gap: "24px" }}>
            {/* HEADER TAB */}
            <div
              style={{
                background: "var(--surface, #EBE6DC)",
                borderRadius: "20px",
                border: "2.5px solid #1C2430",
                boxShadow: "4px 4px 0px #1C2430",
                padding: "24px 28px",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                flexWrap: "wrap",
                gap: "16px",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
                <div
                  style={{
                    width: "52px",
                    height: "52px",
                    borderRadius: "14px",
                    background: "#C3F53C",
                    border: "2px solid #1C2430",
                    boxShadow: "2px 2px 0px #1C2430",
                    display: "grid",
                    placeItems: "center",
                    flexShrink: 0,
                  }}
                >
                  <User style={{ width: "26px", height: "26px", color: "#1C2430" }} />
                </div>
                <div>
                  <h2 style={{ fontSize: "22px", fontWeight: 800, letterSpacing: "-0.03em", color: "var(--ink, #1C2430)" }}>
                    Pengaturan Profil & Akun Member
                  </h2>
                  <p style={{ fontSize: "14px", color: "var(--muted, #555F6D)", marginTop: "2px" }}>
                    Kelola data identitas akun, profesi/brand, lisensi Lifetime Pro, sertifikat kelulusan, dan perangkat HWID.
                  </p>
                </div>
              </div>

              {/* STAT PILLS */}
              <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
                <div
                  style={{
                    background: "#C3F53C",
                    color: "#1C2430",
                    border: "2px solid #1C2430",
                    borderRadius: "10px",
                    padding: "6px 12px",
                    fontSize: "12px",
                    fontWeight: 800,
                    display: "flex",
                    alignItems: "center",
                    gap: "6px",
                  }}
                >
                  <ShieldCheck style={{ width: "15px", height: "15px" }} />
                  <span>{profile.licenseType}</span>
                </div>
                <div
                  style={{
                    background: "var(--well, #FFFFFF)",
                    color: "var(--ink, #1C2430)",
                    border: "2px solid #1C2430",
                    borderRadius: "10px",
                    padding: "6px 12px",
                    fontSize: "12px",
                    fontWeight: 800,
                    display: "flex",
                    alignItems: "center",
                    gap: "6px",
                    cursor: "pointer",
                  }}
                  onClick={() => handleCopyPrompt(profile.memberId, "ID Member")}
                  title="Klik untuk menyalin ID Member"
                >
                  <span>ID: {profile.memberId}</span>
                  <Copy style={{ width: "12px", height: "12px" }} />
                </div>
              </div>
            </div>

            {/* NOTIFIKASI BANNER PROFIL */}
            {profileMsg && (
              <div
                style={{
                  background: profileMsg.type === "success" ? "#ECFDF5" : "#FEF2F2",
                  color: profileMsg.type === "success" ? "#065F46" : "#991B1B",
                  border: `2px solid ${profileMsg.type === "success" ? "#10B981" : "#EF4444"}`,
                  borderRadius: "14px",
                  padding: "12px 18px",
                  fontSize: "13.5px",
                  fontWeight: 700,
                  display: "flex",
                  alignItems: "center",
                  gap: "10px",
                }}
              >
                {profileMsg.type === "success" ? (
                  <CheckCircle2 style={{ width: "18px", height: "18px", color: "#10B981" }} />
                ) : (
                  <AlertCircle style={{ width: "18px", height: "18px", color: "#EF4444" }} />
                )}
                <span>{profileMsg.text}</span>
              </div>
            )}

            {/* 2-COLUMN MAIN CONTENT */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
                gap: "24px",
                alignItems: "start",
              }}
            >
              {/* KOLOM KIRI: AVATAR & SERTIFIKAT */}
              <div style={{ display: "grid", gap: "24px" }}>
                {/* KARTU AVATAR */}
                <div
                  style={{
                    background: "var(--surface, #EBE6DC)",
                    borderRadius: "20px",
                    border: "2.5px solid #1C2430",
                    boxShadow: "4px 4px 0px #1C2430",
                    padding: "24px",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    textAlign: "center",
                  }}
                >
                  <div
                    style={{
                      width: "108px",
                      height: "108px",
                      borderRadius: "50%",
                      background: "var(--well, #FFFFFF)",
                      border: "3px solid #1C2430",
                      boxShadow: "3px 3px 0px #1C2430",
                      overflow: "hidden",
                      display: "grid",
                      placeItems: "center",
                      marginBottom: "16px",
                      position: "relative",
                    }}
                  >
                    {profile.avatar ? (
                      <img
                        src={profile.avatar}
                        alt={profile.name}
                        style={{ width: "100%", height: "100%", objectFit: "cover" }}
                      />
                    ) : (
                      <span
                        style={{
                          fontSize: "36px",
                          fontWeight: 800,
                          color: "#926315",
                        }}
                      >
                        {displayName
                          .split(" ")
                          .filter(Boolean)
                          .map((n) => n[0])
                          .slice(0, 2)
                          .join("")
                          .toUpperCase() || "MB"}
                      </span>
                    )}
                  </div>

                  <input
                    type="file"
                    ref={avatarInputRef}
                    accept="image/*"
                    onChange={handleAvatarUpload}
                    style={{ display: "none" }}
                  />

                  <div style={{ display: "flex", gap: "8px", marginBottom: "16px", flexWrap: "wrap", justifyContent: "center" }}>
                    <button
                      type="button"
                      onClick={() => avatarInputRef.current?.click()}
                      style={{
                        background: "#1C2430",
                        color: "#FFFFFF",
                        border: "1.5px solid #1C2430",
                        padding: "7px 14px",
                        borderRadius: "10px",
                        fontWeight: 700,
                        fontSize: "12.5px",
                        cursor: "pointer",
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "6px",
                      }}
                    >
                      <Camera style={{ width: "14px", height: "14px" }} />
                      <span>Ganti Foto</span>
                    </button>
                    {profile.avatar && (
                      <button
                        type="button"
                        onClick={() => setProfile((p) => ({ ...p, avatar: "" }))}
                        style={{
                          background: "var(--well, #FFFFFF)",
                          color: "#991B1B",
                          border: "1.5px solid #1C2430",
                          padding: "7px 12px",
                          borderRadius: "10px",
                          fontWeight: 700,
                          fontSize: "12.5px",
                          cursor: "pointer",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "4px",
                        }}
                      >
                        <Trash2 style={{ width: "14px", height: "14px" }} />
                        <span>Hapus</span>
                      </button>
                    )}
                  </div>

                  <h3 style={{ fontSize: "17px", fontWeight: 800, color: "var(--ink, #1C2430)", marginBottom: "4px" }}>
                    {profile.name}
                  </h3>
                  <p style={{ fontSize: "13px", color: "var(--muted, #555F6D)", marginBottom: "12px" }}>
                    {profile.profession}
                  </p>

                  <div
                    style={{
                      width: "100%",
                      paddingTop: "14px",
                      borderTop: "1px dashed var(--hair, rgba(28,36,48,0.2))",
                      display: "flex",
                      justifyContent: "space-between",
                      fontSize: "12px",
                      fontWeight: 700,
                      color: "var(--muted, #555F6D)",
                    }}
                  >
                    <span>Bergabung sejak:</span>
                    <span style={{ color: "var(--ink, #1C2430)" }}>{profile.joinedDate}</span>
                  </div>
                </div>

                {/* KARTU SERTIFIKAT KELULUSAN */}
                <div
                  style={{
                    background: "var(--surface, #EBE6DC)",
                    borderRadius: "20px",
                    border: "2.5px solid #1C2430",
                    boxShadow: "4px 4px 0px #1C2430",
                    padding: "24px",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "14px" }}>
                    <Award style={{ width: "22px", height: "22px", color: "#D97706" }} />
                    <h3 style={{ fontSize: "16px", fontWeight: 800, color: "var(--ink, #1C2430)" }}>
                      Sertifikat Kelulusan
                    </h3>
                  </div>

                  <p style={{ fontSize: "13px", color: "var(--muted, #555F6D)", lineHeight: 1.5, marginBottom: "14px" }}>
                    Sertifikat resmi DentsWeb Motion diterbitkan setelah menyelesaikan minimal 20 dari 25 materi kurikulum Remotion.
                  </p>

                  <div style={{ marginBottom: "16px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px", fontWeight: 800, marginBottom: "6px" }}>
                      <span>Progres Kelulusan</span>
                      <span>{completedLessons.length} / {totalLessons} ({progressPercent}%)</span>
                    </div>
                    <div
                      style={{
                        width: "100%",
                        height: "10px",
                        background: "var(--well, #FFFFFF)",
                        border: "1.5px solid #1C2430",
                        borderRadius: "6px",
                        overflow: "hidden",
                      }}
                    >
                      <div
                        style={{
                          height: "100%",
                          width: `${progressPercent}%`,
                          background: progressPercent >= 80 ? "#22C55E" : "#C3F53C",
                          transition: "width 0.4s ease",
                        }}
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      alert(`Sertifikat Digital atas nama ${profile.name} berhasil disiapkan untuk diunduh!`);
                    }}
                    style={{
                      width: "100%",
                      background: progressPercent >= 80 ? "#C3F53C" : "var(--well, #FFFFFF)",
                      color: "#1C2430",
                      border: "2px solid #1C2430",
                      boxShadow: "2px 2px 0px #1C2430",
                      padding: "10px",
                      borderRadius: "12px",
                      fontWeight: 800,
                      fontSize: "13px",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "8px",
                    }}
                  >
                    <Download style={{ width: "16px", height: "16px" }} />
                    <span>{progressPercent >= 80 ? "Unduh Sertifikat Kelulusan (PDF)" : "Preview Sertifikat Kelulusan"}</span>
                  </button>
                </div>
              </div>

              {/* KOLOM KANAN: FORMULIR DATA & KEAMANAN & HWID */}
              <div style={{ display: "grid", gap: "24px" }}>
                {/* FORMULIR DATA PROFIL */}
                <form
                  onSubmit={handleSaveProfile}
                  style={{
                    background: "var(--surface, #EBE6DC)",
                    borderRadius: "20px",
                    border: "2.5px solid #1C2430",
                    boxShadow: "4px 4px 0px #1C2430",
                    padding: "24px 28px",
                    display: "grid",
                    gap: "18px",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "10px", borderBottom: "1.5px solid var(--hair, rgba(28,36,48,0.12))", paddingBottom: "12px" }}>
                    <Settings style={{ width: "20px", height: "20px", color: "#1C2430" }} />
                    <h3 style={{ fontSize: "17px", fontWeight: 800, color: "var(--ink, #1C2430)" }}>
                      Informasi Profil & Profesi
                    </h3>
                  </div>

                  {/* NAMA LENGKAP */}
                  <div>
                    <label style={{ display: "block", fontSize: "13px", fontWeight: 800, marginBottom: "6px", color: "var(--ink, #1C2430)" }}>
                      Nama Lengkap
                    </label>
                    <input
                      type="text"
                      value={profile.name}
                      onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                      required
                      placeholder="Nama Lengkap Anda"
                      style={{
                        width: "100%",
                        background: "var(--well, #FFFFFF)",
                        border: "2px solid #1C2430",
                        borderRadius: "10px",
                        padding: "10px 14px",
                        fontSize: "14px",
                        fontWeight: 600,
                        color: "var(--ink, #1C2430)",
                        outline: "none",
                      }}
                    />
                  </div>

                  {/* EMAIL & TELEPON */}
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "14px" }}>
                    <div>
                      <label style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: "13px", fontWeight: 800, marginBottom: "6px", color: "var(--ink, #1C2430)" }}>
                        <span>Email Terdaftar</span>
                        <span style={{ fontSize: "11px", color: "#10B981", display: "inline-flex", alignItems: "center", gap: "3px" }}>
                          <CheckCircle2 style={{ width: "11px", height: "11px" }} /> Terverifikasi
                        </span>
                      </label>
                      <input
                        type="email"
                        value={profile.email}
                        disabled
                        style={{
                          width: "100%",
                          background: "var(--well, #F4F1EA)",
                          border: "2px solid #1C2430",
                          borderRadius: "10px",
                          padding: "10px 14px",
                          fontSize: "14px",
                          fontWeight: 600,
                          color: "var(--muted, #6B7280)",
                          cursor: "not-allowed",
                        }}
                      />
                    </div>

                    <div>
                      <label style={{ display: "block", fontSize: "13px", fontWeight: 800, marginBottom: "6px", color: "var(--ink, #1C2430)" }}>
                        No. WhatsApp / Telepon
                      </label>
                      <input
                        type="text"
                        value={profile.phone}
                        onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                        placeholder="0812-3456-7890"
                        style={{
                          width: "100%",
                          background: "var(--well, #FFFFFF)",
                          border: "2px solid #1C2430",
                          borderRadius: "10px",
                          padding: "10px 14px",
                          fontSize: "14px",
                          fontWeight: 600,
                          color: "var(--ink, #1C2430)",
                          outline: "none",
                        }}
                      />
                    </div>
                  </div>

                  {/* PROFESI / BIDANG KARYA */}
                  <div>
                    <label style={{ display: "block", fontSize: "13px", fontWeight: 800, marginBottom: "6px", color: "var(--ink, #1C2430)" }}>
                      Profesi / Bidang Karya
                    </label>
                    <select
                      value={profile.profession || "Kreator Konten & Motion"}
                      onChange={(e) => setProfile({ ...profile, profession: e.target.value })}
                      style={{
                        width: "100%",
                        background: "var(--well, #FFFFFF)",
                        border: "2px solid #1C2430",
                        borderRadius: "10px",
                        padding: "10px 14px",
                        fontSize: "14px",
                        fontWeight: 600,
                        color: "var(--ink, #1C2430)",
                        outline: "none",
                      }}
                    >
                      {profile.profession &&
                        ![
                          "Kreator Konten & Motion",
                          "YouTuber / TikToker / Video Creator",
                          "Pemilik Bisnis / UMKM / Brand Owner",
                          "Pendidik / Guru / Dosen / Trainer",
                          "Digital Marketer / Agensi Kreatif",
                          "Freelancer / Video Editor / Desainer",
                          "Profesional / Karyawan / Korporat",
                          "Pelajar / Mahasiswa",
                          "Tenaga Kesehatan / Medis",
                          "Lainnya / Umum",
                        ].includes(profile.profession) && (
                          <option value={profile.profession}>{profile.profession}</option>
                        )}
                      <option value="Kreator Konten & Motion">Kreator Konten & Motion</option>
                      <option value="YouTuber / TikToker / Video Creator">YouTuber / TikToker / Video Creator</option>
                      <option value="Pemilik Bisnis / UMKM / Brand Owner">Pemilik Bisnis / UMKM / Brand Owner</option>
                      <option value="Pendidik / Guru / Dosen / Trainer">Pendidik / Guru / Dosen / Trainer</option>
                      <option value="Digital Marketer / Agensi Kreatif">Digital Marketer / Agensi Kreatif</option>
                      <option value="Freelancer / Video Editor / Desainer">Freelancer / Video Editor / Desainer</option>
                      <option value="Profesional / Karyawan / Korporat">Profesional / Karyawan / Korporat</option>
                      <option value="Pelajar / Mahasiswa">Pelajar / Mahasiswa</option>
                      <option value="Tenaga Kesehatan / Medis">Tenaga Kesehatan / Medis</option>
                      <option value="Lainnya / Umum">Lainnya / Umum</option>
                    </select>
                  </div>

                  {/* NAMA BRAND / INSTANSI & KOTA */}
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "14px" }}>
                    <div>
                      <label style={{ display: "block", fontSize: "13px", fontWeight: 800, marginBottom: "6px", color: "var(--ink, #1C2430)" }}>
                        Nama Brand / Organisasi / Instansi (Opsional)
                      </label>
                      <input
                        type="text"
                        value={profile.clinic}
                        onChange={(e) => setProfile({ ...profile, clinic: e.target.value })}
                        placeholder="Nama Brand / Organisasi / Instansi (Opsional)"
                        style={{
                          width: "100%",
                          background: "var(--well, #FFFFFF)",
                          border: "2px solid #1C2430",
                          borderRadius: "10px",
                          padding: "10px 14px",
                          fontSize: "14px",
                          fontWeight: 600,
                          color: "var(--ink, #1C2430)",
                          outline: "none",
                        }}
                      />
                    </div>

                    <div>
                      <label style={{ display: "block", fontSize: "13px", fontWeight: 800, marginBottom: "6px", color: "var(--ink, #1C2430)" }}>
                        Kota / Domisili
                      </label>
                      <input
                        type="text"
                        value={profile.city}
                        onChange={(e) => setProfile({ ...profile, city: e.target.value })}
                        placeholder="Jakarta Selatan"
                        style={{
                          width: "100%",
                          background: "var(--well, #FFFFFF)",
                          border: "2px solid #1C2430",
                          borderRadius: "10px",
                          padding: "10px 14px",
                          fontSize: "14px",
                          fontWeight: 600,
                          color: "var(--ink, #1C2430)",
                          outline: "none",
                        }}
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={savingProfile}
                    style={{
                      background: "#1C2430",
                      color: "#FFFFFF",
                      border: "2px solid #1C2430",
                      boxShadow: "3px 3px 0px #1C2430",
                      padding: "11px 22px",
                      borderRadius: "12px",
                      fontWeight: 800,
                      fontSize: "14px",
                      cursor: savingProfile ? "not-allowed" : "pointer",
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "8px",
                      marginTop: "6px",
                    }}
                  >
                    {savingProfile ? (
                      <RefreshCw style={{ width: "16px", height: "16px", animation: "spin 1s linear infinite" }} />
                    ) : (
                      <Check style={{ width: "16px", height: "16px", color: "#C3F53C" }} />
                    )}
                    <span>{savingProfile ? "Menyimpan ke Upstash Redis..." : "Simpan Perubahan Profil"}</span>
                  </button>
                </form>

                {/* GANTI KATA SANDI */}
                <form
                  onSubmit={handleUpdatePassword}
                  style={{
                    background: "var(--surface, #EBE6DC)",
                    borderRadius: "20px",
                    border: "2.5px solid #1C2430",
                    boxShadow: "4px 4px 0px #1C2430",
                    padding: "24px 28px",
                    display: "grid",
                    gap: "16px",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "10px", borderBottom: "1.5px solid var(--hair, rgba(28,36,48,0.12))", paddingBottom: "12px" }}>
                    <KeyRound style={{ width: "20px", height: "20px", color: "#1C2430" }} />
                    <h3 style={{ fontSize: "17px", fontWeight: 800, color: "var(--ink, #1C2430)" }}>
                      Keamanan Akun & Kata Sandi
                    </h3>
                  </div>

                  {passMsg && (
                    <div
                      style={{
                        background: passMsg.type === "success" ? "#ECFDF5" : "#FEF2F2",
                        color: passMsg.type === "success" ? "#065F46" : "#991B1B",
                        border: `1.5px solid ${passMsg.type === "success" ? "#10B981" : "#EF4444"}`,
                        borderRadius: "10px",
                        padding: "8px 12px",
                        fontSize: "12.5px",
                        fontWeight: 700,
                      }}
                    >
                      {passMsg.text}
                    </div>
                  )}

                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "12px" }}>
                    <div>
                      <label style={{ display: "block", fontSize: "12.5px", fontWeight: 800, marginBottom: "4px", color: "var(--ink, #1C2430)" }}>
                        Sandi Saat Ini
                      </label>
                      <input
                        type="password"
                        value={passwords.old}
                        onChange={(e) => setPasswords({ ...passwords, old: e.target.value })}
                        placeholder="••••••••"
                        style={{
                          width: "100%",
                          background: "var(--well, #FFFFFF)",
                          border: "2px solid #1C2430",
                          borderRadius: "10px",
                          padding: "8px 12px",
                          fontSize: "13px",
                          color: "var(--ink, #1C2430)",
                          outline: "none",
                        }}
                      />
                    </div>
                    <div>
                      <label style={{ display: "block", fontSize: "12.5px", fontWeight: 800, marginBottom: "4px", color: "var(--ink, #1C2430)" }}>
                        Sandi Baru
                      </label>
                      <input
                        type="password"
                        value={passwords.new}
                        onChange={(e) => setPasswords({ ...passwords, new: e.target.value })}
                        placeholder="Minimal 8 karakter"
                        style={{
                          width: "100%",
                          background: "var(--well, #FFFFFF)",
                          border: "2px solid #1C2430",
                          borderRadius: "10px",
                          padding: "8px 12px",
                          fontSize: "13px",
                          color: "var(--ink, #1C2430)",
                          outline: "none",
                        }}
                      />
                    </div>
                    <div>
                      <label style={{ display: "block", fontSize: "12.5px", fontWeight: 800, marginBottom: "4px", color: "var(--ink, #1C2430)" }}>
                        Ulangi Sandi Baru
                      </label>
                      <input
                        type="password"
                        value={passwords.confirm}
                        onChange={(e) => setPasswords({ ...passwords, confirm: e.target.value })}
                        placeholder="••••••••"
                        style={{
                          width: "100%",
                          background: "var(--well, #FFFFFF)",
                          border: "2px solid #1C2430",
                          borderRadius: "10px",
                          padding: "8px 12px",
                          fontSize: "13px",
                          color: "var(--ink, #1C2430)",
                          outline: "none",
                        }}
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={updatingPassword}
                    style={{
                      background: "var(--well, #FFFFFF)",
                      color: "#1C2430",
                      border: "2px solid #1C2430",
                      boxShadow: "2px 2px 0px #1C2430",
                      padding: "8px 16px",
                      borderRadius: "10px",
                      fontWeight: 800,
                      fontSize: "13px",
                      cursor: updatingPassword ? "not-allowed" : "pointer",
                      opacity: updatingPassword ? 0.65 : 1,
                      justifySelf: "start",
                    }}
                  >
                    {updatingPassword ? "Memperbarui..." : "Perbarui Kata Sandi"}
                  </button>
                </form>

                {/* MANAJEMEN PERANGKAT / HWID (ACTIVE 1/2) */}
                <div
                  style={{
                    background: "var(--surface, #EBE6DC)",
                    borderRadius: "20px",
                    border: "2.5px solid #1C2430",
                    boxShadow: "4px 4px 0px #1C2430",
                    padding: "24px 28px",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "14px", flexWrap: "wrap", gap: "8px" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                      <Laptop style={{ width: "20px", height: "20px", color: "#1C2430" }} />
                      <h3 style={{ fontSize: "17px", fontWeight: 800, color: "var(--ink, #1C2430)" }}>
                        Perangkat Terdaftar (HWID Licensing)
                      </h3>
                    </div>
                    <span style={{ background: "#C3F53C", border: "1.5px solid #1C2430", padding: "2px 8px", borderRadius: "6px", fontSize: "11px", fontWeight: 800 }}>
                      {(profile.devices || []).filter((d) => d.lastActive && d.lastActive !== "-").length} / {(profile.devices || []).length || 2} Slot Terpakai
                    </span>
                  </div>

                  <p style={{ fontSize: "13px", color: "var(--muted, #555F6D)", lineHeight: 1.5, marginBottom: "16px" }}>
                    Lisensi Lifetime Pro mengizinkan login simultan maksimal pada 2 perangkat. Anda dapat mereset perangkat jika berganti komputer.
                  </p>

                  <div style={{ display: "grid", gap: "12px" }}>
                    {(profile?.devices || []).map((dev, idx) => (
                      <div
                        key={dev.id}
                        style={{
                          background: "var(--well, #FFFFFF)",
                          border: "2px solid #1C2430",
                          borderRadius: "14px",
                          padding: "14px 18px",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          flexWrap: "wrap",
                          gap: "12px",
                        }}
                      >
                        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                          <span
                            style={{
                              width: "38px",
                              height: "38px",
                              borderRadius: "10px",
                              background: dev.isCurrent ? "#C3F53C" : "var(--surface, #EBE6DC)",
                              border: "1.5px solid #1C2430",
                              display: "grid",
                              placeItems: "center",
                              flexShrink: 0,
                            }}
                          >
                            {idx === 0 ? (
                              <Laptop style={{ width: "18px", height: "18px" }} />
                            ) : (
                              <Smartphone style={{ width: "18px", height: "18px" }} />
                            )}
                          </span>
                          <div>
                            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                              <h4 style={{ fontSize: "14px", fontWeight: 800, color: "var(--ink, #1C2430)", margin: 0 }}>
                                {dev.deviceName}
                              </h4>
                              {dev.isCurrent && (
                                <span style={{ background: "#22C55E", color: "#FFFFFF", padding: "1px 6px", borderRadius: "4px", fontSize: "10px", fontWeight: 800 }}>
                                  PERANGKAT INI
                                </span>
                              )}
                            </div>
                            <p style={{ fontSize: "12px", color: "var(--muted, #555F6D)", margin: "2px 0 0" }}>
                              {dev.os} · {dev.browser} · Aktif: {dev.lastActive}
                            </p>
                          </div>
                        </div>

                        {!dev.isCurrent && dev.lastActive !== "-" && (
                          <button
                            type="button"
                            onClick={() => handleResetDevice(dev.id)}
                            style={{
                              background: "#FEF2F2",
                              color: "#991B1B",
                              border: "1.5px solid #EF4444",
                              padding: "6px 12px",
                              borderRadius: "8px",
                              fontSize: "12px",
                              fontWeight: 700,
                              cursor: "pointer",
                            }}
                          >
                            Reset Perangkat
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
      </div>
    </div>
  );
}
