"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Save,
  Plus,
  Trash2,
  Video,
  Palette,
  DollarSign,
  HelpCircle,
  Settings,
  ExternalLink,
  LogOut,
  Layers,
  Check,
  Monitor,
  Download,
  Sparkles,
  Smartphone,
  Search,
  GraduationCap,
  ShieldCheck,
  ChevronRight,
  CheckCircle2,
  User,
  Play,
  RotateCcw,
  Sliders,
  FileText,
  Volume2,
  Film,
  X,
  History,
  Database,
  Zap,
  Code2,
  Moon,
  Sun,
  Eye,
  Edit3,
  AlertTriangle,
  Home,
  Users,
  Key,
  Workflow,
  Server,
  BarChart2,
  LayoutGrid,
  Upload,
  Folder,
  Box,
  Activity,
  Cpu,
  HardDrive,
  Tag,
  KeyRound,
  Lock,
  Percent,
  Calendar,
  CreditCard,
  BookA,
  RefreshCw,
} from "lucide-react";
import { CmsData, VideoShowcase, MotionStyle, FaqItem } from "@/lib/db/schema";
import { defaultCmsData } from "@/lib/db/default-data";
import { GoogleAiToolkitTab } from "@/components/admin/GoogleAiToolkitTab";
import { AppSidebar } from "@/components/dashboard/AppSidebar";
import { VirtualPixelOffice } from "@/components/dashboard/VirtualPixelOffice";
import type { ModuleItem, LessonItem, KamusItem } from "@/data/lms-data";
import { lmsKamus } from "@/data/lms-data";
import type { UserAccount, DiscountCoupon, OnlineLearner } from "@/lib/storage";

