import { NextResponse } from "next/server";
import { getAllDiscounts, saveDiscount, deleteDiscount, validateDiscount } from "@/lib/storage";
import { requireSuperadmin } from "@/lib/auth";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const code = searchParams.get("code");

    if (code) {
      const result = await validateDiscount(code);
      return NextResponse.json({
        ok: result.valid,
        valid: result.valid,
        discountPercent: result.discountPercent,
        discountAmount: result.discountAmount,
        finalPrice: result.finalPrice,
        code: result.discount?.code,
        reason: result.reason,
      });
    }

    const auth = await requireSuperadmin();
    if (auth.error) return auth.error;

    const discounts = await getAllDiscounts();
    return NextResponse.json({ ok: true, data: discounts });
  } catch (err: unknown) {
    console.error("Error in GET /api/discounts:", err);
    return NextResponse.json(
      { ok: false, message: "Gagal mengambil data kupon." },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  const auth = await requireSuperadmin();
  if (auth.error) return auth.error;

  try {
    const body = await req.json();
    const { id, code, discountPercent, startDate, endDate, active, maxUsage } = body;

    if (!code || typeof discountPercent !== "number") {
      return NextResponse.json(
        { ok: false, message: "Kode kupon dan persentase diskon wajib diisi." },
        { status: 400 }
      );
    }

    const coupon = await saveDiscount({
      id: id || "disc-" + Date.now(),
      code: code.trim().toUpperCase(),
      discountPercent: Math.min(100, Math.max(1, discountPercent)),
      startDate: startDate || new Date().toISOString().slice(0, 10),
      endDate: endDate || "2026-12-31",
      active: active !== undefined ? Boolean(active) : true,
      usageCount: body.usageCount || 0,
      maxUsage: maxUsage ? Number(maxUsage) : undefined,
      createdAt: new Date().toISOString().slice(0, 10),
    });

    return NextResponse.json({
      ok: true,
      data: coupon,
      message: `Kupon ${coupon.code} (${coupon.discountPercent}%) berhasil disimpan di Upstash Redis.`,
    });
  } catch (err: unknown) {
    console.error("Error in POST /api/discounts:", err);
    return NextResponse.json(
      { ok: false, message: "Gagal menyimpan kupon diskon." },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  const auth = await requireSuperadmin();
  if (auth.error) return auth.error;

  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ ok: false, message: "ID kupon wajib disertakan." }, { status: 400 });
    }

    await deleteDiscount(id);
    return NextResponse.json({ ok: true, message: "Kupon diskon berhasil dihapus." });
  } catch (err: unknown) {
    console.error("Error in DELETE /api/discounts:", err);
    return NextResponse.json(
      { ok: false, message: "Gagal menghapus kupon." },
      { status: 500 }
    );
  }
}
