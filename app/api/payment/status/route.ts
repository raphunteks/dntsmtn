import { NextResponse } from "next/server";
import { getPayment, savePayment, incrementDiscountUsage } from "@/lib/storage";
import { getSumopodConfig } from "@/lib/redis";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const orderId = searchParams.get("orderId");

    if (!orderId) {
      return NextResponse.json(
        { ok: false, isPaid: false, message: "Parameter orderId wajib diisi." },
        { status: 400 }
      );
    }

    const payment = await getPayment(orderId);
    if (!payment) {
      return NextResponse.json(
        { ok: false, isPaid: false, status: "not_found", message: "Data pesanan tidak ditemukan di database." },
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
      });
    }

    const sumopod = getSumopodConfig();
    if (payment.paymentId && !payment.paymentId.startsWith("sumo_qris_") && sumopod.apiKey) {
      try {
        const sumopodCheck = await fetch(`${sumopod.apiUrl}/payments/${payment.paymentId}`, {
          headers: { "X-Api-Key": sumopod.apiKey },
        });

        if (sumopodCheck.ok) {
          const sumoData = await sumopodCheck.json();
          if (sumoData.status === "completed" || sumoData.status === "success") {
            const paidAt = sumoData.paid_at || new Date().toISOString();
            await savePayment({
              ...payment,
              status: "completed",
              paidAt,
            });

            if (payment.couponCode) {
              await incrementDiscountUsage(payment.couponCode);
            }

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
            });
          }
        }
      } catch {
        // Ignore transient external network errors and return local status
      }
    }

    return NextResponse.json({
      ok: true,
      isPaid: false,
      status: payment.status || "pending",
      orderId: payment.orderId,
      amount: payment.amount,
      message: "Menunggu pembayaran QRIS dari pelanggan.",
    });
  } catch (err: unknown) {
    console.error("Error in GET /api/payment/status:", err);
    return NextResponse.json(
      { ok: false, isPaid: false, message: err instanceof Error ? err.message : "Terjadi kesalahan server." },
      { status: 500 }
    );
  }
}
