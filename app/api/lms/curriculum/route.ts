import { NextResponse } from "next/server";
import { getCurriculum, saveCurriculum, requireActiveSession } from "@/lib/storage";
import { requireSuperadmin } from "@/lib/auth";

export async function GET() {
  const auth = await requireActiveSession();
  if (auth.error) return auth.error;

  const curriculum = await getCurriculum();
  return NextResponse.json({ ok: true, data: curriculum });
}

export async function PUT(req: Request) {
  const auth = await requireSuperadmin();
  if (auth.error) return auth.error;

  try {
    const body = await req.json();
    const { action, moduleId, lessonId, youtubeId, lessonData, modules } = body;

    // Direct batch replace
    if (action === "replace_all" && Array.isArray(modules)) {
      await saveCurriculum(modules);
      return NextResponse.json({ ok: true, message: "Seluruh kurikulum berhasil disimpan." });
    }

    const curriculum = await getCurriculum();

    // Update single lesson video link
    if (action === "update_video") {
      let updated = false;
      for (const mod of curriculum) {
        for (const les of mod.lessons) {
          if (les.id === lessonId || les.code === lessonId) {
            les.youtubeId = (youtubeId || "").trim();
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
      let updated = false;
      for (const mod of curriculum) {
        for (let i = 0; i < mod.lessons.length; i++) {
          if (mod.lessons[i].id === lessonId || mod.lessons[i].code === lessonId) {
            mod.lessons[i] = { ...mod.lessons[i], ...lessonData };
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
        youtubeId: lessonData.youtubeId || "",
        summary: lessonData.summary || [],
        tasks: lessonData.tasks || [],
        chapters: lessonData.chapters || [],
      });
      await saveCurriculum(curriculum);
      return NextResponse.json({ ok: true, message: "Lesson baru berhasil ditambahkan.", data: curriculum });
    }

    return NextResponse.json({ ok: false, message: "Aksi tidak dikenali." }, { status: 400 });
  } catch (err: unknown) {
    return NextResponse.json(
      { ok: false, message: err instanceof Error ? err.message : "Gagal memproses permintaan." },
      { status: 500 }
    );
  }
}