export default function AdminPage() {
  const router = useRouter();
  const [authChecked, setAuthChecked] = useState(false);
  const [sessionUser, setSessionUser] = useState<{ email: string; name: string; role: string } | null>(null);
  const [data, setData] = useState<CmsData>(defaultCmsData);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Active Admin Tabs
  const [activeTab, setActiveTab] = useState<string>("curriculum");

  // Members, Telemetry, Kamus & Discounts State (Upstash Redis)
  const [members, setMembers] = useState<UserAccount[]>([]);
  const [discounts, setDiscounts] = useState<DiscountCoupon[]>([]);
  const [learners, setLearners] = useState<OnlineLearner[]>([]);
  const [telemetry, setTelemetry] = useState<{
    redisEndpoint?: string;
    storageMode?: string;
    redisConfigured?: boolean;
  } | null>(null);
  const [kamus, setKamus] = useState<KamusItem[]>(lmsKamus);
  const [kamusQuery, setKamusQuery] = useState("");
  const [editingMember, setEditingMember] = useState<UserAccount | null>(null);
  const [memberNewPassword, setMemberNewPassword] = useState("");
  const [memberPasswordError, setMemberPasswordError] = useState<string | null>(null);
  const [savingMemberPassword, setSavingMemberPassword] = useState(false);

  // Manual Member Creation Modal State
  const [showCreateMemberModal, setShowCreateMemberModal] = useState(false);
  const [creatingMember, setCreatingMember] = useState(false);
  const [createMemberError, setCreateMemberError] = useState<string | null>(null);
  const [newMemberForm, setNewMemberForm] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
  });
  const [newCoupon, setNewCoupon] = useState({
    code: "",
    discountPercent: 20,
    startDate: new Date().toISOString().slice(0, 10),
    endDate: "2026-12-31",
    maxUsage: "100",
  });
  const [savingCoupon, setSavingCoupon] = useState(false);

  // Dynamic Curriculum from Redis / Storage
  const [curriculum, setCurriculum] = useState<ModuleItem[]>([]);
  const [selectedLessonForEdit, setSelectedLessonForEdit] = useState<LessonItem | null>(null);
  const [previewVideoId, setPreviewVideoId] = useState<string | null>(null);
  const [searchLessonQuery, setSearchLessonQuery] = useState("");

  // Quick Cmd+K Search Palette
  const [showCmdK, setShowCmdK] = useState(false);
  const [cmdKQuery, setCmdKQuery] = useState("");

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setShowCmdK((prev) => !prev);
      } else if (e.key === "Escape") {
        setShowCmdK(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // DentsWeb Studio 10 Native Presets
  const dentswebPresets = [
    { id: "cat-air", name: "Cat Air Artistik", file: "cat-air.mp4", thumb: "cat-air.jpg", tag: "Artistik · 0:45" },
    { id: "clay", name: "Clay Stopmotion", file: "clay.mp4", thumb: "clay.jpg", tag: "Stopmotion · 0:38" },
    { id: "kartun-flat", name: "Kartun Flat Minimalis", file: "kartun-flat.mp4", thumb: "kartun-flat.jpg", tag: "Kartun · 0:42" },
    { id: "komik", name: "Panel Komik Strip", file: "komik.mp4", thumb: "komik.jpg", tag: "Komik · 0:40" },
    { id: "lowpoly", name: "Low-poly 3D Geometri", file: "lowpoly.mp4", thumb: "lowpoly.jpg", tag: "3D Clean · 0:50" },
    { id: "papan-sains", name: "Papan Sains & Sketsa", file: "papan-sains.mp4", thumb: "papan-sains.jpg", tag: "Edukasi · 0:46" },
    { id: "pixel", name: "Pixel 8-Bit Arkade", file: "pixel.mp4", thumb: "pixel.jpg", tag: "Retro Gaming · 0:35" },
    { id: "retro", name: "Retro Synthwave Neon", file: "retro.mp4", thumb: "retro.jpg", tag: "Synthwave · 0:48" },
    { id: "sinematik", name: "Sinematik Blueprint", file: "sinematik.mp4", thumb: "sinematik.jpg", tag: "Blueprint · 0:52" },
    { id: "stickman", name: "Stickman Relatable", file: "stickman.mp4", thumb: "stickman.jpg", tag: "Humor · 0:30" },
  ];

  // Helper to extract YouTube ID from any format
  const extractYouTubeId = (url: string): string => {
    if (!url) return "";
    const clean = url.trim();
    if (clean.length === 11 && !clean.includes("/") && !clean.includes("?")) {
      return clean;
    }
    const match = clean.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([\w-]{11})/);
    return match ? match[1] : clean;
  };

  // Verify Superadmin Session FIRST, then Load Initial Admin Data
  useEffect(() => {
    let active = true;

    async function verifyAndLoadData() {
      setLoading(true);
      try {
        // 0. Strict RBAC Session Verification
        const meRes = await fetch("/api/auth/me", { cache: "no-store" });
        const meJson = await meRes.json().catch(() => null);
        if (!meRes.ok || !meJson?.authenticated || meJson?.user?.role !== "superadmin") {
          router.replace("/login?role=admin");
          return;
        }

        if (!active) return;
        setSessionUser({
          email: meJson.user.email || "",
          name: meJson.user.name || "Superadmin",
          role: meJson.user.role,
        });
        setAuthChecked(true);

        // 1. Fetch Landing Page CMS Data
        const cmsRes = await fetch("/api/cms");
        const cmsJson = await cmsRes.json();
        if (active && cmsJson.ok && cmsJson.data) {
          setData(cmsJson.data);
        }

        // 2. Fetch Full LMS Curriculum from Upstash Redis
        const curRes = await fetch("/api/lms/curriculum");
        const curJson = await curRes.json();
        if (active && curJson.ok && curJson.data) {
          setCurriculum(curJson.data);
        }

        // 3. Fetch Members, Online Learners, and Telemetry
        const memRes = await fetch("/api/admin/members", { cache: "no-store" });
        const memJson = await memRes.json();
        if (active && memJson.ok && memJson.data) {
          setMembers(memJson.data.users || []);
          setLearners(memJson.data.learners || []);
          if (memJson.data.telemetry) {
            setTelemetry(memJson.data.telemetry);
          }
        }

        // 4. Fetch Discounts
        const discRes = await fetch("/api/discounts");
        const discJson = await discRes.json();
        if (active && discJson.ok && discJson.data) {
          setDiscounts(discJson.data || []);
        }

        // 5. Fetch Kamus / LMS Data (optional sync over lmsKamus fallback)
        const lmsRes = await fetch("/api/lms/data");
        const lmsJson = await lmsRes.json().catch(() => null);
        if (active && lmsJson?.ok && lmsJson.data?.dictionary && lmsJson.data.dictionary.length > 0) {
          setKamus(lmsJson.data.dictionary);
        }
      } catch (err) {
        console.error("Gagal load data admin:", err);
        if (active) {
          setMessage({ type: "error", text: "Gagal memuat data dari database cloud." });
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    verifyAndLoadData();
    return () => {
      active = false;
    };
  }, [router]);

  // Save Video URL to Redis
  const handleSaveVideoUrl = async (lessonId: string, urlInput: string) => {
    const youtubeId = extractYouTubeId(urlInput);
    setSaving(true);
    try {
      const res = await fetch("/api/lms/curriculum", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_video",
          lessonId,
          youtubeId,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        throw new Error(json.message || "Gagal menyimpan video");
      }

      // Update local state
      setCurriculum((prev) =>
        prev.map((mod) => ({
          ...mod,
          lessons: mod.lessons.map((les) =>
            les.id === lessonId ? { ...les, youtubeId } : les
          ),
        }))
      );

      setMessage({
        type: "success",
        text: `Link YouTube untuk lesson berhasil diperbarui ke database! (ID: ${youtubeId || "Dikosongkan"})`,
      });
      setTimeout(() => setMessage(null), 3500);
    } catch (err: unknown) {
      setMessage({
        type: "error",
        text: err instanceof Error ? err.message : "Gagal menyimpan ke database",
      });
    } finally {
      setSaving(false);
    }
  };

  // Save Full Landing Page CMS
  const handleSaveCms = async () => {
    setSaving(true);
    try {
      const res = await fetch("/api/cms", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) throw new Error(json.message);
      setMessage({ type: "success", text: "Pengaturan CMS landing page berhasil disimpan!" });
      setTimeout(() => setMessage(null), 3000);
    } catch (err: unknown) {
      setMessage({ type: "error", text: err instanceof Error ? err.message : "Gagal menyimpan CMS" });
    } finally {
      setSaving(false);
    }
  };

  // Create / Save SumoPod Discount Coupon
  const handleSaveCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCoupon.code.trim()) return;
    setSavingCoupon(true);
    try {
      const res = await fetch("/api/discounts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: newCoupon.code,
          discountPercent: Number(newCoupon.discountPercent),
          startDate: newCoupon.startDate,
          endDate: newCoupon.endDate,
          maxUsage: newCoupon.maxUsage ? Number(newCoupon.maxUsage) : undefined,
        }),
      });
      const json = await res.json();
      if (json.ok && json.data) {
        setDiscounts((prev) => [json.data, ...prev.filter((d) => d.id !== json.data.id)]);
        setMessage({ type: "success", text: json.message || "Kupon diskon berhasil disimpan ke Upstash Redis." });
        setNewCoupon({
          code: "",
          discountPercent: 20,
          startDate: new Date().toISOString().slice(0, 10),
          endDate: "2026-12-31",
          maxUsage: "100",
        });
      } else {
        setMessage({ type: "error", text: json.message || "Gagal menyimpan kupon diskon." });
      }
    } catch {
      setMessage({ type: "error", text: "Terjadi kesalahan server saat menyimpan kupon." });
    } finally {
      setSavingCoupon(false);
    }
  };

  // Delete Coupon
  const handleDeleteCoupon = async (id: string) => {
    if (!confirm("Hapus kupon diskon ini?")) return;
    try {
      const res = await fetch(`/api/discounts?id=${id}`, { method: "DELETE" });
      const json = await res.json();
      if (json.ok) {
        setDiscounts((prev) => prev.filter((d) => d.id !== id));
        setMessage({ type: "success", text: "Kupon diskon berhasil dihapus dari Redis." });
      }
    } catch {
      setMessage({ type: "error", text: "Gagal menghapus kupon." });
    }
  };

  // Toggle License Status
  const handleToggleLicense = async (email: string, currentStatus: string) => {
    const nextStatus = currentStatus === "active" ? "suspended" : "active";
    try {
      const res = await fetch("/api/admin/members", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "toggle_license", email, licenseStatus: nextStatus }),
      });
      const json = await res.json();
      if (json.ok) {
        setMembers((prev) =>
          prev.map((m) => (m.email.toLowerCase() === email.toLowerCase() ? { ...m, licenseStatus: nextStatus } : m))
        );
        setMessage({ type: "success", text: json.message });
      }
    } catch {
      setMessage({ type: "error", text: "Gagal mengubah status lisensi member." });
    }
  };

  // Reset Password for Member
  const handleResetMemberPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMember) return;
    setMemberPasswordError(null);

    if (!memberNewPassword || memberNewPassword.length < 8) {
      const errMsg = "Kata sandi baru minimal 8 karakter.";
      setMemberPasswordError(errMsg);
      setMessage({ type: "error", text: errMsg });
      return;
    }

    setSavingMemberPassword(true);
    try {
      const res = await fetch("/api/admin/members", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_password",
          email: editingMember.email,
          password: memberNewPassword,
        }),
      });
      const json = await res.json().catch(() => ({ ok: false, message: "Respon server tidak valid." }));
      if (res.ok && json.ok) {
        setMessage({ type: "success", text: json.message || "Kata sandi member berhasil direset." });
        setEditingMember(null);
        setMemberNewPassword("");
        setMemberPasswordError(null);
      } else {
        const errMsg = json.message || "Kata sandi tidak memenuhi kriteria keamanan.";
        setMemberPasswordError(errMsg);
        setMessage({ type: "error", text: errMsg });
      }
    } catch {
      const errMsg = "Gagal mereset kata sandi member.";
      setMemberPasswordError(errMsg);
      setMessage({ type: "error", text: errMsg });
    } finally {
      setSavingMemberPassword(false);
    }
  };

  // Manual Member Provisioning Handler
  const handleCreateMember = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateMemberError(null);

    if (!newMemberForm.name.trim() || !newMemberForm.email.trim()) {
      setCreateMemberError("Nama dan email member wajib diisi.");
      return;
    }
    if (!newMemberForm.password || newMemberForm.password.length < 8) {
      setCreateMemberError("Kata sandi awal minimal 8 karakter.");
      return;
    }

    setCreatingMember(true);
    try {
      const res = await fetch("/api/admin/members", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create_member",
          name: newMemberForm.name.trim(),
          email: newMemberForm.email.trim().toLowerCase(),
          phone: newMemberForm.phone.trim(),
          password: newMemberForm.password,
        }),
      });
      const json = await res.json().catch(() => ({ ok: false, message: "Respon server tidak valid." }));
      if (res.ok && json.ok) {
        if (json.user) {
          setMembers((prev) => [
            json.user,
            ...prev.filter((u) => u.email.toLowerCase() !== json.user.email.toLowerCase()),
          ]);
        } else {
          const refreshRes = await fetch("/api/admin/members", { cache: "no-store" });
          const refreshJson = await refreshRes.json().catch(() => null);
          if (refreshJson?.ok && refreshJson.data) {
            setMembers(refreshJson.data.users || []);
            setLearners(refreshJson.data.learners || []);
            if (refreshJson.data.telemetry) setTelemetry(refreshJson.data.telemetry);
          }
        }
        setMessage({ type: "success", text: json.message || "Akun member berhasil dibuat." });
        setNewMemberForm({ name: "", email: "", phone: "", password: "" });
        setShowCreateMemberModal(false);
      } else {
        const errMsg = json.message || "Gagal menambahkan member baru.";
        setCreateMemberError(errMsg);
        setMessage({ type: "error", text: errMsg });
      }
    } catch {
      const errMsg = "Terjadi kesalahan jaringan saat membuat akun member.";
      setCreateMemberError(errMsg);
      setMessage({ type: "error", text: errMsg });
    } finally {
      setCreatingMember(false);
    }
  };

  // Logout Handler
  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      router.replace("/login?role=admin");
      router.refresh();
    }
  };

  const totalCurriculumLessons = curriculum.reduce((acc, m) => acc + m.lessons.length, 0);
  const activeLicensesCount = members.filter((m) => m.licenseStatus === "active").length;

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
          <div style={{ fontSize: "16px", fontWeight: 800 }}>Memverifikasi Akses Superadmin...</div>
          <div style={{ fontSize: "13px", color: "#555F6D" }}>Memeriksa otorisasi RBAC portal DentsWeb Studio</div>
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
        role="superadmin"
        activeTab={activeTab}
        onSelectTab={(tab) => setActiveTab(tab as typeof activeTab)}
        userEmail={sessionUser?.email || ""}
        userName={sessionUser?.name || "Superadmin"}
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
      {/* VIDEO PREVIEW MODAL */}
      {previewVideoId && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 9999,
            background: "rgba(0,0,0,0.75)",
            backdropFilter: "blur(6px)",
            display: "grid",
            placeItems: "center",
            padding: "20px",
          }}
          onClick={() => setPreviewVideoId(null)}
        >
          <div
            style={{
              width: "100%",
              maxWidth: "800px",
              background: "#1C2430",
              borderRadius: "24px",
              border: "2.5px solid #C3F53C",
              boxShadow: "8px 8px 0px #1C2430",
              overflow: "hidden",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              style={{
                padding: "14px 20px",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                borderBottom: "1.5px solid rgba(255,255,255,0.1)",
              }}
            >
              <span style={{ fontWeight: 800, color: "#C3F53C", fontSize: "14px", display: "flex", alignItems: "center", gap: "8px" }}>
                <Play style={{ width: "16px", height: "16px", fill: "#C3F53C" }} />
                Uji Playback YouTube Embed (ID: {previewVideoId})
              </span>
              <button
                type="button"
                onClick={() => setPreviewVideoId(null)}
                style={{ background: "none", border: "none", color: "#FFFFFF", cursor: "pointer" }}
              >
                <X style={{ width: "18px", height: "18px" }} />
              </button>
            </div>
            <div style={{ aspectRatio: "16/9", background: "#000000" }}>
              <iframe
                src={`https://www.youtube-nocookie.com/embed/${previewVideoId}?autoplay=1&rel=0`}
                title="YouTube Preview"
                style={{ width: "100%", height: "100%", border: 0 }}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          </div>
        </div>
      )}



      {/* FEEDBACK ALERT */}
      {message && (
        <div
          style={{
            maxWidth: "1440px",
            margin: "14px auto 0",
            padding: "0 20px",
          }}
        >
          <div
            style={{
              padding: "12px 18px",
              borderRadius: "14px",
              border: "2px solid #1C2430",
              boxShadow: "3px 3px 0px #1C2430",
              background: message.type === "success" ? "#DCFCE7" : "#FEE2E2",
              color: message.type === "success" ? "#166534" : "#991B1B",
              fontWeight: 700,
              fontSize: "13.5px",
              display: "flex",
              alignItems: "center",
              gap: "10px",
            }}
          >
            {message.type === "success" ? (
              <CheckCircle2 style={{ width: "18px", height: "18px" }} />
            ) : (
              <AlertTriangle style={{ width: "18px", height: "18px" }} />
            )}
            <span>{message.text}</span>
          </div>
        </div>
      )}

      {/* MAIN CONTENT */}
      <main style={{ maxWidth: "1440px", margin: "0 auto", padding: "28px 20px 80px" }}>
        {/* SLEEK SUPERADMIN TOPBAR WITH CMD+K QUICK SEARCH */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: "24px",
            gap: "14px",
            flexWrap: "wrap",
          }}
        >
          {/* LEFT: BREADCRUMB & SEARCH TRIGGER */}
          <div style={{ display: "flex", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "8px",
                background: "var(--surface, #FAF8F5)",
                padding: "8px 14px",
                borderRadius: "12px",
                border: "2px solid #1C2430",
                boxShadow: "2px 2px 0px #1C2430",
                fontSize: "13px",
                fontWeight: 700,
                color: "#1C2430",
              }}
            >
              <ShieldCheck style={{ width: "16px", height: "16px", color: "#166534" }} />
              <span style={{ color: "#6B7280" }}>DentsWeb Admin</span>
              <span style={{ color: "#9CA3AF" }}>/</span>
              <span style={{ color: "#1C2430", fontWeight: 800 }}>
                {activeTab === "beranda" || activeTab === "overview"
                  ? "Control Center"
                  : activeTab === "curriculum"
                  ? "Kurikulum & YouTube (25 Lesson)"
                  : activeTab === "kamus"
                  ? "Kamus Motion"
                  : activeTab === "admin-members"
                  ? "Member & Kantor Virtual"
                  : activeTab === "discounts"
                  ? "Kupon Diskon SumoPod"
                  : activeTab === "admin-licenses"
                  ? "Lisensi & Device HWID"
                  : activeTab === "pricing"
                  ? "Paket & Diskon"
                  : activeTab === "admin-workflows"
                  ? "Pipeline Orchestrator"
                  : activeTab === "googleai"
                  ? "Google AI Toolkit"
                  : activeTab === "telemetry"
                  ? "Upstash Redis Telemetri"
                  : activeTab === "admin-system"
                  ? "Sistem & Queue"
                  : activeTab}
              </span>
            </div>

            {/* CMD+K SEARCH BUTTON */}
            <button
              type="button"
              onClick={() => setShowCmdK(true)}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "8px",
                background: "var(--surface, #FFFFFF)",
                color: "#6B7280",
                padding: "8px 14px",
                borderRadius: "12px",
                border: "2px solid #1C2430",
                boxShadow: "2px 2px 0px #1C2430",
                fontSize: "13px",
                fontWeight: 600,
                cursor: "pointer",
                transition: "all 0.1s ease",
              }}
            >
              <Search style={{ width: "15px", height: "15px", color: "#1C2430" }} />
              <span style={{ color: "#374151" }}>Cari menu, lesson, atau member...</span>
              <kbd
                style={{
                  background: "#E5E7EB",
                  color: "#1F2937",
                  padding: "2px 6px",
                  borderRadius: "6px",
                  fontSize: "11px",
                  fontWeight: 800,
                  border: "1px solid #D1D5DB",
                  fontFamily: "var(--f-mono, monospace)",
                }}
              >
                ⌘K
              </kbd>
            </button>
          </div>

          {/* RIGHT ACTION BUTTONS */}
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <Link
              href="/kelas"
              target="_blank"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                background: "var(--surface, #FFFFFF)",
                color: "var(--ink, #1C2430)",
                padding: "8px 16px",
                borderRadius: "12px",
                border: "2px solid #1C2430",
                boxShadow: "2px 2px 0px #1C2430",
                fontSize: "13px",
                fontWeight: 800,
                textDecoration: "none",
              }}
            >
              <ExternalLink style={{ width: "14px", height: "14px" }} />
              <span>Buka Member LMS</span>
            </Link>

            <button
              type="button"
              onClick={handleLogout}
              style={{
                padding: "8px 16px",
                borderRadius: "12px",
                background: "#FEE2E2",
                color: "#991B1B",
                border: "2px solid #1C2430",
                boxShadow: "2px 2px 0px #1C2430",
                fontSize: "13px",
                fontWeight: 800,
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
              }}
            >
              <LogOut style={{ width: "14px", height: "14px" }} />
              <span>Keluar</span>
            </button>
          </div>
        </div>
        {/* ========================================================= */}
        {/* TAB 0: CONTROL CENTER OVERVIEW / BERANDA (SUPERADMIN)     */}
        {/* ========================================================= */}
        {(activeTab === "beranda" || activeTab === "overview") && (
          <div style={{ display: "grid", gap: "24px" }}>
            {/* HERO BANNER */}
            <div
              style={{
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
              }}
            >
              <div>
                <div
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                    background: "#926315",
                    color: "#FFFFFF",
                    border: "1.5px solid #1C2430",
                    padding: "4px 10px",
                    borderRadius: "8px",
                    fontSize: "12px",
                    fontWeight: 800,
                    marginBottom: "8px",
                  }}
                >
                  <ShieldCheck style={{ width: "14px", height: "14px" }} />
                  SUPERADMIN DESKTOP PORTAL
                </div>
                <h1 style={{ fontSize: "28px", fontWeight: 800, letterSpacing: "-0.03em", color: "#1C2430" }}>
                  DentsWeb Studio · Control Center
                </h1>
                <p style={{ fontSize: "14px", color: "#555F6D", marginTop: "4px", maxWidth: "680px" }}>
                  Pusat komando terpadu ekosistem DentsWeb Motion. Kelola kurikulum 25 lesson YouTube, RBAC member, lisensi device, provider AI, antrean render Remotion, dan kluster database Upstash Redis.
                </p>
              </div>

              <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                <button
                  type="button"
                  onClick={() => setActiveTab("curriculum")}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "8px",
                    background: "#C3F53C",
                    color: "#1C2430",
                    border: "2px solid #1C2430",
                    boxShadow: "3px 3px 0px #1C2430",
                    padding: "10px 18px",
                    borderRadius: "14px",
                    fontWeight: 800,
                    fontSize: "13.5px",
                    cursor: "pointer",
                  }}
                >
                  <Video style={{ width: "16px", height: "16px" }} />
                  <span>Kelola Video YouTube</span>
                </button>

                <Link
                  href="/kelas"
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "8px",
                    background: "#FFFFFF",
                    color: "#1C2430",
                    border: "2px solid #1C2430",
                    boxShadow: "3px 3px 0px #1C2430",
                    padding: "10px 18px",
                    borderRadius: "14px",
                    fontWeight: 800,
                    fontSize: "13.5px",
                    textDecoration: "none",
                  }}
                >
                  <ExternalLink style={{ width: "16px", height: "16px" }} />
                  <span>Preview Member LMS</span>
                </Link>
              </div>
            </div>

            {/* 4 CORE KPI STATS */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "16px" }}>
              {[
                {
                  label: "Total Member LMS",
                  value: `${members.length} Member`,
                  sub: `${activeLicensesCount} Lisensi aktif`,
                  badge: "RBAC AKTIF",
                  badgeColor: "#DCFCE7",
                  icon: Users,
                  tab: "admin-members",
                },
                {
                  label: "Kurikulum & Video",
                  value: `${totalCurriculumLessons} Lessons`,
                  sub: `${curriculum.length} Modul materi siap tayang`,
                  badge: "READY",
                  badgeColor: "#C3F53C",
                  icon: Video,
                  tab: "curriculum",
                },
                {
                  label: "AI Engine & Token",
                  value: "Gemini + Claude",
                  sub: "API Key terhubung & kuota aman",
                  badge: "CONNECTED",
                  badgeColor: "#E0E7FF",
                  icon: Sparkles,
                  tab: "googleai",
                },
                {
                  label: "Database & Cache",
                  value: "Upstash + Local",
                  sub: "Hybrid storage auto fallback",
                  badge: "ONLINE",
                  badgeColor: "#FEF3C7",
                  icon: Database,
                  tab: "telemetry",
                },
              ].map((stat, idx) => {
                const Icon = stat.icon;
                return (
                  <div
                    key={idx}
                    onClick={() => setActiveTab(stat.tab)}
                    style={{
                      background: "#FFFFFF",
                      borderRadius: "18px",
                      border: "2.5px solid #1C2430",
                      boxShadow: "4px 4px 0px #1C2430",
                      padding: "20px",
                      cursor: "pointer",
                      display: "flex",
                      flexDirection: "column",
                      justifyContent: "space-between",
                      transition: "transform 0.12s ease",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "12px" }}>
                      <div
                        style={{
                          width: "40px",
                          height: "40px",
                          borderRadius: "10px",
                          background: "#F4F1EA",
                          border: "1.5px solid #1C2430",
                          display: "grid",
                          placeItems: "center",
                        }}
                      >
                        <Icon style={{ width: "20px", height: "20px", color: "#1C2430" }} />
                      </div>
                      <span
                        style={{
                          fontSize: "10px",
                          fontWeight: 800,
                          background: stat.badgeColor,
                          border: "1px solid #1C2430",
                          padding: "3px 8px",
                          borderRadius: "6px",
                          color: "#1C2430",
                        }}
                      >
                        {stat.badge}
                      </span>
                    </div>

                    <div>
                      <div style={{ fontSize: "12px", fontWeight: 700, color: "#6B7280", textTransform: "uppercase", letterSpacing: "0.05em" }}>
                        {stat.label}
                      </div>
                      <div style={{ fontSize: "24px", fontWeight: 800, color: "#1C2430", marginTop: "2px" }}>
                        {stat.value}
                      </div>
                      <div style={{ fontSize: "12px", color: "#4B5563", marginTop: "4px" }}>
                        {stat.sub}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* GRID 8 MODUL ADMINISTRASI UTAMA */}
            <div
              style={{
                background: "var(--surface, #EBE6DC)",
                borderRadius: "22px",
                border: "2.5px solid #1C2430",
                boxShadow: "4px 4px 0px #1C2430",
                padding: "24px",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "16px", flexWrap: "wrap", gap: "10px" }}>
                <div>
                  <h2 style={{ fontSize: "20px", fontWeight: 800, color: "#1C2430" }}>
                    Direktori Modul Administrasi Superadmin (01–08)
                  </h2>
                  <p style={{ fontSize: "13.5px", color: "#555F6D" }}>
                    Akses langsung seluruh wewenang manajerial platform DentsWeb Studio.
                  </p>
                </div>
                <span style={{ fontSize: "11px", fontWeight: 800, color: "#926315", background: "#F5EAD4", padding: "4px 10px", borderRadius: "8px", border: "1px solid #926315" }}>
                  FULL RBAC ACCESS
                </span>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "14px" }}>
                {[
                  {
                    code: "01",
                    title: "YouTube & Video Manager",
                    desc: "Atur URL YouTube 25 materi lesson kurikulum dan preview instan.",
                    tab: "curriculum",
                    icon: Video,
                    color: "#C3F53C",
                  },
                  {
                    code: "02",
                    title: "Member & Akses (RBAC)",
                    desc: "Kelola direktori murid, status aktivasi, dan pembatasan device.",
                    tab: "admin-members",
                    icon: Users,
                    color: "#FFFFFF",
                  },
                  {
                    code: "03",
                    title: "Lisensi & Device HWID",
                    desc: "Generate kunci lisensi, batas perangkat aktif, dan masa berlaku.",
                    tab: "admin-licenses",
                    icon: Key,
                    color: "#FFFFFF",
                  },
                  {
                    code: "04",
                    title: "AI Provider (Gemini/Claude)",
                    desc: "Konfigurasi token, model temperature, dan prompt template AI.",
                    tab: "googleai",
                    icon: Sparkles,
                    color: "#FFFFFF",
                  },
                  {
                    code: "05",
                    title: "Agent Workflow Orchestrator",
                    desc: "Pantau pipeline otomasi prompt, scene generation, hingga export.",
                    tab: "admin-workflows",
                    icon: Workflow,
                    color: "#FFFFFF",
                  },
                  {
                    code: "06",
                    title: "Upstash Redis & Cluster",
                    desc: "Monitor status telemetri kuota 500k req dan sinkronisasi fallback.",
                    tab: "telemetry",
                    icon: Database,
                    color: "#FFFFFF",
                  },
                  {
                    code: "07",
                    title: "Paket & Diskon",
                    desc: "Atur harga coret, diskon promo, dan penawaran checkout landing.",
                    tab: "pricing",
                    icon: DollarSign,
                    color: "#FFFFFF",
                  },
                  {
                    code: "08",
                    title: "Sistem VPS & Queue",
                    desc: "Monitor resource VPS, memori worker Remotion, dan antrean render.",
                    tab: "admin-system",
                    icon: Server,
                    color: "#FFFFFF",
                  },
                ].map((mod) => {
                  const Icon = mod.icon;
                  return (
                    <div
                      key={mod.code}
                      onClick={() => setActiveTab(mod.tab)}
                      style={{
                        background: mod.color,
                        borderRadius: "16px",
                        border: "2px solid #1C2430",
                        boxShadow: "3px 3px 0px #1C2430",
                        padding: "16px",
                        cursor: "pointer",
                        display: "flex",
                        gap: "14px",
                        alignItems: "flex-start",
                        transition: "all 0.12s ease",
                      }}
                    >
                      <div
                        style={{
                          width: "36px",
                          height: "36px",
                          borderRadius: "10px",
                          background: "#FFFFFF",
                          border: "1.5px solid #1C2430",
                          display: "grid",
                          placeItems: "center",
                          flexShrink: 0,
                          fontWeight: 800,
                          fontSize: "13px",
                        }}
                      >
                        <Icon style={{ width: "18px", height: "18px", color: "#1C2430" }} />
                      </div>
                      <div style={{ flex: 1 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                          <span style={{ fontSize: "11px", fontWeight: 800, color: "#6B7280" }}>{mod.code}</span>
                          <span style={{ fontSize: "14px", fontWeight: 800, color: "#1C2430" }}>{mod.title}</span>
                        </div>
                        <p style={{ fontSize: "12px", color: "#4B5563", marginTop: "3px", lineHeight: 1.35 }}>
                          {mod.desc}
                        </p>
                      </div>
                      <ChevronRight style={{ width: "16px", height: "16px", color: "#9CA3AF", alignSelf: "center" }} />
                    </div>
                  );
                })}
              </div>
            </div>

            {/* SEKSI PRODUKSI & TELEMETRI QUICK ACCESS */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: "16px" }}>
              {/* STATUS SISTEM */}
              <div
                style={{
                  background: "#FFFFFF",
                  borderRadius: "20px",
                  border: "2.5px solid #1C2430",
                  boxShadow: "4px 4px 0px #1C2430",
                  padding: "20px",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "14px" }}>
                  <div style={{ fontWeight: 800, fontSize: "15px", color: "#1C2430" }}>Status Cluster & Server</div>
                  <span style={{ background: "#DCFCE7", color: "#166534", border: "1px solid #22C55E", padding: "2px 8px", borderRadius: "6px", fontSize: "11px", fontWeight: 800 }}>
                    NORMAL · ALL SYSTEMS OPERATIONAL
                  </span>
                </div>
                <div style={{ display: "grid", gap: "8px", fontSize: "13px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", padding: "8px 10px", background: "#FAF8F5", borderRadius: "8px" }}>
                    <span style={{ color: "#6B7280" }}>Upstash Redis Cluster</span>
                    <span style={{ fontWeight: 700, color: "#166534" }}>Online (Fail-safe JSON Active)</span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", padding: "8px 10px", background: "#FAF8F5", borderRadius: "8px" }}>
                    <span style={{ color: "#6B7280" }}>Remotion Engine Desktop</span>
                    <span style={{ fontWeight: 700, color: "#1C2430" }}>v2.3.0 Standby (Port 3000)</span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", padding: "8px 10px", background: "#FAF8F5", borderRadius: "8px" }}>
                    <span style={{ color: "#6B7280" }}>Google Gemini 1.5 Pro</span>
                    <span style={{ fontWeight: 700, color: "#166534" }}>Terhubung (API Verified)</span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", padding: "8px 10px", background: "#FAF8F5", borderRadius: "8px" }}>
                    <span style={{ color: "#6B7280" }}>Database Video Lessons</span>
                    <span style={{ fontWeight: 700, color: "#1C2430" }}>{totalCurriculumLessons} Lesson (Link YouTube Terbuka)</span>
                  </div>
                </div>
              </div>

              {/* QUICK ACTIONS */}
              <div
                style={{
                  background: "#FFFFFF",
                  borderRadius: "20px",
                  border: "2.5px solid #1C2430",
                  boxShadow: "4px 4px 0px #1C2430",
                  padding: "20px",
                }}
              >
                <div style={{ fontWeight: 800, fontSize: "15px", color: "#1C2430", marginBottom: "14px" }}>
                  Aksi Cepat Superadmin
                </div>
                <div style={{ display: "grid", gap: "10px" }}>
                  <button
                    type="button"
                    onClick={() => setActiveTab("curriculum")}
                    style={{
                      padding: "10px 14px",
                      borderRadius: "12px",
                      border: "2px solid #1C2430",
                      background: "#C3F53C",
                      fontWeight: 800,
                      fontSize: "13px",
                      color: "#1C2430",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      cursor: "pointer",
                    }}
                  >
                    <span>Update Video YouTube Modul LMS</span>
                    <ChevronRight style={{ width: "16px", height: "16px" }} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab("admin-members")}
                    style={{
                      padding: "10px 14px",
                      borderRadius: "12px",
                      border: "2px solid #1C2430",
                      background: "#FAF8F5",
                      fontWeight: 700,
                      fontSize: "13px",
                      color: "#1C2430",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      cursor: "pointer",
                    }}
                  >
                    <span>Verifikasi Akses Murid Baru</span>
                    <ChevronRight style={{ width: "16px", height: "16px" }} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab("pricing")}
                    style={{
                      padding: "10px 14px",
                      borderRadius: "12px",
                      border: "2px solid #1C2430",
                      background: "#FAF8F5",
                      fontWeight: 700,
                      fontSize: "13px",
                      color: "#1C2430",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      cursor: "pointer",
                    }}
                  >
                    <span>Ubah Harga Promo & Kuota Kursus</span>
                    <ChevronRight style={{ width: "16px", height: "16px" }} />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB: MEMBER & KANTOR VIRTUAL (CLAUDE-OFFICE STYLE)        */}
        {/* ========================================================= */}
        {(activeTab === "admin-members" || activeTab === "discounts") && (
          <div style={{ display: "grid", gap: "24px" }}>
            {/* SUBNAV / HEADER TAB */}
            <div
              style={{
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
              }}
            >
              <div>
                <div style={{ display: "inline-flex", alignItems: "center", gap: "6px", background: "#926315", color: "#FFFFFF", border: "1.5px solid #1C2430", padding: "4px 10px", borderRadius: "8px", fontSize: "12px", fontWeight: 800, marginBottom: "8px" }}>
                  <Users style={{ width: "14px", height: "14px" }} />
                  RBAC & Virtual Office · Upstash Live
                </div>
                <h1 style={{ fontSize: "26px", fontWeight: 800, color: "#1C2430" }}>
                  Member, Kantor Virtual & Kupon SumoPod
                </h1>
                <p style={{ fontSize: "14px", color: "#555F6D", marginTop: "4px" }}>
                  Pantau murid aktif secara visual retro 2D pixel art, kelola lisensi murid, reset sandi, dan atur kupon diskon SumoPod QRIS.
                </p>
              </div>

              {/* TAB SWITCH PILLS */}
              <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                <button
                  type="button"
                  onClick={() => setActiveTab("admin-members")}
                  style={{
                    padding: "8px 16px",
                    borderRadius: "12px",
                    border: "2px solid #1C2430",
                    background: activeTab === "admin-members" ? "#C3F53C" : "#FAF8F5",
                    boxShadow: activeTab === "admin-members" ? "2px 2px 0px #1C2430" : "none",
                    fontWeight: 800,
                    fontSize: "13px",
                    color: "#1C2430",
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                  }}
                >
                  <Users style={{ width: "14px", height: "14px" }} />
                  <span>Direktori & Kantor Virtual</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab("discounts")}
                  style={{
                    padding: "8px 16px",
                    borderRadius: "12px",
                    border: "2px solid #1C2430",
                    background: activeTab === "discounts" ? "#C3F53C" : "#FAF8F5",
                    boxShadow: activeTab === "discounts" ? "2px 2px 0px #1C2430" : "none",
                    fontWeight: 800,
                    fontSize: "13px",
                    color: "#1C2430",
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                  }}
                >
                  <Tag style={{ width: "14px", height: "14px" }} />
                  <span>Kupon Diskon SumoPod ({discounts.length})</span>
                </button>
              </div>
            </div>

            {/* IF TAB IS ADMIN-MEMBERS: SHOW VIRTUAL PIXEL OFFICE + MEMBER TABLE */}
            {activeTab === "admin-members" && (
              <>
                {/* 1. REALTIME VIRTUAL PIXEL ART OFFICE */}
                <VirtualPixelOffice
                  learners={learners}
                  onRefresh={async () => {
                    try {
                      const res = await fetch("/api/admin/members");
                      const json = await res.json();
                      if (json.ok && json.data) {
                        setMembers(json.data.users || []);
                        setLearners(json.data.learners || []);
                        if (json.data.telemetry) {
                          setTelemetry(json.data.telemetry);
                        }
                        setMessage({ type: "success", text: "Data murid & studio pixel art berhasil diperbarui." });
                      }
                    } catch {
                      setMessage({ type: "error", text: "Gagal memperbarui status murid." });
                    }
                  }}
                />

                {/* 2. MEMBER DIRECTORY TABLE */}
                <div style={{ background: "#FFFFFF", borderRadius: "20px", border: "2.5px solid #1C2430", boxShadow: "4px 4px 0px #1C2430", overflow: "hidden" }}>
                  <div style={{ padding: "16px 20px", borderBottom: "1.5px solid #1C2430", background: "#FAF8F5", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px" }}>
                    <div>
                      <span style={{ fontWeight: 800, fontSize: "15px", color: "#1C2430" }}>
                        Daftar Akun Member & Pembayaran ({members.length} Pengguna)
                      </span>
                      <span style={{ fontSize: "12px", color: "#6B7280", marginLeft: "10px" }}>
                        Sinkronisasi Upstash Redis Live
                      </span>
                    </div>

                    <div style={{ display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" }}>
                      <span style={{ fontSize: "12px", background: "#DCFCE7", color: "#166534", padding: "4px 10px", borderRadius: "8px", fontWeight: 700, border: "1px solid #166534" }}>
                        {members.filter((m) => m.licenseStatus === "active").length} Lisensi Aktif
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setCreateMemberError(null);
                          setShowCreateMemberModal(true);
                        }}
                        style={{
                          padding: "6px 12px",
                          borderRadius: "10px",
                          border: "2px solid #1C2430",
                          background: "#C3F53C",
                          color: "#1C2430",
                          boxShadow: "2px 2px 0px #1C2430",
                          fontSize: "12px",
                          fontWeight: 800,
                          cursor: "pointer",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "5px",
                        }}
                      >
                        <Plus style={{ width: "14px", height: "14px" }} />
                        <span>Tambah Member Manual</span>
                      </button>
                    </div>
                  </div>

                  <div style={{ overflowX: "auto" }}>
                    <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: "13.5px" }}>
                      <thead>
                        <tr style={{ background: "#F1EEDB", borderBottom: "1.5px solid #1C2430" }}>
                          <th style={{ padding: "12px 18px", fontWeight: 800 }}>Nama & Kontak</th>
                          <th style={{ padding: "12px 18px", fontWeight: 800 }}>Email Terdaftar</th>
                          <th style={{ padding: "12px 18px", fontWeight: 800 }}>Role</th>
                          <th style={{ padding: "12px 18px", fontWeight: 800 }}>Status Lisensi</th>
                          <th style={{ padding: "12px 18px", fontWeight: 800 }}>Pembayaran SumoPod</th>
                          <th style={{ padding: "12px 18px", fontWeight: 800 }}>Registrasi</th>
                          <th style={{ padding: "12px 18px", fontWeight: 800, textAlign: "right" }}>Aksi</th>
                        </tr>
                      </thead>
                      <tbody>
                        {members.map((m) => {
                          const isPaid = m.amountPaid && m.amountPaid > 0;
                          return (
                            <tr key={m.id || m.email} style={{ borderBottom: "1px solid rgba(28,36,48,0.1)" }}>
                              <td style={{ padding: "14px 18px" }}>
                                <div style={{ fontWeight: 700, color: "#1C2430" }}>{m.name}</div>
                                {m.phone && <div style={{ fontSize: "12px", color: "#6B7280" }}>{m.phone}</div>}
                              </td>
                              <td style={{ padding: "14px 18px", color: "#555F6D", fontFamily: "var(--f-mono, monospace)", fontSize: "13px" }}>
                                {m.email}
                              </td>
                              <td style={{ padding: "14px 18px" }}>
                                <span
                                  style={{
                                    fontSize: "11px",
                                    fontWeight: 800,
                                    background: m.role === "superadmin" ? "#C3F53C" : "#E0E7FF",
                                    color: "#1C2430",
                                    padding: "3px 8px",
                                    borderRadius: "6px",
                                    border: "1px solid #1C2430",
                                  }}
                                >
                                  {m.role.toUpperCase()}
                                </span>
                              </td>
                              <td style={{ padding: "14px 18px" }}>
                                <span
                                  style={{
                                    fontSize: "11px",
                                    fontWeight: 800,
                                    color: m.licenseStatus === "active" ? "#166534" : "#92400E",
                                    background: m.licenseStatus === "active" ? "#DCFCE7" : "#FEF3C7",
                                    padding: "3px 8px",
                                    borderRadius: "6px",
                                    border: "1px solid rgba(28,36,48,0.2)",
                                  }}
                                >
                                  {m.licenseStatus === "active" ? "AKTIF" : m.licenseStatus === "suspended" ? "SUSPENDED" : "MENUNGGU BAYAR"}
                                </span>
                              </td>
                              <td style={{ padding: "14px 18px" }}>
                                {isPaid ? (
                                  <span style={{ fontSize: "12px", fontWeight: 700, color: "#166534", display: "inline-flex", alignItems: "center", gap: "4px" }}>
                                    <CheckCircle2 style={{ width: "13px", height: "13px" }} />
                                    Rp {m.amountPaid?.toLocaleString("id-ID")} (QRIS Lunas)
                                  </span>
                                ) : (
                                  <span style={{ fontSize: "12px", color: "#92400E", background: "#FEF3C7", padding: "2px 6px", borderRadius: "4px" }}>
                                    Pending QRIS
                                  </span>
                                )}
                              </td>
                              <td style={{ padding: "14px 18px", fontSize: "12px", color: "#6B7280" }}>
                                {m.registeredAt ? m.registeredAt.slice(0, 10) : "-"}
                              </td>
                              <td style={{ padding: "14px 18px", textAlign: "right" }}>
                                <div style={{ display: "inline-flex", gap: "6px" }}>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingMember(m);
                                      setMemberNewPassword("");
                                      setMemberPasswordError(null);
                                    }}
                                    style={{
                                      padding: "5px 10px",
                                      borderRadius: "8px",
                                      border: "1.5px solid #1C2430",
                                      background: "#FAF8F5",
                                      fontSize: "12px",
                                      fontWeight: 700,
                                      cursor: "pointer",
                                    }}
                                  >
                                    Reset Sandi
                                  </button>
                                  {m.role !== "superadmin" && (
                                    <button
                                      type="button"
                                      onClick={() => handleToggleLicense(m.email, m.licenseStatus)}
                                      style={{
                                        padding: "5px 10px",
                                        borderRadius: "8px",
                                        border: "1.5px solid #1C2430",
                                        background: m.licenseStatus === "active" ? "#FEE2E2" : "#DCFCE7",
                                        color: m.licenseStatus === "active" ? "#991B1B" : "#166534",
                                        fontSize: "12px",
                                        fontWeight: 700,
                                        cursor: "pointer",
                                      }}
                                    >
                                      {m.licenseStatus === "active" ? "Suspend" : "Aktifkan"}
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            )}

            {/* IF TAB IS DISCOUNTS: SUMOPOD DISCOUNT COUPON MANAGER */}
            {activeTab === "discounts" && (
              <div style={{ display: "grid", gap: "24px" }}>
                {/* CREATE COUPON CARD */}
                <div
                  style={{
                    background: "#FFFFFF",
                    borderRadius: "20px",
                    border: "2.5px solid #1C2430",
                    boxShadow: "4px 4px 0px #1C2430",
                    padding: "24px",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "16px" }}>
                    <Tag style={{ width: "20px", height: "20px", color: "#926315" }} />
                    <h2 style={{ fontSize: "18px", fontWeight: 800, color: "#1C2430" }}>
                      Buat Kupon Diskon SumoPod Baru
                    </h2>
                  </div>

                  <form onSubmit={handleSaveCoupon} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "16px", alignItems: "end" }}>
                    <div>
                      <label style={{ display: "block", fontSize: "12px", fontWeight: 800, marginBottom: "6px" }}>Kode Kupon (Contoh: DENTSWEB50)</label>
                      <input
                        type="text"
                        value={newCoupon.code}
                        onChange={(e) => setNewCoupon({ ...newCoupon, code: e.target.value.toUpperCase().replace(/\s+/g, "") })}
                        placeholder="KODE KUPON"
                        required
                        style={{
                          width: "100%",
                          padding: "10px 14px",
                          borderRadius: "10px",
                          border: "2px solid #1C2430",
                          fontWeight: 700,
                          fontSize: "13px",
                          textTransform: "uppercase",
                        }}
                      />
                    </div>

                    <div>
                      <label style={{ display: "block", fontSize: "12px", fontWeight: 800, marginBottom: "6px" }}>Diskon (%)</label>
                      <input
                        type="number"
                        min="1"
                        max="100"
                        value={newCoupon.discountPercent}
                        onChange={(e) => setNewCoupon({ ...newCoupon, discountPercent: Number(e.target.value) })}
                        required
                        style={{
                          width: "100%",
                          padding: "10px 14px",
                          borderRadius: "10px",
                          border: "2px solid #1C2430",
                          fontWeight: 700,
                          fontSize: "13px",
                        }}
                      />
                    </div>

                    <div>
                      <label style={{ display: "block", fontSize: "12px", fontWeight: 800, marginBottom: "6px" }}>Tanggal Mulai</label>
                      <input
                        type="date"
                        value={newCoupon.startDate}
                        onChange={(e) => setNewCoupon({ ...newCoupon, startDate: e.target.value })}
                        required
                        style={{
                          width: "100%",
                          padding: "10px 14px",
                          borderRadius: "10px",
                          border: "2px solid #1C2430",
                          fontWeight: 700,
                          fontSize: "13px",
                        }}
                      />
                    </div>

                    <div>
                      <label style={{ display: "block", fontSize: "12px", fontWeight: 800, marginBottom: "6px" }}>Tanggal Berakhir</label>
                      <input
                        type="date"
                        value={newCoupon.endDate}
                        onChange={(e) => setNewCoupon({ ...newCoupon, endDate: e.target.value })}
                        required
                        style={{
                          width: "100%",
                          padding: "10px 14px",
                          borderRadius: "10px",
                          border: "2px solid #1C2430",
                          fontWeight: 700,
                          fontSize: "13px",
                        }}
                      />
                    </div>

                    <div>
                      <label style={{ display: "block", fontSize: "12px", fontWeight: 800, marginBottom: "6px" }}>Batas Pemakaian (Kuota)</label>
                      <input
                        type="number"
                        min="1"
                        value={newCoupon.maxUsage}
                        onChange={(e) => setNewCoupon({ ...newCoupon, maxUsage: e.target.value })}
                        placeholder="Contoh: 100"
                        style={{
                          width: "100%",
                          padding: "10px 14px",
                          borderRadius: "10px",
                          border: "2px solid #1C2430",
                          fontWeight: 700,
                          fontSize: "13px",
                        }}
                      />
                    </div>

                    <div>
                      <button
                        type="submit"
                        disabled={savingCoupon}
                        style={{
                          width: "100%",
                          padding: "11px 18px",
                          borderRadius: "10px",
                          border: "2px solid #1C2430",
                          background: "#C3F53C",
                          color: "#1C2430",
                          boxShadow: "3px 3px 0px #1C2430",
                          fontWeight: 800,
                          fontSize: "13px",
                          cursor: savingCoupon ? "wait" : "pointer",
                        }}
                      >
                        {savingCoupon ? "Menyimpan..." : "+ Simpan Kupon ke Redis"}
                      </button>
                    </div>
                  </form>
                </div>

                {/* COUPONS TABLE */}
                <div style={{ background: "#FFFFFF", borderRadius: "20px", border: "2.5px solid #1C2430", boxShadow: "4px 4px 0px #1C2430", overflow: "hidden" }}>
                  <div style={{ padding: "16px 20px", borderBottom: "1.5px solid #1C2430", background: "#FAF8F5" }}>
                    <span style={{ fontWeight: 800, fontSize: "15px", color: "#1C2430" }}>Daftar Kupon Diskon Aktif (Tersimpan di Upstash Redis)</span>
                  </div>
                  <div style={{ overflowX: "auto" }}>
                    <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: "13.5px" }}>
                      <thead>
                        <tr style={{ background: "#F1EEDB", borderBottom: "1.5px solid #1C2430" }}>
                          <th style={{ padding: "12px 18px", fontWeight: 800 }}>Kode Kupon</th>
                          <th style={{ padding: "12px 18px", fontWeight: 800 }}>Diskon</th>
                          <th style={{ padding: "12px 18px", fontWeight: 800 }}>Periode Aktif</th>
                          <th style={{ padding: "12px 18px", fontWeight: 800 }}>Terpakai / Kuota</th>
                          <th style={{ padding: "12px 18px", fontWeight: 800 }}>Status</th>
                          <th style={{ padding: "12px 18px", fontWeight: 800, textAlign: "right" }}>Aksi</th>
                        </tr>
                      </thead>
                      <tbody>
                        {discounts.length === 0 ? (
                          <tr>
                            <td colSpan={6} style={{ padding: "24px", textAlign: "center", color: "#6B7280" }}>
                              Belum ada kupon diskon. Buat kupon pertama menggunakan form di atas.
                            </td>
                          </tr>
                        ) : (
                          discounts.map((disc) => (
                            <tr key={disc.id} style={{ borderBottom: "1px solid rgba(28,36,48,0.1)" }}>
                              <td style={{ padding: "14px 18px" }}>
                                <span style={{ fontWeight: 800, background: "#FEF3C7", color: "#92400E", border: "1.5px solid #1C2430", padding: "4px 8px", borderRadius: "6px", fontFamily: "var(--f-mono, monospace)" }}>
                                  {disc.code}
                                </span>
                              </td>
                              <td style={{ padding: "14px 18px", fontWeight: 800, color: "#166534" }}>
                                {disc.discountPercent}% OFF
                              </td>
                              <td style={{ padding: "14px 18px", fontSize: "12.5px", color: "#555F6D" }}>
                                {disc.startDate} s/d {disc.endDate}
                              </td>
                              <td style={{ padding: "14px 18px", fontWeight: 700 }}>
                                {disc.usageCount} / {disc.maxUsage ?? "∞"}
                              </td>
                              <td style={{ padding: "14px 18px" }}>
                                <span style={{ fontSize: "11px", fontWeight: 800, background: disc.active ? "#DCFCE7" : "#FEE2E2", color: disc.active ? "#166534" : "#991B1B", padding: "3px 8px", borderRadius: "6px" }}>
                                  {disc.active ? "AKTIF" : "NONAKTIF"}
                                </span>
                              </td>
                              <td style={{ padding: "14px 18px", textAlign: "right" }}>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteCoupon(disc.id)}
                                  style={{
                                    padding: "6px 12px",
                                    borderRadius: "8px",
                                    border: "1.5px solid #1C2430",
                                    background: "#FEE2E2",
                                    color: "#991B1B",
                                    fontSize: "12px",
                                    fontWeight: 700,
                                    cursor: "pointer",
                                  }}
                                >
                                  Hapus
                                </button>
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

            {/* RESET PASSWORD MODAL */}
            {editingMember && (
              <div
                style={{
                  position: "fixed",
                  inset: 0,
                  background: "rgba(0,0,0,0.6)",
                  zIndex: 9999,
                  display: "grid",
                  placeItems: "center",
                  padding: "20px",
                }}
              >
                <div
                  style={{
                    background: "#FAF8F5",
                    borderRadius: "20px",
                    border: "3px solid #1C2430",
                    boxShadow: "6px 6px 0px #1C2430",
                    padding: "24px",
                    width: "100%",
                    maxWidth: "460px",
                  }}
                >
                  <h3 style={{ fontSize: "20px", fontWeight: 800, color: "#1C2430", marginBottom: "6px" }}>
                    Reset Kata Sandi Member
                  </h3>
                  <p style={{ fontSize: "13px", color: "#555F6D", marginBottom: "16px" }}>
                    Atur kata sandi baru untuk <strong>{editingMember.name}</strong> ({editingMember.email}).
                  </p>

                  <form onSubmit={handleResetMemberPassword}>
                    {memberPasswordError && (
                      <div
                        style={{
                          marginBottom: "14px",
                          padding: "10px 12px",
                          borderRadius: "10px",
                          border: "1.5px solid #EF4444",
                          background: "#FEE2E2",
                          color: "#991B1B",
                          fontSize: "12.5px",
                          fontWeight: 700,
                        }}
                      >
                        {memberPasswordError}
                      </div>
                    )}
                    <div style={{ marginBottom: "16px" }}>
                      <label style={{ display: "block", fontSize: "12px", fontWeight: 800, marginBottom: "6px" }}>
                        Kata Sandi Baru
                      </label>
                      <input
                        type="password"
                        value={memberNewPassword}
                        onChange={(e) => {
                          setMemberNewPassword(e.target.value);
                          if (memberPasswordError) setMemberPasswordError(null);
                        }}
                        placeholder="Minimal 8 karakter kombinasi"
                        required
                        style={{
                          width: "100%",
                          padding: "10px 14px",
                          borderRadius: "10px",
                          border: "2px solid #1C2430",
                          fontSize: "14px",
                        }}
                      />
                    </div>

                    <div style={{ display: "flex", gap: "10px", justifyContent: "flex-end" }}>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingMember(null);
                          setMemberPasswordError(null);
                        }}
                        style={{
                          padding: "8px 16px",
                          borderRadius: "10px",
                          border: "2px solid #1C2430",
                          background: "#FFFFFF",
                          fontWeight: 700,
                          fontSize: "13px",
                          cursor: "pointer",
                        }}
                      >
                        Batal
                      </button>
                      <button
                        type="submit"
                        disabled={savingMemberPassword}
                        style={{
                          padding: "8px 16px",
                          borderRadius: "10px",
                          border: "2px solid #1C2430",
                          background: "#C3F53C",
                          fontWeight: 800,
                          fontSize: "13px",
                          boxShadow: "2px 2px 0px #1C2430",
                          cursor: savingMemberPassword ? "not-allowed" : "pointer",
                          opacity: savingMemberPassword ? 0.65 : 1,
                        }}
                      >
                        {savingMemberPassword ? "Menyimpan..." : "Simpan Sandi Baru"}
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}

            {/* CREATE MEMBER MANUAL MODAL */}
            {showCreateMemberModal && (
              <div
                style={{
                  position: "fixed",
                  inset: 0,
                  background: "rgba(0,0,0,0.6)",
                  zIndex: 9999,
                  display: "grid",
                  placeItems: "center",
                  padding: "20px",
                }}
                onClick={() => setShowCreateMemberModal(false)}
              >
                <div
                  onClick={(e) => e.stopPropagation()}
                  style={{
                    background: "#FAF8F5",
                    borderRadius: "20px",
                    border: "3px solid #1C2430",
                    boxShadow: "6px 6px 0px #1C2430",
                    padding: "24px",
                    width: "100%",
                    maxWidth: "460px",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
                    <h3 style={{ fontSize: "20px", fontWeight: 800, color: "#1C2430", margin: 0 }}>
                      + Tambah Member Manual
                    </h3>
                    <button
                      type="button"
                      onClick={() => setShowCreateMemberModal(false)}
                      style={{ background: "none", border: "none", cursor: "pointer", color: "#1C2430" }}
                    >
                      <X style={{ width: "18px", height: "18px" }} />
                    </button>
                  </div>
                  <p style={{ fontSize: "13px", color: "#555F6D", marginBottom: "16px" }}>
                    Buat akun member aktif secara langsung tanpa melewati pembayaran QRIS.
                  </p>

                  <form onSubmit={handleCreateMember} style={{ display: "grid", gap: "12px" }}>
                    {createMemberError && (
                      <div
                        style={{
                          padding: "10px 12px",
                          borderRadius: "10px",
                          border: "1.5px solid #EF4444",
                          background: "#FEE2E2",
                          color: "#991B1B",
                          fontSize: "12.5px",
                          fontWeight: 700,
                        }}
                      >
                        {createMemberError}
                      </div>
                    )}

                    <div>
                      <label style={{ display: "block", fontSize: "12px", fontWeight: 800, marginBottom: "5px" }}>
                        Nama Lengkap
                      </label>
                      <input
                        type="text"
                        required
                        value={newMemberForm.name}
                        onChange={(e) => setNewMemberForm({ ...newMemberForm, name: e.target.value })}
                        placeholder="Nama Lengkap Member"
                        style={{
                          width: "100%",
                          padding: "9px 12px",
                          borderRadius: "10px",
                          border: "2px solid #1C2430",
                          fontSize: "13.5px",
                          background: "#FFFFFF",
                        }}
                      />
                    </div>

                    <div>
                      <label style={{ display: "block", fontSize: "12px", fontWeight: 800, marginBottom: "5px" }}>
                        Email Member
                      </label>
                      <input
                        type="email"
                        required
                        value={newMemberForm.email}
                        onChange={(e) => setNewMemberForm({ ...newMemberForm, email: e.target.value })}
                        placeholder="member@email.com"
                        style={{
                          width: "100%",
                          padding: "9px 12px",
                          borderRadius: "10px",
                          border: "2px solid #1C2430",
                          fontSize: "13.5px",
                          background: "#FFFFFF",
                        }}
                      />
                    </div>

                    <div>
                      <label style={{ display: "block", fontSize: "12px", fontWeight: 800, marginBottom: "5px" }}>
                        No. WhatsApp / Telepon
                      </label>
                      <input
                        type="text"
                        value={newMemberForm.phone}
                        onChange={(e) => setNewMemberForm({ ...newMemberForm, phone: e.target.value })}
                        placeholder="0812xxxxxxxx"
                        style={{
                          width: "100%",
                          padding: "9px 12px",
                          borderRadius: "10px",
                          border: "2px solid #1C2430",
                          fontSize: "13.5px",
                          background: "#FFFFFF",
                        }}
                      />
                    </div>

                    <div>
                      <label style={{ display: "block", fontSize: "12px", fontWeight: 800, marginBottom: "5px" }}>
                        Kata Sandi Awal
                      </label>
                      <input
                        type="password"
                        required
                        value={newMemberForm.password}
                        onChange={(e) => setNewMemberForm({ ...newMemberForm, password: e.target.value })}
                        placeholder="Minimal 8 karakter"
                        style={{
                          width: "100%",
                          padding: "9px 12px",
                          borderRadius: "10px",
                          border: "2px solid #1C2430",
                          fontSize: "13.5px",
                          background: "#FFFFFF",
                        }}
                      />
                    </div>

                    <div style={{ display: "flex", gap: "10px", justifyContent: "flex-end", marginTop: "6px" }}>
                      <button
                        type="button"
                        onClick={() => setShowCreateMemberModal(false)}
                        style={{
                          padding: "8px 16px",
                          borderRadius: "10px",
                          border: "2px solid #1C2430",
                          background: "#FFFFFF",
                          fontWeight: 700,
                          fontSize: "13px",
                          cursor: "pointer",
                        }}
                      >
                        Batal
                      </button>
                      <button
                        type="submit"
                        disabled={creatingMember}
                        style={{
                          padding: "8px 16px",
                          borderRadius: "10px",
                          border: "2px solid #1C2430",
                          background: "#C3F53C",
                          fontWeight: 800,
                          fontSize: "13px",
                          boxShadow: "2px 2px 0px #1C2430",
                          cursor: creatingMember ? "not-allowed" : "pointer",
                          opacity: creatingMember ? 0.65 : 1,
                        }}
                      >
                        {creatingMember ? "Membuat..." : "Buat Akun Member"}
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB: LISENSI & DEVICE                                     */}
        {/* ========================================================= */}
        {activeTab === "admin-licenses" && (
          <div style={{ display: "grid", gap: "24px" }}>
            <div
              style={{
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
              }}
            >
              <div>
                <div style={{ display: "inline-flex", alignItems: "center", gap: "6px", background: "#926315", color: "#FFFFFF", border: "1.5px solid #1C2430", padding: "4px 10px", borderRadius: "8px", fontSize: "12px", fontWeight: 800, marginBottom: "8px" }}>
                  <Key style={{ width: "14px", height: "14px" }} />
                  License Key Generator
                </div>
                <h1 style={{ fontSize: "26px", fontWeight: 800, color: "#1C2430" }}>
                  03 Lisensi & Device Management
                </h1>
                <p style={{ fontSize: "14px", color: "#555F6D", marginTop: "4px" }}>
                  Penerbitan kunci aktivasi DentsWeb Desktop & LMS, pembatasan jumlah instalasi perangkat (Max 2 Device per lisensi), dan status masa berlaku.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setMessage({ type: "success", text: "Lisensi baru DW-PRO-2026-X89 berhasil dibuat." })}
                style={{
                  background: "#C3F53C",
                  color: "#1C2430",
                  border: "2px solid #1C2430",
                  boxShadow: "3px 3px 0px #1C2430",
                  padding: "10px 16px",
                  borderRadius: "12px",
                  fontWeight: 800,
                  fontSize: "13.5px",
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                }}
              >
                <Plus style={{ width: "16px", height: "16px" }} />
                <span>Generate License Key</span>
              </button>
            </div>

            {/* LICENSE TABLE */}
            <div style={{ background: "#FFFFFF", borderRadius: "20px", border: "2.5px solid #1C2430", boxShadow: "4px 4px 0px #1C2430", overflow: "hidden" }}>
              <div style={{ padding: "16px 20px", borderBottom: "1.5px solid #1C2430", background: "#FAF8F5" }}>
                <span style={{ fontWeight: 800, fontSize: "14px", color: "#1C2430" }}>
                  Kunci Lisensi Terdaftar (Total: {members.length} Akun Aktif Upstash Redis)
                </span>
              </div>
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: "13.5px" }}>
                  <thead>
                    <tr style={{ background: "#F1EEDB", borderBottom: "1.5px solid #1C2430" }}>
                      <th style={{ padding: "12px 18px", fontWeight: 800 }}>License Key</th>
                      <th style={{ padding: "12px 18px", fontWeight: 800 }}>Pemilik Akun</th>
                      <th style={{ padding: "12px 18px", fontWeight: 800 }}>Tipe Paket</th>
                      <th style={{ padding: "12px 18px", fontWeight: 800 }}>Device Bind</th>
                      <th style={{ padding: "12px 18px", fontWeight: 800 }}>Masa Berlaku</th>
                      <th style={{ padding: "12px 18px", fontWeight: 800 }}>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {members.length === 0 ? (
                      <tr>
                        <td colSpan={6} style={{ padding: "24px", textAlign: "center", color: "#6B7280" }}>
                          Belum ada member terdaftar.
                        </td>
                      </tr>
                    ) : (
                      members.map((m) => {
                        const isSuper = m.role === "superadmin";
                        const key = isSuper
                          ? "DW-MASTER-2026-ROOT"
                          : `DW-${(m.id || "MEMBER").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8)}-PRO`;
                        const tier = isSuper ? "Superadmin Master" : "LMS + Remotion Pro";
                        const bind = isSuper ? "1/5 Device" : "1/2 Device";
                        const exp = "Lifetime Unlimited";
                        const status = m.licenseStatus === "active" ? "AKTIF" : m.licenseStatus === "pending_payment" ? "PENDING" : "SUSPEND";

                        return (
                          <tr key={m.id || m.email} style={{ borderBottom: "1px solid rgba(28,36,48,0.1)" }}>
                            <td style={{ padding: "14px 18px", fontFamily: "var(--f-mono, monospace)", fontWeight: 800, color: "#1C2430" }}>
                              {key}
                            </td>
                            <td style={{ padding: "14px 18px", color: "#555F6D" }}>
                              <div style={{ fontWeight: 700, color: "#1C2430" }}>{m.name}</div>
                              <div style={{ fontSize: "12px", color: "#6B7280" }}>{m.email}</div>
                            </td>
                            <td style={{ padding: "14px 18px", fontWeight: 700 }}>{tier}</td>
                            <td style={{ padding: "14px 18px", color: "#4B5563" }}>{bind}</td>
                            <td style={{ padding: "14px 18px", color: "#6B7280" }}>{exp}</td>
                            <td style={{ padding: "14px 18px" }}>
                              <span
                                style={{
                                  fontSize: "11px",
                                  fontWeight: 800,
                                  color: status === "AKTIF" ? "#166534" : "#991B1B",
                                  background: status === "AKTIF" ? "#DCFCE7" : "#FEE2E2",
                                  padding: "3px 8px",
                                  borderRadius: "6px",
                                  border: "1px solid rgba(28,36,48,0.2)",
                                }}
                              >
                                {status}
                              </span>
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

        {/* ========================================================= */}
        {/* TAB: WORKFLOWS                                            */}
        {/* ========================================================= */}
        {activeTab === "admin-workflows" && (
          <div style={{ display: "grid", gap: "24px" }}>
            <div
              style={{
                background: "var(--surface, #EBE6DC)",
                borderRadius: "24px",
                border: "2.5px solid #1C2430",
                boxShadow: "5px 5px 0px #1C2430",
                padding: "24px 28px",
              }}
            >
              <div style={{ display: "inline-flex", alignItems: "center", gap: "6px", background: "#926315", color: "#FFFFFF", border: "1.5px solid #1C2430", padding: "4px 10px", borderRadius: "8px", fontSize: "12px", fontWeight: 800, marginBottom: "8px" }}>
                <Workflow style={{ width: "14px", height: "14px" }} />
                Orchestrator Pipeline
              </div>
              <h1 style={{ fontSize: "26px", fontWeight: 800, color: "#1C2430" }}>
                05 Agent Workflow Orchestrator
              </h1>
              <p style={{ fontSize: "14px", color: "#555F6D", marginTop: "4px" }}>
                Alur otomatisasi AI end-to-end: meracik formula prompt video motion, memecah adegan SVG, menyelaraskan beat-sync Remotion, hingga render otomatis MP4 resolusi tinggi.
              </p>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "14px" }}>
              {[
                { step: "01", title: "Input Brief Video", desc: "Formulir topik video, durasi (15s-60s), rasio video 9:16 atau 16:9, dan target audiens." },
                { step: "02", title: "AI Script Generator", desc: "Google Gemini 1.5 Pro merumuskan naskah narasi edukasi per adegan dengan timecode." },
                { step: "03", title: "Motion Choreography", desc: "Katalog 88 visual styles & kinetic typography dipilih sesuai tema konten." },
                { step: "04", title: "Remotion Composition", desc: "Engine React v2.3.0 menyusun transisi spring physics dan audio sync." },
                { step: "05", title: "Render & Distribute", desc: "Output MP4 1080p 60fps diekspor langsung ke cloud storage dan portal member." },
              ].map((s) => (
                <div key={s.step} style={{ background: "#FFFFFF", padding: "18px", borderRadius: "16px", border: "2px solid #1C2430", boxShadow: "3px 3px 0px #1C2430" }}>
                  <div style={{ fontSize: "11px", fontWeight: 800, background: "#C3F53C", border: "1px solid #1C2430", width: "fit-content", padding: "2px 8px", borderRadius: "6px", marginBottom: "8px" }}>
                    LANGKAH {s.step}
                  </div>
                  <div style={{ fontWeight: 800, fontSize: "15px", color: "#1C2430", marginBottom: "6px" }}>{s.title}</div>
                  <div style={{ fontSize: "12.5px", color: "#555F6D", lineHeight: 1.4 }}>{s.desc}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB: SISTEM VPS                                           */}
        {/* ========================================================= */}
        {activeTab === "admin-system" && (
          <div style={{ display: "grid", gap: "24px" }}>
            <div
              style={{
                background: "var(--surface, #EBE6DC)",
                borderRadius: "24px",
                border: "2.5px solid #1C2430",
                boxShadow: "5px 5px 0px #1C2430",
                padding: "24px 28px",
              }}
            >
              <div style={{ display: "inline-flex", alignItems: "center", gap: "6px", background: "#926315", color: "#FFFFFF", border: "1.5px solid #1C2430", padding: "4px 10px", borderRadius: "8px", fontSize: "12px", fontWeight: 800, marginBottom: "8px" }}>
                <Server style={{ width: "14px", height: "14px" }} />
                Infrastructure & Queue
              </div>
              <h1 style={{ fontSize: "26px", fontWeight: 800, color: "#1C2430" }}>
                08 Sistem VPS & Queue Server
              </h1>
              <p style={{ fontSize: "14px", color: "#555F6D", marginTop: "4px" }}>
                Monitoring beban CPU server, pemakaian memori rendering Remotion, antrean background jobs, dan status kluster redis.
              </p>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "16px" }}>
              <div style={{ background: "#FFFFFF", borderRadius: "18px", border: "2px solid #1C2430", padding: "20px", boxShadow: "3px 3px 0px #1C2430" }}>
                <div style={{ fontWeight: 800, fontSize: "14px", marginBottom: "8px" }}>Server CPU & Memory</div>
                <div style={{ display: "grid", gap: "8px", fontSize: "13px" }}>
                  <div>CPU Utilization: <strong>14.2% (8 vCPU)</strong></div>
                  <div>RAM Usage: <strong>4.8 GB / 16.0 GB (30%)</strong></div>
                  <div>Disk Space: <strong>42.1 GB / 160 GB NVMe (26%)</strong></div>
                  <div>OS: <strong>macOS Sonoma / Linux Ubuntu VPS</strong></div>
                </div>
              </div>

              <div style={{ background: "#FFFFFF", borderRadius: "18px", border: "2px solid #1C2430", padding: "20px", boxShadow: "3px 3px 0px #1C2430" }}>
                <div style={{ fontWeight: 800, fontSize: "14px", marginBottom: "8px" }}>Render Queue Remotion</div>
                <div style={{ display: "grid", gap: "8px", fontSize: "13px" }}>
                  <div>Active Workers: <strong>4 Threads Standby</strong></div>
                  <div>Jobs Completed Today: <strong>38 Render Selesai</strong></div>
                  <div>Queue Failed: <strong>0 Error</strong></div>
                  <div>Average Render Time: <strong>18.4 detik (1080p 60fps)</strong></div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB: PENGATURAN SISTEM                                    */}
        {/* ========================================================= */}
        {(activeTab === "pengaturan" || activeTab === "settings") && (
          <div style={{ display: "grid", gap: "24px" }}>
            <div
              style={{
                background: "var(--surface, #EBE6DC)",
                borderRadius: "24px",
                border: "2.5px solid #1C2430",
                boxShadow: "5px 5px 0px #1C2430",
                padding: "24px 28px",
              }}
            >
              <div style={{ display: "inline-flex", alignItems: "center", gap: "6px", background: "#926315", color: "#FFFFFF", border: "1.5px solid #1C2430", padding: "4px 10px", borderRadius: "8px", fontSize: "12px", fontWeight: 800, marginBottom: "8px" }}>
                <Settings style={{ width: "14px", height: "14px" }} />
                Platform Configuration
              </div>
              <h1 style={{ fontSize: "26px", fontWeight: 800, color: "#1C2430" }}>
                Pengaturan Sistem & Preferensi Platform
              </h1>
              <p style={{ fontSize: "14px", color: "#555F6D", marginTop: "4px" }}>
                Konfigurasi global platform DentsWeb Studio, tema antarmuka, sinkronisasi storage, dan kredensial login.
              </p>
            </div>

            <div style={{ background: "#FFFFFF", borderRadius: "18px", border: "2px solid #1C2430", padding: "24px", boxShadow: "3px 3px 0px #1C2430", display: "grid", gap: "16px", maxWidth: "600px" }}>
              <div>
                <label style={{ display: "block", fontSize: "13px", fontWeight: 800, marginBottom: "6px" }}>
                  Mode Tampilan Default
                </label>
                <div style={{ display: "flex", gap: "10px" }}>
                  <button
                    type="button"
                    onClick={() => setTheme("light")}
                    style={{
                      padding: "8px 14px",
                      borderRadius: "10px",
                      border: "2px solid #1C2430",
                      background: theme === "light" ? "#C3F53C" : "#FFFFFF",
                      fontWeight: 800,
                      cursor: "pointer",
                      fontSize: "13px",
                    }}
                  >
                    Porcelain Clay (Light)
                  </button>
                  <button
                    type="button"
                    onClick={() => setTheme("dark")}
                    style={{
                      padding: "8px 14px",
                      borderRadius: "10px",
                      border: "2px solid #1C2430",
                      background: theme === "dark" ? "#1C2430" : "#FFFFFF",
                      color: theme === "dark" ? "#FFFFFF" : "#1C2430",
                      fontWeight: 800,
                      cursor: "pointer",
                      fontSize: "13px",
                    }}
                  >
                    Deep Obsidian (Dark)
                  </button>
                </div>
              </div>

              <div>
                <label style={{ display: "block", fontSize: "13px", fontWeight: 800, marginBottom: "6px" }}>
                  Penyimpanan Data (Fail-Safe Storage)
                </label>
                <div style={{ fontSize: "13px", color: "#555F6D", background: "#FAF8F5", padding: "10px", borderRadius: "8px", border: "1px solid #1C2430" }}>
                  Status: <strong>Hybrid Mode Aktif</strong>. Jika kuota Upstash Redis mencapai batas harian, sistem otomatis membaca dan menulis ke penyimpanan lokal persistent (<code>data/lms-store.json</code>) tanpa interupsi.
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB 1: KURIKULUM & YOUTUBE VIDEO MANAGER (CRUD LENGKAP)   */}
        {/* ========================================================= */}
        {(activeTab === "curriculum" || activeTab === "admin-curriculum") && (
          <div style={{ display: "grid", gap: "24px" }}>
            {/* HEADER BANNER */}
            <div
              style={{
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
              }}
            >
              <div>
                <div style={{ display: "inline-flex", alignItems: "center", gap: "6px", background: "#C3F53C", border: "1.5px solid #1C2430", padding: "4px 10px", borderRadius: "8px", fontSize: "12px", fontWeight: 800, marginBottom: "8px" }}>
                  <Video style={{ width: "14px", height: "14px" }} />
                  Database Video Management
                </div>
                <h1 style={{ fontSize: "26px", fontWeight: 800, letterSpacing: "-0.03em", color: "#1C2430" }}>
                  Manajemen Video YouTube & Kurikulum (8 Modul, 25 Lesson)
                </h1>
                <p style={{ fontSize: "14px", color: "#555F6D", marginTop: "4px" }}>
                  Sesuai instruksi, seluruh link YouTube bawaan telah dikosongkan. Sematkan tautan video YouTube baru di bawah ini dan simpan langsung ke Upstash Redis.
                </p>
              </div>

              <div style={{ display: "flex", gap: "10px" }}>
                <div style={{ position: "relative" }}>
                  <Search style={{ position: "absolute", left: "12px", top: "50%", transform: "translateY(-50%)", width: "16px", height: "16px", color: "#6B7280" }} />
                  <input
                    type="text"
                    value={searchLessonQuery}
                    onChange={(e) => setSearchLessonQuery(e.target.value)}
                    placeholder="Cari modul atau materi..."
                    style={{
                      height: "42px",
                      padding: "0 14px 0 38px",
                      borderRadius: "12px",
                      border: "2px solid #1C2430",
                      background: "#FFFFFF",
                      fontSize: "13.5px",
                      fontWeight: 600,
                      outline: "none",
                    }}
                  />
                </div>
              </div>
            </div>

            {/* CURRICULUM MODULES LIST */}
            <div style={{ display: "grid", gap: "20px" }}>
              {curriculum.map((mod) => {
                const filteredLessons = mod.lessons.filter(
                  (l) =>
                    !searchLessonQuery ||
                    l.title.toLowerCase().includes(searchLessonQuery.toLowerCase()) ||
                    l.code.toLowerCase().includes(searchLessonQuery.toLowerCase()) ||
                    mod.title.toLowerCase().includes(searchLessonQuery.toLowerCase())
                );

                if (filteredLessons.length === 0 && searchLessonQuery) return null;

                return (
                  <div
                    key={mod.id}
                    style={{
                      background: "var(--surface, #EBE6DC)",
                      borderRadius: "22px",
                      border: "2.5px solid #1C2430",
                      boxShadow: "4px 4px 0px #1C2430",
                      padding: "22px",
                    }}
                  >
                    {/* MODULE TITLE BAR */}
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        paddingBottom: "16px",
                        borderBottom: "2px dashed rgba(28,36,48,0.2)",
                        marginBottom: "16px",
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                        <span
                          style={{
                            background: "#FFE500",
                            border: "1.5px solid #1C2430",
                            padding: "4px 10px",
                            borderRadius: "8px",
                            fontSize: "12px",
                            fontWeight: 800,
                          }}
                        >
                          Modul {mod.code}
                        </span>
                        <h2 style={{ fontSize: "18px", fontWeight: 800, color: "#1C2430" }}>
                          {mod.title}
                        </h2>
                      </div>
                      <span style={{ fontSize: "12.5px", fontWeight: 700, color: "#6B7280" }}>
                        {filteredLessons.length} Materi Pembelajaran
                      </span>
                    </div>

                    {/* LESSONS TABLE */}
                    <div style={{ display: "grid", gap: "12px" }}>
                      {filteredLessons.map((les) => (
                        <LessonRow
                          key={les.id}
                          lesson={les}
                          onSaveVideo={(url) => handleSaveVideoUrl(les.id, url)}
                          onPreviewVideo={(id) => setPreviewVideoId(id)}
                          saving={saving}
                        />
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB 2: GOOGLE AI PRO TOOLKIT                              */}
        {/* ========================================================= */}
        {activeTab === "googleai" && (
          <GoogleAiToolkitTab />
        )}

        {/* ========================================================= */}
        {/* TAB 3: 10 STUDIO PRESETS (LANDING PAGE)                   */}
        {/* ========================================================= */}
        {activeTab === "presets" && (
          <div style={{ display: "grid", gap: "20px" }}>
            <div style={{ background: "var(--surface)", borderRadius: "22px", border: "2.5px solid #1C2430", boxShadow: "4px 4px 0px #1C2430", padding: "24px" }}>
              <div style={{ fontSize: "20px", fontWeight: 800, marginBottom: "8px" }}>
                10 Native Presets Studio DentsWeb Motion
              </div>
              <p style={{ fontSize: "14px", color: "#555F6D", marginBottom: "20px" }}>
                Daftar video preset gerak bawaan engine untuk landing page showcase.
              </p>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "14px" }}>
                {dentswebPresets.map((pr) => (
                  <div key={pr.id} style={{ background: "#FFFFFF", borderRadius: "14px", border: "2px solid #1C2430", padding: "14px", boxShadow: "2px 2px 0px #1C2430" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
                      <span style={{ fontWeight: 800, fontSize: "14px" }}>{pr.name}</span>
                      <span style={{ fontSize: "11px", background: "#C3F53C", border: "1px solid #1C2430", padding: "2px 6px", borderRadius: "4px", fontWeight: 700 }}>
                        {pr.tag}
                      </span>
                    </div>
                    <div style={{ fontSize: "12px", color: "#6B7280", fontFamily: "monospace" }}>
                      File: /presets/{pr.file}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB 4: UPSTASH REDIS & MEMBER TELEMETRI                   */}
        {/* ========================================================= */}
        {activeTab === "telemetry" && (
          <div style={{ display: "grid", gap: "20px" }}>
            <div style={{ background: "var(--surface)", borderRadius: "22px", border: "2.5px solid #1C2430", boxShadow: "4px 4px 0px #1C2430", padding: "24px" }}>
              <div style={{ fontSize: "20px", fontWeight: 800, marginBottom: "8px", display: "flex", alignItems: "center", gap: "8px" }}>
                <Database style={{ width: "20px", height: "20px", color: "#FF6B6B" }} />
                Status Telemetri Upstash Redis
              </div>
              <p style={{ fontSize: "14px", color: "#555F6D", marginBottom: "20px" }}>
                Konektivitas live cluster Upstash Redis Cloud dengan local persistent sync fallback.
              </p>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "16px" }}>
                <div style={{ background: "#FFFFFF", padding: "16px", borderRadius: "16px", border: "2px solid #1C2430" }}>
                  <div style={{ fontSize: "12px", fontWeight: 700, color: "#6B7280" }}>REST ENDPOINT</div>
                  <div style={{ fontSize: "14px", fontWeight: 800, fontFamily: "monospace", marginTop: "4px", wordBreak: "break-all" }}>
                    {telemetry?.redisEndpoint || "Mode Penyimpanan Lokal / Belum Dikonfigurasi"}
                  </div>
                </div>

                <div style={{ background: "#FFFFFF", padding: "16px", borderRadius: "16px", border: "2px solid #1C2430" }}>
                  <div style={{ fontSize: "12px", fontWeight: 700, color: "#6B7280" }}>STATUS SINKRONISASI</div>
                  <div style={{ fontSize: "14px", fontWeight: 800, color: "#166534", marginTop: "4px", display: "flex", alignItems: "center", gap: "6px" }}>
                    <CheckCircle2 style={{ width: "16px", height: "16px", color: "#22C55E" }} />
                    {telemetry?.storageMode || "Aktif (Hybrid Redis + Storage)"}
                  </div>
                </div>

                <div style={{ background: "#FFFFFF", padding: "16px", borderRadius: "16px", border: "2px solid #1C2430" }}>
                  <div style={{ fontSize: "12px", fontWeight: 700, color: "#6B7280" }}>SESI SUPERADMIN AKTIF</div>
                  <div style={{ fontSize: "14px", fontWeight: 800, marginTop: "4px" }}>
                    {`${sessionUser?.email || "-"} (Superadmin)`}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB: KAMUS MOTION (GLOSARIUM RESMI LMS)                   */}
        {/* ========================================================= */}
        {activeTab === "kamus" && (
          <div style={{ display: "grid", gap: "24px" }}>
            <div
              style={{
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
              }}
            >
              <div>
                <div style={{ display: "inline-flex", alignItems: "center", gap: "6px", background: "#FFE500", border: "1.5px solid #1C2430", padding: "4px 10px", borderRadius: "8px", fontSize: "12px", fontWeight: 800, marginBottom: "8px" }}>
                  <BookA style={{ width: "14px", height: "14px" }} />
                  Glosarium Motion Physics
                </div>
                <h1 style={{ fontSize: "26px", fontWeight: 800, letterSpacing: "-0.03em", color: "#1C2430" }}>
                  Kamus Motion ({kamus.length} Istilah)
                </h1>
                <p style={{ fontSize: "14px", color: "#555F6D", marginTop: "4px" }}>
                  Referensi terminologi resmi animasi, spring physics, kamera, dan syntax prompt engine Remotion untuk LMS.
                </p>
              </div>

              <div style={{ position: "relative" }}>
                <Search style={{ position: "absolute", left: "12px", top: "50%", transform: "translateY(-50%)", width: "16px", height: "16px", color: "#6B7280" }} />
                <input
                  type="text"
                  value={kamusQuery}
                  onChange={(e) => setKamusQuery(e.target.value)}
                  placeholder="Cari istilah motion..."
                  style={{
                    height: "42px",
                    padding: "0 14px 0 38px",
                    borderRadius: "12px",
                    border: "2px solid #1C2430",
                    background: "#FFFFFF",
                    fontSize: "13.5px",
                    fontWeight: 600,
                    outline: "none",
                  }}
                />
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "16px" }}>
              {kamus
                .filter(
                  (km) =>
                    !kamusQuery ||
                    km.term.toLowerCase().includes(kamusQuery.toLowerCase()) ||
                    km.category.toLowerCase().includes(kamusQuery.toLowerCase()) ||
                    km.definition.toLowerCase().includes(kamusQuery.toLowerCase())
                )
                .map((km) => (
                  <div
                    key={km.id}
                    style={{
                      background: "#FFFFFF",
                      borderRadius: "18px",
                      border: "2px solid #1C2430",
                      boxShadow: "3px 3px 0px #1C2430",
                      padding: "18px",
                      display: "flex",
                      flexDirection: "column",
                      justifyContent: "space-between",
                      gap: "10px",
                    }}
                  >
                    <div>
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px", marginBottom: "8px" }}>
                        <span style={{ fontSize: "16px", fontWeight: 800, color: "#1C2430" }}>{km.term}</span>
                        <span style={{ background: "#FFE500", border: "1.5px solid #1C2430", padding: "2px 8px", borderRadius: "6px", fontSize: "11px", fontWeight: 700, flexShrink: 0 }}>
                          {km.category}
                        </span>
                      </div>
                      <p style={{ fontSize: "13.5px", color: "#555F6D", lineHeight: 1.5, margin: 0 }}>
                        {km.definition}
                      </p>
                    </div>
                    {km.promptSyntax && (
                      <div
                        style={{
                          background: "#FAF8F5",
                          border: "1px solid rgba(28,36,48,0.18)",
                          borderRadius: "8px",
                          padding: "8px 10px",
                          fontFamily: "var(--f-mono, monospace)",
                          fontSize: "12px",
                          color: "#1C2430",
                        }}
                      >
                        {km.promptSyntax}
                      </div>
                    )}
                  </div>
                ))}
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB 5: GAYA VISUAL 88                                     */}
        {/* ========================================================= */}
        {activeTab === "styles" && (
          <div style={{ background: "var(--surface)", borderRadius: "22px", border: "2.5px solid #1C2430", boxShadow: "4px 4px 0px #1C2430", padding: "24px" }}>
            <div style={{ fontSize: "20px", fontWeight: 800, marginBottom: "8px" }}>
              Katalog 88 Gaya Visual
            </div>
            <p style={{ fontSize: "14px", color: "#555F6D", marginBottom: "16px" }}>
              Seluruh resep gaya visual tersimpan di storage dan dapat diperbarui secara dinamis.
            </p>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "12px" }}>
              {data.styles.map((st) => (
                <div key={st.id} style={{ background: "#FFFFFF", borderRadius: "12px", border: "1.5px solid #1C2430", padding: "12px" }}>
                  <div style={{ fontWeight: 800, fontSize: "13.5px" }}>{st.name}</div>
                  <div style={{ fontSize: "11px", color: "#6B7280", marginTop: "4px" }}>Tipe: {st.type}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB 6: PRICING CMS - PAKET & DISKON                       */}
        {/* ========================================================= */}
        {activeTab === "pricing" && (
          <div style={{ background: "var(--surface)", borderRadius: "22px", border: "2.5px solid #1C2430", boxShadow: "4px 4px 0px #1C2430", padding: "24px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
              <div>
                <div style={{ fontSize: "20px", fontWeight: 800 }}>Paket & Diskon Landing Page</div>
                <div style={{ fontSize: "14px", color: "#555F6D" }}>Kelola harga normal, harga promo, badge diskon, dan penawaran landing page.</div>
              </div>
              <button
                type="button"
                onClick={handleSaveCms}
                disabled={saving}
                style={{
                  padding: "8px 16px",
                  borderRadius: "10px",
                  background: "#1C2430",
                  color: "#FFFFFF",
                  border: "2px solid #1C2430",
                  fontWeight: 800,
                  fontSize: "13px",
                  cursor: "pointer",
                }}
              >
                Simpan Perubahan
              </button>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "16px" }}>
              <div style={{ background: "#FFFFFF", padding: "16px", borderRadius: "14px", border: "2px solid #1C2430" }}>
                <label style={{ fontSize: "12px", fontWeight: 700, display: "block", marginBottom: "4px" }}>Harga Normal (Rp)</label>
                <input
                  type="number"
                  value={data.pricing.originalPrice}
                  onChange={(e) => setData({ ...data, pricing: { ...data.pricing, originalPrice: Number(e.target.value) } })}
                  style={{ width: "100%", height: "40px", padding: "0 10px", borderRadius: "8px", border: "1.5px solid #1C2430" }}
                />
              </div>

              <div style={{ background: "#FFFFFF", padding: "16px", borderRadius: "14px", border: "2px solid #1C2430" }}>
                <label style={{ fontSize: "12px", fontWeight: 700, display: "block", marginBottom: "4px" }}>Harga Promo (Rp)</label>
                <input
                  type="number"
                  value={data.pricing.salePrice}
                  onChange={(e) => setData({ ...data, pricing: { ...data.pricing, salePrice: Number(e.target.value) } })}
                  style={{ width: "100%", height: "40px", padding: "0 10px", borderRadius: "8px", border: "1.5px solid #1C2430" }}
                />
              </div>

              <div style={{ background: "#FFFFFF", padding: "16px", borderRadius: "14px", border: "2px solid #1C2430" }}>
                <label style={{ fontSize: "12px", fontWeight: 700, display: "block", marginBottom: "4px" }}>Badge Diskon</label>
                <input
                  type="text"
                  value={data.pricing.discountBadge}
                  onChange={(e) => setData({ ...data, pricing: { ...data.pricing, discountBadge: e.target.value } })}
                  style={{ width: "100%", height: "40px", padding: "0 10px", borderRadius: "8px", border: "1.5px solid #1C2430" }}
                />
              </div>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB 7: FAQ CMS                                            */}
        {/* ========================================================= */}
        {activeTab === "faqs" && (
          <div style={{ background: "var(--surface)", borderRadius: "22px", border: "2.5px solid #1C2430", boxShadow: "4px 4px 0px #1C2430", padding: "24px" }}>
            <div style={{ fontSize: "20px", fontWeight: 800, marginBottom: "8px" }}>Pertanyaan Umum (FAQ)</div>
            <p style={{ fontSize: "14px", color: "#555F6D", marginBottom: "16px" }}>Kelola daftar FAQ pada landing page utama.</p>
            <div style={{ display: "grid", gap: "10px" }}>
              {data.faqs.map((faq, idx) => (
                <div key={faq.id} style={{ background: "#FFFFFF", padding: "12px", borderRadius: "10px", border: "1.5px solid #1C2430" }}>
                  <div style={{ fontWeight: 800, fontSize: "13.5px" }}>{faq.question}</div>
                  <div style={{ fontSize: "12.5px", color: "#555F6D", marginTop: "4px" }}>{faq.answer}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB PRODUKSI: BUAT KONTEN                                 */}
        {/* ========================================================= */}
        {activeTab === "buat-konten" && (
          <div style={{ background: "var(--surface, #EBE6DC)", borderRadius: "22px", border: "2.5px solid #1C2430", boxShadow: "4px 4px 0px #1C2430", padding: "26px" }}>
            <div style={{ display: "inline-flex", alignItems: "center", gap: "6px", background: "#C3F53C", border: "1.5px solid #1C2430", padding: "4px 10px", borderRadius: "8px", fontSize: "12px", fontWeight: 800, marginBottom: "8px" }}>
              <Plus style={{ width: "14px", height: "14px" }} />
              Studio Creator Engine
            </div>
            <h2 style={{ fontSize: "22px", fontWeight: 800, color: "#1C2430", marginBottom: "6px" }}>
              Buat Konten Motion Video Baru
            </h2>
            <p style={{ fontSize: "13.5px", color: "#555F6D", marginBottom: "20px" }}>
              Generator naskah & animasi gerak terintegrasi AI Google Gemini dan engine Remotion React.
            </p>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "18px" }}>
              <div style={{ background: "#FFFFFF", borderRadius: "16px", border: "2px solid #1C2430", padding: "20px", display: "grid", gap: "12px" }}>
                <label style={{ fontSize: "13px", fontWeight: 800 }}>Topik Video Motion</label>
                <input
                  type="text"
                  defaultValue="Bagaimana Cara Kerja AI Mengubah Teks Jadi Video Motion?"
                  style={{ width: "100%", padding: "10px 14px", borderRadius: "10px", border: "2px solid #1C2430", fontWeight: 600 }}
                />
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                  <div>
                    <label style={{ fontSize: "12px", fontWeight: 800, display: "block", marginBottom: "4px" }}>Rasio Video</label>
                    <select style={{ width: "100%", padding: "8px", borderRadius: "8px", border: "1.5px solid #1C2430", fontWeight: 700 }}>
                      <option>9:16 (TikTok & Reels)</option>
                      <option>16:9 (YouTube Desktop)</option>
                    </select>
                  </div>
                  <div>
                    <label style={{ fontSize: "12px", fontWeight: 800, display: "block", marginBottom: "4px" }}>Gaya Visual</label>
                    <select style={{ width: "100%", padding: "8px", borderRadius: "8px", border: "1.5px solid #1C2430", fontWeight: 700 }}>
                      <option>3D Isometric Clean</option>
                      <option>Clay Stopmotion</option>
                      <option>Komik Strip Edukasi</option>
                    </select>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setMessage({ type: "success", text: "Adegan video motion berhasil digenerate!" })}
                  style={{ marginTop: "8px", padding: "12px", borderRadius: "10px", border: "2px solid #1C2430", background: "#C3F53C", fontWeight: 800, fontSize: "13px", cursor: "pointer", boxShadow: "2px 2px 0px #1C2430" }}
                >
                  ⚡ Generate Adegan & Formula Prompt
                </button>
              </div>

              <div style={{ background: "#FFFFFF", borderRadius: "16px", border: "2px solid #1C2430", padding: "20px" }}>
                <h3 style={{ fontSize: "15px", fontWeight: 800, marginBottom: "8px" }}>Pratinjau Naskah & Adegan</h3>
                <div style={{ background: "#FAF8F5", border: "1.5px solid #1C2430", borderRadius: "10px", padding: "12px", fontFamily: "var(--f-mono, monospace)", fontSize: "12px", color: "#334155", lineHeight: 1.6 }}>
                  [Adegan 1 · 00:00 - 00:04]<br/>
                  Kamera zoom-in ke kartu ide satu kalimat yang berubah menjadi storyboard animasi.<br/>
                  Narasi: "Satu kalimat ide bisa langsung berubah jadi animasi profesional..."<br/><br/>
                  [Adegan 2 · 00:04 - 00:09]<br/>
                  Elemen tipografi kinetik & ilustrasi vektor muncul berurutan mengikuti ketukan musik.<br/>
                  Beat-sync: Spring physics snappy easing (stiffness 180, damping 14).
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB PRODUKSI: PROGRESS & RENDER PIPELINE                  */}
        {/* ========================================================= */}
        {activeTab === "progress" && (
          <div style={{ background: "var(--surface, #EBE6DC)", borderRadius: "22px", border: "2.5px solid #1C2430", boxShadow: "4px 4px 0px #1C2430", padding: "26px" }}>
            <div style={{ display: "inline-flex", alignItems: "center", gap: "6px", background: "#FEF08A", border: "1.5px solid #1C2430", padding: "4px 10px", borderRadius: "8px", fontSize: "12px", fontWeight: 800, marginBottom: "8px" }}>
              <Zap style={{ width: "14px", height: "14px" }} />
              Antrean Render Remotion
            </div>
            <h2 style={{ fontSize: "22px", fontWeight: 800, color: "#1C2430", marginBottom: "6px" }}>
              Progress Produksi Video & Rendering
            </h2>
            <p style={{ fontSize: "13.5px", color: "#555F6D", marginBottom: "20px" }}>
              Pantau status render GPU Remotion, alokasi memori frame, dan kompresi MP4 1080p 60fps.
            </p>
            <div style={{ display: "grid", gap: "12px" }}>
              {[
                { title: "Explainer Cara Kerja AI (9:16)", progress: 100, status: "SELESAI", time: "2 menit lalu", duration: "0:30" },
                { title: "Infografis Strategi Bisnis UMKM (16:9)", progress: 74, status: "RENDERING (Frame 1340/1800)", time: "Sedang Berjalan", duration: "1:00" },
                { title: "Perbandingan 3 Gaya Visual Motion (9:16)", progress: 0, status: "ANTREAN #1", time: "Menunggu Giliran", duration: "0:45" },
              ].map((job, idx) => (
                <div key={idx} style={{ background: "#FFFFFF", padding: "16px 20px", borderRadius: "14px", border: "2px solid #1C2430", display: "grid", gap: "8px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "8px" }}>
                    <span style={{ fontWeight: 800, fontSize: "14px", color: "#1C2430" }}>{job.title}</span>
                    <span style={{ fontSize: "11px", fontWeight: 800, background: job.progress === 100 ? "#DCFCE7" : "#FEF3C7", color: job.progress === 100 ? "#166534" : "#92400E", border: "1px solid #1C2430", padding: "2px 8px", borderRadius: "6px" }}>
                      {job.status}
                    </span>
                  </div>
                  <div style={{ width: "100%", height: "12px", background: "#E2E8F0", borderRadius: "6px", overflow: "hidden", border: "1px solid #1C2430" }}>
                    <div style={{ width: `${job.progress}%`, height: "100%", background: job.progress === 100 ? "#22C55E" : "#C3F53C", transition: "width 0.3s ease" }} />
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px", color: "#64748B" }}>
                    <span>Durasi: {job.duration}</span>
                    <span>{job.time}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB PRODUKSI: HASIL & SHOWCASE                            */}
        {/* ========================================================= */}
        {activeTab === "hasil" && (
          <div style={{ background: "var(--surface, #EBE6DC)", borderRadius: "22px", border: "2.5px solid #1C2430", boxShadow: "4px 4px 0px #1C2430", padding: "26px" }}>
            <div style={{ display: "inline-flex", alignItems: "center", gap: "6px", background: "#BAE6FD", border: "1.5px solid #1C2430", padding: "4px 10px", borderRadius: "8px", fontSize: "12px", fontWeight: 800, marginBottom: "8px" }}>
              <LayoutGrid style={{ width: "14px", height: "14px" }} />
              Output Media Gallery
            </div>
            <h2 style={{ fontSize: "22px", fontWeight: 800, color: "#1C2430", marginBottom: "6px" }}>
              Hasil Video & Showcase Siap Unduh
            </h2>
            <p style={{ fontSize: "13.5px", color: "#555F6D", marginBottom: "20px" }}>
              Kumpulan video MP4 1080p 60fps dengan audio master dan beat-sync presisi.
            </p>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "16px" }}>
              {dentswebPresets.map((pr) => (
                <div key={pr.id} style={{ background: "#FFFFFF", borderRadius: "16px", border: "2px solid #1C2430", padding: "16px", boxShadow: "3px 3px 0px #1C2430" }}>
                  <div style={{ aspectRatio: "16/9", background: "#0B1028", borderRadius: "10px", border: "1.5px solid #1C2430", display: "grid", placeItems: "center", marginBottom: "12px", color: "#C3F53C" }}>
                    <Play style={{ width: "28px", height: "28px" }} />
                  </div>
                  <div style={{ fontWeight: 800, fontSize: "14px", color: "#1C2430", marginBottom: "4px" }}>{pr.name}</div>
                  <div style={{ fontSize: "11px", color: "#64748B", marginBottom: "12px" }}>{pr.tag}</div>
                  <button
                    type="button"
                    onClick={() => setMessage({ type: "success", text: `Video ${pr.name} siap diunduh.` })}
                    style={{ width: "100%", padding: "8px", borderRadius: "8px", border: "1.5px solid #1C2430", background: "#FAF8F5", fontWeight: 700, fontSize: "12px", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: "6px" }}
                  >
                    <Download style={{ width: "14px", height: "14px" }} />
                    Unduh MP4 1080p
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB PRODUKSI: SOSIAL MEDIA                                */}
        {/* ========================================================= */}
        {activeTab === "sosial-media" && (
          <div style={{ background: "var(--surface, #EBE6DC)", borderRadius: "22px", border: "2.5px solid #1C2430", boxShadow: "4px 4px 0px #1C2430", padding: "26px" }}>
            <div style={{ display: "inline-flex", alignItems: "center", gap: "6px", background: "#DDD6FE", border: "1.5px solid #1C2430", padding: "4px 10px", borderRadius: "8px", fontSize: "12px", fontWeight: 800, marginBottom: "8px" }}>
              <Upload style={{ width: "14px", height: "14px" }} />
              Multi-Platform Distribution
            </div>
            <h2 style={{ fontSize: "22px", fontWeight: 800, color: "#1C2430", marginBottom: "6px" }}>
              Distribusi Video ke Sosial Media
            </h2>
            <p style={{ fontSize: "13.5px", color: "#555F6D", marginBottom: "20px" }}>
              Optimasi metadata, rasio aspek, teks sampul (cover), dan hashtag relevan untuk TikTok, Instagram Reels, dan YouTube Shorts.
            </p>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "16px" }}>
              {[
                { platform: "TikTok & Reels (9:16)", res: "1080 x 1920 px", desc: "Safe area aman dari UI like & comment; font headline bold di sepertiga atas." },
                { platform: "YouTube Landscape (16:9)", res: "1920 x 1080 px", desc: "Format standar materi kelas LMS dan video penjelasan komprehensif." },
                { platform: "Instagram Square (1:1)", res: "1080 x 1080 px", desc: "Format karusel visual untuk feed media sosial, brand, dan portofolio kreator." },
              ].map((pl, idx) => (
                <div key={idx} style={{ background: "#FFFFFF", padding: "18px", borderRadius: "16px", border: "2px solid #1C2430", boxShadow: "3px 3px 0px #1C2430" }}>
                  <div style={{ fontWeight: 800, fontSize: "15px", color: "#1C2430", marginBottom: "4px" }}>{pl.platform}</div>
                  <div style={{ fontSize: "12px", fontFamily: "var(--f-mono, monospace)", color: "#166534", fontWeight: 700, marginBottom: "8px" }}>{pl.res}</div>
                  <p style={{ fontSize: "12.5px", color: "#555F6D", lineHeight: 1.4 }}>{pl.desc}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
      </div>

      {/* ========================================================= */}
      {/* CMD+K COMMAND PALETTE MODAL                                */}
      {/* ========================================================= */}
      {showCmdK && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setShowCmdK(false)}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(11, 16, 40, 0.65)",
            backdropFilter: "blur(4px)",
            zIndex: 99999,
            display: "grid",
            placeItems: "start center",
            padding: "80px 20px 20px",
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: "100%",
              maxWidth: "600px",
              background: "#FAF8F5",
              borderRadius: "20px",
              border: "2.5px solid #1C2430",
              boxShadow: "6px 6px 0px #1C2430",
              overflow: "hidden",
              display: "flex",
              flexDirection: "column",
            }}
          >
            {/* SEARCH INPUT BAR */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "10px",
                padding: "16px 20px",
                borderBottom: "2px solid #1C2430",
                background: "#FFFFFF",
              }}
            >
              <Search style={{ width: "20px", height: "20px", color: "#1C2430", flexShrink: 0 }} />
              <input
                autoFocus
                type="text"
                value={cmdKQuery}
                onChange={(e) => setCmdKQuery(e.target.value)}
                placeholder="Ketik menu, nama lesson, modul, atau member..."
                style={{
                  width: "100%",
                  border: "none",
                  outline: "none",
                  fontSize: "15px",
                  fontWeight: 700,
                  color: "#1C2430",
                  background: "transparent",
                }}
              />
              <button
                type="button"
                onClick={() => setShowCmdK(false)}
                style={{
                  background: "#F3F4F6",
                  border: "1.5px solid #1C2430",
                  borderRadius: "8px",
                  padding: "4px 8px",
                  fontSize: "11px",
                  fontWeight: 800,
                  cursor: "pointer",
                  color: "#374151",
                }}
              >
                ESC
              </button>
            </div>

            {/* RESULTS LIST */}
            <div style={{ maxHeight: "380px", overflowY: "auto", padding: "12px" }}>
              {/* SECTION: MENU CEPAT */}
              <div style={{ fontSize: "11px", fontWeight: 800, color: "#6B7280", textTransform: "uppercase", padding: "6px 10px", letterSpacing: "0.05em" }}>
                Menu & Administrasi
              </div>
              {[
                { id: "beranda", name: "Control Center / Dashboard", icon: Home, desc: "Pusat statistik & telemetri superadmin" },
                { id: "curriculum", name: "Kurikulum & YouTube (25 Lesson)", icon: Video, desc: "Kelola 8 modul & 25 video lesson LMS" },
                { id: "kamus", name: "Kamus Motion", icon: BookA, desc: "Glosarium istilah animasi, spring physics & syntax prompt" },
                { id: "admin-members", name: "Member & Kantor Virtual", icon: Users, desc: "Direktori murid & 2D pixel virtual office" },
                { id: "discounts", name: "Kupon Diskon SumoPod", icon: Tag, desc: "Atur kode kupon QRIS & persentase potongan" },
                { id: "admin-licenses", name: "Lisensi & Device HWID", icon: Folder, desc: "Pantau aktivasi HWID desktop Mac & Windows" },
                { id: "googleai", name: "Google AI Toolkit (Gemini 1.5 Pro)", icon: Sparkles, desc: "Generator script video & formula prompt" },
                { id: "telemetry", name: "Upstash Redis Telemetri", icon: Database, desc: "Status kluster database & sinkronisasi data" },
                { id: "admin-system", name: "Sistem & Queue", icon: Server, desc: "Monitoring resource VPS, worker Remotion & antrean render" },
                { id: "pricing", name: "Paket & Diskon Landing Page", icon: DollarSign, desc: "Atur harga normal, promo, diskon, dan checkout SumoPod" },
                { id: "pengaturan", name: "Pengaturan & Theme Studio", icon: Settings, desc: "Konfigurasi sistem & palet warna" },
              ]
                .filter((item) => !cmdKQuery || item.name.toLowerCase().includes(cmdKQuery.toLowerCase()) || item.desc.toLowerCase().includes(cmdKQuery.toLowerCase()))
                .map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setActiveTab(item.id);
                        setShowCmdK(false);
                        setCmdKQuery("");
                      }}
                      style={{
                        width: "100%",
                        display: "flex",
                        alignItems: "center",
                        gap: "12px",
                        padding: "10px 12px",
                        borderRadius: "10px",
                        border: "1.5px solid transparent",
                        background: activeTab === item.id ? "#C3F53C" : "transparent",
                        textAlign: "left",
                        cursor: "pointer",
                        transition: "all 0.1s ease",
                      }}
                    >
                      <span
                        style={{
                          width: "32px",
                          height: "32px",
                          borderRadius: "8px",
                          background: "#FFFFFF",
                          border: "1.5px solid #1C2430",
                          display: "grid",
                          placeItems: "center",
                          flexShrink: 0,
                        }}
                      >
                        <Icon style={{ width: "16px", height: "16px", color: "#1C2430" }} />
                      </span>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: "13.5px", fontWeight: 800, color: "#1C2430" }}>{item.name}</div>
                        <div style={{ fontSize: "11.5px", color: "#6B7280", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{item.desc}</div>
                      </div>
                      <ChevronRight style={{ width: "14px", height: "14px", color: "#9CA3AF" }} />
                    </button>
                  );
                })}

              {/* SECTION: LESSON SEARCH (IF QUERY TYPED) */}
              {cmdKQuery && (
                <>
                  <div style={{ fontSize: "11px", fontWeight: 800, color: "#6B7280", textTransform: "uppercase", padding: "10px 10px 6px", letterSpacing: "0.05em" }}>
                    Hasil Lesson Kurikulum
                  </div>
                  {curriculum.flatMap((m) => m.lessons.map((l) => ({ ...l, moduleTitle: m.title })))
                    .filter((l) => l.title.toLowerCase().includes(cmdKQuery.toLowerCase()) || (l.summary && l.summary.some((s) => s.toLowerCase().includes(cmdKQuery.toLowerCase()))))
                    .slice(0, 5)
                    .map((l) => (
                      <button
                        key={l.id}
                        type="button"
                        onClick={() => {
                          setActiveTab("curriculum");
                          setSelectedLessonForEdit(l);
                          setShowCmdK(false);
                          setCmdKQuery("");
                        }}
                        style={{
                          width: "100%",
                          display: "flex",
                          alignItems: "center",
                          gap: "10px",
                          padding: "8px 12px",
                          borderRadius: "10px",
                          border: "1.5px solid transparent",
                          background: "transparent",
                          textAlign: "left",
                          cursor: "pointer",
                        }}
                      >
                        <Video style={{ width: "16px", height: "16px", color: "#0284C7", flexShrink: 0 }} />
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontSize: "13px", fontWeight: 800, color: "#1C2430" }}>{l.title}</div>
                          <div style={{ fontSize: "11px", color: "#6B7280" }}>{l.moduleTitle} · {l.duration}</div>
                        </div>
                      </button>
                    ))}
                </>
              )}
            </div>

            {/* MODAL FOOTER */}
            <div style={{ padding: "10px 16px", background: "#F3F4F6", borderTop: "1.5px solid #1C2430", display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "11px", color: "#6B7280" }}>
              <span>Navigasi Cepat Superadmin</span>
              <span style={{ fontFamily: "var(--f-mono, monospace)" }}>Tekan [ESC] untuk tutup</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Subcomponent: Row for each lesson to edit and save YouTube URL
function LessonRow({
  lesson,
  onSaveVideo,
  onPreviewVideo,
  saving,
}: {
  lesson: LessonItem;
  onSaveVideo: (url: string) => void;
  onPreviewVideo: (id: string) => void;
  saving: boolean;
}) {
  const [inputUrl, setInputUrl] = useState(lesson.youtubeId || "");
  const [isDirty, setIsDirty] = useState(false);

  const hasVideo = Boolean(lesson.youtubeId && lesson.youtubeId.trim().length > 0);

  return (
    <div
      style={{
        background: "#FFFFFF",
        borderRadius: "14px",
        border: "2px solid #1C2430",
        padding: "14px 18px",
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
        gap: "14px",
        alignItems: "center",
      }}
    >
      {/* LESSON INFO */}
      <div>
        <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "4px" }}>
          <span style={{ fontWeight: 800, fontSize: "12px", background: "#F1F5F9", border: "1px solid #1C2430", padding: "2px 6px", borderRadius: "4px" }}>
            {lesson.code}
          </span>
          <span style={{ fontSize: "12px", color: "#6B7280", fontWeight: 600 }}>
            {lesson.duration} · {lesson.type}
          </span>
          {hasVideo ? (
            <span style={{ background: "#DCFCE7", color: "#166534", border: "1px solid #22C55E", padding: "2px 6px", borderRadius: "4px", fontSize: "11px", fontWeight: 800 }}>
              Video ID: {lesson.youtubeId}
            </span>
          ) : (
            <span style={{ background: "#FEE2E2", color: "#991B1B", border: "1px solid #EF4444", padding: "2px 6px", borderRadius: "4px", fontSize: "11px", fontWeight: 800 }}>
              KOSONG (Belum Ada Video)
            </span>
          )}
        </div>
        <div style={{ fontWeight: 800, fontSize: "14.5px", color: "#1C2430" }}>
          {lesson.title}
        </div>
      </div>

      {/* INPUT FIELD & ACTIONS */}
      <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
        <input
          type="text"
          value={inputUrl}
          onChange={(e) => {
            setInputUrl(e.target.value);
            setIsDirty(true);
          }}
          placeholder="Paste URL / ID YouTube..."
          style={{
            flex: 1,
            height: "38px",
            padding: "0 10px",
            borderRadius: "8px",
            border: "1.5px solid #1C2430",
            fontSize: "13px",
            fontFamily: "monospace",
            outline: "none",
          }}
        />

        <button
          type="button"
          disabled={saving}
          onClick={() => {
            onSaveVideo(inputUrl);
            setIsDirty(false);
          }}
          style={{
            height: "38px",
            padding: "0 12px",
            borderRadius: "8px",
            background: isDirty ? "#C3F53C" : "#1C2430",
            color: isDirty ? "#1C2430" : "#FFFFFF",
            border: "1.5px solid #1C2430",
            fontWeight: 800,
            fontSize: "12px",
            cursor: "pointer",
            display: "inline-flex",
            alignItems: "center",
            gap: "5px",
            whiteSpace: "nowrap",
          }}
        >
          <Save style={{ width: "13px", height: "13px" }} />
          <span>Simpan</span>
        </button>

        {hasVideo && (
          <button
            type="button"
            onClick={() => onPreviewVideo(lesson.youtubeId)}
            style={{
              height: "38px",
              padding: "0 10px",
              borderRadius: "8px",
              background: "#5CE1E6",
              color: "#1C2430",
              border: "1.5px solid #1C2430",
              fontWeight: 800,
              fontSize: "12px",
              cursor: "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: "4px",
            }}
            title="Preview Video Player"
          >
            <Eye style={{ width: "14px", height: "14px" }} />
            <span>Uji</span>
          </button>
        )}
      </div>
    </div>
  );
}
