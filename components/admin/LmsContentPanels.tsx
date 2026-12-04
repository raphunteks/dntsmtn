"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  BookA,
  Edit3,
  History,
  Palette,
  Plus,
  RefreshCw,
  Save,
  Search,
  Sparkles,
  Trash2,
  Wand2,
  X,
} from "lucide-react";
import type {
  EffectItem,
  KamusItem,
  PromptItem,
  StyleItem,
  UpdateItem,
} from "@/data/lms-data";

export interface AdminNotifyProps {
  onNotify: (msg: { type: "success" | "error"; text: string }) => void;
  onCountChange?: (count: number) => void;
}

type LmsResource = "styles" | "prompts" | "dictionary" | "vfx" | "updates";

const PROMPT_STAGES: PromptItem["stage"][] = [
  "Brief",
  "Naskah",
  "Suara",
  "Animasi",
  "Revisi",
  "Render",
];

const STAGE_BADGE_COLORS: Record<PromptItem["stage"], { bg: string; text: string }> = {
  Brief: { bg: "#FEF08A", text: "#1C2430" },
  Naskah: { bg: "#BAE6FD", text: "#0C4A6E" },
  Suara: { bg: "#DDD6FE", text: "#4C1D95" },
  Animasi: { bg: "#C3F53C", text: "#1C2430" },
  Revisi: { bg: "#FED7AA", text: "#7C2D12" },
  Render: { bg: "#BBF7D0", text: "#14532D" },
};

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

const FORM_CARD_STYLE: React.CSSProperties = {
  background: "#FFFFFF",
  borderRadius: "20px",
  border: "2.5px solid #1C2430",
  boxShadow: "4px 4px 0px #1C2430",
  padding: "22px",
  display: "grid",
  gap: "14px",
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

function extractResourceList<T>(payload: unknown, resource: LmsResource): T[] {
  if (!payload || typeof payload !== "object") return [];
  const rec = payload as Record<string, unknown>;
  if (Array.isArray(rec.data)) return rec.data as T[];
  if (Array.isArray(rec.items)) return rec.items as T[];
  if (rec.data && typeof rec.data === "object") {
    const nested = (rec.data as Record<string, unknown>)[resource];
    if (Array.isArray(nested)) return nested as T[];
  }
  return [];
}

async function fetchLmsResource<T>(resource: LmsResource): Promise<T[]> {
  const res = await fetch(`/api/lms/content?resource=${resource}`, { cache: "no-store" });
  const json = (await res.json().catch(() => null)) as Record<string, unknown> | null;
  if (!res.ok || !json?.ok) {
    const msg =
      typeof json?.message === "string"
        ? json.message
        : typeof json?.error === "string"
        ? json.error
        : `Gagal memuat data ${resource}.`;
    throw new Error(msg);
  }
  return extractResourceList<T>(json, resource);
}

async function mutateLmsResource<T extends { id: string }>(
  resource: LmsResource,
  body: { action: "upsert"; item: T } | { action: "delete"; id: string }
): Promise<{ list?: T[]; item?: T; message?: string }> {
  const res = await fetch("/api/lms/content", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ resource, ...body }),
  });
  const json = (await res.json().catch(() => null)) as Record<string, unknown> | null;
  if (!res.ok || !json?.ok) {
    const msg =
      typeof json?.message === "string"
        ? json.message
        : typeof json?.error === "string"
        ? json.error
        : `Gagal menyimpan perubahan ${resource}.`;
    throw new Error(msg);
  }
  const list = Array.isArray(json.data)
    ? (json.data as T[])
    : Array.isArray(json.items)
    ? (json.items as T[])
    : undefined;
  const item =
    json.item && typeof json.item === "object"
      ? (json.item as T)
      : json.data && !Array.isArray(json.data) && typeof json.data === "object"
      ? (json.data as T)
      : undefined;
  return {
    list,
    item,
    message: typeof json.message === "string" ? json.message : undefined,
  };
}

function upsertInArray<T extends { id: string }>(arr: T[], item: T): T[] {
  const exists = arr.some((x) => x.id === item.id);
  return exists ? arr.map((x) => (x.id === item.id ? item : x)) : [item, ...arr];
}

/* ============================================================================
 * 1. ADMIN STYLES PANEL (88 Styles Lab)
 * ============================================================================ */

interface StyleFormState {
  id: string | null;
  name: string;
  category: string;
  useCase: string;
  prompt: string;
  image: string;
}

const EMPTY_STYLE_FORM: StyleFormState = {
  id: null,
  name: "",
  category: "",
  useCase: "",
  prompt: "",
  image: "",
};

