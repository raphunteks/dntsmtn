function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function getSiteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL || "https://dentswebmotion.my.id").replace(/\/$/, "");
}

function formatRupiah(amount: number): string {
  return `Rp ${Math.max(0, Math.round(amount)).toLocaleString("id-ID")}`;
}

interface EmailLayoutParams {
  preheader: string;
  badgeText: string;
  badgeBg?: string;
  badgeColor?: string;
  heading: string;
  intro: string;
  bodyHtml: string;
  ctaLabel: string;
  ctaUrl: string;
  secondaryNote?: string;
}

/**
 * Table-based inline-CSS layout engineered for high deliverability & crisp rendering
 * across Gmail Web/Mobile, Apple Mail, and Outlook without broken external images.
 */
function renderBaseEmailLayout(params: EmailLayoutParams): string {
  const siteUrl = getSiteUrl();
  const badgeBg = params.badgeBg || "#C3F53C";
  const badgeColor = params.badgeColor || "#1C2430";

  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="color-scheme" content="light" />
  <meta name="supported-color-schemes" content="light" />
  <title>${escapeHtml(params.heading)}</title>
</head>
<body style="margin:0;padding:0;background-color:#F4F1EA;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1C2430;-webkit-font-smoothing:antialiased;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all;">
    ${escapeHtml(params.preheader)}
  </div>
  <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="background-color:#F4F1EA;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="max-width:600px;background-color:#FFFFFF;border:2px solid #1C2430;border-radius:20px;overflow:hidden;">
          <!-- TOP BRAND HEADER -->
          <tr>
            <td style="background-color:#0B1028;padding:24px 32px;border-bottom:2px solid #1C2430;">
              <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%">
                <tr>
                  <td align="left" valign="middle">
                    <span style="display:inline-block;background-color:#C3F53C;color:#1C2430;font-weight:800;font-size:12px;letter-spacing:0.06em;padding:5px 10px;border-radius:8px;text-transform:uppercase;">
                      DENTSWEB MOTION
                    </span>
                  </td>
                  <td align="right" valign="middle" style="font-size:12px;color:#94A3B8;font-weight:600;">
                    Studio LMS &amp; AI Motion
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- MAIN BODY -->
          <tr>
            <td style="padding:32px;">
              <div style="display:inline-block;background-color:${badgeBg};color:${badgeColor};border:1.5px solid #1C2430;border-radius:999px;padding:4px 12px;font-size:11px;font-weight:800;letter-spacing:0.04em;text-transform:uppercase;margin-bottom:16px;">
                ${escapeHtml(params.badgeText)}
              </div>

              <h1 style="margin:0 0 12px 0;font-size:24px;line-height:1.25;font-weight:800;letter-spacing:-0.02em;color:#1C2430;">
                ${escapeHtml(params.heading)}
              </h1>

              <p style="margin:0 0 24px 0;font-size:15px;line-height:1.6;color:#475569;">
                ${escapeHtml(params.intro)}
              </p>

              ${params.bodyHtml}

              <!-- PRIMARY CTA BUTTON -->
              <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="margin:26px 0 20px 0;">
                <tr>
                  <td align="left">
                    <a href="${escapeHtml(params.ctaUrl)}" target="_blank" rel="noopener noreferrer" style="display:inline-block;background-color:#C3F53C;color:#1C2430;text-decoration:none;font-weight:800;font-size:15px;padding:14px 26px;border-radius:12px;border:2px solid #1C2430;">
                      ${escapeHtml(params.ctaLabel)} &rarr;
                    </a>
                  </td>
                </tr>
              </table>

              <!-- FALLBACK PLAIN LINK -->
              <div style="background-color:#FAF8F5;border:1px solid #E2DDD2;border-radius:12px;padding:14px 16px;margin-top:8px;">
                <p style="margin:0 0 6px 0;font-size:12px;font-weight:700;color:#475569;">
                  Jika tombol tidak bisa diklik, salin tautan berikut ke browser Anda:
                </p>
                <p style="margin:0;font-size:12px;line-height:1.5;word-break:break-all;color:#1668E8;font-family:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace;">
                  <a href="${escapeHtml(params.ctaUrl)}" style="color:#1668E8;text-decoration:underline;">${escapeHtml(params.ctaUrl)}</a>
                </p>
              </div>

              ${
                params.secondaryNote
                  ? `<p style="margin:18px 0 0 0;font-size:13px;line-height:1.55;color:#64748B;">${escapeHtml(params.secondaryNote)}</p>`
                  : ""
              }
            </td>
          </tr>

          <!-- FOOTER -->
          <tr>
            <td style="background-color:#FAF8F5;border-top:1.5px solid #E5E0D5;padding:20px 32px;">
              <p style="margin:0 0 6px 0;font-size:12px;color:#475569;font-weight:700;">
                DentsWeb Motion Studio
              </p>
              <p style="margin:0;font-size:11.5px;line-height:1.55;color:#64748B;">
                Email ini dikirim secara otomatis dari sistem <a href="${escapeHtml(siteUrl)}" style="color:#1C2430;text-decoration:underline;">${escapeHtml(siteUrl)}</a>. Balas email ini jika Anda memerlukan bantuan terkait akun atau akses kelas.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function renderSummaryRows(rows: { label: string; value: string }[]): string {
  const trs = rows
    .map(
      (r, idx) => `<tr>
        <td style="padding:10px 14px;font-size:13px;color:#64748B;font-weight:600;${idx > 0 ? "border-top:1px solid #E5E0D5;" : ""}">${escapeHtml(r.label)}</td>
        <td align="right" style="padding:10px 14px;font-size:13px;color:#1C2430;font-weight:800;font-family:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace;${idx > 0 ? "border-top:1px solid #E5E0D5;" : ""}">${escapeHtml(r.value)}</td>
      </tr>`
    )
    .join("");

  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="background-color:#FAF8F5;border:1.5px solid #1C2430;border-radius:14px;overflow:hidden;margin-bottom:8px;">
    ${trs}
  </table>`;
}

// ============================================================================
// 1. PAYMENT CONFIRMED -> SET PASSWORD & ACTIVATE ACCOUNT
// ============================================================================
export function renderPaymentSuccessEmail(input: {
  customerName: string;
  email: string;
  orderId: string;
  amount: number;
  paidAt?: string;
}): { subject: string; html: string; text: string } {
  const siteUrl = getSiteUrl();
  const setupUrl = `${siteUrl}/register?step=set_password&orderId=${encodeURIComponent(input.orderId)}&email=${encodeURIComponent(input.email)}&name=${encodeURIComponent(input.customerName)}`;
  const formattedAmount = formatRupiah(input.amount);
  const dateDisplay = (input.paidAt || new Date().toISOString()).slice(0, 10);

  const subject = `Pembayaran Terverifikasi (${input.orderId}) - Aktivasi Akun DentsWeb Motion`;

  const html = renderBaseEmailLayout({
    preheader: `Pembayaran ${formattedAmount} untuk order ${input.orderId} telah lunas. Buat kata sandi Anda sekarang.`,
    badgeText: "Pembayaran Lunas",
    badgeBg: "#DCFCE7",
    badgeColor: "#166534",
    heading: `Halo ${input.customerName}, pembayaran Anda berhasil!`,
    intro:
      "Terima kasih telah bergabung dengan DentsWeb Motion. Pembayaran QRIS Anda telah terverifikasi secara otomatis. Langkah terakhir adalah membuat kata sandi akun untuk membuka seluruh akses Studio Member LMS.",
    bodyHtml: renderSummaryRows([
      { label: "Nomor Pesanan", value: input.orderId },
      { label: "Email Akun", value: input.email },
      { label: "Total Dibayar", value: formattedAmount },
      { label: "Tanggal Verifikasi", value: dateDisplay },
      { label: "Status Lisensi", value: "AKTIF (LIFETIME)" },
    ]),
    ctaLabel: "Buat Kata Sandi & Masuk Studio",
    ctaUrl: setupUrl,
    secondaryNote:
      "Gunakan alamat email yang sama dengan invoice ini saat membuat kata sandi akun Anda.",
  });

  const text = [
    `Halo ${input.customerName},`,
    "",
    "Pembayaran QRIS DentsWeb Motion Anda telah terverifikasi.",
    `Nomor Pesanan : ${input.orderId}`,
    `Email Akun    : ${input.email}`,
    `Total Dibayar : ${formattedAmount}`,
    `Tanggal       : ${dateDisplay}`,
    `Status        : AKTIF (LIFETIME)`,
    "",
    "Buat kata sandi akun Anda melalui tautan berikut:",
    setupUrl,
    "",
    "Terima kasih,",
    "Tim DentsWeb Motion",
    siteUrl,
  ].join("\n");

  return { subject, html, text };
}

// ============================================================================
// 2. WELCOME MEMBER -> ACCOUNT ACTIVATED
// ============================================================================
export function renderWelcomeMemberEmail(input: {
  name: string;
  email: string;
  orderId?: string;
}): { subject: string; html: string; text: string } {
  const siteUrl = getSiteUrl();
  const kelasUrl = `${siteUrl}/kelas`;
  const subject = "Akun Member Aktif - Selamat Datang di DentsWeb Motion Studio";

  const rows = [
    { label: "Nama Member", value: input.name },
    { label: "Email Login", value: input.email },
    { label: "Akses Portal", value: "Studio Member LMS" },
    ...(input.orderId ? [{ label: "Referensi Order", value: input.orderId }] : []),
  ];

  const html = renderBaseEmailLayout({
    preheader: `Akun Member DentsWeb Motion Anda (${input.email}) sudah aktif dan siap digunakan.`,
    badgeText: "Akses Member Aktif",
    badgeBg: "#C3F53C",
    badgeColor: "#1C2430",
    heading: `Selamat datang di Studio, ${input.name}!`,
    intro:
      "Akun Member DentsWeb Motion Anda telah aktif sepenuhnya. Anda kini bisa mengakses 8 Modul Kurikulum, Racik Prompt Studio, 56 Prompt Vault, 88 Styles Lab, Kamus Motion, dan 51 VFX Pustaka kapan saja.",
    bodyHtml: renderSummaryRows(rows),
    ctaLabel: "Buka Studio Member LMS",
    ctaUrl: kelasUrl,
    secondaryNote:
      "Simpan email ini sebagai arsip akses akun Anda. Jangan bagikan kata sandi akun kepada pihak lain.",
  });

  const text = [
    `Selamat datang di DentsWeb Motion Studio, ${input.name}!`,
    "",
    "Akun Member Anda telah aktif sepenuhnya.",
    `Email Login : ${input.email}`,
    ...(input.orderId ? [`Order ID    : ${input.orderId}`] : []),
    "",
    "Mulai belajar dan buat video motion pertama Anda di:",
    kelasUrl,
    "",
    "Salam kreatif,",
    "Tim DentsWeb Motion",
    siteUrl,
  ].join("\n");

  return { subject, html, text };
}

// ============================================================================
// 3. PASSWORD RESET LINK (30-MIN EXPIRY)
// ============================================================================
export function renderPasswordResetEmail(input: {
  name: string;
  email: string;
  resetUrl: string;
  expiresInMinutes?: number;
}): { subject: string; html: string; text: string } {
  const siteUrl = getSiteUrl();
  const expiry = input.expiresInMinutes ?? 30;
  const subject = "Permintaan Reset Kata Sandi - DentsWeb Motion";

  const html = renderBaseEmailLayout({
    preheader: `Gunakan tautan ini dalam ${expiry} menit untuk mengatur ulang kata sandi DentsWeb Motion Anda.`,
    badgeText: "Keamanan Akun",
    badgeBg: "#FEF3C7",
    badgeColor: "#92400E",
    heading: "Atur Ulang Kata Sandi Akun Anda",
    intro: `Kami menerima permintaan pemulihan kata sandi untuk akun DentsWeb Motion (${input.email}). Klik tombol di bawah untuk membuat kata sandi baru.`,
    bodyHtml: renderSummaryRows([
      { label: "Akun Tujuan", value: input.email },
      { label: "Masa Berlaku Tautan", value: `${expiry} Menit (Sekali Pakai)` },
    ]),
    ctaLabel: "Buat Kata Sandi Baru",
    ctaUrl: input.resetUrl,
    secondaryNote:
      "Jika Anda tidak pernah meminta reset kata sandi, abaikan email ini. Kata sandi lama Anda tetap aman dan tidak berubah.",
  });

  const text = [
    `Halo ${input.name || input.email},`,
    "",
    `Kami menerima permintaan reset kata sandi untuk akun ${input.email}.`,
    `Tautan ini hanya berlaku selama ${expiry} menit dan hanya dapat digunakan satu kali:`,
    input.resetUrl,
    "",
    "Jika Anda tidak merasa mengajukan permintaan ini, abaikan saja email ini.",
    "",
    "Tim Keamanan DentsWeb Motion",
    siteUrl,
  ].join("\n");

  return { subject, html, text };
}

// ============================================================================
// 4. PASSWORD CHANGED SECURITY CONFIRMATION
// ============================================================================
export function renderPasswordChangedEmail(input: {
  name: string;
  email: string;
  changedBy: "member" | "superadmin";
}): { subject: string; html: string; text: string } {
  const siteUrl = getSiteUrl();
  const loginUrl = `${siteUrl}/login`;
  const subject = "Kata Sandi Akun DentsWeb Motion Berhasil Diperbarui";

  const actorLabel =
    input.changedBy === "superadmin"
      ? "Diperbarui oleh Superadmin"
      : "Diperbarui oleh Anda";

  const html = renderBaseEmailLayout({
    preheader: "Konfirmasi keamanan: kata sandi akun DentsWeb Motion Anda baru saja diperbarui.",
    badgeText: "Notifikasi Keamanan",
    badgeBg: "#E0E7FF",
    badgeColor: "#1E3A8A",
    heading: "Kata Sandi Anda Telah Diperbarui",
    intro: `Halo ${input.name}, kata sandi akun DentsWeb Motion (${input.email}) berhasil diganti. Silakan masuk menggunakan kata sandi baru Anda.`,
    bodyHtml: renderSummaryRows([
      { label: "Email Akun", value: input.email },
      { label: "Keterangan", value: actorLabel },
      { label: "Waktu", value: new Date().toISOString().slice(0, 16).replace("T", " ") + " UTC" },
    ]),
    ctaLabel: "Masuk ke Studio",
    ctaUrl: loginUrl,
    secondaryNote:
      "Jika Anda tidak mengenali perubahan ini, segera balas email ini untuk mengamankan akun Anda.",
  });

  const text = [
    `Halo ${input.name},`,
    "",
    `Kata sandi akun DentsWeb Motion (${input.email}) berhasil diperbarui (${actorLabel}).`,
    `Masuk kembali melalui: ${loginUrl}`,
    "",
    "Jika Anda tidak mengenali perubahan ini, segera balas email ini.",
    "",
    "Tim DentsWeb Motion",
    siteUrl,
  ].join("\n");

  return { subject, html, text };
}

// ============================================================================
// 5. PASSWORDLESS MAGIC LINK LOGIN (15-MIN SINGLE-USE)
// ============================================================================
export function renderMagicLinkEmail(params: {
  name: string;
  email: string;
  magicUrl: string;
  expiresMinutes?: number;
}): { subject: string; html: string; text: string } {
  const siteUrl = getSiteUrl();
  const expiry = params.expiresMinutes ?? 15;
  const displayName = params.name || params.email;
  const subject = "Link Masuk Instan ke Studio - DentsWeb Motion";

  const html = renderBaseEmailLayout({
    preheader: `Klik tautan sekali pakai ini dalam ${expiry} menit untuk langsung masuk ke DentsWeb Motion Studio.`,
    badgeText: "LOGIN TANPA SANDI",
    badgeBg: "#C3F53C",
    badgeColor: "#1C2430",
    heading: "Link Masuk Instan ke Studio",
    intro: `Halo ${displayName}, klik tombol di bawah untuk langsung masuk ke Studio Member DentsWeb Motion tanpa perlu memasukkan kata sandi.`,
    bodyHtml: renderSummaryRows([
      { label: "Email Akun", value: params.email },
      { label: "Masa Berlaku Link", value: `${expiry} Menit (Sekali Pakai)` },
    ]),
    ctaLabel: "Masuk ke Studio Member Sekarang",
    ctaUrl: params.magicUrl,
    secondaryNote:
      "Peringatan Keamanan: Tautan ini bersifat rahasia dan hanya berlaku sekali pakai. Jika Anda tidak merasa meminta login tanpa sandi, abaikan email ini dan jangan bagikan tautan ini kepada siapa pun.",
  });

  const text = [
    `Halo ${displayName},`,
    "",
    "Gunakan tautan masuk instan berikut untuk login ke Studio Member DentsWeb Motion tanpa kata sandi:",
    params.magicUrl,
    "",
    `Email Akun    : ${params.email}`,
    `Masa Berlaku  : ${expiry} menit (hanya dapat digunakan satu kali)`,
    "",
    "Jika Anda tidak pernah meminta tautan masuk ini, abaikan saja email ini dan jangan bagikan tautan tersebut kepada siapa pun.",
    "",
    "Tim Keamanan DentsWeb Motion",
    siteUrl,
  ].join("\n");

  return { subject, html, text };
}
