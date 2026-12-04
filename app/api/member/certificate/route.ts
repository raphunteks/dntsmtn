import { NextResponse } from "next/server";
import { lmsModules } from "@/data/lms-data";
import {
  getCertificateByEmail,
  getCurriculum,
  getMemberProgress,
  issueOrGetCertificate,
  requireActiveSession,
} from "@/lib/storage";

export async function GET() {
  const auth = await requireActiveSession();
  if (auth.error) return auth.error;

  try {
    const email = auth.session.email;
    const [rawCurriculum, progress, certificate] = await Promise.all([
      getCurriculum(),
      getMemberProgress(email),
      getCertificateByEmail(email),
    ]);

    const curriculum = rawCurriculum.length > 0 ? rawCurriculum : lmsModules;
    const allLessonIds = curriculum.flatMap((m) => m.lessons.map((l) => l.id));
    const allLessonSet = new Set(allLessonIds);
    const total = allLessonIds.length;
    const completed = Array.from(new Set(progress.completedLessons)).filter((id) =>
      allLessonSet.has(id)
    ).length;

    return NextResponse.json({
      ok: true,
      data: {
        eligible: total > 0 && completed >= total,
        completed,
        total,
        certificate,
      },
    });
  } catch (err: unknown) {
    console.error("Error in GET /api/member/certificate:", err);
    return NextResponse.json(
      { ok: false, message: "Gagal memuat status sertifikat." },
      { status: 500 }
    );
  }
}

export async function POST() {
  const auth = await requireActiveSession();
  if (auth.error) return auth.error;

  try {
    const result = await issueOrGetCertificate(auth.session.email);
    if (!result.ok) {
      return NextResponse.json(
        {
          ok: false,
          message: result.reason,
          data: {
            eligible: false,
            completed: result.completed,
            total: result.total,
            certificate: null,
          },
        },
        { status: 403 }
      );
    }

    return NextResponse.json({
      ok: true,
      data: {
        eligible: true,
        completed: result.completed,
        total: result.total,
        certificate: result.certificate,
      },
    });
  } catch (err: unknown) {
    console.error("Error in POST /api/member/certificate:", err);
    return NextResponse.json(
      { ok: false, message: "Gagal menerbitkan sertifikat resmi." },
      { status: 500 }
    );
  }
}
