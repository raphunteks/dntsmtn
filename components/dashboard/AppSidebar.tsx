"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import {
  Home,
  Layers,
  Palette,
  Monitor,
  Settings,
  HelpCircle,
  Moon,
  Sun,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  ChevronDown,
  ChevronRight,
  Video,
  Sparkles,
  Database,
  DollarSign,
  Terminal,
  Film,
  History,
  BookA,
  User,
  ExternalLink,
  ShieldCheck,
  Check,
  Users,
  Tag,
  Plus,
  Zap,
  LayoutGrid,
  Upload,
  Mic,
  Folder,
  Box,
  BarChart2,
  Server,
} from "lucide-react";

export interface AppSidebarProps {
  role: "superadmin" | "member";
  activeTab: string;
  onSelectTab: (tabId: string) => void;
  userEmail?: string;
  userName?: string;
  theme?: string;
  onToggleTheme?: () => void;
  onLogout?: () => void;
  isCollapsed?: boolean;
  onToggleCollapsed?: () => void;
}

export interface NavItem {
  id: string;
  label: string;
  icon: React.ComponentType<{ style?: React.CSSProperties; className?: string }>;
  badge?: string;
  href?: string;
}

export interface NavSection {
  title: string;
  key: string;
  items: NavItem[];
}

export const THEME_PALETTES = [
  { id: "light", name: "Porcelain Clay (Default)", bg: "#FAF8F5", color: "#1C2430", border: "#1C2430" },
  { id: "blue-cyan-light", name: "Blue Cyan Soft Light", bg: "#EDF7FF", color: "#0284C7", border: "#0284C7" },
  { id: "caramel-light", name: "Caramel Warm Light", bg: "#FFFDF5", color: "#D97706", border: "#D97706" },
  { id: "coklat-light", name: "Coklat Latte Light", bg: "#FCF8F5", color: "#C2410C", border: "#C2410C" },
  { id: "moca-light", name: "Moca Cream Light", bg: "#F9F8F6", color: "#8A6B56", border: "#8A6B56" },
  { id: "cream-light", name: "Vanilla Cream Light", bg: "#FDFCF7", color: "#A38C48", border: "#A38C48" },
];

