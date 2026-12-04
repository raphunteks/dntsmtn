const TURNSTILE_VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

export function isTurnstileEnabled(): boolean {
  return Boolean(process.env.TURNSTILE_SECRET_KEY?.trim());
}

export function getClientIpFromRequest(req: Request): string | undefined {
  const cfIp = req.headers.get("cf-connecting-ip")?.trim();
  if (cfIp) return cfIp;
  const xff = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  if (xff) return xff;
  return undefined;
}

export async function verifyTurnstileToken(
  token: string | undefined,
  remoteIp?: string
): Promise<{ ok: boolean; message?: string }> {
  const secret = process.env.TURNSTILE_SECRET_KEY?.trim();
  if (!secret) {
    // Turnstile not configured in this environment — allow request cleanly
    return { ok: true };
  }

  const cleanToken = typeof token === "string" ? token.trim() : "";
  if (!cleanToken) {
    return {
      ok: false,
      message: "Harap centang verifikasi keamanan Cloudflare terlebih dahulu.",
    };
  }

  try {
    const formData = new URLSearchParams();
    formData.set("secret", secret);
    formData.set("response", cleanToken);
    if (remoteIp) {
      formData.set("remoteip", remoteIp);
    }

    const res = await fetch(TURNSTILE_VERIFY_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: formData.toString(),
    });

    if (!res.ok) {
      return {
        ok: false,
        message: "Gagal memverifikasi tantangan Cloudflare. Silakan muat ulang dan coba lagi.",
      };
    }

    const data = (await res.json()) as {
      success?: boolean;
      "error-codes"?: string[];
    };

    if (!data.success) {
      console.warn("Cloudflare Turnstile rejected:", data["error-codes"]);
      return {
        ok: false,
        message: "Verifikasi keamanan Cloudflare gagal atau kedaluwarsa. Silakan centang ulang.",
      };
    }

    return { ok: true };
  } catch (err) {
    console.error("Turnstile verification network error:", err);
    return {
      ok: false,
      message: "Koneksi ke layanan verifikasi Cloudflare bermasalah. Coba sesaat lagi.",
    };
  }
}
