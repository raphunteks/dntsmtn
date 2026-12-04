import { NextResponse } from "next/server";
import { requireActiveSession } from "@/lib/storage";

export async function GET() {
  try {
    const auth = await requireActiveSession();
    if (auth.error) {
      return NextResponse.json(
        { authenticated: false, user: null },
        { status: auth.error.status }
      );
    }

    const { session, user } = auth;
    return NextResponse.json({
      authenticated: true,
      user: {
        email: session.email,
        name:
          user?.name ||
          (session.role === "superadmin" ? "Superadmin" : session.email.split("@")[0]),
        role: session.role,
        licenseStatus: user?.licenseStatus || "active",
      },
    });
  } catch (err: unknown) {
    return NextResponse.json(
      { authenticated: false, user: null, error: err instanceof Error ? err.message : "Error" },
      { status: 500 }
    );
  }
}
