import crypto from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireSuperadmin } from "@/lib/auth";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import {
  appendAuditLog,
  getAllLessonQa,
  getMemberProfile,
  requireActiveSession,
  saveLessonQa,
  type LessonQaItem,
} from "@/lib/storage";

const PostQaSchema = z.object({
  lessonId: z.string().trim().min(1, "ID materi wajib diisi.").max(80),
  lessonTitle: z.string().trim().min(1, "Judul materi wajib diisi.").max(160),
  question: z
    .string()
    .trim()
    .min(5, "Pertanyaan minimal 5 karakter.")
    .max(1000, "Pertanyaan maksimal 1000 karakter."),
});

const PutQaSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("reply"),
    id: z.string().trim().min(1, "ID pertanyaan wajib diisi.").max(80),
    reply: z
      .string()
      .trim()
      .min(2, "Jawaban minimal 2 karakter.")
      .max(2000, "Jawaban maksimal 2000 karakter."),
  }),
  z.object({
    action: z.literal("delete"),
    id: z.string().trim().min(1, "ID pertanyaan wajib diisi.").max(80),
  }),
]);

function sortQaNewest(items: LessonQaItem[]): LessonQaItem[] {
  return [...items].sort((a, b) => {
    const timeA = Date.parse(a.createdAt || "") || 0;
    const timeB = Date.parse(b.createdAt || "") || 0;
    if (timeB !== timeA) return timeB - timeA;
    return (b.createdAt || "").localeCompare(a.createdAt || "");
  });
}

export async function GET(req: Request) {
  const auth = await requireActiveSession();
  if (auth.error) return auth.error;

  try {
    const url = new URL(req.url);
    const lessonId = url.searchParams.get("lessonId")?.trim();
    const items = await getAllLessonQa();
    const filtered = lessonId ? items.filter((item) => item.lessonId === lessonId) : items;

    return NextResponse.json({
      ok: true,
      data: sortQaNewest(filtered),
    });
  } catch (err: unknown) {
    console.error("Error in GET /api/community/qa:", err);
    return NextResponse.json(
      { ok: false, message: "Gagal memuat daftar tanya jawab materi." },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  const auth = await requireActiveSession();
  if (auth.error) return auth.error;

  try {
    const ip = getClientIp(req);
    const rl = await checkRateLimit("community:qa:ip", ip, 10, 900);
    if (!rl.allowed) {
      return NextResponse.json(
        { ok: false, message: "Terlalu banyak pertanyaan dikirim. Coba lagi nanti." },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
      );
    }

    let rawBody: unknown;
    try {
      rawBody = await req.json();
    } catch {
      return NextResponse.json(
        { ok: false, message: "Format JSON tidak valid." },
        { status: 400 }
      );
    }

    const parsed = PostQaSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, message: parsed.error.issues[0]?.message || "Data pertanyaan tidak valid." },
        { status: 400 }
      );
    }

    const email = auth.session.email.toLowerCase().trim();
    const profile = await getMemberProfile(email);
    const authorName =
      profile.name?.trim() || auth.user?.name?.trim() || email.split("@")[0];

    const newItem: LessonQaItem = {
      id: `qa-${Date.now()}-${crypto.randomBytes(3).toString("hex")}`,
      lessonId: parsed.data.lessonId,
      lessonTitle: parsed.data.lessonTitle,
      email,
      authorName,
      question: parsed.data.question,
      createdAt: new Date().toISOString(),
    };

    const existing = await getAllLessonQa();
    const updated = [newItem, ...existing].slice(0, 400);
    await saveLessonQa(updated);

    return NextResponse.json({
      ok: true,
      data: newItem,
      message: "Pertanyaan berhasil dikirim ke Mentor.",
    });
  } catch (err: unknown) {
    console.error("Error in POST /api/community/qa:", err);
    return NextResponse.json(
      { ok: false, message: "Gagal mengirim pertanyaan." },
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

    const parsed = PutQaSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, message: parsed.error.issues[0]?.message || "Aksi Q&A tidak valid." },
        { status: 400 }
      );
    }

    const payload = parsed.data;
    const items = await getAllLessonQa();
    const target = items.find((item) => item.id === payload.id);
    if (!target) {
      return NextResponse.json(
        { ok: false, message: "Pertanyaan tidak ditemukan." },
        { status: 404 }
      );
    }

    if (payload.action === "reply") {
      const updatedItems = items.map((item) =>
        item.id === payload.id
          ? {
              ...item,
              reply: payload.reply,
              repliedBy: "Mentor DentsWeb",
              repliedAt: new Date().toISOString(),
            }
          : item
      );
      await saveLessonQa(updatedItems);
      await appendAuditLog({
        actorEmail: auth.session.email,
        action: "REPLY_QA",
        target: target.id,
        detail: `Membalas pertanyaan ${target.email} di materi "${target.lessonTitle}"`,
      });

      return NextResponse.json({
        ok: true,
        data: sortQaNewest(updatedItems),
        message: "Jawaban Mentor berhasil disimpan.",
      });
    }

    // delete
    const updatedItems = items.filter((item) => item.id !== payload.id);
    await saveLessonQa(updatedItems);
    await appendAuditLog({
      actorEmail: auth.session.email,
      action: "DELETE_QA",
      target: target.id,
      detail: `Menghapus pertanyaan ${target.email} di materi "${target.lessonTitle}"`,
    });

    return NextResponse.json({
      ok: true,
      data: sortQaNewest(updatedItems),
      message: "Pertanyaan berhasil dihapus.",
    });
  } catch (err: unknown) {
    console.error("Error in PUT /api/community/qa:", err);
    return NextResponse.json(
      { ok: false, message: "Gagal memperbarui tanya jawab materi." },
      { status: 500 }
    );
  }
}
