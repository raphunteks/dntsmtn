import { NextResponse } from "next/server";
import { getSumopodConfig } from "@/lib/redis";
import { validateDiscount, savePayment } from "@/lib/storage";
import { getCmsDataAsync } from "@/lib/db";
import { verifyTurnstileToken, getClientIpFromRequest } from "@/lib/turnstile";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { name, email, phone, couponCode, turnstileToken } = body;

    const captcha = await verifyTurnstileToken(
      typeof turnstileToken === "string" ? turnstileToken : undefined,
      getClientIpFromRequest(req)
    );
    if (!captcha.ok) {
      return NextResponse.json(
        { ok: false, message: captcha.message || "Verifikasi Cloudflare diperlukan." },
        { status: 400 }
      );
    }

    if (!name || !email) {
      return NextResponse.json(
        { ok: false, message: "Nama dan email pembeli wajib diisi." },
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

    const cms = await getCmsDataAsync();
    const basePrice = cms.pricing?.salePrice || sumopod.defaultPrice;
    let finalAmount = basePrice;
    let discountApplied = 0;
    let appliedCoupon: string | undefined = undefined;

    if (couponCode) {
      const discountCheck = await validateDiscount(couponCode, basePrice);
      if (discountCheck.valid && discountCheck.finalPrice !== undefined) {
        finalAmount = discountCheck.finalPrice;
        discountApplied = discountCheck.discountAmount || 0;
        appliedCoupon = discountCheck.discount?.code;
      }
    }

    const orderId = `DWM-${Date.now()}`;
    const origin = req.headers.get("origin") || "http://localhost:3000";

    const sumopodPayload: Record<string, unknown> = {
      order_id: orderId,
      amount: finalAmount,
      currency: "IDR",
      expires_in_hours: 24,
      payment_method_type_code: "QRIS",
    };

    if (origin.startsWith("https://") && !origin.includes("localhost")) {
      sumopodPayload.success_return_url = `${origin}/register?step=set_password&orderId=${orderId}`;
      sumopodPayload.cancel_return_url = `${origin}/?payment=cancelled`;
    }

    let paymentLinkUrl = "";
    let paymentId = "";
    let status: "pending" | "completed" = "pending";

    if (!sumopod.apiKey && sumopod.allowSimulation) {
      paymentId = `sumo_qris_${Date.now()}`;
      paymentLinkUrl = `https://checkout.pymnt.app/payment-links/${paymentId}`;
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
          paymentId = sumopodData.payment_id || `pay_${Date.now()}`;
          paymentLinkUrl = sumopodData.payment_link_url || `https://pay.sumopod.com/pay/${paymentId}`;
          status = sumopodData.status || "pending";
        } else {
          const errText = await sumopodRes.text();
          console.error("SumoPod API returned non-200:", sumopodRes.status, errText);
          if (sumopod.allowSimulation) {
            paymentId = `sumo_qris_${Date.now()}`;
            paymentLinkUrl = `https://checkout.pymnt.app/payment-links/${paymentId}`;
          } else {
            return NextResponse.json(
              {
                ok: false,
                message:
                  "Gagal membuat instruksi pembayaran QRIS di payment gateway SumoPod. Silakan coba lagi.",
              },
              { status: 502 }
            );
          }
        }
      } catch (apiErr) {
        console.error("SumoPod payment request failed:", apiErr);
        if (sumopod.allowSimulation) {
          paymentId = `sumo_qris_${Date.now()}`;
          paymentLinkUrl = `https://checkout.pymnt.app/payment-links/${paymentId}`;
        } else {
          return NextResponse.json(
            {
              ok: false,
              message:
                "Tidak dapat terhubung ke payment gateway SumoPod. Silakan coba beberapa saat lagi.",
            },
            { status: 502 }
          );
        }
      }
    }

    await savePayment({
      orderId,
      paymentId,
      amount: finalAmount,
      discountApplied,
      couponCode: appliedCoupon,
      status,
      email: email.trim().toLowerCase(),
      customerName: name.trim(),
      customerPhone: phone ? phone.trim() : "",
      paymentLinkUrl,
      createdAt: new Date().toISOString(),
    });

    return NextResponse.json({
      ok: true,
      message: "Instruksi pembayaran QRIS SumoPod berhasil dibuat.",
      data: {
        orderId,
        paymentId,
        amount: finalAmount,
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
      { ok: false, message: err instanceof Error ? err.message : "Gagal memproses pembayaran." },
      { status: 500 }
    );
  }
}
