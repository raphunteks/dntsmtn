import crypto from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getSumopodConfig } from "@/lib/redis";
import { validateDiscount, savePayment } from "@/lib/storage";
import { getCmsDataAsync } from "@/lib/db";
import { verifyTurnstileToken, getClientIpFromRequest } from "@/lib/turnstile";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

const CreatePaymentSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Nama lengkap minimal 2 karakter.")
    .max(120, "Nama terlalu panjang.")
    .refine((v) => !/[\r\n<>]/.test(v), "Nama mengandung karakter tidak valid."),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Format alamat email tidak valid.")
    .max(160, "Email terlalu panjang.")
    .refine((v) => !/[\r\n]/.test(v), "Email mengandung karakter tidak valid."),
  phone: z
    .string()
    .trim()
    .max(24, "Nomor telepon terlalu panjang.")
    .regex(/^[0-9+\-\s()]*$/, "Nomor WhatsApp hanya boleh berisi angka dan tanda + / -.")
    .optional()
    .default(""),
  couponCode: z
    .string()
    .trim()
    .toUpperCase()
    .max(32)
    .regex(/^[A-Z0-9_-]*$/, "Format kode kupon tidak valid.")
    .optional(),
  turnstileToken: z.string().optional(),
});

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const rl = await checkRateLimit("payment:create:ip", ip, 15, 600);
    if (!rl.allowed) {
      return NextResponse.json(
        { ok: false, message: "Terlalu banyak permintaan. Silakan coba lagi beberapa saat lagi." },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
      );
    }

    const rawBody = await req.json();
    const parsed = CreatePaymentSchema.safeParse(rawBody);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0]?.message || "Data pesanan tidak valid.";
      return NextResponse.json({ ok: false, message: firstIssue }, { status: 400 });
    }

    const { name, email, phone, couponCode, turnstileToken } = parsed.data;

    const captcha = await verifyTurnstileToken(
      turnstileToken,
      getClientIpFromRequest(req)
    );
    if (!captcha.ok) {
      return NextResponse.json(
        { ok: false, message: captcha.message || "Verifikasi Cloudflare diperlukan." },
        { status: 400 }
      );
    }

    const sumopod = getSumopodConfig();
    if (!sumopod.apiKey && !sumopod.allowSimulation) {
      return NextResponse.json(
        { ok: false, message: "Payment gateway belum dikonfigurasi di server." },
        { status: 503 }
      );
    }

    // Price is ALWAYS calculated server-side from live CMS/Redis — never trust client amounts
    const cms = await getCmsDataAsync();
    const basePrice = Math.max(1000, Math.round(cms.pricing?.salePrice || sumopod.defaultPrice));
    let finalAmount = basePrice;
    let discountApplied = 0;
    let appliedCoupon: string | undefined = undefined;

    if (couponCode) {
      const discountCheck = await validateDiscount(couponCode, basePrice);
      if (!discountCheck.valid || discountCheck.finalPrice === undefined) {
        return NextResponse.json(
          { ok: false, message: discountCheck.reason || "Kode kupon diskon tidak berlaku." },
          { status: 400 }
        );
      }
      finalAmount = Math.round(discountCheck.finalPrice);
      discountApplied = Math.round(discountCheck.discountAmount || 0);
      appliedCoupon = discountCheck.discount?.code;
    }

    // QRIS minimum transaction is Rp 1.000
    if (finalAmount > 0 && finalAmount < 1000) {
      finalAmount = 1000;
    }

    // Cryptographically unpredictable Order ID prevents IDOR / order enumeration
    const randomSuffix = crypto.randomBytes(6).toString("hex").toUpperCase();
    const orderId = `DWM-${Date.now()}-${randomSuffix}`;

    const configuredSiteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/$/, "");
    const headerOrigin = req.headers.get("origin")?.trim().replace(/\/$/, "") || "";
    const siteOrigin = configuredSiteUrl || headerOrigin;

    const sumopodPayload: Record<string, unknown> = {
      order_id: orderId,
      amount: finalAmount,
      currency: "IDR",
      expires_in_hours: 24,
      payment_method_type_code: "QRIS",
    };

    if (siteOrigin.startsWith("https://") && !siteOrigin.includes("localhost")) {
      sumopodPayload.success_return_url = `${siteOrigin}/register?step=set_password&orderId=${orderId}`;
      sumopodPayload.cancel_return_url = `${siteOrigin}/?payment=cancelled`;
    }

    let paymentLinkUrl = "";
    let paymentId = "";
    let status: "pending" | "completed" = "pending";
    let payableAmount = finalAmount;
    let gatewayFee = 0;
    let netAmount = finalAmount;

    if (finalAmount === 0 && appliedCoupon) {
      // Verified 100% server-side coupon from Redis
      paymentId = `coupon_free_${randomSuffix}`;
      paymentLinkUrl = `${siteOrigin || ""}/register?step=set_password&orderId=${orderId}`;
      status = "completed";
    } else {
      try {
        const sumopodRes = await fetch(`${sumopod.apiUrl}/payments`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Api-Key": sumopod.apiKey,
          },
          body: JSON.stringify(sumopodPayload),
        });

        if (sumopodRes.ok) {
          const sumopodData = await sumopodRes.json();
          paymentId = String(sumopodData.payment_id || `pay_${Date.now()}`);
          paymentLinkUrl = String(
            sumopodData.payment_link_url || `https://pay.sumopod.com/pay/${paymentId}`
          );
          status = sumopodData.status === "completed" ? "completed" : "pending";

          const returnedAmount = Math.round(Number(sumopodData.amount));
          const returnedFee = Math.round(Number(sumopodData.fee));
          const returnedNet = Math.round(Number(sumopodData.net_amount));
          if (Number.isFinite(returnedAmount) && returnedAmount >= finalAmount) {
            payableAmount = returnedAmount;
          }
          if (Number.isFinite(returnedFee) && returnedFee >= 0) {
            gatewayFee = returnedFee;
          } else if (payableAmount > finalAmount) {
            gatewayFee = payableAmount - finalAmount;
          }
          if (Number.isFinite(returnedNet) && returnedNet > 0) {
            netAmount = returnedNet;
          }
        } else {
          const errText = await sumopodRes.text();
          if (sumopod.allowSimulation) {
            console.warn(
              "SumoPod API returned non-200 (simulation allowed via SUMOPOD_ALLOW_SIMULATION):",
              errText
            );
            paymentId = `sumo_qris_${Date.now()}`;
            paymentLinkUrl = `https://checkout.pymnt.app/payment-links/${paymentId}`;
          } else {
            console.error("SumoPod API error:", sumopodRes.status, errText);
            return NextResponse.json(
              {
                ok: false,
                message: "Gagal membuat invoice pembayaran QRIS di SumoPod. Silakan coba sesaat lagi.",
              },
              { status: 502 }
            );
          }
        }
      } catch (apiErr) {
        if (sumopod.allowSimulation) {
          console.warn("SumoPod payment request fallback (simulation enabled):", apiErr);
          paymentId = `sumo_qris_${Date.now()}`;
          paymentLinkUrl = `https://checkout.pymnt.app/payment-links/${paymentId}`;
        } else {
          console.error("SumoPod payment network error:", apiErr);
          return NextResponse.json(
            {
              ok: false,
              message: "Tidak dapat terhubung ke layanan pembayaran SumoPod. Silakan coba sesaat lagi.",
            },
            { status: 502 }
          );
        }
      }
    }

    await savePayment({
      orderId,
      paymentId,
      amount: payableAmount,
      fee: gatewayFee,
      netAmount,
      discountApplied,
      couponCode: appliedCoupon,
      status,
      email,
      customerName: name,
      customerPhone: phone,
      paymentLinkUrl,
      createdAt: new Date().toISOString(),
      paidAt: status === "completed" ? new Date().toISOString() : undefined,
    });

    return NextResponse.json({
      ok: true,
      message:
        status === "completed"
          ? "Kupon 100% terverifikasi! Lanjutkan aktivasi akun Anda."
          : "Instruksi pembayaran QRIS SumoPod berhasil dibuat.",
      data: {
        orderId,
        paymentId,
        amount: payableAmount,
        fee: gatewayFee,
        netAmount,
        basePrice,
        discountApplied,
        couponCode: appliedCoupon,
        paymentLinkUrl,
        status,
      },
    });
  } catch (err: unknown) {
    console.error("Error in POST /api/payment/create:", err);
    return NextResponse.json(
      { ok: false, message: "Terjadi kesalahan internal server. Silakan coba lagi." },
      { status: 500 }
    );
  }
}
