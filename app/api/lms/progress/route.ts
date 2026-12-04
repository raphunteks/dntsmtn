import { NextResponse } from "next/server";
import { getMemberProgress, updateMemberProgress, requireActiveSession } from "@/lib/storage";

export async function GET() {
  const auth = await requireActiveSession();
  if (auth.error) return auth.error;

  const progress = await getMemberProgress(auth.session.email);
  return NextResponse.json({ ok: true, data: progress });
}

export async function POST(req: Request) {
  const auth = await requireActiveSession();
  if (auth.error) return auth.error;

  try {
    const email = auth.session.email;

    const body = await req.json();
    const { action, lessonId, taskId } = body;

    const current = await getMemberProgress(email);

    if (action === "toggle_lesson" && lessonId) {
      const isCompleted = current.completedLessons.includes(lessonId);
      const updatedLessons = isCompleted
        ? current.completedLessons.filter((id) => id !== lessonId)
        : [...current.completedLessons, lessonId];

      const res = await updateMemberProgress(email, {
        completedLessons: updatedLessons,
        lastLessonId: lessonId,
      });
      return NextResponse.json({ ok: true, data: res });
    }

    if (action === "toggle_task" && taskId) {
      const isChecked = current.checkedTasks.includes(taskId);
      const updatedTasks = isChecked
        ? current.checkedTasks.filter((id) => id !== taskId)
        : [...current.checkedTasks, taskId];

      const res = await updateMemberProgress(email, {
        checkedTasks: updatedTasks,
      });
      return NextResponse.json({ ok: true, data: res });
    }

    if (action === "increment_prompt_copy") {
      const res = await updateMemberProgress(email, {
        copiedPromptsCount: (current.copiedPromptsCount || 0) + 1,
      });
      return NextResponse.json({ ok: true, data: res });
    }

    if (action === "set_last_lesson" && lessonId) {
      const res = await updateMemberProgress(email, {
        lastLessonId: lessonId,
      });
      return NextResponse.json({ ok: true, data: res });
    }

    return NextResponse.json({ ok: false, message: "Aksi tidak valid." }, { status: 400 });
  } catch (err: unknown) {
    return NextResponse.json(
      { ok: false, message: err instanceof Error ? err.message : "Gagal update progres." },
      { status: 500 }
    );
  }
}
