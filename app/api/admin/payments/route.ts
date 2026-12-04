import { NextResponse } from "next/server";
import { requireSuperadmin } from "@/lib/auth";
import { getAllPayments } from "@/lib/storage";
import {
  isRedisConfigured,
  getRedisEndpointHost,
  getSumopodConfig,
} from "@/lib/redis";

export async function GET() {
  const auth = await requireSuperadmin();
  if (auth.error) return auth.error;

  try {
    const payments = await getAllPayments();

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
