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
  BookmarkPlus,
  Command,
  FileDown,
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { AppSidebar } from "@/components/dashboard/AppSidebar";
import {
  OfficialCertificateCard,
  type OfficialCertificateData,
} from "@/components/certificate/OfficialCertificateCard";
import {
  MemberCmdKModal,
  MemberDownloadSkillTab,
  MemberMobileBottomNav,
  MemberSmartDashboard,
} from "@/components/member/MemberOverpowerWidgets";
import {
  MemberLessonNotesAndQa,
  MemberShowcaseTab,
} from "@/components/member/MemberCommunityWidgets";
import type { SavedPromptItem } from "@/lib/storage";
import type { ModuleItem, LessonItem, PromptItem, StyleItem, KamusItem, EffectItem, UpdateItem } from "@/data/lms-data";
import { lmsModules, lmsPrompts, lmsStyles, lmsKamus, lmsEffects, lmsUpdates } from "@/data/lms-data";

function extractPromptTokens(text: string): string[] {
  const regex = /\[([^\[\]]{1,40})\]/g;
  const seen = new Set<string>();
  const tokens: string[] = [];
  let match: RegExpExecArray | null;
  while ((match = regex.exec(text)) !== null) {
    const token = match[1].trim();
    if (token && !seen.has(token)) {
      seen.add(token);
      tokens.push(token);
    }
  }
  return tokens;
}

function interpolatePromptText(text: string, values?: Record<string, string>): string {
  if (!values) return text;
  return text.replace(/\[([^\[\]]{1,40})\]/g, (full, rawToken: string) => {
    const key = rawToken.trim();
    const val = values[key]?.trim();
    return val ? val : full;
  });
}