export function AdminStylesPanel({ onNotify, onCountChange }: AdminNotifyProps) {
  const [items, setItems] = useState<StyleItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [query, setQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("Semua");
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<StyleFormState>(EMPTY_STYLE_FORM);

  const notifyRef = useRef(onNotify);
  const countRef = useRef(onCountChange);
  notifyRef.current = onNotify;
  countRef.current = onCountChange;

  const loadItems = useCallback(async () => {
    setLoading(true);
    try {
      const list = await fetchLmsResource<StyleItem>("styles");
      setItems(list);
      countRef.current?.(list.length);
    } catch (err: unknown) {
      notifyRef.current({
        type: "error",
        text: err instanceof Error ? err.message : "Gagal memuat katalog gaya visual.",
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadItems();
  }, [loadItems]);

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const item of items) {
      if (item.category?.trim()) set.add(item.category.trim());
    }
    return ["Semua", ...Array.from(set).sort((a, b) => a.localeCompare(b))];
  }, [items]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (selectedCategory !== "Semua" && item.category !== selectedCategory) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.useCase.toLowerCase().includes(q) ||
        item.prompt.toLowerCase().includes(q)
      );
    });
  }, [items, query, selectedCategory]);

  const openCreate = () => {
    setForm(EMPTY_STYLE_FORM);
    setFormOpen(true);
  };

  const openEdit = (style: StyleItem) => {
    setForm({
      id: style.id,
      name: style.name,
      category: style.category,
      useCase: style.useCase,
      prompt: style.prompt,
      image: style.image || "",
    });
    setFormOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.category.trim() || !form.prompt.trim()) {
      notifyRef.current({ type: "error", text: "Nama gaya, kategori, dan prompt wajib diisi." });
      return;
    }

    const existing = form.id ? items.find((i) => i.id === form.id) : undefined;
    const item: StyleItem = {
      ...(existing ? { troubleshooting: existing.troubleshooting } : {}),
      id: form.id || `style-${Date.now()}`,
      name: form.name.trim(),
      category: form.category.trim(),
      useCase: form.useCase.trim(),
      prompt: form.prompt.trim(),
      image: form.image.trim(),
    };

    setSaving(true);
    try {
      const res = await mutateLmsResource<StyleItem>("styles", { action: "upsert", item });
      const next = res.list ?? upsertInArray(items, res.item ?? item);
      setItems(next);
      countRef.current?.(next.length);
      setForm(EMPTY_STYLE_FORM);
      setFormOpen(false);
      notifyRef.current({
        type: "success",
        text: res.message || `Gaya visual "${item.name}" berhasil disimpan.`,
      });
    } catch (err: unknown) {
      notifyRef.current({
        type: "error",
        text: err instanceof Error ? err.message : "Gagal menyimpan gaya visual.",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (style: StyleItem) => {
    if (!window.confirm(`Hapus gaya visual "${style.name}"?`)) return;
    try {
      const res = await mutateLmsResource<StyleItem>("styles", { action: "delete", id: style.id });
      const next = res.list ?? items.filter((x) => x.id !== style.id);
      setItems(next);
      countRef.current?.(next.length);
      if (form.id === style.id) {
        setForm(EMPTY_STYLE_FORM);
        setFormOpen(false);
      }
      notifyRef.current({
        type: "success",
        text: res.message || `Gaya visual "${style.name}" berhasil dihapus.`,
      });
    } catch (err: unknown) {
      notifyRef.current({
        type: "error",
        text: err instanceof Error ? err.message : "Gagal menghapus gaya visual.",
      });
    }
  };

  return (
    <div style={{ display: "grid", gap: "20px" }}>
      {/* Header Banner */}
      <div style={BANNER_STYLE}>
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
            <Palette style={{ width: "14px", height: "14px" }} />
            Sinkron ke Member · 88 Styles Lab &amp; Racik Studio
          </div>
          <h1 style={{ fontSize: "26px", fontWeight: 800, letterSpacing: "-0.03em", color: "#1C2430", margin: 0 }}>
            Katalog Gaya Visual ({items.length} Gaya)
          </h1>
          <p style={{ fontSize: "14px", color: "#555F6D", marginTop: "4px", marginBottom: 0 }}>
            Tambah, ubah, atau hapus resep gaya visual. Perubahan langsung sinkron ke halaman Member LMS.
          </p>
        </div>

        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
          <button
            type="button"
            onClick={() => void loadItems()}
            disabled={loading}
            style={{ ...SECONDARY_BTN_STYLE, padding: "10px 14px", borderRadius: "12px" }}
          >
            <RefreshCw style={{ width: "15px", height: "15px" }} />
            Muat Ulang
          </button>
          <button type="button" onClick={openCreate} style={PRIMARY_BTN_STYLE}>
            <Plus style={{ width: "16px", height: "16px" }} />
            + Tambah Gaya Baru
          </button>
        </div>
      </div>

      {/* Add / Edit Form */}
      {formOpen && (
        <form onSubmit={handleSave} style={FORM_CARD_STYLE}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "10px" }}>
            <h2 style={{ fontSize: "17px", fontWeight: 800, color: "#1C2430", margin: 0 }}>
              {form.id ? "Edit Gaya Visual" : "Tambah Gaya Visual Baru"}
            </h2>
            <button
              type="button"
              onClick={() => {
                setFormOpen(false);
                setForm(EMPTY_STYLE_FORM);
              }}
              style={SECONDARY_BTN_STYLE}
              aria-label="Tutup form gaya"
            >
              <X style={{ width: "14px", height: "14px" }} />
              Batal
            </button>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "14px" }}>
            <div>
              <label style={LABEL_STYLE} htmlFor="style-name">Nama Gaya *</label>
              <input
                id="style-name"
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Contoh: Isometrik 3D Clean"
                style={INPUT_STYLE}
              />
            </div>

            <div>
              <label style={LABEL_STYLE} htmlFor="style-category">Kategori *</label>
              <input
                id="style-category"
                type="text"
                required
                list="admin-style-categories"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                placeholder="Contoh: 3D & Isometrik"
                style={INPUT_STYLE}
              />
              <datalist id="admin-style-categories">
                {categories.filter((c) => c !== "Semua").map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </div>

            <div>
              <label style={LABEL_STYLE} htmlFor="style-image">URL / Path Gambar (Opsional)</label>
              <input
                id="style-image"
                type="text"
                value={form.image}
                onChange={(e) => setForm({ ...form, image: e.target.value })}
                placeholder="/presets/lowpoly.jpg atau https://..."
                style={INPUT_STYLE}
              />
            </div>
          </div>

          <div>
            <label style={LABEL_STYLE} htmlFor="style-usecase">Cocok Untuk (Use Case)</label>
            <input
              id="style-usecase"
              type="text"
              value={form.useCase}
              onChange={(e) => setForm({ ...form, useCase: e.target.value })}
              placeholder="Contoh: Video explainer teknologi, bongkar produk, atau edukasi visual"
              style={INPUT_STYLE}
            />
          </div>

          <div>
            <label style={LABEL_STYLE} htmlFor="style-prompt">Formula Prompt *</label>
            <textarea
              id="style-prompt"
              required
              rows={4}
              value={form.prompt}
              onChange={(e) => setForm({ ...form, prompt: e.target.value })}
              placeholder="Tuliskan prompt gaya visual lengkap..."
              style={{ ...INPUT_STYLE, fontFamily: "var(--f-mono, monospace)", resize: "vertical" }}
            />
          </div>

          <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px" }}>
            <button
              type="submit"
              disabled={saving}
              style={{ ...PRIMARY_BTN_STYLE, opacity: saving ? 0.65 : 1 }}
            >
              <Save style={{ width: "15px", height: "15px" }} />
              {saving ? "Menyimpan..." : form.id ? "Simpan Perubahan" : "Simpan Gaya Baru"}
            </button>
          </div>
        </form>
      )}

      {/* Search & Category Filter Bar */}
      <div
        style={{
          background: "#FFFFFF",
          borderRadius: "18px",
          border: "2px solid #1C2430",
          boxShadow: "3px 3px 0px #1C2430",
          padding: "16px",
          display: "grid",
          gap: "12px",
        }}
      >
        <div style={{ position: "relative" }}>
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
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari nama gaya, kategori, use case, atau kata kunci prompt..."
            style={{ ...INPUT_STYLE, paddingLeft: "38px" }}
          />
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
          {categories.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                style={{
                  padding: "6px 12px",
                  borderRadius: "999px",
                  border: "1.5px solid #1C2430",
                  background: active ? "#1C2430" : "#FAF8F5",
                  color: active ? "#C3F53C" : "#1C2430",
                  fontSize: "12px",
                  fontWeight: 800,
                  cursor: "pointer",
                }}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* Cards Grid */}
      {loading ? (
        <div
          style={{
            background: "#FFFFFF",
            borderRadius: "18px",
            border: "2px solid #1C2430",
            padding: "32px",
            textAlign: "center",
            color: "#555F6D",
            fontWeight: 700,
          }}
        >
          Memuat katalog gaya visual...
        </div>
      ) : filtered.length === 0 ? (
        <div
          style={{
            background: "#FFFFFF",
            borderRadius: "18px",
            border: "2px solid #1C2430",
            padding: "32px",
            textAlign: "center",
            color: "#555F6D",
            fontWeight: 700,
          }}
        >
          Tidak ada gaya visual yang cocok dengan pencarian.
        </div>
      ) : (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))",
            gap: "16px",
          }}
        >
          {filtered.map((style) => (
            <article
              key={style.id}
              style={{
                background: "#FFFFFF",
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
              <div style={{ display: "grid", gap: "8px" }}>
                <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: "8px" }}>
                  <h3 style={{ fontSize: "15.5px", fontWeight: 800, color: "#1C2430", margin: 0 }}>
                    {style.name}
                  </h3>
                  <span
                    style={{
                      background: "#FFE500",
                      color: "#1C2430",
                      border: "1.5px solid #1C2430",
                      padding: "2px 8px",
                      borderRadius: "6px",
                      fontSize: "11px",
                      fontWeight: 800,
                      flexShrink: 0,
                    }}
                  >
                    {style.category}
                  </span>
                </div>

                {style.useCase && (
                  <p style={{ fontSize: "12.5px", color: "#555F6D", margin: 0, lineHeight: 1.45 }}>
                    {style.useCase}
                  </p>
                )}

                <div
                  style={{
                    background: "#FAF8F5",
                    border: "1.5px solid rgba(28,36,48,0.2)",
                    borderRadius: "10px",
                    padding: "10px",
                    fontFamily: "var(--f-mono, monospace)",
                    fontSize: "11.5px",
                    color: "#1C2430",
                    lineHeight: 1.5,
                    display: "-webkit-box",
                    WebkitLineClamp: 3,
                    WebkitBoxOrient: "vertical",
                    overflow: "hidden",
                  }}
                >
                  {style.prompt}
                </div>
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px", paddingTop: "4px" }}>
                <button type="button" onClick={() => openEdit(style)} style={SECONDARY_BTN_STYLE}>
                  <Edit3 style={{ width: "13px", height: "13px" }} />
                  Edit
                </button>
                <button type="button" onClick={() => void handleDelete(style)} style={DANGER_BTN_STYLE}>
                  <Trash2 style={{ width: "13px", height: "13px" }} />
                  Hapus
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

/* ============================================================================
 * 2. ADMIN PROMPTS PANEL (Prompts Vault)
 * ============================================================================ */

interface PromptFormState {
  id: string | null;
  number: string;
  stage: PromptItem["stage"];
  title: string;
  text: string;
  tags: string;
}

const EMPTY_PROMPT_FORM: PromptFormState = {
  id: null,
  number: "",
  stage: "Brief",
  title: "",
  text: "",
  tags: "",
};

export function AdminPromptsPanel({ onNotify, onCountChange }: AdminNotifyProps) {
  const [items, setItems] = useState<PromptItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [query, setQuery] = useState("");
  const [selectedStage, setSelectedStage] = useState<"Semua" | PromptItem["stage"]>("Semua");
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<PromptFormState>(EMPTY_PROMPT_FORM);

  const notifyRef = useRef(onNotify);
  const countRef = useRef(onCountChange);
  notifyRef.current = onNotify;
  countRef.current = onCountChange;

  const loadItems = useCallback(async () => {
    setLoading(true);
    try {
      const list = await fetchLmsResource<PromptItem>("prompts");
      setItems(list);
      countRef.current?.(list.length);
    } catch (err: unknown) {
      notifyRef.current({
        type: "error",
        text: err instanceof Error ? err.message : "Gagal memuat Prompts Vault.",
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadItems();
  }, [loadItems]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (selectedStage !== "Semua" && item.stage !== selectedStage) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.text.toLowerCase().includes(q) ||
        item.number.toLowerCase().includes(q) ||
        item.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [items, query, selectedStage]);

  const openCreate = () => {
    const nextNum = String(items.length + 1).padStart(2, "0");
    setForm({ ...EMPTY_PROMPT_FORM, number: nextNum });
    setFormOpen(true);
  };

  const openEdit = (p: PromptItem) => {
    setForm({
      id: p.id,
      number: p.number,
      stage: p.stage,
      title: p.title,
      text: p.text,
      tags: p.tags.join(", "),
    });
    setFormOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || !form.text.trim()) {
      notifyRef.current({ type: "error", text: "Judul dan isi prompt wajib diisi." });
      return;
    }

    const parsedTags = form.tags
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

    const item: PromptItem = {
      id: form.id || `prompt-${Date.now()}`,
      number: form.number.trim() || String(items.length + 1).padStart(2, "0"),
      stage: form.stage,
      title: form.title.trim(),
      text: form.text.trim(),
      tags: parsedTags,
    };

    setSaving(true);
    try {
      const res = await mutateLmsResource<PromptItem>("prompts", { action: "upsert", item });
      const next = res.list ?? upsertInArray(items, res.item ?? item);
      setItems(next);
      countRef.current?.(next.length);
      setForm(EMPTY_PROMPT_FORM);
      setFormOpen(false);
      notifyRef.current({
        type: "success",
        text: res.message || `Prompt #${item.number} "${item.title}" berhasil disimpan.`,
      });
    } catch (err: unknown) {
      notifyRef.current({
        type: "error",
        text: err instanceof Error ? err.message : "Gagal menyimpan prompt.",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (p: PromptItem) => {
    if (!window.confirm(`Hapus prompt #${p.number} "${p.title}"?`)) return;
    try {
      const res = await mutateLmsResource<PromptItem>("prompts", { action: "delete", id: p.id });
      const next = res.list ?? items.filter((x) => x.id !== p.id);
      setItems(next);
      countRef.current?.(next.length);
      if (form.id === p.id) {
        setForm(EMPTY_PROMPT_FORM);
        setFormOpen(false);
      }
      notifyRef.current({
        type: "success",
        text: res.message || `Prompt "${p.title}" berhasil dihapus.`,
      });
    } catch (err: unknown) {
      notifyRef.current({
        type: "error",
        text: err instanceof Error ? err.message : "Gagal menghapus prompt.",
      });
    }
  };

  return (
    <div style={{ display: "grid", gap: "20px" }}>
      {/* Header Banner */}
      <div style={BANNER_STYLE}>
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
            <Sparkles style={{ width: "14px", height: "14px" }} />
            Sinkron ke Member · Prompts Vault &amp; Racik Studio
          </div>
          <h1 style={{ fontSize: "26px", fontWeight: 800, letterSpacing: "-0.03em", color: "#1C2430", margin: 0 }}>
            Prompts Vault ({items.length} Formula)
          </h1>
          <p style={{ fontSize: "14px", color: "#555F6D", marginTop: "4px", marginBottom: 0 }}>
            Kelola kumpulan formula prompt siap pakai lintas tahapan produksi video motion.
          </p>
        </div>

        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
          <button
            type="button"
            onClick={() => void loadItems()}
            disabled={loading}
            style={{ ...SECONDARY_BTN_STYLE, padding: "10px 14px", borderRadius: "12px" }}
          >
            <RefreshCw style={{ width: "15px", height: "15px" }} />
            Muat Ulang
          </button>
          <button type="button" onClick={openCreate} style={PRIMARY_BTN_STYLE}>
            <Plus style={{ width: "16px", height: "16px" }} />
            + Tambah Prompt Baru
          </button>
        </div>
      </div>

      {/* Add / Edit Form */}
      {formOpen && (
        <form onSubmit={handleSave} style={FORM_CARD_STYLE}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "10px" }}>
            <h2 style={{ fontSize: "17px", fontWeight: 800, color: "#1C2430", margin: 0 }}>
              {form.id ? "Edit Formula Prompt" : "Tambah Formula Prompt Baru"}
            </h2>
            <button
              type="button"
              onClick={() => {
                setFormOpen(false);
                setForm(EMPTY_PROMPT_FORM);
              }}
              style={SECONDARY_BTN_STYLE}
            >
              <X style={{ width: "14px", height: "14px" }} />
              Batal
            </button>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "14px" }}>
            <div>
              <label style={LABEL_STYLE} htmlFor="prompt-number">Nomor Prompt</label>
              <input
                id="prompt-number"
                type="text"
                value={form.number}
                onChange={(e) => setForm({ ...form, number: e.target.value })}
                placeholder="57"
                style={INPUT_STYLE}
              />
            </div>

            <div>
              <label style={LABEL_STYLE} htmlFor="prompt-stage">Tahap (Stage) *</label>
              <select
                id="prompt-stage"
                value={form.stage}
                onChange={(e) => setForm({ ...form, stage: e.target.value as PromptItem["stage"] })}
                style={INPUT_STYLE}
              >
                {PROMPT_STAGES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            <div style={{ gridColumn: "span 2" }}>
              <label style={LABEL_STYLE} htmlFor="prompt-title">Judul Formula *</label>
              <input
                id="prompt-title"
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="Contoh: Hook 3 Detik Anti-Scroll"
                style={INPUT_STYLE}
              />
            </div>
          </div>

          <div>
            <label style={LABEL_STYLE} htmlFor="prompt-text">Isi Prompt *</label>
            <textarea
              id="prompt-text"
              required
              rows={4}
              value={form.text}
              onChange={(e) => setForm({ ...form, text: e.target.value })}
              placeholder="Tuliskan instruksi prompt lengkap..."
              style={{ ...INPUT_STYLE, fontFamily: "var(--f-mono, monospace)", resize: "vertical" }}
            />
          </div>

          <div>
            <label style={LABEL_STYLE} htmlFor="prompt-tags">Tags (pisahkan dengan koma)</label>
            <input
              id="prompt-tags"
              type="text"
              value={form.tags}
              onChange={(e) => setForm({ ...form, tags: e.target.value })}
              placeholder="hook, shorts, beat-sync, edukasi"
              style={INPUT_STYLE}
            />
          </div>

          <div style={{ display: "flex", justifyContent: "flex-end" }}>
            <button type="submit" disabled={saving} style={{ ...PRIMARY_BTN_STYLE, opacity: saving ? 0.65 : 1 }}>
              <Save style={{ width: "15px", height: "15px" }} />
              {saving ? "Menyimpan..." : form.id ? "Simpan Perubahan" : "Simpan Prompt"}
            </button>
          </div>
        </form>
      )}

      {/* Stage Filter & Search */}
      <div
        style={{
          background: "#FFFFFF",
          borderRadius: "18px",
          border: "2px solid #1C2430",
          boxShadow: "3px 3px 0px #1C2430",
          padding: "16px",
          display: "grid",
          gap: "12px",
        }}
      >
        <div style={{ position: "relative" }}>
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
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari judul, nomor, isi prompt, atau tag..."
            style={{ ...INPUT_STYLE, paddingLeft: "38px" }}
          />
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
          {(["Semua", ...PROMPT_STAGES] as const).map((stage) => {
            const active = selectedStage === stage;
            return (
              <button
                key={stage}
                type="button"
                onClick={() => setSelectedStage(stage)}
                style={{
                  padding: "6px 12px",
                  borderRadius: "999px",
                  border: "1.5px solid #1C2430",
                  background: active ? "#1C2430" : "#FAF8F5",
                  color: active ? "#C3F53C" : "#1C2430",
                  fontSize: "12px",
                  fontWeight: 800,
                  cursor: "pointer",
                }}
              >
                {stage}
              </button>
            );
          })}
        </div>
      </div>

      {/* Prompt Cards Grid */}
      {loading ? (
        <div
          style={{
            background: "#FFFFFF",
            borderRadius: "18px",
            border: "2px solid #1C2430",
            padding: "32px",
            textAlign: "center",
            color: "#555F6D",
            fontWeight: 700,
          }}
        >
          Memuat Prompts Vault...
        </div>
      ) : filtered.length === 0 ? (
        <div
          style={{
            background: "#FFFFFF",
            borderRadius: "18px",
            border: "2px solid #1C2430",
            padding: "32px",
            textAlign: "center",
            color: "#555F6D",
            fontWeight: 700,
          }}
        >
          Belum ada formula prompt yang cocok dengan filter.
        </div>
      ) : (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))",
            gap: "16px",
          }}
        >
          {filtered.map((p) => {
            const stageColor = STAGE_BADGE_COLORS[p.stage] ?? { bg: "#EBE6DC", text: "#1C2430" };
            return (
              <article
                key={p.id}
                style={{
                  background: "#FFFFFF",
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
                <div style={{ display: "grid", gap: "10px" }}>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px" }}>
                    <span
                      style={{
                        fontFamily: "var(--f-mono, monospace)",
                        fontWeight: 900,
                        fontSize: "12px",
                        background: "#1C2430",
                        color: "#C3F53C",
                        padding: "3px 8px",
                        borderRadius: "6px",
                      }}
                    >
                      #{p.number}
                    </span>
                    <span
                      style={{
                        background: stageColor.bg,
                        color: stageColor.text,
                        border: "1.5px solid #1C2430",
                        padding: "2px 9px",
                        borderRadius: "999px",
                        fontSize: "11px",
                        fontWeight: 800,
                      }}
                    >
                      {p.stage}
                    </span>
                  </div>

                  <h3 style={{ fontSize: "15.5px", fontWeight: 800, color: "#1C2430", margin: 0 }}>
                    {p.title}
                  </h3>

                  <div
                    style={{
                      background: "#FAF8F5",
                      border: "1.5px solid rgba(28,36,48,0.2)",
                      borderRadius: "10px",
                      padding: "10px",
                      fontFamily: "var(--f-mono, monospace)",
                      fontSize: "12px",
                      color: "#1C2430",
                      lineHeight: 1.55,
                      whiteSpace: "pre-wrap",
                      maxHeight: "140px",
                      overflowY: "auto",
                    }}
                  >
                    {p.text}
                  </div>

                  {p.tags.length > 0 && (
                    <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                      {p.tags.map((tag) => (
                        <span
                          key={tag}
                          style={{
                            fontSize: "11px",
                            fontWeight: 700,
                            background: "#EBE6DC",
                            color: "#1C2430",
                            border: "1px solid rgba(28,36,48,0.25)",
                            padding: "2px 8px",
                            borderRadius: "6px",
                          }}
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px", paddingTop: "4px" }}>
                  <button type="button" onClick={() => openEdit(p)} style={SECONDARY_BTN_STYLE}>
                    <Edit3 style={{ width: "13px", height: "13px" }} />
                    Edit
                  </button>
                  <button type="button" onClick={() => void handleDelete(p)} style={DANGER_BTN_STYLE}>
                    <Trash2 style={{ width: "13px", height: "13px" }} />
                    Hapus
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ============================================================================
 * 3. ADMIN KAMUS & VFX PANEL (Kamus Motion & 51 VFX Pustaka)
 * ============================================================================ */

interface KamusFormState {
  id: string | null;
  term: string;
  category: string;
  definition: string;
  promptSyntax: string;
}

interface VfxFormState {
  id: string | null;
  name: string;
  category: string;
  description: string;
  promptSyntax: string;
}

const EMPTY_KAMUS_FORM: KamusFormState = {
  id: null,
  term: "",
  category: "",
  definition: "",
  promptSyntax: "",
};

const EMPTY_VFX_FORM: VfxFormState = {
  id: null,
  name: "",
  category: "",
  description: "",
  promptSyntax: "",
};

export function AdminKamusVfxPanel({
  onNotify,
  onCountsChange,
}: {
  onNotify: (msg: { type: "success" | "error"; text: string }) => void;
  onCountsChange?: (counts: { kamus: number; vfx: number }) => void;
}) {
  const [subTab, setSubTab] = useState<"kamus" | "vfx">("kamus");
  const [kamus, setKamus] = useState<KamusItem[]>([]);
  const [vfx, setVfx] = useState<EffectItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [kamusQuery, setKamusQuery] = useState("");
  const [vfxQuery, setVfxQuery] = useState("");

  const [kamusFormOpen, setKamusFormOpen] = useState(false);
  const [kamusForm, setKamusForm] = useState<KamusFormState>(EMPTY_KAMUS_FORM);

  const [vfxFormOpen, setVfxFormOpen] = useState(false);
  const [vfxForm, setVfxForm] = useState<VfxFormState>(EMPTY_VFX_FORM);

  const notifyRef = useRef(onNotify);
  const countsRef = useRef(onCountsChange);
  notifyRef.current = onNotify;
  countsRef.current = onCountsChange;

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [kamusList, vfxList] = await Promise.all([
        fetchLmsResource<KamusItem>("dictionary"),
        fetchLmsResource<EffectItem>("vfx"),
      ]);
      setKamus(kamusList);
      setVfx(vfxList);
      countsRef.current?.({ kamus: kamusList.length, vfx: vfxList.length });
    } catch (err: unknown) {
      notifyRef.current({
        type: "error",
        text: err instanceof Error ? err.message : "Gagal memuat data Kamus & VFX.",
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const filteredKamus = useMemo(() => {
    const q = kamusQuery.trim().toLowerCase();
    if (!q) return kamus;
    return kamus.filter(
      (k) =>
        k.term.toLowerCase().includes(q) ||
        k.category.toLowerCase().includes(q) ||
        k.definition.toLowerCase().includes(q) ||
        k.promptSyntax.toLowerCase().includes(q)
    );
  }, [kamus, kamusQuery]);

  const filteredVfx = useMemo(() => {
    const q = vfxQuery.trim().toLowerCase();
    if (!q) return vfx;
    return vfx.filter(
      (e) =>
        e.name.toLowerCase().includes(q) ||
        e.category.toLowerCase().includes(q) ||
        e.description.toLowerCase().includes(q) ||
        e.promptSyntax.toLowerCase().includes(q)
    );
  }, [vfx, vfxQuery]);

  const handleSaveKamus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!kamusForm.term.trim() || !kamusForm.definition.trim()) {
      notifyRef.current({ type: "error", text: "Istilah dan definisi wajib diisi." });
      return;
    }
    const item: KamusItem = {
      id: kamusForm.id || `kamus-${Date.now()}`,
      term: kamusForm.term.trim(),
      category: kamusForm.category.trim() || "Umum",
      definition: kamusForm.definition.trim(),
      promptSyntax: kamusForm.promptSyntax.trim(),
    };
    setSaving(true);
    try {
      const res = await mutateLmsResource<KamusItem>("dictionary", { action: "upsert", item });
      const next = res.list ?? upsertInArray(kamus, res.item ?? item);
      setKamus(next);
      countsRef.current?.({ kamus: next.length, vfx: vfx.length });
      setKamusForm(EMPTY_KAMUS_FORM);
      setKamusFormOpen(false);
      notifyRef.current({
        type: "success",
        text: res.message || `Istilah "${item.term}" berhasil disimpan.`,
      });
    } catch (err: unknown) {
      notifyRef.current({
        type: "error",
        text: err instanceof Error ? err.message : "Gagal menyimpan istilah kamus.",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteKamus = async (km: KamusItem) => {
    if (!window.confirm(`Hapus istilah "${km.term}" dari Kamus Motion?`)) return;
    try {
      const res = await mutateLmsResource<KamusItem>("dictionary", { action: "delete", id: km.id });
      const next = res.list ?? kamus.filter((x) => x.id !== km.id);
      setKamus(next);
      countsRef.current?.({ kamus: next.length, vfx: vfx.length });
      if (kamusForm.id === km.id) {
        setKamusForm(EMPTY_KAMUS_FORM);
        setKamusFormOpen(false);
      }
      notifyRef.current({
        type: "success",
        text: res.message || `Istilah "${km.term}" berhasil dihapus.`,
      });
    } catch (err: unknown) {
      notifyRef.current({
        type: "error",
        text: err instanceof Error ? err.message : "Gagal menghapus istilah kamus.",
      });
    }
  };

  const handleSaveVfx = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!vfxForm.name.trim() || !vfxForm.description.trim()) {
      notifyRef.current({ type: "error", text: "Nama efek VFX dan deskripsi wajib diisi." });
      return;
    }
    const item: EffectItem = {
      id: vfxForm.id || `vfx-${Date.now()}`,
      name: vfxForm.name.trim(),
      category: vfxForm.category.trim() || "VFX",
      description: vfxForm.description.trim(),
      promptSyntax: vfxForm.promptSyntax.trim(),
    };
    setSaving(true);
    try {
      const res = await mutateLmsResource<EffectItem>("vfx", { action: "upsert", item });
      const next = res.list ?? upsertInArray(vfx, res.item ?? item);
      setVfx(next);
      countsRef.current?.({ kamus: kamus.length, vfx: next.length });
      setVfxForm(EMPTY_VFX_FORM);
      setVfxFormOpen(false);
      notifyRef.current({
        type: "success",
        text: res.message || `Efek VFX "${item.name}" berhasil disimpan.`,
      });
    } catch (err: unknown) {
      notifyRef.current({
        type: "error",
        text: err instanceof Error ? err.message : "Gagal menyimpan efek VFX.",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteVfx = async (ef: EffectItem) => {
    if (!window.confirm(`Hapus efek VFX "${ef.name}"?`)) return;
    try {
      const res = await mutateLmsResource<EffectItem>("vfx", { action: "delete", id: ef.id });
      const next = res.list ?? vfx.filter((x) => x.id !== ef.id);
      setVfx(next);
      countsRef.current?.({ kamus: kamus.length, vfx: next.length });
      if (vfxForm.id === ef.id) {
        setVfxForm(EMPTY_VFX_FORM);
        setVfxFormOpen(false);
      }
      notifyRef.current({
        type: "success",
        text: res.message || `Efek VFX "${ef.name}" berhasil dihapus.`,
      });
    } catch (err: unknown) {
      notifyRef.current({
        type: "error",
        text: err instanceof Error ? err.message : "Gagal menghapus efek VFX.",
      });
    }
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
              <BookA style={{ width: "14px", height: "14px" }} />
              Sinkron ke Member · Kamus Motion &amp; 51 VFX Pustaka
            </div>
            <h1 style={{ fontSize: "26px", fontWeight: 800, letterSpacing: "-0.03em", color: "#1C2430", margin: 0 }}>
              Kamus Motion &amp; Pustaka Efek VFX
            </h1>
            <p style={{ fontSize: "14px", color: "#555F6D", marginTop: "4px", marginBottom: 0 }}>
              Kelola glosarium terminologi animasi serta pustaka efek visual &amp; syntax prompt Remotion.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void loadAll()}
            disabled={loading}
            style={{ ...SECONDARY_BTN_STYLE, padding: "10px 14px", borderRadius: "12px" }}
          >
            <RefreshCw style={{ width: "15px", height: "15px" }} />
            Muat Ulang
          </button>
        </div>

        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", paddingTop: "6px" }}>
          <button
            type="button"
            onClick={() => setSubTab("kamus")}
            style={{
              padding: "10px 16px",
              borderRadius: "12px",
              border: "2px solid #1C2430",
              background: subTab === "kamus" ? "#1C2430" : "#FFFFFF",
              color: subTab === "kamus" ? "#C3F53C" : "#1C2430",
              boxShadow: subTab === "kamus" ? "3px 3px 0px #C3F53C" : "2px 2px 0px #1C2430",
              fontWeight: 800,
              fontSize: "13.5px",
              cursor: "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: "7px",
            }}
          >
            <BookA style={{ width: "15px", height: "15px" }} />
            Kamus Motion ({kamus.length})
          </button>

          <button
            type="button"
            onClick={() => setSubTab("vfx")}
            style={{
              padding: "10px 16px",
              borderRadius: "12px",
              border: "2px solid #1C2430",
              background: subTab === "vfx" ? "#1C2430" : "#FFFFFF",
              color: subTab === "vfx" ? "#C3F53C" : "#1C2430",
              boxShadow: subTab === "vfx" ? "3px 3px 0px #C3F53C" : "2px 2px 0px #1C2430",
              fontWeight: 800,
              fontSize: "13.5px",
              cursor: "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: "7px",
            }}
          >
            <Wand2 style={{ width: "15px", height: "15px" }} />
            51 VFX Pustaka ({vfx.length})
          </button>
        </div>
      </div>

      {/* SUB-TAB: KAMUS MOTION */}
      {subTab === "kamus" && (
        <div style={{ display: "grid", gap: "16px" }}>
          <div style={{ display: "flex", gap: "12px", flexWrap: "wrap", alignItems: "center" }}>
            <div style={{ position: "relative", flex: "1 1 260px" }}>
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
                value={kamusQuery}
                onChange={(e) => setKamusQuery(e.target.value)}
                placeholder="Cari istilah motion, kategori, atau syntax prompt..."
                style={{ ...INPUT_STYLE, background: "#FFFFFF", paddingLeft: "38px" }}
              />
            </div>

            <button
              type="button"
              onClick={() => {
                setKamusForm(EMPTY_KAMUS_FORM);
                setKamusFormOpen(true);
              }}
              style={PRIMARY_BTN_STYLE}
            >
              <Plus style={{ width: "16px", height: "16px" }} />
              + Tambah Istilah
            </button>
          </div>

          {kamusFormOpen && (
            <form onSubmit={handleSaveKamus} style={FORM_CARD_STYLE}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <h2 style={{ fontSize: "17px", fontWeight: 800, color: "#1C2430", margin: 0 }}>
                  {kamusForm.id ? "Edit Istilah Kamus Motion" : "Tambah Istilah Kamus Motion"}
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    setKamusFormOpen(false);
                    setKamusForm(EMPTY_KAMUS_FORM);
                  }}
                  style={SECONDARY_BTN_STYLE}
                >
                  <X style={{ width: "14px", height: "14px" }} />
                  Batal
                </button>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "14px" }}>
                <div>
                  <label style={LABEL_STYLE} htmlFor="kamus-term">Istilah (Term) *</label>
                  <input
                    id="kamus-term"
                    type="text"
                    required
                    value={kamusForm.term}
                    onChange={(e) => setKamusForm({ ...kamusForm, term: e.target.value })}
                    placeholder="Contoh: Spring Overshoot"
                    style={INPUT_STYLE}
                  />
                </div>
                <div>
                  <label style={LABEL_STYLE} htmlFor="kamus-cat">Kategori *</label>
                  <input
                    id="kamus-cat"
                    type="text"
                    required
                    value={kamusForm.category}
                    onChange={(e) => setKamusForm({ ...kamusForm, category: e.target.value })}
                    placeholder="Contoh: Fisika Gerak"
                    style={INPUT_STYLE}
                  />
                </div>
              </div>

              <div>
                <label style={LABEL_STYLE} htmlFor="kamus-def">Definisi *</label>
                <textarea
                  id="kamus-def"
                  required
                  rows={3}
                  value={kamusForm.definition}
                  onChange={(e) => setKamusForm({ ...kamusForm, definition: e.target.value })}
                  placeholder="Penjelasan ringkas dan jelas untuk member..."
                  style={{ ...INPUT_STYLE, resize: "vertical" }}
                />
              </div>

              <div>
                <label style={LABEL_STYLE} htmlFor="kamus-syntax">Prompt Syntax</label>
                <input
                  id="kamus-syntax"
                  type="text"
                  value={kamusForm.promptSyntax}
                  onChange={(e) => setKamusForm({ ...kamusForm, promptSyntax: e.target.value })}
                  placeholder='Contoh: "gunakan easing spring overshoot ringan saat kartu masuk"'
                  style={{ ...INPUT_STYLE, fontFamily: "var(--f-mono, monospace)" }}
                />
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end" }}>
                <button type="submit" disabled={saving} style={{ ...PRIMARY_BTN_STYLE, opacity: saving ? 0.65 : 1 }}>
                  <Save style={{ width: "15px", height: "15px" }} />
                  {saving ? "Menyimpan..." : kamusForm.id ? "Simpan Perubahan" : "Simpan Istilah"}
                </button>
              </div>
            </form>
          )}

          {loading ? (
            <div style={{ background: "#FFFFFF", borderRadius: "18px", border: "2px solid #1C2430", padding: "28px", textAlign: "center", fontWeight: 700, color: "#555F6D" }}>
              Memuat Kamus Motion...
            </div>
          ) : filteredKamus.length === 0 ? (
            <div style={{ background: "#FFFFFF", borderRadius: "18px", border: "2px solid #1C2430", padding: "28px", textAlign: "center", fontWeight: 700, color: "#555F6D" }}>
              Tidak ada istilah yang cocok.
            </div>
          ) : (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: "16px" }}>
              {filteredKamus.map((km) => (
                <article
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
                    gap: "12px",
                  }}
                >
                  <div style={{ display: "grid", gap: "8px" }}>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px" }}>
                      <h3 style={{ fontSize: "15.5px", fontWeight: 800, color: "#1C2430", margin: 0 }}>{km.term}</h3>
                      <span
                        style={{
                          background: "#FFE500",
                          border: "1.5px solid #1C2430",
                          padding: "2px 8px",
                          borderRadius: "6px",
                          fontSize: "11px",
                          fontWeight: 800,
                          flexShrink: 0,
                        }}
                      >
                        {km.category}
                      </span>
                    </div>
                    <p style={{ fontSize: "13px", color: "#555F6D", lineHeight: 1.5, margin: 0 }}>{km.definition}</p>
                    {km.promptSyntax && (
                      <div
                        style={{
                          background: "#FAF8F5",
                          border: "1.5px solid rgba(28,36,48,0.2)",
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

                  <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px" }}>
                    <button
                      type="button"
                      onClick={() => {
                        setKamusForm({
                          id: km.id,
                          term: km.term,
                          category: km.category,
                          definition: km.definition,
                          promptSyntax: km.promptSyntax,
                        });
                        setKamusFormOpen(true);
                      }}
                      style={SECONDARY_BTN_STYLE}
                    >
                      <Edit3 style={{ width: "13px", height: "13px" }} />
                      Edit
                    </button>
                    <button type="button" onClick={() => void handleDeleteKamus(km)} style={DANGER_BTN_STYLE}>
                      <Trash2 style={{ width: "13px", height: "13px" }} />
                      Hapus
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {/* SUB-TAB: 51 VFX PUSTAKA */}
      {subTab === "vfx" && (
        <div style={{ display: "grid", gap: "16px" }}>
          <div style={{ display: "flex", gap: "12px", flexWrap: "wrap", alignItems: "center" }}>
            <div style={{ position: "relative", flex: "1 1 260px" }}>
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
                value={vfxQuery}
                onChange={(e) => setVfxQuery(e.target.value)}
                placeholder="Cari nama efek VFX, kategori, deskripsi, atau syntax prompt..."
                style={{ ...INPUT_STYLE, background: "#FFFFFF", paddingLeft: "38px" }}
              />
            </div>

            <button
              type="button"
              onClick={() => {
                setVfxForm(EMPTY_VFX_FORM);
                setVfxFormOpen(true);
              }}
              style={PRIMARY_BTN_STYLE}
            >
              <Plus style={{ width: "16px", height: "16px" }} />
              + Tambah Efek VFX
            </button>
          </div>

          {vfxFormOpen && (
            <form onSubmit={handleSaveVfx} style={FORM_CARD_STYLE}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <h2 style={{ fontSize: "17px", fontWeight: 800, color: "#1C2430", margin: 0 }}>
                  {vfxForm.id ? "Edit Efek VFX" : "Tambah Efek VFX Baru"}
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    setVfxFormOpen(false);
                    setVfxForm(EMPTY_VFX_FORM);
                  }}
                  style={SECONDARY_BTN_STYLE}
                >
                  <X style={{ width: "14px", height: "14px" }} />
                  Batal
                </button>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "14px" }}>
                <div>
                  <label style={LABEL_STYLE} htmlFor="vfx-name">Nama Efek VFX *</label>
                  <input
                    id="vfx-name"
                    type="text"
                    required
                    value={vfxForm.name}
                    onChange={(e) => setVfxForm({ ...vfxForm, name: e.target.value })}
                    placeholder="Contoh: Chromatic Aberration Glitch"
                    style={INPUT_STYLE}
                  />
                </div>
                <div>
                  <label style={LABEL_STYLE} htmlFor="vfx-cat">Kategori *</label>
                  <input
                    id="vfx-cat"
                    type="text"
                    required
                    value={vfxForm.category}
                    onChange={(e) => setVfxForm({ ...vfxForm, category: e.target.value })}
                    placeholder="Contoh: Transisi & Glitch"
                    style={INPUT_STYLE}
                  />
                </div>
              </div>

              <div>
                <label style={LABEL_STYLE} htmlFor="vfx-desc">Deskripsi *</label>
                <textarea
                  id="vfx-desc"
                  required
                  rows={3}
                  value={vfxForm.description}
                  onChange={(e) => setVfxForm({ ...vfxForm, description: e.target.value })}
                  placeholder="Jelaskan efek visual dan momen terbaik penggunaannya..."
                  style={{ ...INPUT_STYLE, resize: "vertical" }}
                />
              </div>

              <div>
                <label style={LABEL_STYLE} htmlFor="vfx-syntax">Prompt Syntax</label>
                <input
                  id="vfx-syntax"
                  type="text"
                  value={vfxForm.promptSyntax}
                  onChange={(e) => setVfxForm({ ...vfxForm, promptSyntax: e.target.value })}
                  placeholder='Contoh: "tambahkan chromatic aberration split RGB 4px saat beat drop"'
                  style={{ ...INPUT_STYLE, fontFamily: "var(--f-mono, monospace)" }}
                />
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end" }}>
                <button type="submit" disabled={saving} style={{ ...PRIMARY_BTN_STYLE, opacity: saving ? 0.65 : 1 }}>
                  <Save style={{ width: "15px", height: "15px" }} />
                  {saving ? "Menyimpan..." : vfxForm.id ? "Simpan Perubahan" : "Simpan Efek VFX"}
                </button>
              </div>
            </form>
          )}

          {loading ? (
            <div style={{ background: "#FFFFFF", borderRadius: "18px", border: "2px solid #1C2430", padding: "28px", textAlign: "center", fontWeight: 700, color: "#555F6D" }}>
              Memuat 51 VFX Pustaka...
            </div>
          ) : filteredVfx.length === 0 ? (
            <div style={{ background: "#FFFFFF", borderRadius: "18px", border: "2px solid #1C2430", padding: "28px", textAlign: "center", fontWeight: 700, color: "#555F6D" }}>
              Tidak ada efek VFX yang cocok.
            </div>
          ) : (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: "16px" }}>
              {filteredVfx.map((ef) => (
                <article
                  key={ef.id}
                  style={{
                    background: "#FFFFFF",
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
                  <div style={{ display: "grid", gap: "8px" }}>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px" }}>
                      <h3 style={{ fontSize: "15.5px", fontWeight: 800, color: "#1C2430", margin: 0 }}>{ef.name}</h3>
                      <span
                        style={{
                          background: "#DDD6FE",
                          color: "#4C1D95",
                          border: "1.5px solid #1C2430",
                          padding: "2px 8px",
                          borderRadius: "6px",
                          fontSize: "11px",
                          fontWeight: 800,
                          flexShrink: 0,
                        }}
                      >
                        {ef.category}
                      </span>
                    </div>
                    <p style={{ fontSize: "13px", color: "#555F6D", lineHeight: 1.5, margin: 0 }}>{ef.description}</p>
                    {ef.promptSyntax && (
                      <div
                        style={{
                          background: "#FAF8F5",
                          border: "1.5px solid rgba(28,36,48,0.2)",
                          borderRadius: "8px",
                          padding: "8px 10px",
                          fontFamily: "var(--f-mono, monospace)",
                          fontSize: "12px",
                          color: "#1C2430",
                        }}
                      >
                        {ef.promptSyntax}
                      </div>
                    )}
                  </div>

                  <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px" }}>
                    <button
                      type="button"
                      onClick={() => {
                        setVfxForm({
                          id: ef.id,
                          name: ef.name,
                          category: ef.category,
                          description: ef.description,
                          promptSyntax: ef.promptSyntax,
                        });
                        setVfxFormOpen(true);
                      }}
                      style={SECONDARY_BTN_STYLE}
                    >
                      <Edit3 style={{ width: "13px", height: "13px" }} />
                      Edit
                    </button>
                    <button type="button" onClick={() => void handleDeleteVfx(ef)} style={DANGER_BTN_STYLE}>
                      <Trash2 style={{ width: "13px", height: "13px" }} />
                      Hapus
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* ============================================================================
 * 4. ADMIN UPDATES PANEL (Changelog & Update)
 * ============================================================================ */

interface UpdateFormState {
  id: string | null;
  date: string;
  tag: string;
  version: string;
  title: string;
  description: string;
  downloadUrl: string;
  installPrompt: string;
}

const createEmptyUpdateForm = (): UpdateFormState => ({
  id: null,
  date: new Date().toISOString().slice(0, 10),
  tag: "v2.4.0 · FITUR",
  version: "",
  title: "",
  description: "",
  downloadUrl: "",
  installPrompt: "",
});

export function AdminUpdatesPanel({ onNotify, onCountChange }: AdminNotifyProps) {
  const [items, setItems] = useState<UpdateItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<UpdateFormState>(createEmptyUpdateForm);

  const notifyRef = useRef(onNotify);
  const countRef = useRef(onCountChange);
  notifyRef.current = onNotify;
  countRef.current = onCountChange;

  const loadItems = useCallback(async () => {
    setLoading(true);
    try {
      const list = await fetchLmsResource<UpdateItem>("updates");
      setItems(list);
      countRef.current?.(list.length);
    } catch (err: unknown) {
      notifyRef.current({
        type: "error",
        text: err instanceof Error ? err.message : "Gagal memuat changelog & pembaruan.",
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadItems();
  }, [loadItems]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || !form.description.trim()) {
      notifyRef.current({ type: "error", text: "Judul dan deskripsi rilis wajib diisi." });
      return;
    }

    const item: UpdateItem = {
      id: form.id || `upd-${Date.now()}`,
      date: form.date.trim() || new Date().toISOString().slice(0, 10),
      tag: form.tag.trim() || "UPDATE",
      title: form.title.trim(),
      description: form.description.trim(),
      ...(form.version.trim() ? { version: form.version.trim() } : {}),
      ...(form.downloadUrl.trim() ? { downloadUrl: form.downloadUrl.trim() } : {}),
      ...(form.installPrompt.trim() ? { installPrompt: form.installPrompt.trim() } : {}),
    };

    setSaving(true);
    try {
      const res = await mutateLmsResource<UpdateItem>("updates", { action: "upsert", item });
      const next = res.list ?? upsertInArray(items, res.item ?? item);
      setItems(next);
      countRef.current?.(next.length);
      setForm(createEmptyUpdateForm());
      setFormOpen(false);
      notifyRef.current({
        type: "success",
        text: res.message || `Rilis "${item.title}" berhasil disimpan.`,
      });
    } catch (err: unknown) {
      notifyRef.current({
        type: "error",
        text: err instanceof Error ? err.message : "Gagal menyimpan rilis.",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (upd: UpdateItem) => {
    if (!window.confirm(`Hapus rilis "${upd.title}"?`)) return;
    try {
      const res = await mutateLmsResource<UpdateItem>("updates", { action: "delete", id: upd.id });
      const next = res.list ?? items.filter((x) => x.id !== upd.id);
      setItems(next);
      countRef.current?.(next.length);
      if (form.id === upd.id) {
        setForm(createEmptyUpdateForm());
        setFormOpen(false);
      }
      notifyRef.current({
        type: "success",
        text: res.message || `Rilis "${upd.title}" berhasil dihapus.`,
      });
    } catch (err: unknown) {
      notifyRef.current({
        type: "error",
        text: err instanceof Error ? err.message : "Gagal menghapus rilis.",
      });
    }
  };

  return (
    <div style={{ display: "grid", gap: "20px" }}>
      {/* Header Banner */}
      <div style={BANNER_STYLE}>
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
            <History style={{ width: "14px", height: "14px" }} />
            Sinkron ke Member · Changelog &amp; Update
          </div>
          <h1 style={{ fontSize: "26px", fontWeight: 800, letterSpacing: "-0.03em", color: "#1C2430", margin: 0 }}>
            Riwayat Rilis &amp; Pembaruan ({items.length})
          </h1>
          <p style={{ fontSize: "14px", color: "#555F6D", marginTop: "4px", marginBottom: 0 }}>
            Publikasikan catatan pembaruan materi, gaya visual, dan rilis fitur terbaru untuk seluruh member.
          </p>
        </div>

        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
          <button
            type="button"
            onClick={() => void loadItems()}
            disabled={loading}
            style={{ ...SECONDARY_BTN_STYLE, padding: "10px 14px", borderRadius: "12px" }}
          >
            <RefreshCw style={{ width: "15px", height: "15px" }} />
            Muat Ulang
          </button>
          <button
            type="button"
            onClick={() => {
              setForm(createEmptyUpdateForm());
              setFormOpen(true);
            }}
            style={PRIMARY_BTN_STYLE}
          >
            <Plus style={{ width: "16px", height: "16px" }} />
            + Tambah Rilis Baru
          </button>
        </div>
      </div>

      {/* Add / Edit Form */}
      {formOpen && (
        <form onSubmit={handleSave} style={FORM_CARD_STYLE}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <h2 style={{ fontSize: "17px", fontWeight: 800, color: "#1C2430", margin: 0 }}>
              {form.id ? "Edit Catatan Rilis" : "Tambah Catatan Rilis Baru"}
            </h2>
            <button
              type="button"
              onClick={() => {
                setFormOpen(false);
                setForm(createEmptyUpdateForm());
              }}
              style={SECONDARY_BTN_STYLE}
            >
              <X style={{ width: "14px", height: "14px" }} />
              Batal
            </button>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "14px" }}>
            <div>
              <label style={LABEL_STYLE} htmlFor="upd-date">Tanggal Rilis *</label>
              <input
                id="upd-date"
                type="date"
                required
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                style={INPUT_STYLE}
              />
            </div>

            <div>
              <label style={LABEL_STYLE} htmlFor="upd-tag">Tag / Label *</label>
              <input
                id="upd-tag"
                type="text"
                required
                value={form.tag}
                onChange={(e) => setForm({ ...form, tag: e.target.value })}
                placeholder="v2.4.0 · FITUR"
                style={INPUT_STYLE}
              />
            </div>

            <div>
              <label style={LABEL_STYLE} htmlFor="upd-version">Versi Rilis (Opsional)</label>
              <input
                id="upd-version"
                type="text"
                value={form.version}
                onChange={(e) => setForm({ ...form, version: e.target.value })}
                placeholder="v2.4.0"
                style={INPUT_STYLE}
              />
            </div>
          </div>

          <div>
            <label style={LABEL_STYLE} htmlFor="upd-title">Judul Rilis *</label>
            <input
              id="upd-title"
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="Contoh: Tambahan 8 Gaya Visual & Peningkatan Racik Studio"
              style={INPUT_STYLE}
            />
          </div>

          <div>
            <label style={LABEL_STYLE} htmlFor="upd-desc">Deskripsi Pembaruan *</label>
            <textarea
              id="upd-desc"
              required
              rows={4}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Tuliskan rincian perubahan yang dirilis..."
              style={{ ...INPUT_STYLE, resize: "vertical" }}
            />
          </div>

          <div>
            <label style={LABEL_STYLE} htmlFor="upd-download-url">URL Download Paket Skill (Opsional)</label>
            <input
              id="upd-download-url"
              type="text"
              value={form.downloadUrl}
              onChange={(e) => setForm({ ...form, downloadUrl: e.target.value })}
              placeholder="https://... atau /installers/skill.zip (opsional)"
              style={INPUT_STYLE}
            />
          </div>

          <div>
            <label style={LABEL_STYLE} htmlFor="upd-install-prompt">Install Prompt Skill (Opsional)</label>
            <textarea
              id="upd-install-prompt"
              rows={3}
              value={form.installPrompt}
              onChange={(e) => setForm({ ...form, installPrompt: e.target.value })}
              placeholder="Prompt instalasi skill untuk tab Download Skill member (opsional)"
              style={{ ...INPUT_STYLE, fontFamily: "var(--f-mono, monospace)", resize: "vertical" }}
            />
          </div>

          <div style={{ display: "flex", justifyContent: "flex-end" }}>
            <button type="submit" disabled={saving} style={{ ...PRIMARY_BTN_STYLE, opacity: saving ? 0.65 : 1 }}>
              <Save style={{ width: "15px", height: "15px" }} />
              {saving ? "Menyimpan..." : form.id ? "Simpan Perubahan" : "Publikasikan Rilis"}
            </button>
          </div>
        </form>
      )}

      {/* Timeline List */}
      {loading ? (
        <div style={{ background: "#FFFFFF", borderRadius: "18px", border: "2px solid #1C2430", padding: "32px", textAlign: "center", fontWeight: 700, color: "#555F6D" }}>
          Memuat riwayat rilis...
        </div>
      ) : items.length === 0 ? (
        <div style={{ background: "#FFFFFF", borderRadius: "18px", border: "2px solid #1C2430", padding: "32px", textAlign: "center", fontWeight: 700, color: "#555F6D" }}>
          Belum ada catatan rilis yang dipublikasikan.
        </div>
      ) : (
        <div style={{ position: "relative", display: "grid", gap: "16px", paddingLeft: "26px" }}>
          <div
            aria-hidden="true"
            style={{
              position: "absolute",
              left: "9px",
              top: "12px",
              bottom: "12px",
              width: "3px",
              background: "#1C2430",
              borderRadius: "2px",
            }}
          />

          {items.map((upd) => (
            <article
              key={upd.id}
              style={{
                position: "relative",
                background: "#FFFFFF",
                borderRadius: "18px",
                border: "2px solid #1C2430",
                boxShadow: "3px 3px 0px #1C2430",
                padding: "18px 20px",
                display: "grid",
                gap: "10px",
              }}
            >
              <span
                aria-hidden="true"
                style={{
                  position: "absolute",
                  left: "-24px",
                  top: "22px",
                  width: "14px",
                  height: "14px",
                  borderRadius: "50%",
                  background: "#C3F53C",
                  border: "2.5px solid #1C2430",
                }}
              />

              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "10px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                  <span
                    style={{
                      background: "#1C2430",
                      color: "#C3F53C",
                      padding: "3px 10px",
                      borderRadius: "6px",
                      fontSize: "11.5px",
                      fontWeight: 800,
                      fontFamily: "var(--f-mono, monospace)",
                    }}
                  >
                    {upd.tag}
                  </span>
                  {upd.version && (
                    <span
                      style={{
                        background: "#C3F53C",
                        color: "#1C2430",
                        border: "1.5px solid #1C2430",
                        padding: "2px 9px",
                        borderRadius: "6px",
                        fontSize: "11.5px",
                        fontWeight: 900,
                        fontFamily: "var(--f-mono, monospace)",
                      }}
                    >
                      {upd.version}
                    </span>
                  )}
                  <span style={{ fontSize: "12.5px", fontWeight: 700, color: "#6B7280", fontFamily: "var(--f-mono, monospace)" }}>
                    {upd.date}
                  </span>
                  {(upd.downloadUrl || upd.installPrompt) && (
                    <span
                      style={{
                        background: "#E0F2FE",
                        color: "#0C4A6E",
                        border: "1px solid #0284C7",
                        padding: "2px 8px",
                        borderRadius: "6px",
                        fontSize: "11px",
                        fontWeight: 800,
                      }}
                    >
                      Sinkron Download Skill
                    </span>
                  )}
                </div>

                <div style={{ display: "flex", gap: "8px" }}>
                  <button
                    type="button"
                    onClick={() => {
                      setForm({
                        id: upd.id,
                        date: upd.date,
                        tag: upd.tag,
                        version: upd.version || "",
                        title: upd.title,
                        description: upd.description,
                        downloadUrl: upd.downloadUrl || "",
                        installPrompt: upd.installPrompt || "",
                      });
                      setFormOpen(true);
                    }}
                    style={SECONDARY_BTN_STYLE}
                  >
                    <Edit3 style={{ width: "13px", height: "13px" }} />
                    Edit
                  </button>
                  <button type="button" onClick={() => void handleDelete(upd)} style={DANGER_BTN_STYLE}>
                    <Trash2 style={{ width: "13px", height: "13px" }} />
                    Hapus
                  </button>
                </div>
              </div>

              <h3 style={{ fontSize: "17px", fontWeight: 800, color: "#1C2430", margin: 0 }}>{upd.title}</h3>
              <p style={{ fontSize: "13.5px", color: "#555F6D", lineHeight: 1.55, margin: 0, whiteSpace: "pre-wrap" }}>
                {upd.description}
              </p>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
