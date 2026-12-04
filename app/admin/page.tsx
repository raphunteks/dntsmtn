"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Save,
  Plus,
  Trash2,
  Video,
  Palette,
  DollarSign,
  Settings,
  ExternalLink,
  LogOut,
  Layers,
  Search,
  ShieldCheck,
  ChevronRight,
  CheckCircle2,
  Play,
  X,
  History,
  Database,
  Eye,
  AlertTriangle,
  Home,
  Users,
  Tag,
  Terminal,
  BookA,
  RefreshCw,
  Smartphone,
  Edit3,
  Award,
  BarChart3,
  Bell,
  Flame,
  Mail,
  Send,
} from "lucide-react";
import { CmsData } from "@/lib/db/schema";
import { defaultCmsData } from "@/lib/db/default-data";
import { AppSidebar } from "@/components/dashboard/AppSidebar";
import { VirtualPixelOffice } from "@/components/dashboard/VirtualPixelOffice";
import type { ModuleItem, LessonItem } from "@/data/lms-data";
import type { UserAccount, OnlineLearner, MemberDevice } from "@/lib/storage";
import {
  AdminStylesPanel,
  AdminPromptsPanel,
  AdminKamusVfxPanel,
  AdminUpdatesPanel,
} from "@/components/admin/LmsContentPanels";
import {
  AdminTransactionsCouponsPanel,
  AdminLandingCmsPanel,
  AdminSystemPanel,
  type AdminIntegrationsHealth,
  type AdminAuditLogEntry,
} from "@/components/admin/TransactionsAndCmsPanels";
import { AdminCommunityPanel } from "@/components/admin/AdminCommunityPanel";
import {
  OfficialCertificateCard,
  type OfficialCertificateData,
} from "@/components/certificate/OfficialCertificateCard";

interface AdminCertificateRecord extends OfficialCertificateData {
  email: string;
}

interface AdminMemberRow extends UserAccount {
  activeDevicesCount?: number;
  devices?: MemberDevice[];
  progressPercent?: number;
  completedLessonsCount?: number;
  totalLessonsCount?: number;
  streakDays?: number;
}

interface DailyRevenuePoint {
  date: string;
  label: string;
  orders: number;
  netRevenue: number;
}

interface ModerationCounts {
  pendingShowcases: number;
  unansweredQa: number;
  validCertificates: number;
}

const DEFAULT_MODERATION_COUNTS: ModerationCounts = {
  pendingShowcases: 0,
  unansweredQa: 0,
  validCertificates: 0,
};

interface PaymentStatsSummary {
  totalOrders: number;
  completedOrders: number;
  pendingOrders: number;
  netRevenue: number;
  grossRevenue: number;
}

const DEFAULT_PAYMENT_STATS: PaymentStatsSummary = {
  totalOrders: 0,
  completedOrders: 0,
  pendingOrders: 0,
  netRevenue: 0,
  grossRevenue: 0,
};

const TAB_LABELS: Record<string, string> = {
  beranda: "Control Center",
  overview: "Control Center",
  curriculum: "Kurikulum & Video",
  "admin-curriculum": "Kurikulum & Video",
  styles: "88 Styles Lab",
  prompts: "Prompts Vault",
  "kamus-vfx": "Kamus & VFX",
  updates: "Changelog & Update",
  "admin-members": "Member & Kantor Virtual",
  community: "Komunitas & Sertifikat",
  transactions: "Transaksi & Kupon",
  "landing-cms": "Landing CMS (Harga & FAQ)",
  system: "Sistem & Integrasi",
};

function readIntegrationBool(
  integrations: AdminIntegrationsHealth | null,
  keys: string[]
): boolean {
  if (!integrations) return false;
  const record = integrations as unknown as Record<string, unknown>;
  return keys.some((key) => Boolean(record[key]));
}

