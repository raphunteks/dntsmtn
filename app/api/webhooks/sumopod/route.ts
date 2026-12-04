import crypto from "crypto";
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

const SAFE_ORDER_ID_REGEX = /^[A-Za-z0-9_-]{6,64}$/;
const SVIX_TOLERANCE_SECONDS = 300; // 5 minutes replay protection window

/**
 * Verifies Standard Webhooks / Svix HMAC-SHA256 signatures used by SumoPod Managed Payment.
 * Headers: svix-id, svix-timestamp, svix-signature (e.g. "v1,<base64> v1,<base64>")
 */
function verifySvixSignature(
  rawBody: string,
  headers: Headers,
  signingSecret: string
): boolean {
  const svixId = headers.get("svix-id")?.trim() || headers.get("webhook-id")?.trim() || "";
  const svixTimestamp =
    headers.get("svix-timestamp")?.trim() || headers.get("webhook-timestamp")?.trim() || "";
  const svixSignature =
    headers.get("svix-signature")?.trim() || headers.get("webhook-signature")?.trim() || "";

  if (!svixId || !svixTimestamp || !svixSignature) return false;

  const tsSeconds = Number.parseInt(svixTimestamp, 10);
  if (!Number.isFinite(tsSeconds)) return false;

  const nowSeconds = Math.floor(Date.now() / 1000);
  if (Math.abs(nowSeconds - tsSeconds) > SVIX_TOLERANCE_SECONDS) {
    console.warn("SumoPod webhook timestamp outside 5-minute replay tolerance");
    return false;
  }

  const secretBody = signingSecret.startsWith("whsec_")
    ? signingSecret.slice("whsec_".length)
    : signingSecret;
  const keyBytes = Buffer.from(secretBody, "base64");
  const signedContent = `${svixId}.${svixTimestamp}.${rawBody}`;
  const expectedSig = crypto
    .createHmac("sha256", keyBytes)
    .update(signedContent, "utf8")
    .digest("base64");

  const candidates = svixSignature.split(/\s+/).filter(Boolean);
  for (const candidate of candidates) {
    const [version, sigValue] = candidate.split(",", 2);
    if (version === "v1" && sigValue && timingSafeStringEqual(sigValue, expectedSig)) {
      return true;
    }
  }

  return false;
}

export async function GET() {
  return NextResponse.json(
    { ok: true, status: "active", message: "SumoPod Webhook Endpoint Ready" },
    { status: 200 }
  );
}

export async function POST(req: Request) {
  try {
    const sumopod = getSumopodConfig();
    if (!sumopod.signingSecret && !sumopod.webhookToken) {
      return NextResponse.json(
        { ok: false, message: "SumoPod webhook secret/token belum dikonfigurasi di server." },
        { status: 503 }
      );
    }

    // Must read raw text BEFORE JSON.parse so cryptographic HMAC signature stays intact
    const rawBody = await req.text();

    let authenticated = false;

    // 1. Recommended: Cryptographic Svix HMAC-SHA256 Signing Secret (whsec_...)
    if (sumopod.signingSecret) {
      if (verifySvixSignature(rawBody, req.headers, sumopod.signingSecret)) {
        authenticated = true;
      }
    }

    // 2. Alternative: Static Webhook Token header (x-webhook-token: whtok_...)
    if (!authenticated && sumopod.webhookToken) {
      const tokenHeader = req.headers.get("x-webhook-token")?.trim() || "";
      if (tokenHeader && timingSafeStringEqual(tokenHeader, sumopod.webhookToken)) {
        authenticated = true;
      }
    }

    if (!authenticated) {
      console.warn("Rejected unauthorized SumoPod webhook request");
      return NextResponse.json(
        { ok: false, message: "Invalid or missing webhook signature/token" },
        { status: 401 }
      );
    }

    let payload: { event_type?: string; type?: string; data?: Record<string, unknown> };
    try {
      payload = JSON.parse(rawBody);
    } catch {
      return NextResponse.json({ ok: false, message: "Invalid JSON payload" }, { status: 400 });
    }

    const eventType = String(payload?.event_type || payload?.type || "");
    const data = payload?.data || {};
    const orderId = typeof data.order_id === "string" ? data.order_id.trim() : "";

    console.log("SumoPod Webhook Verified Event:", eventType, orderId || "(no order_id)");

    // Support SumoPod Dashboard "Save & Test" ping gracefully
    if (!orderId || !SAFE_ORDER_ID_REGEX.test(orderId)) {
      return NextResponse.json(
        { ok: true, received: true, test: true, event: eventType },
        { status: 200 }
      );
    }

    const existingPayment = await getPayment(orderId);
    if (!existingPayment) {
      return NextResponse.json(
        { ok: true, received: true, ignored: true, event: eventType },
        { status: 200 }
      );
    }

    // Handle failed / expired events if payment is still pending
    if (
      (eventType === "payment.failed" || eventType === "payment.expired") &&
      existingPayment.status === "pending"
    ) {
      await savePayment({
        ...existingPayment,
        status: eventType === "payment.expired" ? "expired" : "failed",
      });
      return NextResponse.json({ ok: true, received: true, event: eventType }, { status: 200 });
    }

    if (eventType === "payment.completed") {
      // Anti-tampering #1: verify paid amount covers full invoice amount
      const incomingAmount = Number(data.amount);
      if (Number.isFinite(incomingAmount) && incomingAmount < existingPayment.amount) {
        console.error(
          `SumoPod amount mismatch for ${orderId}: expected >= ${existingPayment.amount}, got ${incomingAmount}`
        );
        return NextResponse.json(
          { ok: false, message: "Payment amount mismatch" },
          { status: 400 }
        );
      }

      // Anti-tampering #2: verify currency if provided
      if (typeof data.currency === "string" && data.currency.toUpperCase() !== "IDR") {
        console.error(`SumoPod unexpected currency for ${orderId}: ${data.currency}`);
        return NextResponse.json(
          { ok: false, message: "Invalid currency" },
          { status: 400 }
        );
      }

      // Anti-tampering #3: verify payment_id matches recorded invoice when both exist
      const incomingPaymentId = typeof data.payment_id === "string" ? data.payment_id.trim() : "";
      if (
        incomingPaymentId &&
        existingPayment.paymentId &&
        !existingPayment.paymentId.startsWith("sumo_qris_") &&
        incomingPaymentId !== existingPayment.paymentId
      ) {
        console.error(
          `SumoPod payment_id mismatch for ${orderId}: expected ${existingPayment.paymentId}, got ${incomingPaymentId}`
        );
        return NextResponse.json(
          { ok: false, message: "Payment ID mismatch" },
          { status: 400 }
        );
      }

      const wasAlreadyCompleted = existingPayment.status === "completed";
      const paidAt =
        typeof data.paid_at === "string" && data.paid_at ? data.paid_at : new Date().toISOString();
      const verifiedAmount =
        Number.isFinite(incomingAmount) && incomingAmount >= existingPayment.amount
          ? incomingAmount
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
          amountPaid: verifiedAmount,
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
          amountPaid: verifiedAmount,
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
          amount: verifiedAmount,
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
