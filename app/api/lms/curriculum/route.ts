import { NextResponse } from "next/server";
import { getCurriculum, saveCurriculum, requireActiveSession } from "@/lib/storage";
import { requireSuperadmin } from "@/lib/auth";

const YOUTUBE_ID_REGEX = /^[A-Za-z0-9_-]{11}$/;
const INVALID_YOUTUBE_ID_MESSAGE = "ID YouTube tidak valid (harus 11 karakter alfanumerik).";

function isValidYoutubeId(id: string): boolean {
  return id === "" || YOUTUBE_ID_REGEX.test(id);
}

export async function GET() {
  const auth = await requireActiveSession();
  if (auth.error) return auth.error;

  try {
    const curriculum = await getCurriculum();
    return NextResponse.json({ ok: true, data: curriculum });
  } catch (err: unknown) {
    console.error("Error in GET /api/lms/curriculum:", err);
    return NextResponse.json(
      { ok: false, message: "Terjadi kesalahan internal server. Silakan coba lagi." },
      { status: 500 }
    );
  }
}

export async function PUT(req: Request) {
  const auth = await requireSuperadmin();
  if (auth.error) return auth.error;

  try {
    const body = await req.json();
    const { action, moduleId, lessonId, youtubeId, lessonData, modules } = body;

    // Direct batch replace
    if (action === "replace_all" && Array.isArray(modules)) {
      for (const mod of modules) {
        if (mod && Array.isArray(mod.lessons)) {
          for (const les of mod.lessons) {
            if (les?.youtubeId !== undefined) {
              if (typeof les.youtubeId !== "string") {
                return NextResponse.json(
                  { ok: false, message: INVALID_YOUTUBE_ID_MESSAGE },
                  { status: 400 }
                );
              }
              const cleanId = les.youtubeId.trim();
              if (!isValidYoutubeId(cleanId)) {
                return NextResponse.json(
                  { ok: false, message: INVALID_YOUTUBE_ID_MESSAGE },
                  { status: 400 }
                );
              }
              les.youtubeId = cleanId;
            }
          }
        }
      }
      await saveCurriculum(modules);
      return NextResponse.json({ ok: true, message: "Seluruh kurikulum berhasil disimpan." });
    }

    const curriculum = await getCurriculum();

    // Update single lesson video link
    if (action === "update_video") {
      if (youtubeId !== undefined && youtubeId !== null && typeof youtubeId !== "string") {
        return NextResponse.json({ ok: false, message: INVALID_YOUTUBE_ID_MESSAGE }, { status: 400 });
      }
      const cleanYoutubeId = typeof youtubeId === "string" ? youtubeId.trim() : "";
      if (!isValidYoutubeId(cleanYoutubeId)) {
        return NextResponse.json({ ok: false, message: INVALID_YOUTUBE_ID_MESSAGE }, { status: 400 });
      }
      let updated = false;
      for (const mod of curriculum) {
        for (const les of mod.lessons) {
          if (les.id === lessonId || les.code === lessonId) {
            les.youtubeId = cleanYoutubeId;
            updated = true;
            break;
          }
        }
        if (updated) break;
      }
      if (!updated) {
        return NextResponse.json({ ok: false, message: "Materi lesson tidak ditemukan." }, { status: 404 });
      }
      await saveCurriculum(curriculum);
      return NextResponse.json({ ok: true, message: "Link YouTube materi berhasil diperbarui.", data: curriculum });
    }

    // Update full lesson details
    if (action === "update_lesson" && lessonData) {
      let normalizedLessonData = lessonData;
      if (lessonData.youtubeId !== undefined) {
        if (typeof lessonData.youtubeId !== "string") {
          return NextResponse.json({ ok: false, message: INVALID_YOUTUBE_ID_MESSAGE }, { status: 400 });
        }
        const cleanYoutubeId = lessonData.youtubeId.trim();
        if (!isValidYoutubeId(cleanYoutubeId)) {
          return NextResponse.json({ ok: false, message: INVALID_YOUTUBE_ID_MESSAGE }, { status: 400 });
        }
        normalizedLessonData = { ...lessonData, youtubeId: cleanYoutubeId };
      }
      let updated = false;
      for (const mod of curriculum) {
        for (let i = 0; i < mod.lessons.length; i++) {
          if (mod.lessons[i].id === lessonId || mod.lessons[i].code === lessonId) {
            mod.lessons[i] = { ...mod.lessons[i], ...normalizedLessonData };
            updated = true;
            break;
          }
        }
        if (updated) break;
      }
      if (!updated) {
        return NextResponse.json({ ok: false, message: "Materi lesson tidak ditemukan." }, { status: 404 });
      }
      await saveCurriculum(curriculum);
      return NextResponse.json({ ok: true, message: "Materi lesson berhasil diperbarui.", data: curriculum });
    }

    // Add new lesson to module
    if (action === "add_lesson" && moduleId && lessonData) {
      let cleanYoutubeId = "";
      if (lessonData.youtubeId !== undefined && lessonData.youtubeId !== null) {
        if (typeof lessonData.youtubeId !== "string") {
          return NextResponse.json({ ok: false, message: INVALID_YOUTUBE_ID_MESSAGE }, { status: 400 });
        }
        cleanYoutubeId = lessonData.youtubeId.trim();
        if (!isValidYoutubeId(cleanYoutubeId)) {
          return NextResponse.json({ ok: false, message: INVALID_YOUTUBE_ID_MESSAGE }, { status: 400 });
        }
      }
      const targetMod = curriculum.find((m) => m.id === moduleId || m.code === moduleId);
      if (!targetMod) {
        return NextResponse.json({ ok: false, message: "Modul induk tidak ditemukan." }, { status: 404 });
      }
      targetMod.lessons.push({
        id: `les-${Date.now()}`,
        code: `${targetMod.code}-${targetMod.lessons.length + 1}`,
        title: lessonData.title || "Lesson Baru",
        duration: lessonData.duration || "5:00",
        type: lessonData.type || "layar",
        youtubeId: cleanYoutubeId,
        summary: lessonData.summary || [],
        tasks: lessonData.tasks || [],
        chapters: lessonData.chapters || [],
      });
      await saveCurriculum(curriculum);
      return NextResponse.json({ ok: true, message: "Lesson baru berhasil ditambahkan.", data: curriculum });
    }

    return NextResponse.json({ ok: false, message: "Aksi tidak dikenali." }, { status: 400 });
  } catch (err: unknown) {
    console.error("Error in PUT /api/lms/curriculum:", err);
    return NextResponse.json(
      { ok: false, message: "Terjadi kesalahan internal server. Silakan coba lagi." },
      { status: 500 }
    );
  }
}
