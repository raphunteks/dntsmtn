import { NextResponse } from "next/server";
import { requireSuperadmin } from "@/lib/auth";
import {
  appendAuditLog,
  deletePayment,
  getAllCertificates,
  getAllLessonQa,
  getAllPayments,
  getAllShowcases,
  getAuditLogs,
  type PaymentRecord,
} from "@/lib/storage";
import {
  isRedisConfigured,
  getRedisEndpointHost,
  getSumopodConfig,
} from "@/lib/redis";

const ID_SHORT_DAY_LABELS = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"] as const;

function buildDailyRevenue7d(completedPayments: PaymentRecord[]) {
  const now = new Date();
  const buckets = new Map<
    string,
    { date: string; label: string; orders: number; netRevenue: number }
  >();

  for (let offset = 6; offset >= 0; offset--) {
    const d = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - offset)
    );
    const dateKey = d.toISOString().slice(0, 10);
    buckets.set(dateKey, {
      date: dateKey,
      label: ID_SHORT_DAY_LABELS[d.getUTCDay()],
      orders: 0,
      netRevenue: 0,
    });
  }

  for (const p of completedPayments) {
    const rawTs = p.paidAt || p.createdAt || "";
    let dateKey = "";
    const parsedMs = Date.parse(rawTs);
    if (Number.isFinite(parsedMs)) {
      dateKey = new Date(parsedMs).toISOString().slice(0, 10);
    } else if (/^\d{4}-\d{2}-\d{2}/.test(rawTs)) {
      dateKey = rawTs.slice(0, 10);
    }

    const bucket = buckets.get(dateKey);
    if (bucket) {
      bucket.orders += 1;
      bucket.netRevenue += Math.round(p.netAmount ?? (p.amount || 0) - (p.fee || 0));
    }
  }

  return Array.from(buckets.values());
}

export async function GET() {
  const auth = await requireSuperadmin();
  if (auth.error) return auth.error;

  try {
    const [payments, showcases, lessonQa, certificates, auditLogs] = await Promise.all([
      getAllPayments(),
      getAllShowcases(),
      getAllLessonQa(),
      getAllCertificates(),
      getAuditLogs(40),
    ]);

    const completedPayments = payments.filter((p) => p.status === "completed");
    const pendingOrders = payments.filter((p) => p.status === "pending").length;
    const failedOrExpiredOrders = payments.filter(
      (p) => p.status === "failed" || p.status === "expired"
    ).length;

    const grossRevenue = completedPayments.reduce(
      (sum, p) => sum + Math.round(p.amount || 0),
      0
    );
    const totalGatewayFees = completedPayments.reduce(
      (sum, p) => sum + Math.round(p.fee || 0),
      0
    );
    const netRevenue = completedPayments.reduce(
      (sum, p) => sum + Math.round(p.netAmount ?? (p.amount || 0) - (p.fee || 0)),
      0
    );

    const dailyRevenue7d = buildDailyRevenue7d(completedPayments);
    const moderationCounts = {
      pendingShowcases: showcases.filter((s) => s.status === "pending").length,
      unansweredQa: lessonQa.filter((q) => !q.reply || !q.reply.trim()).length,
      validCertificates: certificates.filter((c) => c.status === "valid").length,
    };

    const sumopod = getSumopodConfig();

    return NextResponse.json({
      ok: true,
      data: {
        payments,
        stats: {
          totalOrders: payments.length,
          completedOrders: completedPayments.length,
          pendingOrders,
          failedOrExpiredOrders,
          grossRevenue,
          totalGatewayFees,
          netRevenue,
        },
        dailyRevenue7d,
        moderationCounts,
        auditLogs,
        integrations: {
          redisConfigured: isRedisConfigured(),
          redisEndpoint: getRedisEndpointHost(),
          smtpConfigured: Boolean(
            process.env.SMTP_USER?.trim() && process.env.SMTP_PASS?.trim()
          ),
          turnstileConfigured: Boolean(
            process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim() &&
              process.env.TURNSTILE_SECRET_KEY?.trim()
          ),
          sumopodConfigured: Boolean(sumopod.apiKey),
          sumopodWebhookSecured: Boolean(sumopod.signingSecret || sumopod.webhookToken),
        },
      },
    });
  } catch (err: unknown) {
    console.error("Error in GET /api/admin/payments:", err);
    return NextResponse.json(
      { ok: false, message: "Gagal memuat data transaksi pembayaran." },
      { status: 500 }
    );
  }
}

const ORDER_ID_REGEX = /^[A-Za-z0-9_-]{4,80}$/;

export async function DELETE(req: Request) {
  const auth = await requireSuperadmin();
  if (auth.error) return auth.error;

  const orderId = new URL(req.url).searchParams.get("orderId")?.trim() || "";
  if (!ORDER_ID_REGEX.test(orderId)) {
    return NextResponse.json(
      { ok: false, message: "Parameter orderId tidak valid." },
      { status: 400 }
    );
  }

  try {
    await deletePayment(orderId);
    await appendAuditLog({
      actorEmail: auth.session.email,
      action: "DELETE_PAYMENT",
      target: orderId,
      detail: "Menghapus transaksi dari database",
    });

    return NextResponse.json({
      ok: true,
      message: `Transaksi ${orderId} berhasil dihapus dari database.`,
    });
  } catch (err: unknown) {
    console.error("Error in DELETE /api/admin/payments:", err);
    return NextResponse.json(
      { ok: false, message: "Gagal menghapus transaksi dari database." },
      { status: 500 }
    );
  }
}