const MEMBER_TAB_TITLES: Record<string, string> = {
  beranda: "Beranda",
  kelas: "Kurikulum & Materi",
  kamus: "Kamus Motion",
  racik: "Racik Studio",
  prompts: "56 Prompts Vault",
  styles: "88 Styles Lab",
  efek: "51 VFX Pustaka",
  showcase: "Showcase Karya",
  unduh: "Download Skill",
  updates: "Changelog & Update",
  akun: "Akun Saya",
};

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

  // Phase-1 Overpower State (Favorites, Library, Activity, Cmd+K, Inline Fill, Certificate)
  const [favoritePrompts, setFavoritePrompts] = useState<string[]>([]);
  const [favoriteStyles, setFavoriteStyles] = useState<string[]>([]);
  const [savedPrompts, setSavedPrompts] = useState<SavedPromptItem[]>([]);
  const [activityDays, setActivityDays] = useState<{ day: string; active: boolean; count: number }[]>([]);
  const [activityLog, setActivityLog] = useState<Record<string, number>>({});
  const [lastSeenUpdateId, setLastSeenUpdateId] = useState<string>("");
  const [showCmdK, setShowCmdK] = useState(false);
  const [promptInlineValues, setPromptInlineValues] = useState<Record<string, Record<string, string>>>({});
  const [showOnlyFavPrompts, setShowOnlyFavPrompts] = useState(false);
  const [showOnlyFavStyles, setShowOnlyFavStyles] = useState(false);
  const [savingCustomPrompt, setSavingCustomPrompt] = useState(false);
  const [customPromptTitle, setCustomPromptTitle] = useState("");
  const [lessonNotes, setLessonNotes] = useState<Record<string, string>>({});
  const [stylesSubTab, setStylesSubTab] = useState<"resep" | "galeri" | "cerita">("galeri");
  const [styleSearchQuery, setStyleSearchQuery] = useState("");
  const [resepStyleId, setResepStyleId] = useState("");
  const [resepTopic, setResepTopic] = useState("Peluncuran produk digital AI dengan visual dinamis");
  const [resepDuration, setResepDuration] = useState<"15s" | "30s" | "60s">("30s");
  const [resepRatio, setResepRatio] = useState<"9:16" | "16:9" | "1:1">("9:16");
  const [storyTitle, setStoryTitle] = useState("Dari Ide Mentah Jadi Video Motion Profesional");
  const [storyStyle, setStoryStyle] = useState("3D Isometric Clean");
  const [storySubject, setStorySubject] = useState("Kreator muda di ruang studio modern dengan layar kode & timeline");
  const [storyScene1, setStoryScene1] = useState("Hook cepat: tantangan membuat animasi manual yang memakan waktu berhari-hari");
  const [storyScene2, setStoryScene2] = useState("Proses: mengetik 1 kalimat formula di DentsWeb Motion dengan beat-sync otomatis");
  const [storyScene3, setStoryScene3] = useState("Klimaks: transisi spring physics 60fps menampilkan hasil video motion tajam & estetik");
  const [storyScene4, setStoryScene4] = useState("Penutup: tampilkan logo brand dan ajakan mulai produksi karya pertamamu sekarang");
  const [savingStoryboard, setSavingStoryboard] = useState(false);
  const [certificate, setCertificate] = useState<OfficialCertificateData | null>(null);
  const [certEligible, setCertEligible] = useState(false);
  const [certLoading, setCertLoading] = useState(true);
  const [issuingCert, setIssuingCert] = useState(false);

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
        const [lmsRes, profileRes, certRes] = await Promise.all([
          fetch("/api/lms/data", { cache: "no-store" }),
          fetch("/api/member/profile", { cache: "no-store" }),
          fetch("/api/member/certificate", { cache: "no-store" }).catch(() => null),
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

        const [lmsJson, profileJson, certJson] = await Promise.all([
          lmsRes.json().catch(() => null),
          profileRes.json().catch(() => null),
          certRes ? certRes.json().catch(() => null) : Promise.resolve(null),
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
            setFavoritePrompts(Array.isArray(lmsJson.data.progress.favoritePrompts) ? lmsJson.data.progress.favoritePrompts : []);
            setFavoriteStyles(Array.isArray(lmsJson.data.progress.favoriteStyles) ? lmsJson.data.progress.favoriteStyles : []);
            setSavedPrompts(Array.isArray(lmsJson.data.progress.savedPrompts) ? lmsJson.data.progress.savedPrompts : []);
            setActivityDays(Array.isArray(lmsJson.data.progress.activityDays) ? lmsJson.data.progress.activityDays : []);
            setActivityLog(
              lmsJson.data.progress.activityLog && typeof lmsJson.data.progress.activityLog === "object"
                ? lmsJson.data.progress.activityLog
                : {}
            );
            setLastSeenUpdateId(typeof lmsJson.data.progress.lastSeenUpdateId === "string" ? lmsJson.data.progress.lastSeenUpdateId : "");
            setLessonNotes(
              lmsJson.data.progress.lessonNotes && typeof lmsJson.data.progress.lessonNotes === "object"
                ? lmsJson.data.progress.lessonNotes
                : {}
            );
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

        if (certJson?.ok && certJson.data) {
          setCertificate(certJson.data.certificate || null);
          setCertEligible(Boolean(certJson.data.eligible));
        }
        setCertLoading(false);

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

  // Global Cmd+K / Ctrl+K shortcut for quick search modal
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setShowCmdK((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const hasUnreadUpdates = Boolean(updates[0]?.id && updates[0].id !== lastSeenUpdateId);

  // Mark latest changelog update as seen when member visits tab updates
  useEffect(() => {
    const latestId = updates[0]?.id;
    if (activeTab === "updates" && latestId && latestId !== lastSeenUpdateId) {
      setLastSeenUpdateId(latestId);
      fetch("/api/lms/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "mark_updates_seen", updateId: latestId }),
      }).catch((err) => {
        console.error("Gagal menandai changelog telah dibaca:", err);
      });
    }
  }, [activeTab, updates, lastSeenUpdateId]);

  const showToast = (message: string) => {
    setCopyFeedback(message);
    setTimeout(() => setCopyFeedback(null), 2500);
  };

  // Toggle Lesson Completion
  const handleToggleLesson = async (lessonId: string) => {
    const isCompleted = completedLessons.includes(lessonId);
    const updated = isCompleted
      ? completedLessons.filter((id) => id !== lessonId)
      : [...completedLessons, lessonId];
    setCompletedLessons(updated);

    try {
      const res = await fetch("/api/lms/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "toggle_lesson", lessonId }),
      });
      const json = await res.json().catch(() => null);
      if (json?.ok && json.data) {
        if (Array.isArray(json.data.activityDays)) setActivityDays(json.data.activityDays);
        if (json.data.activityLog) setActivityLog(json.data.activityLog);
      }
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
      const res = await fetch("/api/lms/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "toggle_task", taskId }),
      });
      const json = await res.json().catch(() => null);
      if (json?.ok && json.data) {
        if (Array.isArray(json.data.activityDays)) setActivityDays(json.data.activityDays);
        if (json.data.activityLog) setActivityLog(json.data.activityLog);
      }
    } catch (err) {
      console.error("Gagal sinkron checklist ke cloud:", err);
    }
  };

  // Copy Prompt to Clipboard
  const handleCopyPrompt = async (text: string, label: string = "Prompt") => {
    await navigator.clipboard.writeText(text);
    showToast(`${label} berhasil disalin!`);
    setCopiedPromptsCount((prev) => prev + 1);

    try {
      const res = await fetch("/api/lms/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "increment_prompt_copy" }),
      });
      const json = await res.json().catch(() => null);
      if (json?.ok && json.data) {
        if (Array.isArray(json.data.activityDays)) setActivityDays(json.data.activityDays);
        if (json.data.activityLog) setActivityLog(json.data.activityLog);
      }
    } catch (err) {
      console.error("Error copy telemetry:", err);
    }
  };

  // Toggle Favorite Prompt
  const handleToggleFavoritePrompt = async (promptId: string) => {
    const exists = favoritePrompts.includes(promptId);
    const updated = exists
      ? favoritePrompts.filter((id) => id !== promptId)
      : [...favoritePrompts, promptId];
    setFavoritePrompts(updated);

    try {
      const res = await fetch("/api/lms/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "toggle_favorite_prompt", promptId }),
      });
      const json = await res.json().catch(() => null);
      if (json?.ok && Array.isArray(json.data?.favoritePrompts)) {
        setFavoritePrompts(json.data.favoritePrompts);
      }
    } catch (err) {
      console.error("Gagal simpan favorit prompt:", err);
    }
  };

  // Toggle Favorite Style
  const handleToggleFavoriteStyle = async (styleId: string) => {
    const exists = favoriteStyles.includes(styleId);
    const updated = exists
      ? favoriteStyles.filter((id) => id !== styleId)
      : [...favoriteStyles, styleId];
    setFavoriteStyles(updated);

    try {
      const res = await fetch("/api/lms/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "toggle_favorite_style", styleId }),
      });
      const json = await res.json().catch(() => null);
      if (json?.ok && Array.isArray(json.data?.favoriteStyles)) {
        setFavoriteStyles(json.data.favoriteStyles);
      }
    } catch (err) {
      console.error("Gagal simpan favorit gaya:", err);
    }
  };

  // Save Custom Racik Prompt to My Library (Redis)
  const handleSaveCustomPrompt = async () => {
    const title = customPromptTitle.trim() || `Racikan: ${racikTopic.trim().slice(0, 48) || "Prompt Video"}`;
    setSavingCustomPrompt(true);
    try {
      const res = await fetch("/api/lms/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "save_custom_prompt",
          title,
          stage: racikStyle,
          content: generatedRacikPrompt,
        }),
      });
      const json = await res.json().catch(() => null);
      if (res.ok && json?.ok && json.data) {
        if (Array.isArray(json.data.savedPrompts)) setSavedPrompts(json.data.savedPrompts);
        if (Array.isArray(json.data.activityDays)) setActivityDays(json.data.activityDays);
        if (json.data.activityLog) setActivityLog(json.data.activityLog);
        setCustomPromptTitle("");
        showToast("Prompt berhasil disimpan ke My Library!");
      } else {
        showToast(json?.message || "Gagal menyimpan prompt ke My Library.");
      }
    } catch {
      showToast("Terjadi kesalahan jaringan saat menyimpan prompt.");
    } finally {
      setSavingCustomPrompt(false);
    }
  };

  // Save Storyboard Prompt to My Library (Redis)
  const handleSaveStoryboardPrompt = async (content: string) => {
    const title = `Storyboard: ${storyTitle.trim() || "Cerita 4 Adegan"}`;
    setSavingStoryboard(true);
    try {
      const res = await fetch("/api/lms/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "save_custom_prompt",
          title,
          stage: `Storyboard · ${storyStyle}`,
          content,
        }),
      });
      const json = await res.json().catch(() => null);
      if (res.ok && json?.ok && json.data) {
        if (Array.isArray(json.data.savedPrompts)) setSavedPrompts(json.data.savedPrompts);
        if (Array.isArray(json.data.activityDays)) setActivityDays(json.data.activityDays);
        if (json.data.activityLog) setActivityLog(json.data.activityLog);
        showToast("Storyboard berhasil disimpan ke My Library!");
      } else {
        showToast(json?.message || "Gagal menyimpan storyboard ke My Library.");
      }
    } catch {
      showToast("Terjadi kesalahan jaringan saat menyimpan storyboard.");
    } finally {
      setSavingStoryboard(false);
    }
  };

  // Delete Custom Saved Prompt from My Library
  const handleDeleteCustomPrompt = async (id: string) => {
    const previous = savedPrompts;
    setSavedPrompts((prev) => prev.filter((item) => item.id !== id));
    try {
      const res = await fetch("/api/lms/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "delete_custom_prompt", id }),
      });
      const json = await res.json().catch(() => null);
      if (res.ok && json?.ok && Array.isArray(json.data?.savedPrompts)) {
        setSavedPrompts(json.data.savedPrompts);
        showToast("Prompt dihapus dari My Library.");
      } else {
        setSavedPrompts(previous);
      }
    } catch {
      setSavedPrompts(previous);
    }
  };

  // Export Racik Prompt as .txt or .md
  const handleExportRacikPrompt = (ext: "txt" | "md") => {
    const slug = (customPromptTitle.trim() || racikTopic.trim() || "racik-prompt")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "")
      .slice(0, 40) || "racik-prompt";

    const body =
      ext === "md"
        ? `# ${customPromptTitle.trim() || `Racikan Prompt: ${racikTopic}`}\n\n- Rasio: ${racikRatio}\n- Durasi: ${racikDuration}\n- Gaya Visual: ${racikStyle}\n- Tone: ${racikTone}\n\n\`\`\`text\n${generatedRacikPrompt}\n\`\`\`\n`
        : generatedRacikPrompt;

    const blob = new Blob([body], { type: ext === "md" ? "text/markdown;charset=utf-8" : "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `dentsweb-${slug}.${ext}`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast(`File .${ext} berhasil diunduh!`);
  };

  // Issue Official Certificate via Backend API
  const handleIssueCertificate = async (): Promise<OfficialCertificateData | null> => {
    setIssuingCert(true);
    try {
      const res = await fetch("/api/member/certificate", { method: "POST" });
      const json = await res.json().catch(() => null);
      if (res.ok && json?.ok && json.data?.certificate) {
        setCertificate(json.data.certificate);
        setCertEligible(Boolean(json.data.eligible));
        showToast("Sertifikat resmi berhasil diterbitkan!");
        return json.data.certificate as OfficialCertificateData;
      }
      showToast(json?.message || "Selesaikan seluruh materi kurikulum (100%) untuk menerbitkan sertifikat.");
      return null;
    } catch {
      showToast("Gagal menghubungi server sertifikat.");
      return null;
    } finally {
      setIssuingCert(false);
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
        hasUnreadUpdates={hasUnreadUpdates}
      />

      {/* GLOBAL CMD+K SEARCH MODAL */}
      <MemberCmdKModal
        open={showCmdK}
        onClose={() => setShowCmdK(false)}
        modules={modules}
        prompts={prompts}
        styles={styles}
        kamus={kamus}
        effects={effects}
        onSelectTab={(tabId) => setActiveTab(tabId)}
        onSelectLesson={(lesson) => setActiveLesson(lesson)}
      />

      {/* MAIN CONTENT WRAPPER WITH DYNAMIC MARGIN */}
      <div
        className={
          sidebarCollapsed
            ? "ml-0 md:ml-[72px] min-h-screen transition-[margin-left] duration-200"
            : "ml-0 md:ml-[268px] min-h-screen transition-[margin-left] duration-200"
        }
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
      <main className="max-w-[1400px] mx-auto px-4 sm:px-5 pt-6 pb-24 md:pb-10">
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
          <div style={{ display: "flex", alignItems: "center", gap: "10px", minWidth: 0 }}>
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
                flexShrink: 0,
              }}
            >
              <Video style={{ width: "18px", height: "18px", color: "#1C2430" }} />
            </span>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span
                className="whitespace-nowrap"
                style={{ fontSize: "16px", fontWeight: 800, color: "var(--ink, #1C2430)", lineHeight: 1.2 }}
              >
                DentsWeb Motion · {MEMBER_TAB_TITLES[activeTab] || "Studio Member LMS"}
              </span>
              <span style={{ fontSize: "12px", fontWeight: 700, color: "var(--muted, #6B7280)" }}>
                Platform Belajar &amp; Generator Prompt Motion AI
              </span>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
            <button
              type="button"
              onClick={() => setShowCmdK(true)}
              title="Pencarian Cepat (Cmd+K / Ctrl+K)"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "8px",
                background: "#FFFFFF",
                color: "#1C2430",
                padding: "6px 12px",
                borderRadius: "12px",
                border: "2px solid #1C2430",
                boxShadow: "2px 2px 0px #1C2430",
                fontSize: "12.5px",
                fontWeight: 800,
                cursor: "pointer",
                whiteSpace: "nowrap",
              }}
            >
              <Search style={{ width: "14px", height: "14px" }} />
              <span>Cari Cepat</span>
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "2px",
                  background: "#FAF8F5",
                  border: "1.5px solid #1C2430",
                  borderRadius: "6px",
                  padding: "1px 5px",
                  fontSize: "10.5px",
                  fontFamily: "var(--f-mono, monospace)",
                }}
              >
                <Command style={{ width: "10px", height: "10px" }} />K
              </span>
            </button>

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
                whiteSpace: "nowrap",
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

            {/* SMART DASHBOARD WIDGETS (STEPPER, 7-DAY ACTIVITY, STREAK & XP, DAILY TERM, FAVORITES) */}
            <MemberSmartDashboard
              userName={displayName}
              modules={modules}
              completedLessons={completedLessons}
              checkedTasks={checkedTasks}
              copiedPromptsCount={copiedPromptsCount}
              activityDays={activityDays}
              activityLog={activityLog}
              kamus={kamus}
              prompts={prompts}
              favoritePrompts={favoritePrompts}
              savedPromptsCount={savedPrompts.length}
              latestUpdate={updates[0] || null}
              hasUnreadUpdates={hasUnreadUpdates}
              onOpenTab={(tabId) => setActiveTab(tabId)}
              onOpenLesson={(lesson) => setActiveLesson(lesson)}
              onCopyPrompt={handleCopyPrompt}
              onOpenFavoritePrompts={() => {
                setShowOnlyFavPrompts(true);
                setActiveTab("prompts");
              }}
            />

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

                  {/* CATATAN PRIBADI & Q&A PER LESSON */}
                  <MemberLessonNotesAndQa
                    lessonId={activeLesson.id}
                    lessonTitle={`${activeLesson.code} ${activeLesson.title}`}
                    initialNote={lessonNotes[activeLesson.id] || ""}
                    onNoteSaved={(id, note) =>
                      setLessonNotes((prev) => ({ ...prev, [id]: note }))
                    }
                  />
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
        {/* TAB 3: RACIK PROMPT STUDIO (PRO + STICKY PREVIEW + LIBRARY) */}
        {/* ========================================================= */}
        {activeTab === "racik" && (() => {
          const racikRequiredFields = [
            Boolean(racikTopic.trim()),
            Boolean(racikRatio),
            Boolean(racikDuration),
            Boolean(racikStyle),
            Boolean(racikTone),
          ];
          const filledCount = racikRequiredFields.filter(Boolean).length;
          const totalRequired = racikRequiredFields.length;
          const completenessPct = Math.round((filledCount / totalRequired) * 100);

          return (
            <div style={{ display: "grid", gap: "28px" }}>
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* BUILDER CONTROLS */}
                <div
                  className="lg:col-span-7"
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
                  <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", flexWrap: "wrap", gap: "12px" }}>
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

                    {/* COMPLETENESS METER */}
                    <div
                      style={{
                        background: "#FFFFFF",
                        border: "2px solid #1C2430",
                        boxShadow: "2px 2px 0px #1C2430",
                        borderRadius: "14px",
                        padding: "10px 14px",
                        minWidth: "168px",
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: "11.5px", fontWeight: 800, color: "#1C2430", marginBottom: "5px" }}>
                        <span>Kelengkapan</span>
                        <span style={{ fontFamily: "var(--f-mono, monospace)" }}>
                          {filledCount}/{totalRequired} ({completenessPct}%)
                        </span>
                      </div>
                      <div
                        style={{
                          width: "100%",
                          height: "8px",
                          background: "#FAF8F5",
                          border: "1.5px solid #1C2430",
                          borderRadius: "999px",
                          overflow: "hidden",
                        }}
                      >
                        <div
                          style={{
                            width: `${completenessPct}%`,
                            height: "100%",
                            background: filledCount === totalRequired ? "#22C55E" : "#C3F53C",
                            transition: "width 0.25s ease",
                          }}
                        />
                      </div>
                    </div>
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
                      placeholder="Contoh: cara kerja teknologi AI untuk pemula"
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
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "12px" }}>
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
                      5. Tone &amp; Nada Penyampaian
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

                  {/* 6. JUDUL SIMPAN KE MY LIBRARY */}
                  <div>
                    <label style={{ display: "block", fontSize: "13.5px", fontWeight: 700, marginBottom: "6px" }}>
                      6. Nama Simpanan My Library (Opsional)
                    </label>
                    <input
                      type="text"
                      value={customPromptTitle}
                      onChange={(e) => setCustomPromptTitle(e.target.value)}
                      placeholder="Contoh: Reels Edukasi AI 30 Detik"
                      style={{
                        width: "100%",
                        height: "42px",
                        padding: "0 14px",
                        borderRadius: "12px",
                        border: "2px solid #1C2430",
                        background: "#FFFFFF",
                        fontSize: "13.5px",
                        outline: "none",
                      }}
                    />
                  </div>
                </div>

                {/* STICKY LIVE SYNTAX PREVIEW OUTPUT */}
                <div
                  className="lg:col-span-5 lg:sticky lg:top-20"
                  style={{
                    background: "#1C2430",
                    color: "#FFFFFF",
                    borderRadius: "24px",
                    border: "2.5px solid #1C2430",
                    boxShadow: "5px 5px 0px rgba(28,36,48,0.2)",
                    padding: "24px",
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                    gap: "18px",
                  }}
                >
                  <div>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "14px", gap: "8px", flexWrap: "wrap" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                        <Code2 style={{ width: "18px", height: "18px", color: "#C3F53C" }} />
                        <span style={{ fontWeight: 800, fontSize: "14px", textTransform: "uppercase", letterSpacing: "0.05em" }}>
                          Live Syntax Prompt Output
                        </span>
                      </div>
                      <span style={{ fontSize: "12px", color: "#C3F53C", fontFamily: "monospace" }}>Remotion Ready</span>
                    </div>

                    <div
                      style={{
                        background: "#0F141C",
                        borderRadius: "14px",
                        border: "1.5px solid rgba(255,255,255,0.1)",
                        padding: "16px",
                        fontFamily: "monospace",
                        fontSize: "13px",
                        lineHeight: 1.6,
                        color: "#E2E8F0",
                        whiteSpace: "pre-wrap",
                        minHeight: "220px",
                      }}
                    >
                      {generatedRacikPrompt}
                    </div>
                  </div>

                  <div style={{ display: "grid", gap: "10px" }}>
                    <button
                      type="button"
                      onClick={() => handleCopyPrompt(generatedRacikPrompt, "Prompt Racikan")}
                      style={{
                        width: "100%",
                        height: "46px",
                        borderRadius: "12px",
                        background: "#C3F53C",
                        color: "#1C2430",
                        border: "2px solid #1C2430",
                        boxShadow: "3px 3px 0px #0F141C",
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

                    <button
                      type="button"
                      disabled={savingCustomPrompt}
                      onClick={() => void handleSaveCustomPrompt()}
                      style={{
                        width: "100%",
                        height: "44px",
                        borderRadius: "12px",
                        background: "#FFFFFF",
                        color: "#1C2430",
                        border: "2px solid #1C2430",
                        fontWeight: 800,
                        fontSize: "13.5px",
                        cursor: savingCustomPrompt ? "not-allowed" : "pointer",
                        opacity: savingCustomPrompt ? 0.7 : 1,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: "8px",
                      }}
                    >
                      <BookmarkPlus style={{ width: "16px", height: "16px" }} />
                      <span>{savingCustomPrompt ? "Menyimpan..." : "Simpan ke My Library"}</span>
                    </button>

                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
                      <button
                        type="button"
                        onClick={() => handleExportRacikPrompt("txt")}
                        style={{
                          height: "40px",
                          borderRadius: "10px",
                          background: "#283344",
                          color: "#FFFFFF",
                          border: "1.5px solid rgba(255,255,255,0.2)",
                          fontWeight: 700,
                          fontSize: "12.5px",
                          cursor: "pointer",
                          display: "inline-flex",
                          alignItems: "center",
                          justifyContent: "center",
                          gap: "6px",
                        }}
                      >
                        <FileDown style={{ width: "14px", height: "14px", color: "#C3F53C" }} />
                        <span>Export .txt</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleExportRacikPrompt("md")}
                        style={{
                          height: "40px",
                          borderRadius: "10px",
                          background: "#283344",
                          color: "#FFFFFF",
                          border: "1.5px solid rgba(255,255,255,0.2)",
                          fontWeight: 700,
                          fontSize: "12.5px",
                          cursor: "pointer",
                          display: "inline-flex",
                          alignItems: "center",
                          justifyContent: "center",
                          gap: "6px",
                        }}
                      >
                        <FileDown style={{ width: "14px", height: "14px", color: "#5CE1E6" }} />
                        <span>Export .md</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* MY LIBRARY SECTION */}
              <div
                style={{
                  background: "var(--surface, #EBE6DC)",
                  borderRadius: "24px",
                  border: "2.5px solid #1C2430",
                  boxShadow: "5px 5px 0px #1C2430",
                  padding: "24px 26px",
                  display: "grid",
                  gap: "16px",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "10px" }}>
                  <div>
                    <h3 style={{ fontSize: "20px", fontWeight: 800, color: "#1C2430", margin: 0 }}>
                      My Library ({savedPrompts.length})
                    </h3>
                    <p style={{ fontSize: "13.5px", color: "#555F6D", marginTop: "3px" }}>
                      Kumpulan prompt racikan pribadimu yang tersimpan permanen di cloud akun member.
                    </p>
                  </div>
                </div>

                {savedPrompts.length === 0 ? (
                  <div
                    style={{
                      background: "#FFFFFF",
                      border: "2px dashed rgba(28,36,48,0.28)",
                      borderRadius: "16px",
                      padding: "24px",
                      textAlign: "center",
                      fontSize: "13.5px",
                      fontWeight: 700,
                      color: "#555F6D",
                    }}
                  >
                    Belum ada prompt tersimpan. Racik prompt di atas lalu klik &ldquo;Simpan ke My Library&rdquo;.
                  </div>
                ) : (
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(290px, 1fr))", gap: "14px" }}>
                    {savedPrompts.map((item) => (
                      <div
                        key={item.id}
                        style={{
                          background: "#FFFFFF",
                          borderRadius: "16px",
                          border: "2px solid #1C2430",
                          boxShadow: "3px 3px 0px #1C2430",
                          padding: "16px",
                          display: "flex",
                          flexDirection: "column",
                          justifyContent: "space-between",
                          gap: "10px",
                        }}
                      >
                        <div style={{ display: "grid", gap: "8px" }}>
                          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px" }}>
                            <span
                              style={{
                                background: "#5CE1E6",
                                color: "#1C2430",
                                border: "1.5px solid #1C2430",
                                padding: "2px 8px",
                                borderRadius: "6px",
                                fontSize: "11px",
                                fontWeight: 800,
                              }}
                            >
                              {item.stage}
                            </span>
                            <span style={{ fontSize: "11px", fontWeight: 700, color: "#6B7280", fontFamily: "var(--f-mono, monospace)" }}>
                              {item.createdAt ? item.createdAt.slice(0, 10) : ""}
                            </span>
                          </div>
                          <h4 style={{ fontSize: "15px", fontWeight: 800, color: "#1C2430", margin: 0 }}>
                            {item.title}
                          </h4>
                          <pre
                            style={{
                              margin: 0,
                              background: "#FAF8F5",
                              border: "1px solid rgba(28,36,48,0.16)",
                              borderRadius: "10px",
                              padding: "10px",
                              fontFamily: "var(--f-mono, monospace)",
                              fontSize: "11.5px",
                              lineHeight: 1.45,
                              color: "#1C2430",
                              maxHeight: "110px",
                              overflowY: "auto",
                              whiteSpace: "pre-wrap",
                            }}
                          >
                            {item.content}
                          </pre>
                        </div>

                        <div style={{ display: "flex", gap: "8px" }}>
                          <button
                            type="button"
                            onClick={() => handleCopyPrompt(item.content, item.title)}
                            style={{
                              flex: 1,
                              padding: "8px 10px",
                              borderRadius: "10px",
                              background: "#1C2430",
                              color: "#FFFFFF",
                              border: "1.5px solid #1C2430",
                              fontWeight: 700,
                              fontSize: "12px",
                              cursor: "pointer",
                              display: "inline-flex",
                              alignItems: "center",
                              justifyContent: "center",
                              gap: "6px",
                            }}
                          >
                            <Copy style={{ width: "13px", height: "13px" }} />
                            <span>Salin</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDeleteCustomPrompt(item.id)}
                            aria-label={`Hapus ${item.title}`}
                            style={{
                              padding: "8px 10px",
                              borderRadius: "10px",
                              background: "#FEE2E2",
                              color: "#991B1B",
                              border: "1.5px solid #1C2430",
                              fontWeight: 700,
                              fontSize: "12px",
                              cursor: "pointer",
                              display: "inline-flex",
                              alignItems: "center",
                              justifyContent: "center",
                              gap: "5px",
                            }}
                          >
                            <Trash2 style={{ width: "13px", height: "13px" }} />
                            <span>Hapus</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          );
        })()}

        {/* ========================================================= */}
        {/* TAB 4: 56 PROMPTS VAULT (FAVORITES + INLINE FILL)         */}
        {/* ========================================================= */}
        {activeTab === "prompts" && (() => {
          const filteredPrompts = prompts.filter((p) => {
            if (showOnlyFavPrompts && !favoritePrompts.includes(p.id)) return false;
            if (promptFilter !== "Semua" && p.stage !== promptFilter) return false;
            return true;
          });

          return (
            <div>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "20px", flexWrap: "wrap", gap: "12px" }}>
                <div>
                  <h2 style={{ fontSize: "24px", fontWeight: 800, letterSpacing: "-0.03em" }}>
                    Vault 56 Prompt Siap Pakai
                  </h2>
                  <p style={{ fontSize: "14px", color: "#555F6D" }}>
                    Koleksi formula prompt produksi. Isi variabel [placeholder] langsung di kartu sebelum menyalin.
                  </p>
                </div>

                <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                  <button
                    type="button"
                    onClick={() => setShowOnlyFavPrompts((prev) => !prev)}
                    style={{
                      padding: "6px 12px",
                      borderRadius: "8px",
                      border: showOnlyFavPrompts ? "2px solid #1C2430" : "1.5px solid rgba(28,36,48,0.25)",
                      background: showOnlyFavPrompts ? "#FFE500" : "#FFFFFF",
                      color: "#1C2430",
                      fontWeight: 800,
                      fontSize: "12.5px",
                      cursor: "pointer",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "5px",
                    }}
                  >
                    <Star
                      style={{
                        width: "13px",
                        height: "13px",
                        fill: showOnlyFavPrompts ? "#1C2430" : "none",
                      }}
                    />
                    <span>Favoritku ({favoritePrompts.length})</span>
                  </button>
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

              {filteredPrompts.length === 0 ? (
                <div
                  style={{
                    background: "#FFFFFF",
                    borderRadius: "18px",
                    border: "2px solid #1C2430",
                    padding: "32px",
                    textAlign: "center",
                    fontWeight: 700,
                    color: "#555F6D",
                  }}
                >
                  {showOnlyFavPrompts
                    ? "Belum ada prompt favorit pada tahap ini. Klik ikon bintang di kartu prompt untuk menyimpannya."
                    : "Tidak ada prompt pada tahap yang dipilih."}
                </div>
              ) : (
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: "16px" }}>
                  {filteredPrompts.map((pr) => {
                    const isFav = favoritePrompts.includes(pr.id);
                    const tokens = extractPromptTokens(pr.text);
                    const inlineVals = promptInlineValues[pr.id] || {};
                    const interpolatedText = interpolatePromptText(pr.text, inlineVals);

                    return (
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
                          gap: "12px",
                        }}
                      >
                        <div>
                          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px", marginBottom: "10px" }}>
                            <span style={{ background: "#FFE500", border: "1.5px solid #1C2430", padding: "2px 8px", borderRadius: "6px", fontSize: "11px", fontWeight: 800 }}>
                              Tahap: {pr.stage} #{pr.number}
                            </span>
                            <div style={{ display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap", justifyContent: "flex-end" }}>
                              {pr.tags.map((tg, idx) => (
                                <span key={idx} style={{ background: "#FFFFFF", border: "1px solid #1C2430", padding: "2px 6px", borderRadius: "4px", fontSize: "10px", fontWeight: 700 }}>
                                  {tg}
                                </span>
                              ))}
                              <button
                                type="button"
                                onClick={() => void handleToggleFavoritePrompt(pr.id)}
                                title={isFav ? "Hapus dari Favorit" : "Simpan ke Favorit"}
                                aria-label={isFav ? "Hapus dari Favorit" : "Simpan ke Favorit"}
                                style={{
                                  width: "28px",
                                  height: "28px",
                                  borderRadius: "8px",
                                  border: "1.5px solid #1C2430",
                                  background: isFav ? "#FFE500" : "#FFFFFF",
                                  color: "#1C2430",
                                  display: "grid",
                                  placeItems: "center",
                                  cursor: "pointer",
                                  flexShrink: 0,
                                }}
                              >
                                <Star
                                  style={{
                                    width: "14px",
                                    height: "14px",
                                    fill: isFav ? "#1C2430" : "none",
                                  }}
                                />
                              </button>
                            </div>
                          </div>

                          <h3 style={{ fontSize: "16px", fontWeight: 800, marginBottom: "8px", color: "#1C2430" }}>
                            {pr.title}
                          </h3>

                          {/* INLINE FILL-IN-THE-BLANK INPUTS */}
                          {tokens.length > 0 && (
                            <div
                              style={{
                                background: "#FFFFFF",
                                border: "1.5px solid #1C2430",
                                borderRadius: "10px",
                                padding: "10px",
                                marginBottom: "10px",
                                display: "grid",
                                gap: "8px",
                              }}
                            >
                              <div style={{ fontSize: "10.5px", fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.05em", color: "#555F6D" }}>
                                Isi Variabel Instan ({tokens.length})
                              </div>
                              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))", gap: "6px" }}>
                                {tokens.map((token) => (
                                  <input
                                    key={token}
                                    type="text"
                                    value={inlineVals[token] || ""}
                                    onChange={(e) =>
                                      setPromptInlineValues((prev) => ({
                                        ...prev,
                                        [pr.id]: {
                                          ...(prev[pr.id] || {}),
                                          [token]: e.target.value,
                                        },
                                      }))
                                    }
                                    placeholder={token}
                                    aria-label={`Isi variabel ${token}`}
                                    style={{
                                      width: "100%",
                                      padding: "6px 8px",
                                      borderRadius: "7px",
                                      border: "1.5px solid rgba(28,36,48,0.3)",
                                      background: "#FAF8F5",
                                      fontSize: "12px",
                                      fontWeight: 700,
                                      color: "#1C2430",
                                      outline: "none",
                                    }}
                                  />
                                ))}
                              </div>
                            </div>
                          )}

                          <div
                            style={{
                              background: "var(--well, #DCD6C9)",
                              padding: "10px",
                              borderRadius: "10px",
                              border: "1px solid rgba(28,36,48,0.15)",
                              fontFamily: "monospace",
                              fontSize: "12px",
                              lineHeight: 1.45,
                              color: "#1C2430",
                              maxHeight: "120px",
                              overflowY: "auto",
                              whiteSpace: "pre-wrap",
                            }}
                          >
                            {interpolatedText}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleCopyPrompt(interpolatedText, pr.title)}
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
                    );
                  })}
                </div>
              )}
            </div>
          );
        })()}

        {/* ========================================================= */}
        {/* TAB 5: 88 STYLES LAB (3 SUB-TABS: RESEP, GALERI, CERITA)  */}
        {/* ========================================================= */}
        {activeTab === "styles" && (() => {
          const styleCategories = Array.from(
            new Set(["Semua", ...styles.map((s) => s.category).filter(Boolean)])
          );
          const cleanStyleQuery = styleSearchQuery.trim().toLowerCase();
          const filteredStyles = styles.filter((s) => {
            if (showOnlyFavStyles && !favoriteStyles.includes(s.id)) return false;
            if (styleFilter !== "Semua" && s.category !== styleFilter && !s.category.includes(styleFilter)) return false;
            if (cleanStyleQuery) {
              const haystack = `${s.name} ${s.category} ${s.useCase} ${s.prompt}`.toLowerCase();
              if (!haystack.includes(cleanStyleQuery)) return false;
            }
            return true;
          });

          const signatureStyles = styles.slice(0, 8);
          const selectedSignatureStyle =
            signatureStyles.find((s) => s.id === resepStyleId) || signatureStyles[0] || null;

          const generatedQuickBriefPrompt = selectedSignatureStyle
            ? `/video-gerak
topik: ${resepTopic.trim() || "Video explainer produk digital"}
durasi: ${resepDuration}
rasio: ${resepRatio}
gaya_visual: ${selectedSignatureStyle.name} (${selectedSignatureStyle.category})
formula_gaya: ${selectedSignatureStyle.prompt}
aturan:
- Hook visual kuat di 2 detik pertama
- Beat-sync Remotion 60fps dengan transisi spring physics
- Tipografi kontras tinggi dan tata letak bersih`
            : "";

          const selectedStoryStyleObj = styles.find((s) => s.name === storyStyle) || styles[0] || null;
          const generatedStoryboardPrompt = `/video-gerak --mode=storyboard
judul_cerita: ${storyTitle.trim() || "Cerita Motion 4 Adegan"}
gaya_visual: ${storyStyle}
karakter_subjek: ${storySubject.trim() || "Subjek utama konsisten sepanjang video"}
referensi_gaya: ${selectedStoryStyleObj ? selectedStoryStyleObj.prompt : storyStyle}

storyboard_4_adegan:
- Adegan 1 (Pembuka / Hook): ${storyScene1.trim() || "-"}
- Adegan 2 (Konflik / Proses): ${storyScene2.trim() || "-"}
- Adegan 3 (Klimaks / Solusi): ${storyScene3.trim() || "-"}
- Adegan 4 (Penutup / CTA): ${storyScene4.trim() || "-"}

aturan_produksi:
- Jaga konsistensi karakter, palet warna, dan pencahayaan di seluruh 4 adegan
- Transisi antar adegan sinkron dengan beat audio (Remotion spring easing)
- Render 1080p 60fps dengan subtitle dinamis`;

          return (
            <div style={{ display: "grid", gap: "20px" }}>
              {/* HEADER + 3 SUB-TABS SWITCHER */}
              <div
                style={{
                  background: "var(--surface, #EBE6DC)",
                  borderRadius: "22px",
                  border: "2.5px solid #1C2430",
                  boxShadow: "4px 4px 0px #1C2430",
                  padding: "22px 24px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  flexWrap: "wrap",
                  gap: "16px",
                }}
              >
                <div>
                  <h2 style={{ fontSize: "24px", fontWeight: 800, letterSpacing: "-0.03em", margin: "0 0 4px", color: "#1C2430" }}>
                    Laboratorium {styles.length} Resep Gaya Visual
                  </h2>
                  <p style={{ fontSize: "13.5px", color: "#555F6D", margin: 0 }}>
                    Pilih resep utama + Quick Brief, jelajahi seluruh {styles.length} gaya visual, atau susun Storyboard 4 adegan.
                  </p>
                </div>

                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    gap: "8px",
                    background: "#FAF8F5",
                    border: "2px solid #1C2430",
                    borderRadius: "14px",
                    padding: "5px",
                  }}
                >
                  {(
                    [
                      { id: "resep", label: "Resep Utama", icon: Sparkles },
                      { id: "galeri", label: `Galeri ${styles.length} Gaya`, icon: Palette },
                      { id: "cerita", label: "Mode Cerita (Storyboard)", icon: Clapperboard },
                    ] as const
                  ).map((sub) => {
                    const SubIcon = sub.icon;
                    const active = stylesSubTab === sub.id;
                    return (
                      <button
                        key={sub.id}
                        type="button"
                        onClick={() => setStylesSubTab(sub.id)}
                        style={{
                          padding: "8px 14px",
                          borderRadius: "10px",
                          border: active ? "2px solid #1C2430" : "1.5px solid transparent",
                          background: active ? "#C3F53C" : "transparent",
                          color: "#1C2430",
                          boxShadow: active ? "2px 2px 0px #1C2430" : "none",
                          fontWeight: 800,
                          fontSize: "12.5px",
                          cursor: "pointer",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "6px",
                        }}
                      >
                        <SubIcon style={{ width: "14px", height: "14px" }} />
                        <span>{sub.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* SUB-TAB 1: RESEP UTAMA (TOP 8 SIGNATURE + QUICK BRIEF BUILDER) */}
              {stylesSubTab === "resep" && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                  {/* TOP 8 SIGNATURE STYLES */}
                  <div className="lg:col-span-7" style={{ display: "grid", gap: "14px" }}>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "8px" }}>
                      <h3 style={{ fontSize: "17px", fontWeight: 800, color: "#1C2430", margin: 0 }}>
                        8 Resep Gaya Signature Paling Laris
                      </h3>
                      <span style={{ fontSize: "12px", fontWeight: 700, color: "#555F6D" }}>
                        Klik kartu untuk langsung racik di Quick Brief
                      </span>
                    </div>

                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "12px" }}>
                      {signatureStyles.map((st, idx) => {
                        const isSelected = selectedSignatureStyle?.id === st.id;
                        return (
                          <div
                            key={st.id}
                            onClick={() => setResepStyleId(st.id)}
                            style={{
                              background: isSelected ? "#C3F53C" : "#FAF8F5",
                              borderRadius: "16px",
                              border: isSelected ? "2.5px solid #1C2430" : "2px solid #1C2430",
                              boxShadow: isSelected ? "4px 4px 0px #1C2430" : "2px 2px 0px #1C2430",
                              padding: "14px 16px",
                              cursor: "pointer",
                              display: "flex",
                              flexDirection: "column",
                              justifyContent: "space-between",
                              gap: "8px",
                            }}
                          >
                            <div>
                              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "6px", marginBottom: "6px" }}>
                                <span
                                  style={{
                                    background: isSelected ? "#1C2430" : "#EBE6DC",
                                    color: isSelected ? "#C3F53C" : "#1C2430",
                                    border: "1.5px solid #1C2430",
                                    borderRadius: "6px",
                                    padding: "1px 7px",
                                    fontSize: "10.5px",
                                    fontWeight: 900,
                                  }}
                                >
                                  TOP 0{idx + 1} · {st.category}
                                </span>
                                {isSelected && (
                                  <CheckCircle2 style={{ width: "16px", height: "16px", color: "#1C2430" }} />
                                )}
                              </div>
                              <div style={{ fontSize: "15px", fontWeight: 800, color: "#1C2430", marginBottom: "4px" }}>
                                {st.name}
                              </div>
                              <p style={{ fontSize: "12px", color: "#33425C", lineHeight: 1.4, margin: 0 }}>
                                {st.useCase}
                              </p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* INLINE QUICK BRIEF BUILDER */}
                  <div
                    className="lg:col-span-5 lg:sticky lg:top-20"
                    style={{
                      background: "#EBE6DC",
                      borderRadius: "22px",
                      border: "2.5px solid #1C2430",
                      boxShadow: "5px 5px 0px #1C2430",
                      padding: "20px",
                      display: "grid",
                      gap: "14px",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "7px" }}>
                        <Zap style={{ width: "17px", height: "17px", color: "#1668E8" }} />
                        <h3 style={{ fontSize: "16.5px", fontWeight: 800, color: "#1C2430", margin: 0 }}>
                          Quick Brief Builder
                        </h3>
                      </div>
                      {selectedSignatureStyle && (
                        <span
                          style={{
                            background: "#1C2430",
                            color: "#C3F53C",
                            padding: "2px 8px",
                            borderRadius: "6px",
                            fontSize: "11px",
                            fontWeight: 800,
                          }}
                        >
                          {selectedSignatureStyle.name}
                        </span>
                      )}
                    </div>

                    <div>
                      <label style={{ display: "block", fontSize: "12.5px", fontWeight: 800, color: "#1C2430", marginBottom: "5px" }}>
                        Topik Video
                      </label>
                      <input
                        type="text"
                        value={resepTopic}
                        onChange={(e) => setResepTopic(e.target.value)}
                        placeholder="Contoh: 3 alasan brand wajib pakai motion graphics"
                        style={{
                          width: "100%",
                          height: "40px",
                          padding: "0 12px",
                          borderRadius: "10px",
                          border: "2px solid #1C2430",
                          background: "#FFFFFF",
                          fontSize: "13px",
                          fontWeight: 600,
                          color: "#1C2430",
                          outline: "none",
                        }}
                      />
                    </div>

                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                      <div>
                        <label style={{ display: "block", fontSize: "12.5px", fontWeight: 800, color: "#1C2430", marginBottom: "5px" }}>
                          Durasi
                        </label>
                        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "5px" }}>
                          {(["15s", "30s", "60s"] as const).map((dur) => (
                            <button
                              key={dur}
                              type="button"
                              onClick={() => setResepDuration(dur)}
                              style={{
                                padding: "7px 4px",
                                borderRadius: "8px",
                                border: resepDuration === dur ? "2px solid #1C2430" : "1.5px solid rgba(28,36,48,0.25)",
                                background: resepDuration === dur ? "#C3F53C" : "#FFFFFF",
                                fontWeight: 800,
                                fontSize: "12px",
                                color: "#1C2430",
                                cursor: "pointer",
                              }}
                            >
                              {dur}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <label style={{ display: "block", fontSize: "12.5px", fontWeight: 800, color: "#1C2430", marginBottom: "5px" }}>
                          Rasio Layar
                        </label>
                        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "5px" }}>
                          {(["9:16", "16:9", "1:1"] as const).map((rat) => (
                            <button
                              key={rat}
                              type="button"
                              onClick={() => setResepRatio(rat)}
                              style={{
                                padding: "7px 4px",
                                borderRadius: "8px",
                                border: resepRatio === rat ? "2px solid #1C2430" : "1.5px solid rgba(28,36,48,0.25)",
                                background: resepRatio === rat ? "#1668E8" : "#FFFFFF",
                                color: resepRatio === rat ? "#FFFFFF" : "#1C2430",
                                fontWeight: 800,
                                fontSize: "12px",
                                cursor: "pointer",
                              }}
                            >
                              {rat}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div
                      style={{
                        background: "#1C2430",
                        color: "#E2E8F0",
                        borderRadius: "14px",
                        border: "2px solid #1C2430",
                        padding: "14px",
                        fontFamily: "var(--f-mono, monospace)",
                        fontSize: "11.5px",
                        lineHeight: 1.55,
                        whiteSpace: "pre-wrap",
                        maxHeight: "220px",
                        overflowY: "auto",
                      }}
                    >
                      {generatedQuickBriefPrompt}
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        handleCopyPrompt(
                          generatedQuickBriefPrompt,
                          `Quick Brief ${selectedSignatureStyle?.name || "Gaya"}`
                        )
                      }
                      style={{
                        width: "100%",
                        height: "44px",
                        borderRadius: "12px",
                        background: "#C3F53C",
                        color: "#1C2430",
                        border: "2px solid #1C2430",
                        boxShadow: "3px 3px 0px #1C2430",
                        fontWeight: 800,
                        fontSize: "13.5px",
                        cursor: "pointer",
                        display: "inline-flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: "8px",
                      }}
                    >
                      <Copy style={{ width: "15px", height: "15px" }} />
                      <span>Salin Prompt Quick Brief (1 Klik)</span>
                    </button>
                  </div>
                </div>
              )}

              {/* SUB-TAB 2: GALERI 88 GAYA (EXISTING FULL GALLERY + SEARCH) */}
              {stylesSubTab === "galeri" && (
                <div style={{ display: "grid", gap: "16px" }}>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "12px" }}>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                        background: "#FFFFFF",
                        border: "2px solid #1C2430",
                        borderRadius: "12px",
                        padding: "0 12px",
                        height: "40px",
                        minWidth: "240px",
                        flex: "1 1 260px",
                        maxWidth: "380px",
                      }}
                    >
                      <Search style={{ width: "15px", height: "15px", color: "#555F6D", flexShrink: 0 }} />
                      <input
                        type="text"
                        value={styleSearchQuery}
                        onChange={(e) => setStyleSearchQuery(e.target.value)}
                        placeholder={`Cari dari ${styles.length} gaya visual...`}
                        style={{
                          width: "100%",
                          border: "none",
                          outline: "none",
                          background: "transparent",
                          fontSize: "13px",
                          fontWeight: 700,
                          color: "#1C2430",
                        }}
                      />
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => setShowOnlyFavStyles((prev) => !prev)}
                        style={{
                          padding: "6px 12px",
                          borderRadius: "8px",
                          border: showOnlyFavStyles ? "2px solid #1C2430" : "1.5px solid rgba(28,36,48,0.25)",
                          background: showOnlyFavStyles ? "#FFE500" : "#FFFFFF",
                          color: "#1C2430",
                          fontWeight: 800,
                          fontSize: "12.5px",
                          cursor: "pointer",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "5px",
                        }}
                      >
                        <Star
                          style={{
                            width: "13px",
                            height: "13px",
                            fill: showOnlyFavStyles ? "#1C2430" : "none",
                          }}
                        />
                        <span>Favoritku ({favoriteStyles.length})</span>
                      </button>
                      {styleCategories.map((cat) => (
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

                  {filteredStyles.length === 0 ? (
                    <div
                      style={{
                        background: "#FFFFFF",
                        borderRadius: "18px",
                        border: "2px solid #1C2430",
                        padding: "32px",
                        textAlign: "center",
                        fontWeight: 700,
                        color: "#555F6D",
                      }}
                    >
                      {showOnlyFavStyles
                        ? "Belum ada gaya visual favorit di kategori ini. Klik ikon bintang untuk menandai gaya favoritmu."
                        : "Tidak ada gaya visual yang cocok dengan pencarianmu."}
                    </div>
                  ) : (
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "16px" }}>
                      {filteredStyles.map((st) => {
                        const isFav = favoriteStyles.includes(st.id);
                        return (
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
                              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px", marginBottom: "10px" }}>
                                <span style={{ background: "#C3F53C", border: "1.5px solid #1C2430", padding: "2px 8px", borderRadius: "6px", fontSize: "11px", fontWeight: 800 }}>
                                  {st.category}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => void handleToggleFavoriteStyle(st.id)}
                                  title={isFav ? "Hapus dari Gaya Favorit" : "Simpan ke Gaya Favorit"}
                                  aria-label={isFav ? "Hapus dari Gaya Favorit" : "Simpan ke Gaya Favorit"}
                                  style={{
                                    width: "28px",
                                    height: "28px",
                                    borderRadius: "8px",
                                    border: "1.5px solid #1C2430",
                                    background: isFav ? "#FFE500" : "#FFFFFF",
                                    color: "#1C2430",
                                    display: "grid",
                                    placeItems: "center",
                                    cursor: "pointer",
                                    flexShrink: 0,
                                  }}
                                >
                                  <Star
                                    style={{
                                      width: "14px",
                                      height: "14px",
                                      fill: isFav ? "#1C2430" : "none",
                                    }}
                                  />
                                </button>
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
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* SUB-TAB 3: MODE CERITA (STORYBOARD 4 ADEGAN) */}
              {stylesSubTab === "cerita" && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                  {/* STORYBOARD FORM */}
                  <div
                    className="lg:col-span-7"
                    style={{
                      background: "var(--surface, #EBE6DC)",
                      borderRadius: "22px",
                      border: "2.5px solid #1C2430",
                      boxShadow: "5px 5px 0px #1C2430",
                      padding: "24px",
                      display: "grid",
                      gap: "16px",
                    }}
                  >
                    <div>
                      <div
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "6px",
                          background: "#1668E8",
                          color: "#FFFFFF",
                          border: "1.5px solid #1C2430",
                          padding: "3px 10px",
                          borderRadius: "8px",
                          fontSize: "11.5px",
                          fontWeight: 800,
                          marginBottom: "8px",
                        }}
                      >
                        <Clapperboard style={{ width: "13px", height: "13px" }} />
                        <span>Generator Storyboard Naratif 4 Adegan</span>
                      </div>
                      <h3 style={{ fontSize: "20px", fontWeight: 800, color: "#1C2430", margin: "0 0 4px" }}>
                        Mode Cerita (Storyboard Builder)
                      </h3>
                      <p style={{ fontSize: "13px", color: "#555F6D", margin: 0 }}>
                        Susun alur 4 adegan dengan gaya visual konsisten lalu salin atau simpan ke My Library.
                      </p>
                    </div>

                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "12px" }}>
                      <div>
                        <label style={{ display: "block", fontSize: "12.5px", fontWeight: 800, color: "#1C2430", marginBottom: "5px" }}>
                          Judul Cerita
                        </label>
                        <input
                          type="text"
                          value={storyTitle}
                          onChange={(e) => setStoryTitle(e.target.value)}
                          placeholder="Judul storyboard video..."
                          style={{
                            width: "100%",
                            height: "40px",
                            padding: "0 12px",
                            borderRadius: "10px",
                            border: "2px solid #1C2430",
                            background: "#FFFFFF",
                            fontSize: "13px",
                            fontWeight: 600,
                            color: "#1C2430",
                            outline: "none",
                          }}
                        />
                      </div>

                      <div>
                        <label style={{ display: "block", fontSize: "12.5px", fontWeight: 800, color: "#1C2430", marginBottom: "5px" }}>
                          Gaya Visual
                        </label>
                        <select
                          value={storyStyle}
                          onChange={(e) => setStoryStyle(e.target.value)}
                          style={{
                            width: "100%",
                            height: "40px",
                            padding: "0 10px",
                            borderRadius: "10px",
                            border: "2px solid #1C2430",
                            background: "#FFFFFF",
                            fontSize: "13px",
                            fontWeight: 700,
                            color: "#1C2430",
                            outline: "none",
                          }}
                        >
                          {styles.map((st) => (
                            <option key={st.id} value={st.name}>
                              {st.name} ({st.category})
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div>
                      <label style={{ display: "block", fontSize: "12.5px", fontWeight: 800, color: "#1C2430", marginBottom: "5px" }}>
                        Karakter / Subjek Utama
                      </label>
                      <input
                        type="text"
                        value={storySubject}
                        onChange={(e) => setStorySubject(e.target.value)}
                        placeholder="Deskripsi karakter atau objek utama agar konsisten di tiap adegan"
                        style={{
                          width: "100%",
                          height: "40px",
                          padding: "0 12px",
                          borderRadius: "10px",
                          border: "2px solid #1C2430",
                          background: "#FFFFFF",
                          fontSize: "13px",
                          fontWeight: 600,
                          color: "#1C2430",
                          outline: "none",
                        }}
                      />
                    </div>

                    {/* 4 SCENES */}
                    <div style={{ display: "grid", gap: "12px" }}>
                      {[
                        {
                          num: "01",
                          label: "Adegan 1 — Pembuka (Hook)",
                          value: storyScene1,
                          setter: setStoryScene1,
                          placeholder: "Tarik perhatian audiens dalam 2-3 detik pertama...",
                        },
                        {
                          num: "02",
                          label: "Adegan 2 — Konflik / Proses",
                          value: storyScene2,
                          setter: setStoryScene2,
                          placeholder: "Tunjukkan tantangan atau proses transformasi...",
                        },
                        {
                          num: "03",
                          label: "Adegan 3 — Klimaks / Solusi",
                          value: storyScene3,
                          setter: setStoryScene3,
                          placeholder: "Puncak visual yang menampilkan hasil / solusi utama...",
                        },
                        {
                          num: "04",
                          label: "Adegan 4 — Penutup / CTA",
                          value: storyScene4,
                          setter: setStoryScene4,
                          placeholder: "Penutup berkesan + ajakan bertindak (CTA)...",
                        },
                      ].map((sc) => (
                        <div
                          key={sc.num}
                          style={{
                            background: "#FAF8F5",
                            borderRadius: "14px",
                            border: "2px solid #1C2430",
                            padding: "12px 14px",
                            display: "grid",
                            gap: "6px",
                          }}
                        >
                          <label style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "12.5px", fontWeight: 800, color: "#1C2430" }}>
                            <span
                              style={{
                                background: "#C3F53C",
                                border: "1.5px solid #1C2430",
                                borderRadius: "6px",
                                padding: "1px 7px",
                                fontSize: "11px",
                                fontFamily: "var(--f-mono, monospace)",
                              }}
                            >
                              SCENE {sc.num}
                            </span>
                            <span>{sc.label}</span>
                          </label>
                          <textarea
                            rows={2}
                            value={sc.value}
                            onChange={(e) => sc.setter(e.target.value)}
                            placeholder={sc.placeholder}
                            style={{
                              width: "100%",
                              padding: "8px 10px",
                              borderRadius: "9px",
                              border: "1.5px solid rgba(28,36,48,0.3)",
                              background: "#FFFFFF",
                              fontSize: "13px",
                              fontWeight: 500,
                              color: "#1C2430",
                              outline: "none",
                              resize: "vertical",
                            }}
                          />
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* LIVE STORYBOARD PREVIEW */}
                  <div
                    className="lg:col-span-5 lg:sticky lg:top-20"
                    style={{
                      background: "#1C2430",
                      color: "#FFFFFF",
                      borderRadius: "22px",
                      border: "2.5px solid #1C2430",
                      boxShadow: "5px 5px 0px rgba(28,36,48,0.22)",
                      padding: "22px",
                      display: "grid",
                      gap: "16px",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px", flexWrap: "wrap" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                        <Code2 style={{ width: "17px", height: "17px", color: "#C3F53C" }} />
                        <span style={{ fontWeight: 800, fontSize: "13.5px", textTransform: "uppercase", letterSpacing: "0.04em" }}>
                          Preview Prompt Storyboard
                        </span>
                      </div>
                      <span style={{ fontSize: "11.5px", color: "#C3F53C", fontFamily: "var(--f-mono, monospace)" }}>
                        4 Adegan
                      </span>
                    </div>

                    <div
                      style={{
                        background: "#0F141C",
                        borderRadius: "14px",
                        border: "1.5px solid rgba(255,255,255,0.12)",
                        padding: "14px",
                        fontFamily: "var(--f-mono, monospace)",
                        fontSize: "12px",
                        lineHeight: 1.55,
                        color: "#E2E8F0",
                        whiteSpace: "pre-wrap",
                        maxHeight: "360px",
                        overflowY: "auto",
                      }}
                    >
                      {generatedStoryboardPrompt}
                    </div>

                    <div style={{ display: "grid", gap: "10px" }}>
                      <button
                        type="button"
                        onClick={() =>
                          handleCopyPrompt(
                            generatedStoryboardPrompt,
                            `Storyboard: ${storyTitle.trim() || "Mode Cerita"}`
                          )
                        }
                        style={{
                          width: "100%",
                          height: "44px",
                          borderRadius: "12px",
                          background: "#C3F53C",
                          color: "#1C2430",
                          border: "2px solid #1C2430",
                          boxShadow: "3px 3px 0px #0F141C",
                          fontWeight: 800,
                          fontSize: "13.5px",
                          cursor: "pointer",
                          display: "inline-flex",
                          alignItems: "center",
                          justifyContent: "center",
                          gap: "8px",
                        }}
                      >
                        <Copy style={{ width: "15px", height: "15px" }} />
                        <span>Salin Storyboard</span>
                      </button>

                      <button
                        type="button"
                        disabled={savingStoryboard}
                        onClick={() => void handleSaveStoryboardPrompt(generatedStoryboardPrompt)}
                        style={{
                          width: "100%",
                          height: "42px",
                          borderRadius: "12px",
                          background: "#FFFFFF",
                          color: "#1C2430",
                          border: "2px solid #1C2430",
                          fontWeight: 800,
                          fontSize: "13px",
                          cursor: savingStoryboard ? "not-allowed" : "pointer",
                          opacity: savingStoryboard ? 0.7 : 1,
                          display: "inline-flex",
                          alignItems: "center",
                          justifyContent: "center",
                          gap: "8px",
                        }}
                      >
                        <BookmarkPlus style={{ width: "15px", height: "15px" }} />
                        <span>{savingStoryboard ? "Menyimpan..." : "Simpan ke My Library"}</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })()}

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
        {/* TAB 7B: SHOWCASE KARYA MEMBER                             */}
        {/* ========================================================= */}
        {activeTab === "showcase" && (
          <MemberShowcaseTab
            styles={styles}
            currentUserEmail={userEmail}
            onNotify={showToast}
          />
        )}

        {/* ========================================================= */}
        {/* TAB 8A: DOWNLOAD SKILL (SINGLE SOURCE OF TRUTH)           */}
        {/* ========================================================= */}
        {activeTab === "unduh" && (
          <MemberDownloadSkillTab
            updates={updates}
            onCopyPrompt={handleCopyPrompt}
            onOpenUpdates={() => setActiveTab("updates")}
          />
        )}

        {/* ========================================================= */}
        {/* TAB 8B: CHANGELOG & UPDATE                                */}
        {/* ========================================================= */}
        {activeTab === "updates" && (
          <div style={{ maxWidth: "800px", margin: "0 auto", display: "grid", gap: "18px" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "12px", marginBottom: "8px" }}>
              <div>
                <h2 style={{ fontSize: "24px", fontWeight: 800, letterSpacing: "-0.03em" }}>
                  Changelog &amp; Update DentsWeb Motion ({updates.length} Rilis)
                </h2>
                <p style={{ fontSize: "14px", color: "#555F6D" }}>
                  Pembaruan fitur studio, skill engine, kurikulum, dan perbaikan performa terbaru.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab("unduh")}
                style={{
                  background: "#C3F53C",
                  color: "#1C2430",
                  border: "2px solid #1C2430",
                  boxShadow: "2px 2px 0px #1C2430",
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
                <Download style={{ width: "14px", height: "14px" }} />
                <span>Buka Download Skill</span>
              </button>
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
                <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap", marginBottom: "8px" }}>
                  <span style={{ background: "#C3F53C", border: "1.5px solid #1C2430", padding: "2px 8px", borderRadius: "6px", fontSize: "11px", fontWeight: 800 }}>
                    {up.tag}
                  </span>
                  {up.version && (
                    <span
                      style={{
                        background: "#1C2430",
                        color: "#C3F53C",
                        padding: "2px 8px",
                        borderRadius: "6px",
                        fontSize: "11px",
                        fontWeight: 800,
                        fontFamily: "var(--f-mono, monospace)",
                      }}
                    >
                      {up.version}
                    </span>
                  )}
                  <span style={{ fontSize: "13px", fontWeight: 700, color: "#6B7280" }}>
                    {up.date}
                  </span>
                </div>
                <h3 style={{ fontSize: "18px", fontWeight: 800, marginBottom: "8px", color: "#1C2430" }}>
                  {up.title}
                </h3>
                <p style={{ fontSize: "14px", color: "#555F6D", lineHeight: 1.6, whiteSpace: "pre-wrap" }}>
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

            {/* SERTIFIKAT RESMI KELULUSAN (OFFICIAL VERIFIED CREDENTIAL) */}
            <div style={{ display: "grid", gap: "12px" }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "10px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                  <Award style={{ width: "22px", height: "22px", color: "#926315" }} />
                  <h3 style={{ fontSize: "19px", fontWeight: 800, color: "var(--ink, #1C2430)", margin: 0 }}>
                    Sertifikat Resmi Kelulusan &amp; Verifikasi Publik
                  </h3>
                </div>
                {certLoading && (
                  <span style={{ fontSize: "12px", fontWeight: 700, color: "#555F6D" }}>
                    Memeriksa status sertifikat...
                  </span>
                )}
                {!certLoading && certEligible && !certificate && (
                  <span
                    style={{
                      background: "#C3F53C",
                      color: "#1C2430",
                      border: "1.5px solid #1C2430",
                      borderRadius: "8px",
                      padding: "3px 10px",
                      fontSize: "11.5px",
                      fontWeight: 800,
                    }}
                  >
                    Memenuhi Syarat 100% — Siap Diterbitkan
                  </span>
                )}
              </div>

              <OfficialCertificateCard
                recipientName={profile.name || userName}
                memberId={profile.memberId}
                completedCount={completedLessons.length}
                totalLessons={totalLessons}
                certificate={certificate}
                issuing={issuingCert}
                onIssueCertificate={handleIssueCertificate}
              />
            </div>
          </div>
        )}
      </main>
      </div>

      {/* MOBILE BOTTOM NAVIGATION (md:hidden) */}
      <MemberMobileBottomNav
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        hasUnreadUpdates={hasUnreadUpdates}
      />
    </div>
  );
}
