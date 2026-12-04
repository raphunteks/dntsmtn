import { NextResponse } from "next/server";
import { getSumopodConfig } from "@/lib/redis";
import { timingSafeStringEqual } from "@/lib/auth";
import {
  getPayment,
  savePayment,
  saveUser,
  saveMemberProfile,
  findUserByEmail,
  incrementDiscountUsage,
} from "@/lib/storage";
import { sendTransactionalEmail } from "@/lib/mailer";
import { renderPaymentSuccessEmail } from "@/lib/email-templates";

export async function GET() {
  return NextResponse.json(
    { ok: true, status: "active", message: "SumoPod Webhook Endpoint Ready" },
    { status: 200 }
  );
}

export async function POST(req: Request) {
  try {
    const sumopod = getSumopodConfig();
    if (!sumopod.webhookToken) {
      return NextResponse.json(
        { ok: false, message: "Webhook token belum dikonfigurasi di server." },
        { status: 503 }
      );
    }

    const webhookTokenHeader = req.headers.get("x-webhook-token")?.trim() || "";
    if (!webhookTokenHeader || !timingSafeStringEqual(webhookTokenHeader, sumopod.webhookToken)) {
      console.warn("Unauthorized or missing SumoPod webhook token");
      return NextResponse.json({ ok: false, message: "Invalid webhook token" }, { status: 401 });
    }

    const payload = await req.json();
    const eventType = payload?.event_type;
    const data = payload?.data;

    console.log("SumoPod Webhook Received Event:", eventType, data?.order_id);

    if (eventType === "payment.completed" && data?.order_id) {
      const orderId = String(data.order_id);
      const existingPayment = await getPayment(orderId);

      if (!existingPayment) {
        return NextResponse.json(
          { ok: true, received: true, ignored: true },
          { status: 200 }
        );
      }

      const wasAlreadyCompleted = existingPayment.status === "completed";
      const paidAt = data.paid_at || new Date().toISOString();
      const amount =
        typeof data.amount === "number" && data.amount > 0
          ? data.amount
          : existingPayment.amount;

      if (!wasAlreadyCompleted && existingPayment.couponCode) {
        await incrementDiscountUsage(existingPayment.couponCode);
      }

      await savePayment({
        ...existingPayment,
        status: "completed",
        paidAt,
      });

      const email = existingPayment.email.toLowerCase().trim();
      const existingUser = await findUserByEmail(email);

      if (existingUser) {
        await saveUser({
          ...existingUser,
          paymentId: orderId,
          licenseStatus: "active",
          paidAt,
          amountPaid: amount,
        });
      } else {
        const year = new Date().getFullYear();
        await saveUser({
          id: `user-${Date.now()}`,
          name: existingPayment.customerName,
          email,
          phone: existingPayment.customerPhone,
          role: "member",
          licenseStatus: "active",
          registeredAt: paidAt,
          paidAt,
          paymentId: orderId,
          amountPaid: amount,
        });

        await saveMemberProfile(email, {
          name: existingPayment.customerName,
          email,
          phone: existingPayment.customerPhone,
          profession: "Dokter Gigi & Motion Creator",
          clinic: "Praktik Dokter Gigi",
          city: "Indonesia",
          memberId: `DWM-${year}-${Math.floor(1000 + Math.random() * 9000)}`,
          licenseType: "LIFETIME PRO · DENTSWEB REMOTION",
          joinedDate: paidAt.slice(0, 10),
        });
      }

      if (!wasAlreadyCompleted) {
        const paymentEmail = renderPaymentSuccessEmail({
          customerName: existingPayment.customerName,
          email,
          orderId,
          amount,
          paidAt,
        });
        await sendTransactionalEmail({
          to: email,
          subject: paymentEmail.subject,
          html: paymentEmail.html,
          text: paymentEmail.text,
        });
      }
    }

    return NextResponse.json({ ok: true, received: true, event: eventType }, { status: 200 });
  } catch (err: unknown) {
    console.error("Error handling SumoPod webhook:", err);
    return NextResponse.json(
      { ok: false, message: err instanceof Error ? err.message : "Webhook Error" },
      { status: 500 }
    );
  }
}
