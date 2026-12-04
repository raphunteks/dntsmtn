import crypto from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireSuperadmin } from "@/lib/auth";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import {
  appendAuditLog,
  getAllShowcases,
  getMemberProfile,
  requireActiveSession,
  saveShowcases,
  type ShowcaseItem,
} from "@/lib/storage";

const PostShowcaseSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("submit"),
    title: z
      .string()
      .trim()
      .min(3, "Judul karya minimal 3 karakter.")
      .max(120, "Judul karya maksimal 120 karakter."),
    platform: z.enum(["YouTube", "TikTok", "Instagram", "Lainnya"]),
    videoUrl: z
      .string()
      .trim()
      .max(400, "URL video maksimal 400 karakter.")
      .refine((val) => {
        if (!val.startsWith("https://")) return false;
        try {
          const parsed = new URL(val);
          return parsed.protocol === "https:" && Boolean(parsed.hostname);
        } catch {
          return false;
        }
      }, "URL video harus valid dan diawali https://"),
    styleUsed: z.string().trim().max(80, "Gaya maksimal 80 karakter.").optional().default(""),
    description: z.string().trim().max(400, "Deskripsi maksimal 400 karakter.").optional().default(""),
  }),
  z.object({
    action: z.literal("toggle_like"),
    id: z.string().trim().min(1, "ID karya wajib diisi.").max(80),
  }),
]);

const PutShowcaseSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("moderate"),
    id: z.string().trim().min(1, "ID karya wajib diisi.").max(80),
    status: z.enum(["pending", "approved", "rejected"]),
    pinned: z.boolean().optional(),
  }),
  z.object({
    action: z.literal("delete"),
    id: z.string().trim().min(1, "ID karya wajib diisi.").max(80),
  }),
]);

function sortShowcases(items: ShowcaseItem[]): ShowcaseItem[] {
  return [...items].sort((a, b) => {
    const pinnedDiff = (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0);
    if (pinnedDiff !== 0) return pinnedDiff;
    const timeA = Date.parse(a.createdAt || "") || 0;
    const timeB = Date.parse(b.createdAt || "") || 0;
    if (timeB !== timeA) return timeB - timeA;
    return (b.createdAt || "").localeCompare(a.createdAt || "");
  });
}

export async function GET() {
  const auth = await requireActiveSession();
  if (auth.error) return auth.error;

  try {
    const allItems = await getAllShowcases();
    const visible =
      auth.session.role === "superadmin"
        ? allItems
        : allItems.filter(
            (item) =>
              item.status === "approved" ||
              item.email.toLowerCase() === auth.session.email.toLowerCase()
          );

    return NextResponse.json({
      ok: true,
      data: sortShowcases(visible),
    });
  } catch (err: unknown) {
    console.error("Error in GET /api/community/showcase:", err);
    return NextResponse.json(
      { ok: false, message: "Gagal memuat galeri karya komunitas." },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  const auth = await requireActiveSession();
  if (auth.error) return auth.error;

  try {
    let rawBody: unknown;
    try {
      rawBody = await req.json();
    } catch {
      return NextResponse.json(
        { ok: false, message: "Format JSON tidak valid." },
        { status: 400 }
      );
    }

    const parsed = PostShowcaseSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, message: parsed.error.issues[0]?.message || "Data showcase tidak valid." },
        { status: 400 }
      );
    }

    const payload = parsed.data;
    const email = auth.session.email.toLowerCase().trim();

    if (payload.action === "submit") {
      const ip = getClientIp(req);
      const rl = await checkRateLimit("community:showcase:ip", ip, 8, 900);
      if (!rl.allowed) {
        return NextResponse.json(
          { ok: false, message: "Terlalu banyak pengiriman karya. Coba lagi beberapa saat." },
          { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
        );
      }

      const profile = await getMemberProfile(email);
      const authorName =
        profile.name?.trim() || auth.user?.name?.trim() || email.split("@")[0];

      const newItem: ShowcaseItem = {
        id: `sc-${Date.now()}-${crypto.randomBytes(3).toString("hex")}`,
        email,
        authorName,
        title: payload.title,
        platform: payload.platform,
        videoUrl: payload.videoUrl,
        styleUsed: payload.styleUsed,
        description: payload.description,
        status: auth.session.role === "superadmin" ? "approved" : "pending",
        pinned: false,
        likes: [],
        createdAt: new Date().toISOString(),
      };

      const existing = await getAllShowcases();
      const updated = [newItem, ...existing].slice(0, 300);
      await saveShowcases(updated);

      const message =
        newItem.status === "approved"
          ? "Karya berhasil dipublikasikan ke Galeri Showcase."
          : "Karya berhasil dikirim dan menunggu moderasi Mentor.";

      return NextResponse.json({ ok: true, data: newItem, message });
    }

    // toggle_like
    const items = await getAllShowcases();
    const idx = items.findIndex((item) => item.id === payload.id);
    if (idx < 0) {
      return NextResponse.json({ ok: false, message: "Karya tidak ditemukan." }, { status: 404 });
    }

    const target = items[idx];
    if (target.status !== "approved") {
      return NextResponse.json(
        { ok: false, message: "Hanya karya yang sudah disetujui yang dapat disukai." },
        { status: 400 }
      );
    }

    const currentLikes = Array.isArray(target.likes) ? target.likes : [];
    const hasLiked = currentLikes.some((e) => e.toLowerCase() === email);
    const nextLikes = hasLiked
      ? currentLikes.filter((e) => e.toLowerCase() !== email)
      : [...currentLikes, email];

    const updatedItem: ShowcaseItem = {
      ...target,
      likes: nextLikes,
    };

    const nextItems = [...items];
    nextItems[idx] = updatedItem;
    await saveShowcases(nextItems);

    return NextResponse.json({ ok: true, data: updatedItem });
  } catch (err: unknown) {
    console.error("Error in POST /api/community/showcase:", err);
    return NextResponse.json(
      { ok: false, message: "Gagal memproses aksi showcase." },
      { status: 500 }
    );
  }
}

