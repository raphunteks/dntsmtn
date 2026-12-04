import { NextResponse } from "next/server";
import {
  getCurriculum,
  getStyles,
  getPrompts,
  getDictionary,
  getVfx,
  getMemberProgress,
  requireActiveSession,
  recordOnlineLearner,
} from "@/lib/storage";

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

    const [curriculum, styles, prompts, dictionary, vfx, progress] = await Promise.all([
      getCurriculum(),
      getStyles(),
      getPrompts(),
      getDictionary(),
      getVfx(),
      getMemberProgress(email),
    ]);

    return NextResponse.json({
      ok: true,
      data: {
        curriculum,
        styles,
        prompts,
        dictionary,
        vfx,
        progress,
        user: {
          email,
          name: displayName,
          role: session.role,
        },
      },
    });
  } catch (err) {
    console.error("Error fetching LMS data:", err);
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Internal Error" },
      { status: 500 }
    );
  }
}
