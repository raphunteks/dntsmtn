import { NextResponse } from "next/server";
import { getCmsData, saveCmsData } from "@/lib/db";
import { CmsData, CmsDataSchema } from "@/lib/db/schema";
import { redis, REDIS_KEYS } from "@/lib/redis";
import { requireSuperadmin } from "@/lib/auth";
import { appendAuditLog } from "@/lib/storage";

export async function GET() {
  try {
    const remote = await redis.get<CmsData>(REDIS_KEYS.CMS_DATA);
    if (remote) {
      const validated = CmsDataSchema.safeParse(remote);
      if (validated.success) {
        return NextResponse.json({ ok: true, data: validated.data });
      }
    }
  } catch (err) {
    console.warn("Upstash Redis get CMS fallback to local:", err instanceof Error ? err.message : err);
  }

  const local = getCmsData();
  return NextResponse.json({ ok: true, data: local });
}

export async function POST(req: Request) {
  return handleSave(req);
}

export async function PUT(req: Request) {
  return handleSave(req);
}

async function handleSave(req: Request) {
  const auth = await requireSuperadmin();
  if (auth.error) return auth.error;

  try {
    const body = await req.json();
    const parsed = CmsDataSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: "Validation failed", details: parsed.error.issues },
        { status: 400 }
      );
    }

    // 1. Sync to Upstash Redis database (primary store on Vercel serverless)
    let redisSaved = false;
    try {
      await redis.set(REDIS_KEYS.CMS_DATA, parsed.data);
      redisSaved = true;
    } catch (redisErr) {
      console.warn("Upstash Redis set CMS error (falling back to local):", redisErr);
    }

    // 2. Best-effort save to local JSON store (skipped on read-only serverless FS)
    const localSaved = saveCmsData(parsed.data);

    if (!redisSaved && !localSaved) {
      return NextResponse.json(
        { ok: false, error: "Failed to persist CMS data" },
        { status: 500 }
      );
    }

    await appendAuditLog({
      actorEmail: auth.session.email,
      action: "UPDATE_CMS",
      target: "landing-cms",
      detail: `Harga promo Rp ${parsed.data.pricing.salePrice}, FAQ ${parsed.data.faqs.length} item`,
    });

    return NextResponse.json({
      ok: true,
      success: true,
      message: redisSaved
        ? "Pengaturan Paket & Diskon berhasil disimpan ke database Upstash Redis!"
        : "Pengaturan Paket & Diskon berhasil disimpan ke penyimpanan lokal!",
      data: parsed.data,
    });
  } catch (err) {
    console.error("Error saving CMS data:", err);
    return NextResponse.json({ ok: false, error: "Invalid request payload" }, { status: 400 });
  }
}