export async function PUT(req: Request) {
  const auth = await requireSuperadmin();
  if (auth.error) return auth.error;

  try {
    let rawBody: unknown;
    try {
      rawBody = await req.json();
    } catch {
      return NextResponse.json(
        { ok: false, message: "Format JSON tidak valid." },
        { status: 400 }
      );
    }

    const parsed = PutShowcaseSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, message: parsed.error.issues[0]?.message || "Aksi moderasi tidak valid." },
        { status: 400 }
      );
    }

    const payload = parsed.data;
    const items = await getAllShowcases();
    const target = items.find((item) => item.id === payload.id);
    if (!target) {
      return NextResponse.json({ ok: false, message: "Karya tidak ditemukan." }, { status: 404 });
    }

    if (payload.action === "moderate") {
      const updatedItems = items.map((item) =>
        item.id === payload.id
          ? {
              ...item,
              status: payload.status,
              pinned: typeof payload.pinned === "boolean" ? payload.pinned : item.pinned,
            }
          : item
      );
      await saveShowcases(updatedItems);
      await appendAuditLog({
        actorEmail: auth.session.email,
        action: "MODERATE_SHOWCASE",
        target: target.id,
        detail: `"${target.title}" -> status=${payload.status}${typeof payload.pinned === "boolean" ? `, pinned=${payload.pinned}` : ""}`,
      });

      return NextResponse.json({
        ok: true,
        data: sortShowcases(updatedItems),
        message: `Moderasi karya "${target.title}" diperbarui (${payload.status}).`,
      });
    }

    // delete
    const updatedItems = items.filter((item) => item.id !== payload.id);
    await saveShowcases(updatedItems);
    await appendAuditLog({
      actorEmail: auth.session.email,
      action: "DELETE_SHOWCASE",
      target: target.id,
      detail: `Menghapus karya "${target.title}" (${target.email})`,
    });

    return NextResponse.json({
      ok: true,
      data: sortShowcases(updatedItems),
      message: `Karya "${target.title}" berhasil dihapus.`,
    });
  } catch (err: unknown) {
    console.error("Error in PUT /api/community/showcase:", err);
    return NextResponse.json(
      { ok: false, message: "Gagal memoderasi showcase." },
      { status: 500 }
    );
  }
}