export function AppSidebar({
  role,
  activeTab,
  onSelectTab,
  userEmail = "",
  userName = role === "superadmin" ? "Superadmin" : "Member",
  theme = "light",
  onToggleTheme,
  onLogout,
  isCollapsed: controlledCollapsed,
  onToggleCollapsed,
}: AppSidebarProps) {
  const [internalCollapsed, setInternalCollapsed] = useState(false);
  const isCollapsed = controlledCollapsed !== undefined ? controlledCollapsed : internalCollapsed;

  // Active theme state
  const [currentTheme, setCurrentTheme] = useState<string>(theme);
  const [showThemePicker, setShowThemePicker] = useState<boolean>(false);
  const themePickerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const savedTheme = localStorage.getItem("dentsweb-theme") || "light";
      setCurrentTheme(savedTheme);
      document.documentElement.dataset.theme = savedTheme;
    }
  }, []);

  const selectTheme = (themeId: string) => {
    setCurrentTheme(themeId);
    if (typeof window !== "undefined") {
      document.documentElement.dataset.theme = themeId;
      localStorage.setItem("dentsweb-theme", themeId);
      sessionStorage.setItem("olm.theme", themeId);
    }
    setShowThemePicker(false);
  };

  const toggleCollapsed = () => {
    if (onToggleCollapsed) {
      onToggleCollapsed();
    } else {
      setInternalCollapsed((prev) => !prev);
    }
  };

  // Section accordion state (Default expanded so all tabs are accessible)
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    utama: true,
    produksi: true,
    belajar: true,
    studio: true,
    engine: true,
    administrasi: true,
    pengaturan: true,
    kontrol: true,
    kurikulum: true,
    ai: true,
    cms: true,
  });

  const toggleSection = (key: string) => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  // ====================================================================
  // RBAC NAVIGATION DATA: DENTSWEB MOTION (ONELINEMOTION ARCHITECTURE)
  // ====================================================================

  // 1. MEMBER SECTIONS (LMS FITUR MURID: KELAS, RACIK, VAULT, GAYA, VFX)
  const memberSections: NavSection[] = [
    {
      title: "UTAMA",
      key: "utama",
      items: [{ id: "beranda", label: "Beranda", icon: Home }],
    },
    {
      title: "BELAJAR",
      key: "belajar",
      items: [
        { id: "kelas", label: "Kurikulum (8 Modul)", icon: Layers },
        { id: "kamus", label: "Kamus Motion", icon: BookA },
      ],
    },
    {
      title: "STUDIO & ASSETS",
      key: "studio",
      items: [
        { id: "racik", label: "Racik Studio", icon: Sparkles },
        { id: "prompts", label: "56 Prompts Vault", icon: Terminal },
        { id: "styles", label: "88 Styles Lab", icon: Palette },
        { id: "efek", label: "51 VFX Pustaka", icon: Film },
      ],
    },
    {
      title: "ENGINE & AKUN",
      key: "engine",
      items: [
        { id: "updates", label: "Changelog v2.3.0", icon: History },
        { id: "akun", label: "Akun Saya", icon: User },
      ],
    },
  ];

  // 2. SUPERADMIN SECTIONS (PERSIS GBR 1 & 2: UTAMA, PRODUKSI, BELAJAR, STUDIO, ENGINE DESKTOP, ADMINISTRASI (01-14), PENGATURAN)
  const superadminSections: NavSection[] = [
    {
      title: "UTAMA",
      key: "utama",
      items: [{ id: "beranda", label: "Beranda", icon: Home }],
    },
    {
      title: "PRODUKSI",
      key: "produksi",
      items: [
        { id: "buat-konten", label: "Buat Konten", icon: Plus },
        { id: "progress", label: "Progress", icon: Zap },
        { id: "hasil", label: "Hasil", icon: LayoutGrid },
        { id: "sosial-media", label: "Sosial Media", icon: Upload },
      ],
    },
    {
      title: "BELAJAR",
      key: "belajar",
      items: [
        { id: "curriculum", label: "Kurikulum (25 Lesson)", icon: Layers },
        { id: "kamus", label: "Kamus Motion", icon: BookA },
      ],
    },
    {
      title: "STUDIO",
      key: "studio",
      items: [
        { id: "styles", label: "Katalog 88 Gaya", icon: Palette },
        { id: "presets", label: "10 Studio Presets", icon: Mic },
      ],
    },
    {
      title: "ADMINISTRASI",
      key: "administrasi",
      items: [
        { id: "admin-members", label: "Member & Kantor Virtual", icon: Users },
        { id: "discounts", label: "Kupon Diskon SumoPod", icon: Tag },
        { id: "pricing", label: "Paket & Diskon", icon: DollarSign },
        { id: "admin-licenses", label: "Lisensi & Device HWID", icon: Folder },
        { id: "admin-workflows", label: "Pipeline Orchestrator", icon: Box },
        { id: "googleai", label: "Google AI Toolkit", icon: Sparkles },
        { id: "telemetry", label: "Upstash Redis Telemetri", icon: Database },
        { id: "admin-system", label: "Sistem & Queue", icon: Server },
      ],
    },
    {
      title: "PENGATURAN",
      key: "pengaturan",
      items: [
        { id: "pengaturan", label: "Pengaturan", icon: Settings },
        { id: "faqs", label: "Bantuan", icon: HelpCircle },
      ],
    },
  ];

  const sections = role === "superadmin" ? superadminSections : memberSections;
  const displayName = userName || (role === "superadmin" ? "Superadmin" : "Member");
  const avatarInitials =
    role === "superadmin"
      ? "SU"
      : (displayName.trim().slice(0, 2).toUpperCase() || "MB");

  const isItemActive = (id: string) => {
    if (activeTab === id) return true;
    if (activeTab === "overview" && id === "beranda") return true;
    if (activeTab === "admin-curriculum" && id === "curriculum") return true;
    if (activeTab === "admin-googleai" && id === "googleai") return true;
    if (activeTab === "admin-telemetry" && id === "telemetry") return true;
    if (activeTab === "admin-pricing" && id === "pricing") return true;
    return false;
  };

  return (
    <aside
      style={{
        width: isCollapsed ? "72px" : "268px",
        height: "100vh",
        position: "fixed",
        top: 0,
        left: 0,
        zIndex: 50,
        background: "var(--surface, #FAF8F5)",
        borderRight: "1.5px solid var(--hair, rgba(28, 36, 48, 0.12))",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        transition: "width 0.22s cubic-bezier(0.16, 1, 0.3, 1)",
        fontFamily: "var(--f-body, system-ui, sans-serif)",
        userSelect: "none",
        boxShadow: "2px 0 12px rgba(0,0,0,0.02)",
      }}
    >
      {/* ========================================================= */}
      {/* TOP HEADER & LOGO                                         */}
      {/* ========================================================= */}
      <div
        style={{
          padding: isCollapsed ? "16px 8px 12px" : "18px 16px 14px",
          borderBottom: "1px solid var(--hair, rgba(28, 36, 48, 0.08))",
        }}
      >
        {!isCollapsed ? (
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <Link
              href={role === "superadmin" ? "/admin" : "/kelas"}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "10px",
                textDecoration: "none",
                color: "var(--ink, #1C2430)",
              }}
            >
              <div
                style={{
                  width: "42px",
                  height: "42px",
                  borderRadius: "12px",
                  background: "#0B1028",
                  border: "1.5px solid #1C2430",
                  display: "grid",
                  placeItems: "center",
                  overflow: "hidden",
                  boxShadow: "0 2px 6px rgba(0,0,0,0.15)",
                  flexShrink: 0,
                }}
              >
                <img
                  src="/dentsweb-logo.svg"
                  alt="DentsWeb Logo"
                  style={{ width: "32px", height: "32px", objectFit: "contain" }}
                />
              </div>

              <div style={{ display: "flex", flexDirection: "column" }}>
                <span
                  style={{
                    fontSize: "14.5px",
                    fontWeight: 800,
                    letterSpacing: "0.02em",
                    lineHeight: 1.15,
                    color: "var(--ink, #1C2430)",
                    fontFamily: "var(--f-display, system-ui)",
                  }}
                >
                  DENTSWEB STUDIO
                </span>
                <span style={{ fontSize: "11px", fontWeight: 700, color: "var(--muted, #6B7280)" }}>
                  {role === "superadmin" ? "Superadmin Desktop" : "Studio Member LMS"}
                </span>
              </div>
            </Link>

            {/* COLLAPSE BUTTON [<] */}
            <button
              type="button"
              onClick={toggleCollapsed}
              title="Tutup Sidebar"
              style={{
                width: "32px",
                height: "32px",
                borderRadius: "10px",
                border: "1.5px solid var(--hair, rgba(28, 36, 48, 0.18))",
                background: "var(--surface, #FFFFFF)",
                display: "grid",
                placeItems: "center",
                cursor: "pointer",
                color: "var(--ink, #1C2430)",
                boxShadow: "0 1px 2px rgba(0,0,0,0.05)",
                flexShrink: 0,
              }}
            >
              <PanelLeftClose style={{ width: "16px", height: "16px" }} />
            </button>
          </div>
        ) : (
          /* COLLAPSED HEADER (GBR 2) */
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "10px" }}>
            <Link
              href={role === "superadmin" ? "/admin" : "/kelas"}
              style={{
                width: "42px",
                height: "42px",
                borderRadius: "12px",
                background: "#0B1028",
                border: "1.5px solid #1C2430",
                display: "grid",
                placeItems: "center",
                overflow: "hidden",
                boxShadow: "0 2px 6px rgba(0,0,0,0.15)",
                textDecoration: "none",
              }}
            >
              <img
                src="/dentsweb-logo.svg"
                alt="Logo"
                style={{ width: "32px", height: "32px", objectFit: "contain" }}
              />
            </Link>

            {/* EXPAND BUTTON [>] WITH BORDER */}
            <button
              type="button"
              onClick={toggleCollapsed}
              title="Buka Sidebar"
              style={{
                width: "42px",
                height: "42px",
                borderRadius: "12px",
                border: "2px solid #926315",
                background: "var(--surface, #FFFFFF)",
                display: "grid",
                placeItems: "center",
                cursor: "pointer",
                color: "#926315",
                boxShadow: "0 2px 4px rgba(146, 99, 21, 0.12)",
              }}
            >
              <PanelLeftOpen style={{ width: "18px", height: "18px" }} />
            </button>
          </div>
        )}
      </div>

      {/* ========================================================= */}
      {/* SCROLLABLE MENU SECTIONS                                  */}
      {/* ========================================================= */}
      <div
        style={{
          flex: 1,
          overflowY: "auto",
          padding: isCollapsed ? "10px 8px" : "14px 12px",
          display: "flex",
          flexDirection: "column",
          gap: isCollapsed ? "6px" : "12px",
        }}
      >
        {!isCollapsed ? (
          /* EXPANDED ACCORDION VIEW */
          sections.map((section) => {
            const isOpen = openSections[section.key] ?? true;

            return (
              <div key={section.key}>
                <button
                  type="button"
                  onClick={() => toggleSection(section.key)}
                  style={{
                    width: "100%",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: "5px 8px",
                    background: "none",
                    border: "none",
                    cursor: "pointer",
                    marginBottom: "4px",
                  }}
                >
                  <span
                    style={{
                      fontSize: "11px",
                      fontWeight: 800,
                      letterSpacing: "0.08em",
                      color: section.key === "administrasi" || section.key === "kurikulum" || section.key === "ai" ? "#926315" : "var(--muted, #6B7280)",
                      textTransform: "uppercase",
                    }}
                  >
                    {section.title}
                  </span>
                  {isOpen ? (
                    <ChevronDown style={{ width: "13px", height: "13px", color: "var(--muted, #9CA3AF)" }} />
                  ) : (
                    <ChevronRight style={{ width: "13px", height: "13px", color: "var(--muted, #9CA3AF)" }} />
                  )}
                </button>

                {isOpen && (
                  <div style={{ display: "grid", gap: "3px" }}>
                    {section.items.map((item) => {
                      const Icon = item.icon;
                      const active = isItemActive(item.id);

                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => onSelectTab(item.id)}
                          style={{
                            width: "100%",
                            padding: "9px 12px",
                            borderRadius: "12px",
                            border: active ? "1.5px solid #784E00" : "1.5px solid transparent",
                            background: active ? "#926315" : "transparent",
                            boxShadow: active ? "0 3px 8px rgba(146, 99, 21, 0.28)" : "none",
                            color: active ? "#FFFFFF" : "var(--ink, #2E3846)",
                            display: "flex",
                            alignItems: "center",
                            gap: "10px",
                            cursor: "pointer",
                            fontWeight: active ? 800 : 600,
                            fontSize: "13.5px",
                            textAlign: "left",
                            transition: "all 0.12s ease",
                          }}
                        >
                          <Icon
                            style={{
                              width: "18px",
                              height: "18px",
                              color: active ? "#FFFFFF" : "var(--muted, #6B7280)",
                              flexShrink: 0,
                            }}
                          />
                          <span
                            style={{
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                              whiteSpace: "nowrap",
                              flex: 1,
                            }}
                          >
                            {item.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })
        ) : (
          /* COLLAPSED RAIL VIEW (72px) */
          <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
            {sections.map((section, sIdx) => (
              <div key={section.key}>
                {sIdx > 0 && (
                  <div
                    style={{
                      height: "1px",
                      background: "var(--hair, rgba(28,36,48,0.12))",
                      margin: "6px 8px",
                    }}
                  />
                )}
                <div style={{ display: "flex", flexDirection: "column", gap: "4px", alignItems: "center" }}>
                  {section.items.map((item) => {
                    const Icon = item.icon;
                    const active = isItemActive(item.id);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => onSelectTab(item.id)}
                        title={item.label}
                        style={{
                          width: "44px",
                          height: "44px",
                          borderRadius: "12px",
                          border: active ? "2px solid #784E00" : "1.5px solid transparent",
                          background: active ? "#926315" : "transparent",
                          boxShadow: active ? "0 3px 8px rgba(146, 99, 21, 0.3)" : "none",
                          display: "grid",
                          placeItems: "center",
                          cursor: "pointer",
                          color: active ? "#FFFFFF" : "var(--muted, #555F6D)",
                        }}
                      >
                        <Icon style={{ width: "20px", height: "20px" }} />
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ========================================================= */}
      {/* THEME PICKER POPUP (5 PILIHAN WARNA DARK + LIGHT)        */}
      {/* ========================================================= */}
      {showThemePicker && (
        <div
          ref={themePickerRef}
          style={{
            position: "absolute",
            bottom: "75px",
            left: isCollapsed ? "76px" : "16px",
            width: "236px",
            background: "var(--surface, #FFFFFF)",
            borderRadius: "16px",
            border: "2px solid var(--hair, #1C2430)",
            boxShadow: "0 8px 24px rgba(0,0,0,0.18)",
            padding: "12px",
            zIndex: 100,
          }}
        >
          <div style={{ fontSize: "12px", fontWeight: 800, color: "var(--ink)", marginBottom: "8px" }}>
            Pilih Tema Tampilan
          </div>
          <div style={{ display: "grid", gap: "5px" }}>
            {THEME_PALETTES.map((pal) => {
              const isSelected =
                currentTheme === pal.id ||
                (pal.id === "blue-cyan-light" && (currentTheme === "dark" || currentTheme === "dark-blue-cyan" || currentTheme === "blue-cyan")) ||
                (pal.id === "caramel-light" && (currentTheme === "dark-caramel" || currentTheme === "caramel")) ||
                (pal.id === "coklat-light" && (currentTheme === "dark-coklat" || currentTheme === "coklat")) ||
                (pal.id === "moca-light" && (currentTheme === "dark-moca" || currentTheme === "moca")) ||
                (pal.id === "cream-light" && (currentTheme === "dark-cream" || currentTheme === "cream"));
              return (
                <button
                  key={pal.id}
                  type="button"
                  onClick={() => selectTheme(pal.id)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: "6px 10px",
                    borderRadius: "10px",
                    border: isSelected ? "1.5px solid #926315" : "1px solid transparent",
                    background: isSelected ? "var(--well, rgba(146, 99, 21, 0.12))" : "transparent",
                    cursor: "pointer",
                    fontSize: "12.5px",
                    fontWeight: isSelected ? 800 : 600,
                    color: "var(--ink)",
                    textAlign: "left",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <span
                      style={{
                        width: "16px",
                        height: "16px",
                        borderRadius: "50%",
                        background: pal.bg,
                        border: `1.5px solid ${pal.color}`,
                        display: "inline-block",
                      }}
                    />
                    <span>{pal.name}</span>
                  </div>
                  {isSelected && <Check style={{ width: "14px", height: "14px", color: "#926315" }} />}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* BOTTOM FOOTER: AVATAR SU, THEME PALETTE, LOGOUT          */}
      {/* ========================================================= */}
      <div
        style={{
          padding: isCollapsed ? "12px 6px" : "12px 14px",
          borderTop: "1px solid var(--hair, rgba(28, 36, 48, 0.08))",
          background: "var(--well, #F4F1EA)",
        }}
      >
        {!isCollapsed ? (
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "10px", overflow: "hidden" }}>
              <div
                style={{
                  width: "40px",
                  height: "40px",
                  borderRadius: "12px",
                  background: "#E8DFC8",
                  border: "1.5px solid #926315",
                  display: "grid",
                  placeItems: "center",
                  fontWeight: 800,
                  fontSize: "14px",
                  color: "#926315",
                  flexShrink: 0,
                }}
              >
                {avatarInitials}
              </div>

              <div style={{ display: "flex", flexDirection: "column", overflow: "hidden" }}>
                <span
                  style={{
                    fontSize: "13px",
                    fontWeight: 800,
                    color: "var(--ink, #1C2430)",
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                  }}
                  title={userEmail || displayName}
                >
                  {displayName}
                </span>
                <span
                  style={{
                    fontSize: "10px",
                    fontWeight: 800,
                    letterSpacing: "0.04em",
                    color: "#926315",
                    background: "#F5EAD4",
                    padding: "1px 6px",
                    borderRadius: "4px",
                    width: "fit-content",
                    marginTop: "2px",
                  }}
                >
                  {role.toUpperCase()}
                </span>
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
              {/* THEME TOGGLE / PALETTE BUTTON */}
              <button
                type="button"
                onClick={() => setShowThemePicker(!showThemePicker)}
                title="Ganti Tema (6 Pilihan Lembut & Cerah)"
                style={{
                  width: "32px",
                  height: "32px",
                  borderRadius: "8px",
                  border: "1px solid var(--hair, rgba(28,36,48,0.15))",
                  background: "var(--surface, #FFFFFF)",
                  display: "grid",
                  placeItems: "center",
                  cursor: "pointer",
                  color: "var(--ink, #1C2430)",
                }}
              >
                {currentTheme === "light" ? (
                  <Sun style={{ width: "15px", height: "15px", color: "#F59E0B" }} />
                ) : (
                  <Moon style={{ width: "15px", height: "15px", color: "#38BDF8" }} />
                )}
              </button>

              {onLogout && (
                <button
                  type="button"
                  onClick={onLogout}
                  title="Keluar"
                  style={{
                    width: "32px",
                    height: "32px",
                    borderRadius: "8px",
                    border: "1px solid var(--hair, rgba(28,36,48,0.15))",
                    background: "var(--surface, #FFFFFF)",
                    display: "grid",
                    placeItems: "center",
                    cursor: "pointer",
                    color: "#991B1B",
                  }}
                >
                  <LogOut style={{ width: "15px", height: "15px" }} />
                </button>
              )}
            </div>
          </div>
        ) : (
          /* COLLAPSED FOOTER (GBR 2) */
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "8px" }}>
            <div
              style={{
                width: "42px",
                height: "42px",
                borderRadius: "12px",
                background: "#E8DFC8",
                border: "1.5px solid #926315",
                display: "grid",
                placeItems: "center",
                fontWeight: 800,
                fontSize: "14px",
                color: "#926315",
              }}
              title={userEmail || displayName}
            >
              {avatarInitials}
            </div>

            <button
              type="button"
              onClick={() => setShowThemePicker(!showThemePicker)}
              title="Ganti Tema (6 Pilihan Lembut & Cerah)"
              style={{
                width: "38px",
                height: "38px",
                borderRadius: "10px",
                border: "1px solid var(--hair, rgba(28,36,48,0.15))",
                background: "var(--surface, #FFFFFF)",
                display: "grid",
                placeItems: "center",
                cursor: "pointer",
                color: "var(--ink, #1C2430)",
              }}
            >
              {currentTheme === "light" ? (
                <Sun style={{ width: "16px", height: "16px", color: "#F59E0B" }} />
              ) : (
                <Moon style={{ width: "16px", height: "16px", color: "#38BDF8" }} />
              )}
            </button>

            {onLogout && (
              <button
                type="button"
                onClick={onLogout}
                title="Keluar"
                style={{
                  width: "38px",
                  height: "38px",
                  borderRadius: "10px",
                  border: "1px solid var(--hair, rgba(28,36,48,0.15))",
                  background: "var(--surface, #FFFFFF)",
                  display: "grid",
                  placeItems: "center",
                  cursor: "pointer",
                  color: "#991B1B",
                }}
              >
                <LogOut style={{ width: "16px", height: "16px" }} />
              </button>
            )}
          </div>
        )}
      </div>
    </aside>
  );
}
