import { NextResponse } from "next/server";
import {
  getCurriculum,
  getStyles,
  getPrompts,
  getDictionary,
  getVfx,
  getUpdates,
  getMemberProgress,
  requireActiveSession,
  recordOnlineLearner,
} from "@/lib/storage";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireActiveSession();
  if (auth.error) return auth.error;

  const { session, user } = auth;
  const email = session.email;
  const displayName =
    user?.name || (session.role === "superadmin" ? "Superadmin" : email.split("@")[0]);

  try {
    void recordOnlineLearner({
      email,
      name: user?.name || email.split("@")[0],
      roleLabel: session.role === "superadmin" ? "Superadmin" : "Member LMS",
      currentActivity: "Aktif di Studio LMS",
    }).catch(() => {});

    const [curriculum, styles, prompts, dictionary, vfx, updates, progress] = await Promise.all([
      getCurriculum(),
      getStyles(),
      getPrompts(),
      getDictionary(),
      getVfx(),
      getUpdates(),
      getMemberProgress(email),
    ]);

    return NextResponse.json(
      {
        ok: true,
        data: {
          curriculum,
          styles,
          prompts,
          dictionary,
          vfx,
          updates,
          progress,
          user: {
            email,
            name: displayName,
            role: session.role,
          },
        },
      },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  } catch (err) {
    console.error("Error fetching LMS data:", err);
    return NextResponse.json(
      { ok: false, message: "Gagal memuat data LMS.", error: "Gagal memuat data LMS." },
      { status: 500 }
    );
  }
}
