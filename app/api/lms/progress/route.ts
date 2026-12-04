import { NextResponse } from "next/server";
import { z } from "zod";
import {
  getMemberProgress,
  updateMemberProgress,
  requireActiveSession,
  type SavedPromptItem,
} from "@/lib/storage";

const ProgressActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("toggle_lesson"),
    lessonId: z.string().trim().min(1, "ID materi wajib diisi.").max(100),
  }),
  z.object({
    action: z.literal("toggle_task"),
    taskId: z.string().trim().min(1, "ID tugas wajib diisi.").max(100),
  }),
  z.object({
    action: z.literal("increment_prompt_copy"),
  }),
  z.object({
    action: z.literal("set_last_lesson"),
    lessonId: z.string().trim().min(1, "ID materi wajib diisi.").max(100),
  }),
  z.object({
    action: z.literal("toggle_favorite_prompt"),
    promptId: z.string().trim().min(1, "ID prompt wajib diisi.").max(100),
  }),
  z.object({
    action: z.literal("toggle_favorite_style"),
    styleId: z.string().trim().min(1, "ID gaya wajib diisi.").max(100),
  }),
  z.object({
    action: z.literal("save_custom_prompt"),
    title: z.string().trim().min(1, "Judul prompt wajib diisi.").max(120),
    stage: z.string().trim().min(1, "Tahap prompt wajib diisi.").max(40),
    content: z.string().trim().min(1, "Isi prompt wajib diisi.").max(4000),
  }),
  z.object({
    action: z.literal("delete_custom_prompt"),
    id: z.string().trim().min(1, "ID prompt tersimpan wajib diisi.").max(100),
  }),
  z.object({
    action: z.literal("mark_updates_seen"),
    updateId: z.string().trim().min(1, "ID pembaruan wajib diisi.").max(100),
  }),
  z.object({
    action: z.literal("save_lesson_note"),
    lessonId: z.string().trim().min(1, "ID materi wajib diisi.").max(80),
    note: z.string().max(4000, "Catatan terlalu panjang (maks 4000 karakter)."),
  }),
]);

export async function GET() {
  const auth = await requireActiveSession();
  if (auth.error) return auth.error;

  try {
    const progress = await getMemberProgress(auth.session.email);
    return NextResponse.json({ ok: true, data: progress });
  } catch (err: unknown) {
    console.error("Error in GET /api/lms/progress:", err);
    return NextResponse.json(
      { ok: false, message: "Gagal memuat progres belajar." },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  const auth = await requireActiveSession();
  if (auth.error) return auth.error;

  try {
    const email = auth.session.email;

    let rawBody: unknown;
    try {
      rawBody = await req.json();
    } catch {
      return NextResponse.json(
        { ok: false, message: "Format JSON tidak valid." },
        { status: 400 }
      );
    }

    const parsed = ProgressActionSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, message: parsed.error.issues[0]?.message || "Aksi tidak valid." },
        { status: 400 }
      );
    }

    const payload = parsed.data;
    const current = await getMemberProgress(email);

    switch (payload.action) {
      case "toggle_lesson": {
        const isCompleted = current.completedLessons.includes(payload.lessonId);
        const updatedLessons = isCompleted
          ? current.completedLessons.filter((id) => id !== payload.lessonId)
          : [...current.completedLessons, payload.lessonId];

        const res = await updateMemberProgress(
          email,
          {
            completedLessons: updatedLessons,
            lastLessonId: payload.lessonId,
          },
          !isCompleted
        );
        return NextResponse.json({ ok: true, data: res });
      }

      case "toggle_task": {
        const isChecked = current.checkedTasks.includes(payload.taskId);
        const updatedTasks = isChecked
          ? current.checkedTasks.filter((id) => id !== payload.taskId)
          : [...current.checkedTasks, payload.taskId];

        const res = await updateMemberProgress(
          email,
          { checkedTasks: updatedTasks },
          !isChecked
        );
        return NextResponse.json({ ok: true, data: res });
      }

      case "increment_prompt_copy": {
        const res = await updateMemberProgress(
          email,
          { copiedPromptsCount: (current.copiedPromptsCount || 0) + 1 },
          true
        );
        return NextResponse.json({ ok: true, data: res });
      }

      case "set_last_lesson": {
        const res = await updateMemberProgress(email, {
          lastLessonId: payload.lessonId,
        });
        return NextResponse.json({ ok: true, data: res });
      }

      case "toggle_favorite_prompt": {
        const currentFavs = current.favoritePrompts || [];
        const exists = currentFavs.includes(payload.promptId);
        const updatedFavs = exists
          ? currentFavs.filter((id) => id !== payload.promptId)
          : [...currentFavs, payload.promptId];

        const res = await updateMemberProgress(email, {
          favoritePrompts: updatedFavs,
        });
        return NextResponse.json({ ok: true, data: res });
      }

      case "toggle_favorite_style": {
        const currentFavs = current.favoriteStyles || [];
        const exists = currentFavs.includes(payload.styleId);
        const updatedFavs = exists
          ? currentFavs.filter((id) => id !== payload.styleId)
          : [...currentFavs, payload.styleId];

        const res = await updateMemberProgress(email, {
          favoriteStyles: updatedFavs,
        });
        return NextResponse.json({ ok: true, data: res });
      }

      case "save_custom_prompt": {
        const newItem: SavedPromptItem = {
          id: `sp-${Date.now()}`,
          title: payload.title,
          stage: payload.stage,
          content: payload.content,
          createdAt: new Date().toISOString(),
        };
        const updatedSaved = [newItem, ...(current.savedPrompts || [])].slice(0, 50);

        const res = await updateMemberProgress(
          email,
          { savedPrompts: updatedSaved },
          true
        );
        return NextResponse.json({ ok: true, data: res });
      }

      case "delete_custom_prompt": {
        const updatedSaved = (current.savedPrompts || []).filter((item) => item.id !== payload.id);
        const res = await updateMemberProgress(email, {
          savedPrompts: updatedSaved,
        });
        return NextResponse.json({ ok: true, data: res });
      }

      case "mark_updates_seen": {
        const res = await updateMemberProgress(email, {
          lastSeenUpdateId: payload.updateId,
        });
        return NextResponse.json({ ok: true, data: res });
      }

      case "save_lesson_note": {
        const lessonNotes = {
          ...(current.lessonNotes || {}),
          [payload.lessonId]: payload.note,
        };
        const res = await updateMemberProgress(
          email,
          { lessonNotes },
          Boolean(payload.note.trim())
        );
        return NextResponse.json({ ok: true, data: res });
      }
    }
  } catch (err: unknown) {
    console.error("Error in POST /api/lms/progress:", err);
    return NextResponse.json(
      { ok: false, message: "Gagal memperbarui progres belajar." },
      { status: 500 }
    );
  }
}
