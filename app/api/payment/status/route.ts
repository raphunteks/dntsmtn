import { NextResponse } from "next/server";
import { getPayment, savePayment, incrementDiscountUsage } from "@/lib/storage";
import { getSumopodConfig } from "@/lib/redis";
import { sendTransactionalEmail } from "@/lib/mailer";
import { renderPaymentSuccessEmail } from "@/lib/email-templates";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

const SAFE_ORDER_ID_REGEX = /^[A-Za-z0-9_-]{6,64}$/;
const SAFE_PAYMENT_ID_REGEX = /^[A-Za-z0-9_-]{4,100}$/;

export async function GET(req: Request) {
  try {
    const ip = getClientIp(req);
    const rl = await checkRateLimit("payment:status:ip", ip, 60, 60);
    if (!rl.allowed) {
      return NextResponse.json(
        {
          ok: false,
          isPaid: false,
          message: "Terlalu banyak permintaan. Silakan coba lagi beberapa saat lagi.",
        },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
      );
    }

    const { searchParams } = new URL(req.url);
    const orderId = (searchParams.get("orderId") || searchParams.get("order_id") || "").trim();

    if (!orderId) {
      return NextResponse.json(
        { ok: false, isPaid: false, message: "Parameter orderId wajib diisi." },
        { status: 400 }
      );
    }

    if (!SAFE_ORDER_ID_REGEX.test(orderId)) {
      return NextResponse.json(
        { ok: false, isPaid: false, message: "Format orderId tidak valid." },
        { status: 400 }
      );
    }

    const payment = await getPayment(orderId);
    if (!payment) {
      return NextResponse.json(
        {
          ok: false,
          isPaid: false,
          status: "not_found",
          message: "Data pesanan tidak ditemukan di database.",
        },
        { status: 404 }
      );
    }

    if (payment.status === "completed") {
      return NextResponse.json({
        ok: true,
        isPaid: true,
        status: "completed",
        orderId: payment.orderId,
        paymentId: payment.paymentId,
        amount: payment.amount,
        email: payment.email,
        name: payment.customerName,
        phone: payment.customerPhone,
        paidAt: payment.paidAt,
        claimed: Boolean(payment.claimedAt),
      });
    }

    // Sync directly with SumoPod Payment API if still pending
    const sumopod = getSumopodConfig();
    if (
      sumopod.apiKey &&
      payment.paymentId &&
      SAFE_PAYMENT_ID_REGEX.test(payment.paymentId) &&
      !payment.paymentId.startsWith("sumo_qris_") &&
      !payment.paymentId.startsWith("coupon_free_")
    ) {
      try {
        const sumopodCheck = await fetch(
          `${sumopod.apiUrl}/payments/${encodeURIComponent(payment.paymentId)}`,
          {
            headers: { "X-Api-Key": sumopod.apiKey },
          }
        );

        if (sumopodCheck.ok) {
          const sumoData = await sumopodCheck.json();
          const remoteStatus = String(sumoData.status || "").toLowerCase();
          const remoteAmount = Number(sumoData.amount);
          const amountValid = !Number.isFinite(remoteAmount) || remoteAmount >= payment.amount;

          if ((remoteStatus === "completed" || remoteStatus === "success") && amountValid) {
            const paidAt = sumoData.paid_at || new Date().toISOString();

            if (payment.couponCode) {
              await incrementDiscountUsage(payment.couponCode);
            }

            await savePayment({
              ...payment,
              status: "completed",
              paidAt,
            });

            const paymentEmail = renderPaymentSuccessEmail({
              customerName: payment.customerName,
              email: payment.email,
              orderId: payment.orderId,
              amount: payment.amount,
              paidAt,
            });
            void sendTransactionalEmail({
              to: payment.email,
              subject: paymentEmail.subject,
              html: paymentEmail.html,
              text: paymentEmail.text,
            });

            return NextResponse.json({
              ok: true,
              isPaid: true,
              status: "completed",
              orderId: payment.orderId,
              paymentId: payment.paymentId,
              amount: payment.amount,
              email: payment.email,
              name: payment.customerName,
              phone: payment.customerPhone,
              paidAt,
              claimed: Boolean(payment.claimedAt),
            });
          }

          if (remoteStatus === "failed" || remoteStatus === "expired") {
            await savePayment({
              ...payment,
              status: remoteStatus,
            });
            return NextResponse.json({
              ok: true,
              isPaid: false,
              status: remoteStatus,
              orderId: payment.orderId,
              amount: payment.amount,
              message:
                remoteStatus === "expired"
                  ? "Invoice QRIS telah kedaluwarsa. Silakan buat pesanan baru."
                  : "Pembayaran QRIS gagal. Silakan coba buat pesanan baru.",
            });
          }
        }
      } catch {
        // Ignore transient external network errors and return current stored state
      }
    }

    return NextResponse.json({
      ok: true,
      isPaid: false,
      status: payment.status || "pending",
      orderId: payment.orderId,
      amount: Math.round(payment.amount),
      fee: payment.fee ?? 0,
      netAmount: payment.netAmount ?? Math.round(payment.amount),
      message: "Menunggu pembayaran QRIS dari pelanggan.",
    });
  } catch (err: unknown) {
    console.error("Error in GET /api/payment/status:", err);
    return NextResponse.json(
      {
        ok: false,
        isPaid: false,
        message: "Terjadi kesalahan internal server. Silakan coba lagi.",
      },
      { status: 500 }
    );
  }
}