function readIntegrationStr(
  integrations: AdminIntegrationsHealth | null,
  keys: string[]
): string | null {
  if (!integrations) return null;
  const record = integrations as unknown as Record<string, unknown>;
  for (const key of keys) {
    if (typeof record[key] === "string" && (record[key] as string).trim().length > 0) {
      return record[key] as string;
    }
  }
  return null;
}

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

  // Active Admin Tab (11-Tab Blueprint)
  const [activeTab, setActiveTab] = useState<string>("beranda");

  // Members, Online Learners, Payments & Integrations Health (Upstash Redis / Live APIs)
  const [members, setMembers] = useState<AdminMemberRow[]>([]);
  const [learners, setLearners] = useState<OnlineLearner[]>([]);
  const [paymentStats, setPaymentStats] = useState<PaymentStatsSummary>(DEFAULT_PAYMENT_STATS);
  const [integrations, setIntegrations] = useState<AdminIntegrationsHealth | null>(null);
  const [dailyRevenue7d, setDailyRevenue7d] = useState<DailyRevenuePoint[]>([]);
  const [moderationCounts, setModerationCounts] = useState<ModerationCounts>(DEFAULT_MODERATION_COUNTS);
  const [auditLogs, setAuditLogs] = useState<AdminAuditLogEntry[]>([]);
  const [avgMemberProgress, setAvgMemberProgress] = useState<number>(0);

  // Broadcast Email Modal State
  const [showBroadcastModal, setShowBroadcastModal] = useState(false);
  const [sendingBroadcast, setSendingBroadcast] = useState(false);
  const [broadcastError, setBroadcastError] = useState<string | null>(null);
  const [broadcastForm, setBroadcastForm] = useState<{
    subject: string;
    body: string;
    audience: "active" | "all";
  }>({
    subject: "",
    body: "",
    audience: "active",
  });

  // Member Edit / Reset Sandi / Device Management Modal State
  const [editingMember, setEditingMember] = useState<AdminMemberRow | null>(null);
  const [editMemberProfile, setEditMemberProfile] = useState({ name: "", phone: "" });
  const [savingMemberProfile, setSavingMemberProfile] = useState(false);
  const [memberNewPassword, setMemberNewPassword] = useState("");
  const [memberPasswordError, setMemberPasswordError] = useState<string | null>(null);
  const [savingMemberPassword, setSavingMemberPassword] = useState(false);
  const [resettingDeviceKey, setResettingDeviceKey] = useState<string | null>(null);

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

  // Member Certificate Preview Modal State
  const [certPreviewMember, setCertPreviewMember] = useState<AdminMemberRow | null>(null);
  const [adminCertificates, setAdminCertificates] = useState<AdminCertificateRecord[]>([]);
  const [loadingCertPreview, setLoadingCertPreview] = useState(false);
  const [issuingMemberCert, setIssuingMemberCert] = useState(false);
  const [certPreviewError, setCertPreviewError] = useState<string | null>(null);

  // Dynamic Curriculum from Redis / Storage
  const [curriculum, setCurriculum] = useState<ModuleItem[]>([]);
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
        setCertPreviewMember(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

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

  // Refresh Members & Online Learners
  const refreshMembers = useCallback(async () => {
    const memRes = await fetch("/api/admin/members", { cache: "no-store" });
    const memJson = await memRes.json().catch(() => null);
    if (memJson?.ok && memJson.data) {
      const nextUsers: AdminMemberRow[] = memJson.data.users || [];
      setMembers(nextUsers);
      setLearners(memJson.data.learners || []);
      const avgFromStats = memJson.data.stats?.averageProgressPercent;
      if (typeof avgFromStats === "number" && Number.isFinite(avgFromStats)) {
        setAvgMemberProgress(Math.round(avgFromStats));
      } else {
        const studentRows = nextUsers.filter((u) => u.role !== "superadmin");
        const avgFallback =
          studentRows.length > 0
            ? Math.round(
                studentRows.reduce((sum, u) => sum + Number(u.progressPercent || 0), 0) /
                  studentRows.length
              )
            : 0;
        setAvgMemberProgress(avgFallback);
      }
      setEditingMember((prev) => {
        if (!prev) return null;
        return nextUsers.find((u) => u.email.toLowerCase() === prev.email.toLowerCase()) || null;
      });
    }
  }, []);

  // Fetch Real Payments KPI, Analytics, Moderation Counts, Audit Logs & Integration Health
  const fetchAdminPaymentsAndHealth = useCallback(async () => {
    try {
      const payRes = await fetch("/api/admin/payments", { cache: "no-store" });
      const payJson = await payRes.json().catch(() => null);
      if (!payRes.ok || !payJson?.ok) return;

      const statsObj = payJson.data?.stats ?? payJson.stats ?? null;
      if (statsObj) {
        setPaymentStats({
          totalOrders: Number(statsObj.totalOrders || 0),
          completedOrders: Number(statsObj.completedOrders || 0),
          pendingOrders: Number(statsObj.pendingOrders || 0),
          netRevenue: Number(statsObj.netRevenue || 0),
          grossRevenue: Number(statsObj.grossRevenue || 0),
        });
      }

      const intObj = payJson.data?.integrations ?? payJson.integrations ?? null;
      if (intObj) {
        setIntegrations(intObj as AdminIntegrationsHealth);
      }

      if (Array.isArray(payJson.data?.dailyRevenue7d)) {
        setDailyRevenue7d(payJson.data.dailyRevenue7d as DailyRevenuePoint[]);
      }

      const modObj = payJson.data?.moderationCounts;
      if (modObj && typeof modObj === "object") {
        setModerationCounts({
          pendingShowcases: Number(modObj.pendingShowcases || 0),
          unansweredQa: Number(modObj.unansweredQa || 0),
          validCertificates: Number(modObj.validCertificates || 0),
        });
      }

      if (Array.isArray(payJson.data?.auditLogs)) {
        setAuditLogs(payJson.data.auditLogs as AdminAuditLogEntry[]);
      }
    } catch (err) {
      console.error("Gagal memuat status pembayaran & integrasi:", err);
    }
  }, []);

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

        // Load CMS, Curriculum, Members, and Payments/Integrations in parallel
        const [cmsRes, curRes, memRes, payRes] = await Promise.all([
          fetch("/api/cms", { cache: "no-store" }),
          fetch("/api/lms/curriculum", { cache: "no-store" }),
          fetch("/api/admin/members", { cache: "no-store" }),
          fetch("/api/admin/payments", { cache: "no-store" }),
        ]);

        const [cmsJson, curJson, memJson, payJson] = await Promise.all([
          cmsRes.json().catch(() => null),
          curRes.json().catch(() => null),
          memRes.json().catch(() => null),
          payRes.json().catch(() => null),
        ]);

        if (!active) return;

        if (cmsJson?.ok && cmsJson.data) {
          setData(cmsJson.data);
        }
        if (curJson?.ok && curJson.data) {
          setCurriculum(curJson.data);
        }
        if (memJson?.ok && memJson.data) {
          const loadedUsers: AdminMemberRow[] = memJson.data.users || [];
          setMembers(loadedUsers);
          setLearners(memJson.data.learners || []);
          const avgFromStats = memJson.data.stats?.averageProgressPercent;
          if (typeof avgFromStats === "number" && Number.isFinite(avgFromStats)) {
            setAvgMemberProgress(Math.round(avgFromStats));
          } else {
            const studentRows = loadedUsers.filter((u) => u.role !== "superadmin");
            setAvgMemberProgress(
              studentRows.length > 0
                ? Math.round(
                    studentRows.reduce((sum, u) => sum + Number(u.progressPercent || 0), 0) /
                      studentRows.length
                  )
                : 0
            );
          }
        }
        if (payJson?.ok) {
          const statsObj = payJson.data?.stats ?? payJson.stats ?? null;
          if (statsObj) {
            setPaymentStats({
              totalOrders: Number(statsObj.totalOrders || 0),
              completedOrders: Number(statsObj.completedOrders || 0),
              pendingOrders: Number(statsObj.pendingOrders || 0),
              netRevenue: Number(statsObj.netRevenue || 0),
              grossRevenue: Number(statsObj.grossRevenue || 0),
            });
          }
          const intObj = payJson.data?.integrations ?? payJson.integrations ?? null;
          if (intObj) {
            setIntegrations(intObj as AdminIntegrationsHealth);
          }
          if (Array.isArray(payJson.data?.dailyRevenue7d)) {
            setDailyRevenue7d(payJson.data.dailyRevenue7d as DailyRevenuePoint[]);
          }
          const modObj = payJson.data?.moderationCounts;
          if (modObj && typeof modObj === "object") {
            setModerationCounts({
              pendingShowcases: Number(modObj.pendingShowcases || 0),
              unansweredQa: Number(modObj.unansweredQa || 0),
              validCertificates: Number(modObj.validCertificates || 0),
            });
          }
          if (Array.isArray(payJson.data?.auditLogs)) {
            setAuditLogs(payJson.data.auditLogs as AdminAuditLogEntry[]);
          }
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
      } else {
        setMessage({ type: "error", text: json.message || "Gagal mengubah status lisensi member." });
      }
    } catch {
      setMessage({ type: "error", text: "Gagal mengubah status lisensi member." });
    }
  };

  // Reset Bound Device Slot (Real HWID Reset)
  const handleResetDevice = async (email: string, deviceId: string, deviceLabel?: string) => {
    const key = `${email}:${deviceId}`;
    setResettingDeviceKey(key);
    try {
      const res = await fetch("/api/admin/members", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "reset_device", email, deviceId }),
      });
      const json = await res.json().catch(() => ({ ok: false, message: "Respon server tidak valid." }));
      if (res.ok && json.ok) {
        await refreshMembers();
        setMessage({
          type: "success",
          text: json.message || `Slot perangkat ${deviceLabel || deviceId} berhasil direset.`,
        });
      } else {
        setMessage({ type: "error", text: json.message || "Gagal mereset slot perangkat member." });
      }
    } catch {
      setMessage({ type: "error", text: "Terjadi kesalahan jaringan saat mereset slot perangkat." });
    } finally {
      setResettingDeviceKey(null);
    }
  };

  // Delete Member Handler
  const handleDeleteMember = async (email: string, name: string) => {
    if (!confirm(`Hapus permanen akun member "${name}" (${email})?`)) return;
    try {
      const res = await fetch("/api/admin/members", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "delete_member", email }),
      });
      const json = await res.json().catch(() => ({ ok: false, message: "Respon server tidak valid." }));
      if (res.ok && json.ok) {
        setMembers((prev) => prev.filter((m) => m.email.toLowerCase() !== email.toLowerCase()));
        if (editingMember && editingMember.email.toLowerCase() === email.toLowerCase()) {
          setEditingMember(null);
        }
        setMessage({ type: "success", text: json.message || `Akun member ${email} berhasil dihapus.` });
      } else {
        setMessage({ type: "error", text: json.message || "Gagal menghapus akun member." });
      }
    } catch {
      setMessage({ type: "error", text: "Terjadi kesalahan jaringan saat menghapus member." });
    }
  };

  // Update Member Profile (Name / Phone)
  const handleUpdateMemberProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMember || !editMemberProfile.name.trim()) return;
    setSavingMemberProfile(true);
    try {
      const res = await fetch("/api/admin/members", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_profile",
          email: editingMember.email,
          name: editMemberProfile.name.trim(),
          phone: editMemberProfile.phone.trim(),
        }),
      });
      const json = await res.json().catch(() => ({ ok: false, message: "Respon server tidak valid." }));
      if (res.ok && json.ok) {
        await refreshMembers();
        setMessage({ type: "success", text: json.message || "Profil member berhasil diperbarui." });
      } else {
        setMessage({ type: "error", text: json.message || "Gagal memperbarui profil member." });
      }
    } catch {
      setMessage({ type: "error", text: "Terjadi kesalahan jaringan saat memperbarui profil." });
    } finally {
      setSavingMemberProfile(false);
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
        await refreshMembers();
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

  // Broadcast Email to Members Handler
  const handleSendBroadcastEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setBroadcastError(null);

    if (!broadcastForm.subject.trim() || !broadcastForm.body.trim()) {
      setBroadcastError("Subjek dan pesan pengumuman wajib diisi.");
      return;
    }

    setSendingBroadcast(true);
    try {
      const res = await fetch("/api/admin/members", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "broadcast_email",
          subject: broadcastForm.subject.trim(),
          body: broadcastForm.body.trim(),
          audience: broadcastForm.audience,
        }),
      });
      const json = await res.json().catch(() => ({ ok: false, message: "Respon server tidak valid." }));
      if (res.ok && json.ok) {
        const sentCount =
          typeof json.sentCount === "number"
            ? json.sentCount
            : typeof json.data?.sentCount === "number"
            ? json.data.sentCount
            : typeof json.sent === "number"
            ? json.sent
            : null;
        setMessage({
          type: "success",
          text:
            json.message ||
            (sentCount !== null
              ? `Broadcast email berhasil dikirim ke ${sentCount} member.`
              : "Broadcast email berhasil dikirim."),
        });
        setBroadcastForm({ subject: "", body: "", audience: "active" });
        setShowBroadcastModal(false);
        void fetchAdminPaymentsAndHealth();
      } else {
        const errMsg = json.message || "Gagal mengirim broadcast email.";
        setBroadcastError(errMsg);
        setMessage({ type: "error", text: errMsg });
      }
    } catch {
      const errMsg = "Terjadi kesalahan jaringan saat mengirim broadcast email.";
      setBroadcastError(errMsg);
      setMessage({ type: "error", text: errMsg });
    } finally {
      setSendingBroadcast(false);
    }
  };

  // Open Member Certificate Preview & sync issued registry
  const handleOpenMemberCertPreview = async (member: AdminMemberRow) => {
    setCertPreviewMember(member);
    setCertPreviewError(null);
    setLoadingCertPreview(true);
    try {
      const res = await fetch("/api/admin/certificates", { cache: "no-store" });
      const json = (await res.json().catch(() => null)) as {
        ok?: boolean;
        data?: AdminCertificateRecord[];
        message?: string;
      } | null;
      if (res.ok && json?.ok && Array.isArray(json.data)) {
        setAdminCertificates(json.data);
      } else if (json?.message) {
        setCertPreviewError(json.message);
      }
    } catch {
      setCertPreviewError("Gagal memeriksa status sertifikat dari registry.");
    } finally {
      setLoadingCertPreview(false);
    }
  };

  // Manual Certificate Issue from Member Preview Modal
  const handleIssueMemberCertManual = async (member: AdminMemberRow) => {
    setIssuingMemberCert(true);
    setCertPreviewError(null);
    try {
      const res = await fetch("/api/admin/certificates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "issue_manual",
          email: member.email.trim().toLowerCase(),
        }),
      });
      const json = (await res.json().catch(() => null)) as {
        ok?: boolean;
        data?: AdminCertificateRecord;
        message?: string;
      } | null;
      if (!res.ok || !json?.ok || !json.data) {
        throw new Error(json?.message || "Gagal menerbitkan sertifikat manual.");
      }
      const issued = json.data;
      setAdminCertificates((prev) => [
        issued,
        ...prev.filter(
          (c) =>
            c.code !== issued.code &&
            c.email.toLowerCase() !== issued.email.toLowerCase()
        ),
      ]);
      setMessage({
        type: "success",
        text: json.message || `Sertifikat ${issued.code} berhasil diterbitkan untuk ${member.email}.`,
      });
      void fetchAdminPaymentsAndHealth();
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : "Gagal menerbitkan sertifikat manual.";
      setCertPreviewError(errMsg);
      setMessage({ type: "error", text: errMsg });
    } finally {
      setIssuingMemberCert(false);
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

  const isRedisLive = Boolean(integrations?.redisConfigured);
  const isSumopodWebhookLive = readIntegrationBool(integrations, [
    "sumopodWebhookSecured",
    "sumopodWebhookConfigured",
    "sumopodConfigured",
  ]);
  const isTurnstileLive = readIntegrationBool(integrations, [
    "turnstileConfigured",
    "cloudflareTurnstileConfigured",
  ]);
  const isSmtpLive = readIntegrationBool(integrations, [
    "smtpConfigured",
    "mailerConfigured",
  ]);
  const redisEndpointLabel = readIntegrationStr(integrations, ["redisEndpoint"]);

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
      {/* COLLAPSIBLE SUPERADMIN SIDEBAR (11-TAB BLUEPRINT) */}
      <AppSidebar
        role="superadmin"
        activeTab={activeTab}
        onSelectTab={(tab) => setActiveTab(tab)}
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
                justifyContent: "space-between",
                gap: "10px",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                {message.type === "success" ? (
                  <CheckCircle2 style={{ width: "18px", height: "18px", flexShrink: 0 }} />
                ) : (
                  <AlertTriangle style={{ width: "18px", height: "18px", flexShrink: 0 }} />
                )}
                <span>{message.text}</span>
              </div>
              <button
                type="button"
                onClick={() => setMessage(null)}
                style={{ background: "none", border: "none", color: "inherit", cursor: "pointer", padding: "2px" }}
                aria-label="Tutup notifikasi"
              >
                <X style={{ width: "15px", height: "15px" }} />
              </button>
            </div>
          </div>
        )}

        {/* MAIN CONTENT */}
        <main style={{ maxWidth: "1440px", margin: "0 auto", padding: "28px 20px 80px" }}>
          {/* SUPERADMIN TOPBAR WITH CMD+K QUICK SEARCH */}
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
                  {TAB_LABELS[activeTab] || activeTab}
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
                <span style={{ color: "#374151" }}>Cari menu atau lesson...</span>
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

              {loading && (
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                    fontSize: "12px",
                    fontWeight: 700,
                    color: "#926315",
                  }}
                >
                  <RefreshCw style={{ width: "13px", height: "13px" }} className="animate-spin" />
                  Sinkronisasi...
                </span>
              )}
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
          {/* TAB 1: BERANDA (CONTROL CENTER)                           */}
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
                    SUPERADMIN CONTROL CENTER
                  </div>
                  <h1 style={{ fontSize: "28px", fontWeight: 800, letterSpacing: "-0.03em", color: "#1C2430" }}>
                    DentsWeb Studio · Control Center
                  </h1>
                  <p style={{ fontSize: "14px", color: "#555F6D", marginTop: "4px", maxWidth: "680px" }}>
                    Pusat kendali terpadu DentsWeb Motion LMS. Kelola kurikulum YouTube, pustaka Styles/Prompts/Kamus/VFX, member &amp; HWID device, transaksi QRIS SumoPod, kupon, hingga landing CMS secara real-time.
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

              {/* ANTREAN MODERASI BANNER */}
              {(moderationCounts.pendingShowcases > 0 || moderationCounts.unansweredQa > 0) && (
                <div
                  style={{
                    background: "#FEF3C7",
                    borderRadius: "20px",
                    border: "2.5px solid #1C2430",
                    boxShadow: "4px 4px 0px #1C2430",
                    padding: "16px 22px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    flexWrap: "wrap",
                    gap: "14px",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
                    <div
                      style={{
                        width: "40px",
                        height: "40px",
                        borderRadius: "12px",
                        background: "#FFE500",
                        border: "2px solid #1C2430",
                        display: "grid",
                        placeItems: "center",
                        flexShrink: 0,
                      }}
                    >
                      <Bell style={{ width: "20px", height: "20px", color: "#1C2430" }} />
                    </div>
                    <div>
                      <div style={{ fontSize: "14.5px", fontWeight: 800, color: "#1C2430" }}>
                        Antrean Moderasi Komunitas Menunggu Tinjauan
                      </div>
                      <div style={{ fontSize: "13px", color: "#78350F", fontWeight: 600, marginTop: "2px" }}>
                        {moderationCounts.pendingShowcases} karya showcase pending · {moderationCounts.unansweredQa} pertanyaan Q&amp;A lesson belum dijawab
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setActiveTab("community")}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "7px",
                      background: "#1C2430",
                      color: "#C3F53C",
                      border: "2px solid #1C2430",
                      boxShadow: "3px 3px 0px #C3F53C",
                      padding: "9px 16px",
                      borderRadius: "12px",
                      fontWeight: 800,
                      fontSize: "13px",
                      cursor: "pointer",
                    }}
                  >
                    <Award style={{ width: "15px", height: "15px" }} />
                    <span>Buka Komunitas &amp; Sertifikat</span>
                    <ChevronRight style={{ width: "15px", height: "15px" }} />
                  </button>
                </div>
              )}

              {/* 4 REAL LIVE KPI CARDS */}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "16px" }}>
                {[
                  {
                    label: "Total Member LMS",
                    value: `${members.length} Member`,
                    sub: `${activeLicensesCount} aktif · ${learners.length} online`,
                    badge: "RBAC LIVE",
                    badgeColor: "#DCFCE7",
                    icon: Users,
                    tab: "admin-members",
                  },
                  {
                    label: "Transaksi QRIS Lunas",
                    value: `${paymentStats.completedOrders} Order`,
                    sub: `Omzet Bersih Rp ${paymentStats.netRevenue.toLocaleString("id-ID", { maximumFractionDigits: 0 })}`,
                    badge: paymentStats.pendingOrders > 0 ? `${paymentStats.pendingOrders} PENDING` : "SUMOPOD",
                    badgeColor: "#FEF3C7",
                    icon: DollarSign,
                    tab: "transactions",
                  },
                  {
                    label: "Kurikulum & Konten",
                    value: `${totalCurriculumLessons} Lessons`,
                    sub: `${curriculum.length} modul siap tayang di Member`,
                    badge: "LMS SYNC",
                    badgeColor: "#C3F53C",
                    icon: Layers,
                    tab: "curriculum",
                  },
                  {
                    label: "Status Integrasi",
                    value: isRedisLive ? "Redis Online" : "Local Fallback",
                    sub: "SumoPod · Turnstile · SMTP",
                    badge: isRedisLive ? "CLOUD" : "FALLBACK",
                    badgeColor: isRedisLive ? "#DCFCE7" : "#E0E7FF",
                    icon: Database,
                    tab: "system",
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

              {/* TREN TRANSAKSI & OMZET 7 HARI + RATA-RATA PROGRES MEMBER */}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: "16px" }}>
                {/* 7-BAR DAILY REVENUE CHART */}
                <div
                  style={{
                    background: "#FFFFFF",
                    borderRadius: "20px",
                    border: "2.5px solid #1C2430",
                    boxShadow: "4px 4px 0px #1C2430",
                    padding: "20px 22px",
                    display: "grid",
                    gap: "16px",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "10px", flexWrap: "wrap" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                      <BarChart3 style={{ width: "18px", height: "18px", color: "#1668E8" }} />
                      <div>
                        <div style={{ fontWeight: 800, fontSize: "15px", color: "#1C2430" }}>
                          Tren Transaksi &amp; Omzet 7 Hari
                        </div>
                        <div style={{ fontSize: "12px", color: "#555F6D" }}>
                          Omzet bersih harian dari order QRIS SumoPod lunas
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveTab("transactions")}
                      style={{
                        background: "#FAF8F5",
                        color: "#1C2430",
                        border: "1.5px solid #1C2430",
                        padding: "4px 10px",
                        borderRadius: "8px",
                        fontSize: "11px",
                        fontWeight: 800,
                        cursor: "pointer",
                      }}
                    >
                      Lihat Transaksi
                    </button>
                  </div>

                  {(() => {
                    const points: DailyRevenuePoint[] =
                      dailyRevenue7d.length > 0
                        ? dailyRevenue7d.slice(-7)
                        : Array.from({ length: 7 }, (_, i) => {
                            const d = new Date();
                            d.setDate(d.getDate() - (6 - i));
                            return {
                              date: d.toISOString().slice(0, 10),
                              label: d.toLocaleDateString("id-ID", { weekday: "short" }),
                              orders: 0,
                              netRevenue: 0,
                            };
                          });
                    const maxRev = Math.max(...points.map((pt) => pt.netRevenue), 1);
                    return (
                      <div
                        style={{
                          display: "grid",
                          gridTemplateColumns: `repeat(${points.length}, minmax(0, 1fr))`,
                          gap: "10px",
                          alignItems: "end",
                          height: "150px",
                          paddingTop: "12px",
                          paddingBottom: "4px",
                          borderBottom: "2px solid #1C2430",
                        }}
                      >
                        {points.map((pt) => {
                          const heightPct = pt.netRevenue > 0 ? Math.max(14, Math.round((pt.netRevenue / maxRev) * 100)) : 8;
                          return (
                            <div
                              key={pt.date}
                              title={`${pt.label} (${pt.date}): ${pt.orders} order · Rp ${pt.netRevenue.toLocaleString("id-ID")}`}
                              style={{
                                display: "flex",
                                flexDirection: "column",
                                alignItems: "center",
                                justifyContent: "flex-end",
                                height: "100%",
                                gap: "6px",
                              }}
                            >
                              <span style={{ fontSize: "10.5px", fontWeight: 800, color: "#1C2430", whiteSpace: "nowrap" }}>
                                {pt.orders > 0 ? `${pt.orders}x` : "0"}
                              </span>
                              <div
                                style={{
                                  width: "100%",
                                  maxWidth: "42px",
                                  height: `${heightPct}%`,
                                  background: pt.netRevenue > 0 ? "#C3F53C" : "#EBE6DC",
                                  border: "2px solid #1C2430",
                                  borderRadius: "8px 8px 3px 3px",
                                  boxShadow: pt.netRevenue > 0 ? "2px 2px 0px #1C2430" : "none",
                                  transition: "height 0.25s ease",
                                }}
                              />
                              <span style={{ fontSize: "11px", fontWeight: 700, color: "#555F6D" }}>
                                {pt.label}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    );
                  })()}

                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "12px", color: "#555F6D", flexWrap: "wrap", gap: "8px" }}>
                    <span>
                      Total 7 hari:{" "}
                      <strong style={{ color: "#1C2430" }}>
                        Rp{" "}
                        {dailyRevenue7d
                          .reduce((acc, pt) => acc + Number(pt.netRevenue || 0), 0)
                          .toLocaleString("id-ID", { maximumFractionDigits: 0 })}
                      </strong>
                    </span>
                    <span>
                      Order 7 hari:{" "}
                      <strong style={{ color: "#1C2430" }}>
                        {dailyRevenue7d.reduce((acc, pt) => acc + Number(pt.orders || 0), 0)} order
                      </strong>
                    </span>
                  </div>
                </div>

                {/* RATA-RATA PROGRES MEMBER & SERTIFIKAT TERBIT */}
                <div
                  style={{
                    background: "#FFFFFF",
                    borderRadius: "20px",
                    border: "2.5px solid #1C2430",
                    boxShadow: "4px 4px 0px #1C2430",
                    padding: "20px 22px",
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                    gap: "16px",
                  }}
                >
                  <div>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px", marginBottom: "10px" }}>
                      <span style={{ fontWeight: 800, fontSize: "15px", color: "#1C2430" }}>
                        Progres Belajar &amp; Kelulusan Member
                      </span>
                      <span
                        style={{
                          background: "#C3F53C",
                          color: "#1C2430",
                          border: "1.5px solid #1C2430",
                          borderRadius: "8px",
                          padding: "2px 8px",
                          fontSize: "11px",
                          fontWeight: 800,
                        }}
                      >
                        LMS METRICS
                      </span>
                    </div>

                    <div
                      style={{
                        background: "#FAF8F5",
                        border: "2px solid #1C2430",
                        borderRadius: "14px",
                        padding: "14px 16px",
                        display: "grid",
                        gap: "8px",
                      }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: "8px" }}>
                        <span style={{ fontSize: "12.5px", fontWeight: 800, color: "#555F6D" }}>
                          Rata-rata Kelulusan Member
                        </span>
                        <span style={{ fontSize: "22px", fontWeight: 900, color: "#1C2430" }}>
                          {avgMemberProgress}%
                        </span>
                      </div>
                      <div
                        style={{
                          width: "100%",
                          height: "12px",
                          borderRadius: "999px",
                          background: "#EBE6DC",
                          border: "1.5px solid #1C2430",
                          overflow: "hidden",
                        }}
                      >
                        <div
                          style={{
                            width: `${Math.min(100, Math.max(0, avgMemberProgress))}%`,
                            height: "100%",
                            background: "#1668E8",
                            transition: "width 0.3s ease",
                          }}
                        />
                      </div>
                      <div style={{ fontSize: "11.5px", color: "#555F6D" }}>
                        Rata-rata penyelesaian lesson dari seluruh akun member aktif.
                      </div>
                    </div>
                  </div>

                  <div
                    onClick={() => setActiveTab("community")}
                    style={{
                      background: "#EBE6DC",
                      border: "2px solid #1C2430",
                      boxShadow: "3px 3px 0px #1C2430",
                      borderRadius: "14px",
                      padding: "14px 16px",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: "12px",
                      cursor: "pointer",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                      <div
                        style={{
                          width: "38px",
                          height: "38px",
                          borderRadius: "10px",
                          background: "#C3F53C",
                          border: "1.5px solid #1C2430",
                          display: "grid",
                          placeItems: "center",
                        }}
                      >
                        <Award style={{ width: "19px", height: "19px", color: "#1C2430" }} />
                      </div>
                      <div>
                        <div style={{ fontSize: "12px", fontWeight: 700, color: "#555F6D" }}>
                          Sertifikat Terbit (Valid)
                        </div>
                        <div style={{ fontSize: "20px", fontWeight: 900, color: "#1C2430" }}>
                          Sertifikat Terbit: {moderationCounts.validCertificates}
                        </div>
                      </div>
                    </div>
                    <ChevronRight style={{ width: "18px", height: "18px", color: "#1C2430" }} />
                  </div>
                </div>
              </div>

              {/* 10-MODULE OPERATIONAL DIRECTORY GRID */}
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
                      Direktori Modul Operasional Superadmin (01–10)
                    </h2>
                    <p style={{ fontSize: "13.5px", color: "#555F6D" }}>
                      Akses langsung seluruh modul konten LMS, member, komunitas &amp; sertifikat, transaksi QRIS, landing CMS, dan diagnostik sistem.
                    </p>
                  </div>
                  <span style={{ fontSize: "11px", fontWeight: 800, color: "#926315", background: "#F5EAD4", padding: "4px 10px", borderRadius: "8px", border: "1px solid #926315" }}>
                    100% LIVE DATA
                  </span>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "14px" }}>
                  {[
                    {
                      code: "01",
                      title: "Kurikulum & Video",
                      desc: "Kelola tautan YouTube seluruh modul & lesson kurikulum LMS dengan preview instan.",
                      tab: "curriculum",
                      icon: Layers,
                      color: "#C3F53C",
                    },
                    {
                      code: "02",
                      title: "88 Styles Lab",
                      desc: "Tambah, sunting, dan kurasi katalog gaya visual yang tampil langsung di Member LMS.",
                      tab: "styles",
                      icon: Palette,
                      color: "#FFFFFF",
                    },
                    {
                      code: "03",
                      title: "Prompts Vault",
                      desc: "Kelola template prompt produksi video motion siap salin untuk seluruh member.",
                      tab: "prompts",
                      icon: Terminal,
                      color: "#FFFFFF",
                    },
                    {
                      code: "04",
                      title: "Kamus & VFX",
                      desc: "Perbarui glosarium istilah motion physics dan pustaka efek VFX secara live.",
                      tab: "kamus-vfx",
                      icon: BookA,
                      color: "#FFFFFF",
                    },
                    {
                      code: "05",
                      title: "Changelog & Update",
                      desc: "Publikasikan catatan rilis terbaru yang langsung muncul di portal Member LMS.",
                      tab: "updates",
                      icon: History,
                      color: "#FFFFFF",
                    },
                    {
                      code: "06",
                      title: "Member & Kantor Virtual",
                      desc: "Pantau kehadiran murid, progres belajar, broadcast email, status lisensi, dan reset slot HWID.",
                      tab: "admin-members",
                      icon: Users,
                      color: "#FFFFFF",
                    },
                    {
                      code: "07",
                      title: "Komunitas & Sertifikat",
                      desc: "Moderasi showcase karya member, jawab Q&A lesson, dan kelola registry sertifikat resmi.",
                      tab: "community",
                      icon: Award,
                      color: "#FFFFFF",
                    },
                    {
                      code: "08",
                      title: "Transaksi & Kupon",
                      desc: "Rekap pembayaran QRIS SumoPod, ekspor CSV, omzet bersih, serta manajemen kupon diskon.",
                      tab: "transactions",
                      icon: DollarSign,
                      color: "#FFFFFF",
                    },
                    {
                      code: "09",
                      title: "Landing CMS (Harga & FAQ)",
                      desc: "Ubah harga normal/promo, badge diskon, dan daftar FAQ landing page utama.",
                      tab: "landing-cms",
                      icon: Tag,
                      color: "#FFFFFF",
                    },
                    {
                      code: "10",
                      title: "Sistem & Integrasi",
                      desc: "Cek kesehatan live Upstash Redis, SumoPod Webhook, Turnstile, SMTP, audit log, dan tema.",
                      tab: "system",
                      icon: Settings,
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

              {/* LIVE INTEGRATION SUMMARY & QUICK ACTIONS */}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: "16px" }}>
                {/* REAL LIVE INTEGRATION SUMMARY CARD */}
                <div
                  style={{
                    background: "#FFFFFF",
                    borderRadius: "20px",
                    border: "2.5px solid #1C2430",
                    boxShadow: "4px 4px 0px #1C2430",
                    padding: "20px",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "14px", gap: "8px", flexWrap: "wrap" }}>
                    <div style={{ fontWeight: 800, fontSize: "15px", color: "#1C2430" }}>Ringkasan Integrasi Live</div>
                    <button
                      type="button"
                      onClick={() => setActiveTab("system")}
                      style={{
                        background: "#FAF8F5",
                        color: "#1C2430",
                        border: "1.5px solid #1C2430",
                        padding: "3px 10px",
                        borderRadius: "8px",
                        fontSize: "11px",
                        fontWeight: 800,
                        cursor: "pointer",
                      }}
                    >
                      Buka Diagnostik
                    </button>
                  </div>
                  <div style={{ display: "grid", gap: "8px", fontSize: "13px" }}>
                    {[
                      {
                        label: "Upstash Redis",
                        ok: isRedisLive,
                        okText: redisEndpointLabel ? `Online (${redisEndpointLabel})` : "Redis Online",
                        offText: "Local Fallback (JSON)",
                      },
                      {
                        label: "SumoPod Webhook",
                        ok: isSumopodWebhookLive,
                        okText: "Terhubung & Siap Verifikasi",
                        offText: "Belum Dikonfigurasi",
                      },
                      {
                        label: "Cloudflare Turnstile",
                        ok: isTurnstileLive,
                        okText: "Proteksi Bot Aktif",
                        offText: "Belum Dikonfigurasi",
                      },
                      {
                        label: "Gmail SMTP",
                        ok: isSmtpLive,
                        okText: "Email Transaksional Aktif",
                        offText: "Belum Dikonfigurasi",
                      },
                    ].map((row) => (
                      <div
                        key={row.label}
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          gap: "12px",
                          padding: "8px 10px",
                          background: "#FAF8F5",
                          borderRadius: "8px",
                        }}
                      >
                        <span style={{ color: "#6B7280", fontWeight: 600 }}>{row.label}</span>
                        <span
                          style={{
                            fontWeight: 800,
                            fontSize: "12px",
                            color: row.ok ? "#166534" : "#92400E",
                            background: row.ok ? "#DCFCE7" : "#FEF3C7",
                            padding: "2px 8px",
                            borderRadius: "6px",
                            border: "1px solid rgba(28,36,48,0.18)",
                            textAlign: "right",
                          }}
                        >
                          {row.ok ? row.okText : row.offText}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* QUICK ACTIONS CARD */}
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
                      <span>Update Video YouTube</span>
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
                      <span>Kelola Member &amp; Device</span>
                      <ChevronRight style={{ width: "16px", height: "16px" }} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab("landing-cms")}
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
                      <span>Ubah Harga &amp; FAQ Landing</span>
                      <ChevronRight style={{ width: "16px", height: "16px" }} />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ========================================================= */}
          {/* TAB 2: KURIKULUM & YOUTUBE VIDEO MANAGER                  */}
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
                    Manajemen Video YouTube &amp; Kurikulum ({curriculum.length} Modul, {totalCurriculumLessons} Lesson)
                  </h1>
                  <p style={{ fontSize: "14px", color: "#555F6D", marginTop: "4px" }}>
                    Sematkan tautan atau ID video YouTube per lesson dan simpan langsung ke database LMS.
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
          {/* TAB 3: 88 STYLES LAB                                      */}
          {/* ========================================================= */}
          {activeTab === "styles" && <AdminStylesPanel onNotify={setMessage} />}

          {/* ========================================================= */}
          {/* TAB 4: PROMPTS VAULT                                      */}
          {/* ========================================================= */}
          {activeTab === "prompts" && <AdminPromptsPanel onNotify={setMessage} />}

          {/* ========================================================= */}
          {/* TAB 5: KAMUS & VFX                                        */}
          {/* ========================================================= */}
          {activeTab === "kamus-vfx" && <AdminKamusVfxPanel onNotify={setMessage} />}

          {/* ========================================================= */}
          {/* TAB 6: CHANGELOG & UPDATE                                 */}
          {/* ========================================================= */}
          {activeTab === "updates" && <AdminUpdatesPanel onNotify={setMessage} />}

          {/* ========================================================= */}
          {/* TAB 7: MEMBER & KANTOR VIRTUAL + REAL DEVICE HWID         */}
          {/* ========================================================= */}
          {activeTab === "admin-members" && (
            <div style={{ display: "grid", gap: "24px" }}>
              {/* HEADER */}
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
                    RBAC · Device HWID · Virtual Office
                  </div>
                  <h1 style={{ fontSize: "26px", fontWeight: 800, color: "#1C2430" }}>
                    Member, Kantor Virtual &amp; Device HWID
                  </h1>
                  <p style={{ fontSize: "14px", color: "#555F6D", marginTop: "4px" }}>
                    Pantau murid online di studio virtual 2D, kelola akun &amp; status lisensi, reset sandi, serta reset slot perangkat HWID (maks 2 device).
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setCreateMemberError(null);
                    setShowCreateMemberModal(true);
                  }}
                  style={{
                    padding: "10px 16px",
                    borderRadius: "12px",
                    border: "2px solid #1C2430",
                    background: "#C3F53C",
                    color: "#1C2430",
                    boxShadow: "3px 3px 0px #1C2430",
                    fontSize: "13px",
                    fontWeight: 800,
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                  }}
                >
                  <Plus style={{ width: "15px", height: "15px" }} />
                  <span>Tambah Member Manual</span>
                </button>
              </div>

              {/* 1. REALTIME VIRTUAL PIXEL ART OFFICE */}
              <VirtualPixelOffice
                learners={learners}
                onRefresh={async () => {
                  try {
                    await refreshMembers();
                    setMessage({ type: "success", text: "Data member, perangkat HWID & kantor virtual berhasil diperbarui." });
                  } catch {
                    setMessage({ type: "error", text: "Gagal memperbarui status member." });
                  }
                }}
              />

              {/* 2. MEMBER DIRECTORY TABLE WITH REAL DEVICE HWID */}
              <div style={{ background: "#FFFFFF", borderRadius: "20px", border: "2.5px solid #1C2430", boxShadow: "4px 4px 0px #1C2430", overflow: "hidden" }}>
                <div style={{ padding: "16px 20px", borderBottom: "1.5px solid #1C2430", background: "#FAF8F5", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px" }}>
                  <div>
                    <span style={{ fontWeight: 800, fontSize: "15px", color: "#1C2430" }}>
                      Direktori Akun Member &amp; Device ({members.length} Pengguna)
                    </span>
                    <span style={{ fontSize: "12px", color: "#6B7280", marginLeft: "10px" }}>
                      Sinkronisasi Live Database
                    </span>
                  </div>

                  <div style={{ display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" }}>
                    <button
                      type="button"
                      onClick={() => {
                        setBroadcastError(null);
                        setShowBroadcastModal(true);
                      }}
                      style={{
                        padding: "6px 12px",
                        borderRadius: "10px",
                        border: "2px solid #1C2430",
                        background: "#1668E8",
                        color: "#FFFFFF",
                        boxShadow: "2px 2px 0px #1C2430",
                        fontSize: "12px",
                        fontWeight: 800,
                        cursor: "pointer",
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "6px",
                      }}
                    >
                      <Mail style={{ width: "13px", height: "13px" }} />
                      <span>Broadcast Email</span>
                    </button>
                    <span style={{ fontSize: "12px", background: "#DCFCE7", color: "#166534", padding: "4px 10px", borderRadius: "8px", fontWeight: 700, border: "1px solid #166534" }}>
                      {activeLicensesCount} Lisensi Aktif
                    </span>
                  </div>
                </div>

                <div style={{ overflowX: "auto" }}>
                  <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: "13.5px" }}>
                    <thead>
                      <tr style={{ background: "#F1EEDB", borderBottom: "1.5px solid #1C2430" }}>
                        <th style={{ padding: "12px 16px", fontWeight: 800 }}>Nama &amp; Kontak</th>
                        <th style={{ padding: "12px 16px", fontWeight: 800 }}>Email Terdaftar</th>
                        <th style={{ padding: "12px 16px", fontWeight: 800 }}>Role</th>
                        <th style={{ padding: "12px 16px", fontWeight: 800 }}>Status Lisensi</th>
                        <th style={{ padding: "12px 16px", fontWeight: 800 }}>Progres &amp; Streak</th>
                        <th style={{ padding: "12px 16px", fontWeight: 800 }}>Device HWID</th>
                        <th style={{ padding: "12px 16px", fontWeight: 800 }}>Pembayaran</th>
                        <th style={{ padding: "12px 16px", fontWeight: 800 }}>Registrasi</th>
                        <th style={{ padding: "12px 16px", fontWeight: 800, textAlign: "right" }}>Aksi</th>
                      </tr>
                    </thead>
                    <tbody>
                      {members.length === 0 ? (
                        <tr>
                          <td colSpan={9} style={{ padding: "28px", textAlign: "center", color: "#6B7280" }}>
                            Belum ada akun member terdaftar.
                          </td>
                        </tr>
                      ) : (
                        members.map((m) => {
                          const isPaid = Boolean(m.amountPaid && m.amountPaid > 0);
                          const allDevices = Array.isArray(m.devices) ? m.devices : [];
                          const boundDevices = allDevices.filter(
                            (d) => d.os !== "Belum Ditautkan" && d.os !== "Belum Terdaftar"
                          );
                          const deviceCount = m.activeDevicesCount ?? boundDevices.length;
                          return (
                            <tr key={m.id || m.email} style={{ borderBottom: "1px solid rgba(28,36,48,0.1)", verticalAlign: "top" }}>
                              <td style={{ padding: "14px 16px" }}>
                                <div style={{ fontWeight: 700, color: "#1C2430" }}>{m.name}</div>
                                {m.phone && <div style={{ fontSize: "12px", color: "#6B7280" }}>{m.phone}</div>}
                              </td>
                              <td style={{ padding: "14px 16px", color: "#555F6D", fontFamily: "var(--f-mono, monospace)", fontSize: "12.5px" }}>
                                {m.email}
                              </td>
                              <td style={{ padding: "14px 16px" }}>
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
                              <td style={{ padding: "14px 16px" }}>
                                <span
                                  style={{
                                    fontSize: "11px",
                                    fontWeight: 800,
                                    color: m.licenseStatus === "active" ? "#166534" : m.licenseStatus === "suspended" ? "#991B1B" : "#92400E",
                                    background: m.licenseStatus === "active" ? "#DCFCE7" : m.licenseStatus === "suspended" ? "#FEE2E2" : "#FEF3C7",
                                    padding: "3px 8px",
                                    borderRadius: "6px",
                                    border: "1px solid rgba(28,36,48,0.2)",
                                  }}
                                >
                                  {m.licenseStatus === "active" ? "AKTIF" : m.licenseStatus === "suspended" ? "SUSPENDED" : "MENUNGGU BAYAR"}
                                </span>
                              </td>
                              <td style={{ padding: "14px 16px", minWidth: "155px" }}>
                                <div style={{ display: "grid", gap: "5px" }}>
                                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px", fontSize: "12px", fontWeight: 800, color: "#1C2430" }}>
                                    <span>{Math.min(100, Math.max(0, Math.round(m.progressPercent ?? 0)))}%</span>
                                    <span style={{ display: "inline-flex", alignItems: "center", gap: "3px", color: "#B45309", fontSize: "11.5px" }}>
                                      <Flame style={{ width: "12px", height: "12px" }} />
                                      {m.streakDays ?? 0}h streak
                                    </span>
                                  </div>
                                  <div
                                    style={{
                                      width: "100%",
                                      height: "8px",
                                      borderRadius: "999px",
                                      background: "#EBE6DC",
                                      border: "1.5px solid #1C2430",
                                      overflow: "hidden",
                                    }}
                                  >
                                    <div
                                      style={{
                                        width: `${Math.min(100, Math.max(0, Math.round(m.progressPercent ?? 0)))}%`,
                                        height: "100%",
                                        background: "#C3F53C",
                                      }}
                                    />
                                  </div>
                                  {typeof m.completedLessonsCount === "number" && typeof m.totalLessonsCount === "number" && (
                                    <div style={{ fontSize: "11px", color: "#6B7280", fontWeight: 600 }}>
                                      {m.completedLessonsCount}/{m.totalLessonsCount} lesson
                                    </div>
                                  )}
                                </div>
                              </td>
                              <td style={{ padding: "14px 16px", minWidth: "200px" }}>
                                <div style={{ display: "inline-flex", alignItems: "center", gap: "5px", fontSize: "12px", fontWeight: 800, color: deviceCount >= 2 ? "#92400E" : "#1C2430" }}>
                                  <Smartphone style={{ width: "13px", height: "13px" }} />
                                  <span>{deviceCount}/2 Device</span>
                                </div>
                                {boundDevices.length > 0 && (
                                  <div style={{ display: "grid", gap: "4px", marginTop: "6px" }}>
                                    {boundDevices.map((dev) => {
                                      const busy = resettingDeviceKey === `${m.email}:${dev.id}`;
                                      return (
                                        <div
                                          key={dev.id}
                                          style={{
                                            display: "flex",
                                            alignItems: "center",
                                            justifyContent: "space-between",
                                            gap: "6px",
                                            background: "#FAF8F5",
                                            border: "1px solid rgba(28,36,48,0.16)",
                                            borderRadius: "7px",
                                            padding: "4px 7px",
                                            fontSize: "11px",
                                          }}
                                        >
                                          <span style={{ color: "#374151", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: "130px" }} title={`${dev.deviceName} · ${dev.os} · ${dev.browser}`}>
                                            {dev.deviceName || dev.os}
                                          </span>
                                          <button
                                            type="button"
                                            disabled={busy}
                                            onClick={() => handleResetDevice(m.email, dev.id, dev.deviceName)}
                                            style={{
                                              padding: "2px 6px",
                                              borderRadius: "5px",
                                              border: "1px solid #1C2430",
                                              background: "#FEF3C7",
                                              color: "#92400E",
                                              fontSize: "10.5px",
                                              fontWeight: 800,
                                              cursor: busy ? "wait" : "pointer",
                                              whiteSpace: "nowrap",
                                            }}
                                          >
                                            {busy ? "..." : "Reset Slot"}
                                          </button>
                                        </div>
                                      );
                                    })}
                                  </div>
                                )}
                              </td>
                              <td style={{ padding: "14px 16px" }}>
                                {isPaid ? (
                                  <span style={{ fontSize: "12px", fontWeight: 700, color: "#166534", display: "inline-flex", alignItems: "center", gap: "4px" }}>
                                    <CheckCircle2 style={{ width: "13px", height: "13px" }} />
                                    Rp {m.amountPaid?.toLocaleString("id-ID")}
                                  </span>
                                ) : (
                                  <span style={{ fontSize: "12px", color: "#555F6D", background: "#F3F4F6", padding: "2px 6px", borderRadius: "4px" }}>
                                    Manual / Rp 0
                                  </span>
                                )}
                              </td>
                              <td style={{ padding: "14px 16px", fontSize: "12px", color: "#6B7280", whiteSpace: "nowrap" }}>
                                {m.registeredAt ? m.registeredAt.slice(0, 10) : "-"}
                              </td>
                              <td style={{ padding: "14px 16px", textAlign: "right" }}>
                                <div style={{ display: "inline-flex", gap: "6px", flexWrap: "wrap", justifyContent: "flex-end" }}>
                                  <button
                                    type="button"
                                    onClick={() => void handleOpenMemberCertPreview(m)}
                                    style={{
                                      padding: "5px 10px",
                                      borderRadius: "8px",
                                      border: "1.5px solid #1C2430",
                                      background: "#C3F53C",
                                      color: "#1C2430",
                                      fontSize: "12px",
                                      fontWeight: 800,
                                      cursor: "pointer",
                                      display: "inline-flex",
                                      alignItems: "center",
                                      gap: "4px",
                                    }}
                                  >
                                    <Award style={{ width: "12px", height: "12px" }} />
                                    <span>Sertifikat</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingMember(m);
                                      setEditMemberProfile({ name: m.name || "", phone: m.phone || "" });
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
                                      display: "inline-flex",
                                      alignItems: "center",
                                      gap: "4px",
                                    }}
                                  >
                                    <Edit3 style={{ width: "12px", height: "12px" }} />
                                    <span>Edit / Sandi</span>
                                  </button>
                                  {m.role !== "superadmin" && (
                                    <>
                                      <button
                                        type="button"
                                        onClick={() => handleToggleLicense(m.email, m.licenseStatus)}
                                        style={{
                                          padding: "5px 10px",
                                          borderRadius: "8px",
                                          border: "1.5px solid #1C2430",
                                          background: m.licenseStatus === "active" ? "#FEF3C7" : "#DCFCE7",
                                          color: m.licenseStatus === "active" ? "#92400E" : "#166534",
                                          fontSize: "12px",
                                          fontWeight: 700,
                                          cursor: "pointer",
                                        }}
                                      >
                                        {m.licenseStatus === "active" ? "Suspend" : "Aktifkan"}
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleDeleteMember(m.email, m.name)}
                                        title="Hapus Member"
                                        style={{
                                          padding: "5px 8px",
                                          borderRadius: "8px",
                                          border: "1.5px solid #1C2430",
                                          background: "#FEE2E2",
                                          color: "#991B1B",
                                          fontSize: "12px",
                                          fontWeight: 700,
                                          cursor: "pointer",
                                          display: "inline-flex",
                                          alignItems: "center",
                                        }}
                                      >
                                        <Trash2 style={{ width: "13px", height: "13px" }} />
                                      </button>
                                    </>
                                  )}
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

              {/* MEMBER CERTIFICATE PREVIEW MODAL */}
              {certPreviewMember && (() => {
                const matchedCert =
                  adminCertificates.find(
                    (c) => c.email.toLowerCase() === certPreviewMember.email.toLowerCase()
                  ) || null;
                const progressPct = Math.min(
                  100,
                  Math.max(0, Math.round(certPreviewMember.progressPercent ?? 0))
                );
                const completedCnt = certPreviewMember.completedLessonsCount ?? 0;
                const totalCnt =
                  certPreviewMember.totalLessonsCount ?? (totalCurriculumLessons || 25);
                const cardCert: OfficialCertificateData | null = matchedCert
                  ? {
                      code: matchedCert.code,
                      recipientName: matchedCert.recipientName || certPreviewMember.name,
                      courseTitle:
                        matchedCert.courseTitle ||
                        "DentsWeb Motion All-Access: AI Motion Graphics & Visual Storytelling Mastery",
                      totalLessons: matchedCert.totalLessons ?? totalCnt,
                      completedLessons: matchedCert.completedLessons ?? completedCnt,
                      issuedAt: matchedCert.issuedAt,
                      memberId: matchedCert.memberId || certPreviewMember.id || certPreviewMember.email,
                      status: matchedCert.status,
                    }
                  : null;
                const isIssuedRevoked = matchedCert?.status === "revoked";

                return (
                  <div
                    style={{
                      position: "fixed",
                      inset: 0,
                      background: "rgba(28, 36, 48, 0.72)",
                      zIndex: 9999,
                      display: "grid",
                      placeItems: "center",
                      padding: "16px",
                    }}
                    onClick={() => setCertPreviewMember(null)}
                  >
                    <div
                      onClick={(e) => e.stopPropagation()}
                      style={{
                        background: "#FAF8F5",
                        borderRadius: "24px",
                        border: "3px solid #1C2430",
                        boxShadow: "8px 8px 0px #1C2430",
                        padding: "22px 24px",
                        width: "100%",
                        maxWidth: "980px",
                        maxHeight: "92vh",
                        overflowY: "auto",
                        display: "grid",
                        gap: "16px",
                      }}
                    >
                      {/* HEADER */}
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "flex-start",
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
                                padding: "4px 11px",
                                borderRadius: "999px",
                                border: "1.5px solid #1C2430",
                                fontSize: "11.5px",
                                fontWeight: 800,
                                background: matchedCert
                                  ? isIssuedRevoked
                                    ? "#FEE2E2"
                                    : "#DCFCE7"
                                  : "#FEF3C7",
                                color: matchedCert
                                  ? isIssuedRevoked
                                    ? "#991B1B"
                                    : "#166534"
                                  : "#92400E",
                              }}
                            >
                              {matchedCert ? (
                                isIssuedRevoked ? (
                                  <AlertTriangle style={{ width: "13px", height: "13px" }} />
                                ) : (
                                  <ShieldCheck style={{ width: "13px", height: "13px" }} />
                                )
                              ) : (
                                <Eye style={{ width: "13px", height: "13px" }} />
                              )}
                              {matchedCert
                                ? isIssuedRevoked
                                  ? "Sertifikat Resmi Terbit · REVOKED"
                                  : "Sertifikat Resmi Terbit · VALID"
                                : `Preview Sertifikat Member · Progres ${progressPct}% (${completedCnt}/${totalCnt} Lesson)`}
                            </span>
                            {loadingCertPreview && (
                              <span
                                style={{
                                  display: "inline-flex",
                                  alignItems: "center",
                                  gap: "5px",
                                  fontSize: "11.5px",
                                  fontWeight: 700,
                                  color: "#555F6D",
                                }}
                              >
                                <RefreshCw style={{ width: "12px", height: "12px" }} className="animate-spin" />
                                Menyinkronkan registry...
                              </span>
                            )}
                          </div>
                          <h3 style={{ fontSize: "19px", fontWeight: 800, color: "#1C2430", margin: 0 }}>
                            {certPreviewMember.name}
                          </h3>
                          <div
                            style={{
                              fontSize: "12.5px",
                              color: "#555F6D",
                              fontFamily: "var(--f-mono, monospace)",
                            }}
                          >
                            {certPreviewMember.email} · ID: {certPreviewMember.id || certPreviewMember.email}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => setCertPreviewMember(null)}
                          aria-label="Tutup modal sertifikat member"
                          style={{
                            padding: "8px",
                            borderRadius: "10px",
                            border: "1.5px solid #1C2430",
                            background: "#FFFFFF",
                            color: "#1C2430",
                            cursor: "pointer",
                            display: "inline-flex",
                            alignItems: "center",
                          }}
                        >
                          <X style={{ width: "16px", height: "16px" }} />
                        </button>
                      </div>

                      {certPreviewError && (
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
                          {certPreviewError}
                        </div>
                      )}

                      {/* LIVE OFFICIAL CERTIFICATE CARD */}
                      <OfficialCertificateCard
                        recipientName={cardCert?.recipientName || certPreviewMember.name}
                        memberId={cardCert?.memberId || certPreviewMember.id || certPreviewMember.email}
                        completedCount={cardCert?.completedLessons ?? completedCnt}
                        totalLessons={cardCert?.totalLessons ?? totalCnt}
                        certificate={cardCert}
                        readOnly={true}
                      />

                      {/* FOOTER ACTION BAR */}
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
                          {matchedCert
                            ? `Kode sertifikat resmi: ${matchedCert.code}`
                            : "Member ini belum memiliki sertifikat terbit di registry. Anda dapat menerbitkannya secara manual."}
                        </span>

                        <div style={{ display: "inline-flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                          {matchedCert ? (
                            <a
                              href={`/verify/${encodeURIComponent(matchedCert.code)}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              style={{
                                padding: "8px 14px",
                                borderRadius: "10px",
                                border: "2px solid #1C2430",
                                background: "#1668E8",
                                color: "#FFFFFF",
                                boxShadow: "2px 2px 0px #1C2430",
                                fontSize: "12.5px",
                                fontWeight: 800,
                                textDecoration: "none",
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "6px",
                              }}
                            >
                              <ExternalLink style={{ width: "14px", height: "14px" }} />
                              <span>Buka Halaman Verifikasi (/verify/{matchedCert.code})</span>
                            </a>
                          ) : (
                            <button
                              type="button"
                              disabled={issuingMemberCert}
                              onClick={() => void handleIssueMemberCertManual(certPreviewMember)}
                              style={{
                                padding: "8px 14px",
                                borderRadius: "10px",
                                border: "2px solid #1C2430",
                                background: "#C3F53C",
                                color: "#1C2430",
                                boxShadow: "2px 2px 0px #1C2430",
                                fontSize: "12.5px",
                                fontWeight: 800,
                                cursor: issuingMemberCert ? "not-allowed" : "pointer",
                                opacity: issuingMemberCert ? 0.65 : 1,
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "6px",
                              }}
                            >
                              <Plus style={{ width: "14px", height: "14px" }} />
                              <span>
                                {issuingMemberCert ? "Menerbitkan..." : "Terbitkan Sertifikat Manual"}
                              </span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => setCertPreviewMember(null)}
                            style={{
                              padding: "8px 16px",
                              borderRadius: "10px",
                              border: "2px solid #1C2430",
                              background: "#FFFFFF",
                              color: "#1C2430",
                              fontSize: "13px",
                              fontWeight: 700,
                              cursor: "pointer",
                            }}
                          >
                            Tutup
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* EDIT MEMBER / RESET SANDI / DEVICE HWID MODAL */}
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
                  onClick={() => {
                    setEditingMember(null);
                    setMemberPasswordError(null);
                  }}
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
                      maxWidth: "520px",
                      maxHeight: "90vh",
                      overflowY: "auto",
                      display: "grid",
                      gap: "18px",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "12px" }}>
                      <div>
                        <h3 style={{ fontSize: "20px", fontWeight: 800, color: "#1C2430", margin: 0 }}>
                          Kelola Akun Member
                        </h3>
                        <p style={{ fontSize: "13px", color: "#555F6D", marginTop: "4px" }}>
                          <strong>{editingMember.name}</strong> ({editingMember.email})
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingMember(null);
                          setMemberPasswordError(null);
                        }}
                        style={{ background: "none", border: "none", cursor: "pointer", color: "#1C2430" }}
                      >
                        <X style={{ width: "18px", height: "18px" }} />
                      </button>
                    </div>

                    {/* SECTION A: EDIT PROFIL */}
                    <form onSubmit={handleUpdateMemberProfile} style={{ background: "#FFFFFF", padding: "14px", borderRadius: "14px", border: "2px solid #1C2430", display: "grid", gap: "10px" }}>
                      <div style={{ fontSize: "13px", fontWeight: 800, color: "#1C2430" }}>Edit Profil Member</div>
                      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                        <div>
                          <label style={{ display: "block", fontSize: "11.5px", fontWeight: 800, marginBottom: "4px" }}>Nama</label>
                          <input
                            type="text"
                            required
                            value={editMemberProfile.name}
                            onChange={(e) => setEditMemberProfile({ ...editMemberProfile, name: e.target.value })}
                            style={{ width: "100%", padding: "8px 10px", borderRadius: "8px", border: "1.5px solid #1C2430", fontSize: "13px" }}
                          />
                        </div>
                        <div>
                          <label style={{ display: "block", fontSize: "11.5px", fontWeight: 800, marginBottom: "4px" }}>No. Telepon</label>
                          <input
                            type="text"
                            value={editMemberProfile.phone}
                            onChange={(e) => setEditMemberProfile({ ...editMemberProfile, phone: e.target.value })}
                            style={{ width: "100%", padding: "8px 10px", borderRadius: "8px", border: "1.5px solid #1C2430", fontSize: "13px" }}
                          />
                        </div>
                      </div>
                      <div style={{ display: "flex", justifyContent: "flex-end" }}>
                        <button
                          type="submit"
                          disabled={savingMemberProfile}
                          style={{
                            padding: "7px 14px",
                            borderRadius: "9px",
                            border: "2px solid #1C2430",
                            background: "#FFFFFF",
                            fontWeight: 800,
                            fontSize: "12.5px",
                            cursor: savingMemberProfile ? "wait" : "pointer",
                          }}
                        >
                          {savingMemberProfile ? "Menyimpan..." : "Simpan Profil"}
                        </button>
                      </div>
                    </form>

                    {/* SECTION B: RESET SANDI */}
                    {editingMember.role !== "superadmin" && (
                      <form onSubmit={handleResetMemberPassword} style={{ background: "#FFFFFF", padding: "14px", borderRadius: "14px", border: "2px solid #1C2430", display: "grid", gap: "10px" }}>
                        <div style={{ fontSize: "13px", fontWeight: 800, color: "#1C2430" }}>Reset Kata Sandi</div>
                        {memberPasswordError && (
                          <div
                            style={{
                              padding: "8px 10px",
                              borderRadius: "8px",
                              border: "1.5px solid #EF4444",
                              background: "#FEE2E2",
                              color: "#991B1B",
                              fontSize: "12px",
                              fontWeight: 700,
                            }}
                          >
                            {memberPasswordError}
                          </div>
                        )}
                        <input
                          type="password"
                          value={memberNewPassword}
                          onChange={(e) => {
                            setMemberNewPassword(e.target.value);
                            if (memberPasswordError) setMemberPasswordError(null);
                          }}
                          placeholder="Minimal 8 karakter (huruf besar, kecil, angka, simbol)"
                          required
                          style={{
                            width: "100%",
                            padding: "9px 12px",
                            borderRadius: "9px",
                            border: "1.5px solid #1C2430",
                            fontSize: "13px",
                          }}
                        />
                        <div style={{ display: "flex", justifyContent: "flex-end" }}>
                          <button
                            type="submit"
                            disabled={savingMemberPassword}
                            style={{
                              padding: "7px 14px",
                              borderRadius: "9px",
                              border: "2px solid #1C2430",
                              background: "#C3F53C",
                              fontWeight: 800,
                              fontSize: "12.5px",
                              boxShadow: "2px 2px 0px #1C2430",
                              cursor: savingMemberPassword ? "not-allowed" : "pointer",
                              opacity: savingMemberPassword ? 0.65 : 1,
                            }}
                          >
                            {savingMemberPassword ? "Menyimpan..." : "Simpan Sandi Baru"}
                          </button>
                        </div>
                      </form>
                    )}

                    {/* SECTION C: BOUND DEVICES (HWID) */}
                    <div style={{ background: "#FFFFFF", padding: "14px", borderRadius: "14px", border: "2px solid #1C2430", display: "grid", gap: "10px" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <span style={{ fontSize: "13px", fontWeight: 800, color: "#1C2430", display: "inline-flex", alignItems: "center", gap: "6px" }}>
                          <Smartphone style={{ width: "14px", height: "14px" }} />
                          Perangkat Terdaftar ({editingMember.activeDevicesCount ?? editingMember.devices?.length ?? 0}/2 Device)
                        </span>
                      </div>
                      {!editingMember.devices || editingMember.devices.length === 0 ? (
                        <div style={{ fontSize: "12.5px", color: "#6B7280" }}>
                          Belum ada perangkat HWID terikat pada akun ini.
                        </div>
                      ) : (
                        <div style={{ display: "grid", gap: "8px" }}>
                          {editingMember.devices.map((dev) => {
                            const isBound = dev.os !== "Belum Ditautkan" && dev.os !== "Belum Terdaftar";
                            const busy = resettingDeviceKey === `${editingMember.email}:${dev.id}`;
                            return (
                              <div
                                key={dev.id}
                                style={{
                                  display: "flex",
                                  alignItems: "center",
                                  justifyContent: "space-between",
                                  gap: "10px",
                                  background: "#FAF8F5",
                                  border: "1.5px solid rgba(28,36,48,0.2)",
                                  borderRadius: "10px",
                                  padding: "10px 12px",
                                }}
                              >
                                <div style={{ minWidth: 0 }}>
                                  <div style={{ fontSize: "13px", fontWeight: 800, color: "#1C2430" }}>
                                    {dev.deviceName || "Perangkat Member"}
                                  </div>
                                  <div style={{ fontSize: "11.5px", color: "#555F6D" }}>
                                    {dev.os} · {dev.browser} · Aktif: {dev.lastActive || "-"}
                                  </div>
                                </div>
                                {isBound ? (
                                  <button
                                    type="button"
                                    disabled={busy}
                                    onClick={() => handleResetDevice(editingMember.email, dev.id, dev.deviceName)}
                                    style={{
                                      padding: "6px 10px",
                                      borderRadius: "8px",
                                      border: "1.5px solid #1C2430",
                                      background: "#FEF3C7",
                                      color: "#92400E",
                                      fontSize: "12px",
                                      fontWeight: 800,
                                      cursor: busy ? "wait" : "pointer",
                                      whiteSpace: "nowrap",
                                    }}
                                  >
                                    {busy ? "Mereset..." : "Reset Slot"}
                                  </button>
                                ) : (
                                  <span
                                    style={{
                                      padding: "4px 8px",
                                      borderRadius: "6px",
                                      background: "#F3F4F6",
                                      color: "#6B7280",
                                      fontSize: "11px",
                                      fontWeight: 700,
                                      whiteSpace: "nowrap",
                                    }}
                                  >
                                    Slot Kosong
                                  </span>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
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
                          placeholder="Minimal 8 karakter kombinasi"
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
              {/* BROADCAST EMAIL MODAL */}
              {showBroadcastModal && (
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
                  onClick={() => setShowBroadcastModal(false)}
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
                      maxWidth: "520px",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
                      <h3 style={{ fontSize: "20px", fontWeight: 800, color: "#1C2430", margin: 0, display: "inline-flex", alignItems: "center", gap: "8px" }}>
                        <Mail style={{ width: "18px", height: "18px", color: "#1668E8" }} />
                        Broadcast Email ke Member
                      </h3>
                      <button
                        type="button"
                        onClick={() => setShowBroadcastModal(false)}
                        style={{ background: "none", border: "none", cursor: "pointer", color: "#1C2430" }}
                      >
                        <X style={{ width: "18px", height: "18px" }} />
                      </button>
                    </div>
                    <p style={{ fontSize: "13px", color: "#555F6D", marginBottom: "16px" }}>
                      Kirim pengumuman penting, pembaruan modul, atau informasi event secara massal via SMTP terhubung.
                    </p>

                    <form onSubmit={handleSendBroadcastEmail} style={{ display: "grid", gap: "12px" }}>
                      {broadcastError && (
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
                          {broadcastError}
                        </div>
                      )}

                      <div>
                        <label style={{ display: "block", fontSize: "12px", fontWeight: 800, marginBottom: "5px" }}>
                          Target Penerima
                        </label>
                        <select
                          value={broadcastForm.audience}
                          onChange={(e) =>
                            setBroadcastForm({
                              ...broadcastForm,
                              audience: e.target.value === "all" ? "all" : "active",
                            })
                          }
                          style={{
                            width: "100%",
                            padding: "9px 12px",
                            borderRadius: "10px",
                            border: "2px solid #1C2430",
                            fontSize: "13.5px",
                            fontWeight: 700,
                            background: "#FFFFFF",
                            color: "#1C2430",
                          }}
                        >
                          <option value="active">Member Aktif ({activeLicensesCount} akun)</option>
                          <option value="all">Semua Member ({members.length} akun)</option>
                        </select>
                      </div>

                      <div>
                        <label style={{ display: "block", fontSize: "12px", fontWeight: 800, marginBottom: "5px" }}>
                          Subjek
                        </label>
                        <input
                          type="text"
                          required
                          value={broadcastForm.subject}
                          onChange={(e) => setBroadcastForm({ ...broadcastForm, subject: e.target.value })}
                          placeholder="Contoh: Update Modul 8 & Preset VFX Baru Sudah Rilis"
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
                          Pesan Pengumuman
                        </label>
                        <textarea
                          rows={5}
                          required
                          value={broadcastForm.body}
                          onChange={(e) => setBroadcastForm({ ...broadcastForm, body: e.target.value })}
                          placeholder="Tulis isi pengumuman yang akan dikirim ke email member..."
                          style={{
                            width: "100%",
                            padding: "9px 12px",
                            borderRadius: "10px",
                            border: "2px solid #1C2430",
                            fontSize: "13.5px",
                            background: "#FFFFFF",
                            resize: "vertical",
                          }}
                        />
                      </div>

                      <div style={{ display: "flex", gap: "10px", justifyContent: "flex-end", marginTop: "6px" }}>
                        <button
                          type="button"
                          onClick={() => setShowBroadcastModal(false)}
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
                          disabled={sendingBroadcast}
                          style={{
                            padding: "8px 16px",
                            borderRadius: "10px",
                            border: "2px solid #1C2430",
                            background: "#C3F53C",
                            color: "#1C2430",
                            fontWeight: 800,
                            fontSize: "13px",
                            boxShadow: "2px 2px 0px #1C2430",
                            cursor: sendingBroadcast ? "not-allowed" : "pointer",
                            opacity: sendingBroadcast ? 0.65 : 1,
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "6px",
                          }}
                        >
                          <Send style={{ width: "14px", height: "14px" }} />
                          <span>{sendingBroadcast ? "Mengirim..." : "Kirim Broadcast"}</span>
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ========================================================= */}
          {/* TAB 8: KOMUNITAS, Q&A & REGISTRY SERTIFIKAT               */}
          {/* ========================================================= */}
          {activeTab === "community" && <AdminCommunityPanel onNotify={setMessage} />}

          {/* ========================================================= */}
          {/* TAB 9: TRANSAKSI & KUPON                                  */}
          {/* ========================================================= */}
          {activeTab === "transactions" && <AdminTransactionsCouponsPanel onNotify={setMessage} />}

          {/* ========================================================= */}
          {/* TAB 10: LANDING CMS (HARGA & FAQ)                         */}
          {/* ========================================================= */}
          {activeTab === "landing-cms" && (
            <AdminLandingCmsPanel
              data={data}
              setData={setData}
              saving={saving}
              onSaveCms={handleSaveCms}
              onNotify={setMessage}
            />
          )}

          {/* ========================================================= */}
          {/* TAB 11: SISTEM & INTEGRASI                                */}
          {/* ========================================================= */}
          {activeTab === "system" && (
            <AdminSystemPanel
              integrations={integrations}
              auditLogs={auditLogs}
              sessionEmail={sessionUser?.email}
              theme={theme}
              setTheme={setTheme}
              onRefreshHealth={fetchAdminPaymentsAndHealth}
            />
          )}
        </main>
      </div>

      {/* ========================================================= */}
      {/* CMD+K COMMAND PALETTE MODAL (11 REAL TABS + LESSONS)      */}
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
                placeholder="Ketik menu atau nama lesson..."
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
              <div style={{ fontSize: "11px", fontWeight: 800, color: "#6B7280", textTransform: "uppercase", padding: "6px 10px", letterSpacing: "0.05em" }}>
                Menu Superadmin (11 Tab)
              </div>
              {[
                { id: "beranda", name: "Beranda (Control Center)", icon: Home, desc: "Ringkasan KPI live, tren 7 hari, moderasi & status integrasi" },
                { id: "curriculum", name: "Kurikulum & Video", icon: Layers, desc: "Kelola modul & tautan YouTube seluruh lesson LMS" },
                { id: "styles", name: "88 Styles Lab", icon: Palette, desc: "CRUD katalog gaya visual untuk Member LMS" },
                { id: "prompts", name: "Prompts Vault", icon: Terminal, desc: "CRUD pustaka prompt produksi motion" },
                { id: "kamus-vfx", name: "Kamus & VFX", icon: BookA, desc: "CRUD glosarium motion physics & daftar efek VFX" },
                { id: "updates", name: "Changelog & Update", icon: History, desc: "Publikasikan catatan rilis live ke Member LMS" },
                { id: "admin-members", name: "Member & Kantor Virtual", icon: Users, desc: "Direktori murid, progres, broadcast email, kantor virtual & HWID" },
                { id: "community", name: "Komunitas & Sertifikat", icon: Award, desc: "Moderasi showcase karya, balas Q&A lesson & registry sertifikat" },
                { id: "transactions", name: "Transaksi & Kupon", icon: DollarSign, desc: "Log pembayaran QRIS SumoPod, ekspor CSV & kupon diskon" },
                { id: "landing-cms", name: "Landing CMS (Harga & FAQ)", icon: Tag, desc: "Ubah harga normal/promo, badge & FAQ landing page" },
                { id: "system", name: "Sistem & Integrasi", icon: Settings, desc: "Status Redis, SumoPod, Turnstile, SMTP, audit log & tema" },
              ]
                .filter(
                  (item) =>
                    !cmdKQuery ||
                    item.name.toLowerCase().includes(cmdKQuery.toLowerCase()) ||
                    item.desc.toLowerCase().includes(cmdKQuery.toLowerCase())
                )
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

              {/* SECTION: LESSON SEARCH */}
              {cmdKQuery && (
                <>
                  <div style={{ fontSize: "11px", fontWeight: 800, color: "#6B7280", textTransform: "uppercase", padding: "10px 10px 6px", letterSpacing: "0.05em" }}>
                    Hasil Lesson Kurikulum
                  </div>
                  {curriculum
                    .flatMap((m) => m.lessons.map((l) => ({ ...l, moduleTitle: m.title })))
                    .filter(
                      (l) =>
                        l.title.toLowerCase().includes(cmdKQuery.toLowerCase()) ||
                        (l.summary && l.summary.some((s) => s.toLowerCase().includes(cmdKQuery.toLowerCase())))
                    )
                    .slice(0, 5)
                    .map((l) => (
                      <button
                        key={l.id}
                        type="button"
                        onClick={() => {
                          setActiveTab("curriculum");
                          setSearchLessonQuery(l.title);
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
                          <div style={{ fontSize: "11px", color: "#6B7280" }}>
                            {l.moduleTitle} · {l.duration}
                          </div>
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
        <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "4px", flexWrap: "wrap" }}>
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
