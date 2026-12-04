"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Award,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Loader2,
  Lock,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

export interface OfficialCertificateData {
  code: string;
  recipientName: string;
  courseTitle: string;
  totalLessons: number;
  completedLessons: number;
  issuedAt: string;
  memberId: string;
  status: "valid" | "revoked";
}

export interface OfficialCertificateCardProps {
  recipientName: string;
  memberId: string;
  completedCount: number;
  totalLessons: number;
  certificate: OfficialCertificateData | null;
  issuing?: boolean;
  readOnly?: boolean;
  onIssueCertificate?: () => Promise<OfficialCertificateData | null>;
}

const DEFAULT_COURSE_TITLE =
  "DentsWeb Motion All-Access: AI Motion Graphics & Visual Storytelling Mastery";
const SITE_DOMAIN = "dentswebmotion.my.id";

function formatIndonesianDate(isoString?: string): string {
  if (!isoString) return "Menunggu Penerbitan";
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) return isoString;
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(parsed);
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function buildPrintableCertificateHtml(params: {
  recipientName: string;
  courseTitle: string;
  issuedDateLabel: string;
  certificateCode: string;
  memberId: string;
  verifyUrl: string;
  qrUrl: string;
  logoUrl: string;
}): string {
  const {
    recipientName,
    courseTitle,
    issuedDateLabel,
    certificateCode,
    memberId,
    verifyUrl,
    qrUrl,
    logoUrl,
  } = params;

  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <title>Sertifikat Resmi - ${escapeHtml(recipientName)} (${escapeHtml(certificateCode)})</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,700;12..96,800&family=JetBrains+Mono:wght@500;700&family=Onest:wght@400;600;700;800&display=swap" rel="stylesheet" />
  <style>
    @page {
      size: A4 landscape;
      margin: 0;
    }
    * {
      box-sizing: border-box;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    html, body {
      margin: 0;
      padding: 0;
      width: 297mm;
      height: 210mm;
      background: #FAF8F5;
      color: #1C2430;
      font-family: "Onest", system-ui, sans-serif;
    }
    .page {
      width: 297mm;
      height: 210mm;
      padding: 10mm;
      background: #EBE6DC;
      display: flex;
      align-items: stretch;
      justify-content: stretch;
    }
    .frame {
      position: relative;
      flex: 1;
      background: #FAF8F5;
      border: 2.5px solid #1C2430;
      border-radius: 16px;
      padding: 11mm 14mm 9mm;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      overflow: hidden;
    }
    .corner {
      position: absolute;
      width: 18px;
      height: 18px;
      border-color: #1C2430;
      border-style: solid;
    }
    .c-tl { top: 10px; left: 10px; border-width: 2.5px 0 0 2.5px; }
    .c-tr { top: 10px; right: 10px; border-width: 2.5px 2.5px 0 0; }
    .c-bl { bottom: 10px; left: 10px; border-width: 0 0 2.5px 2.5px; }
    .c-br { bottom: 10px; right: 10px; border-width: 0 2.5px 2.5px 0; }
    .watermark {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      opacity: 0.06;
      pointer-events: none;
    }
    .header {
      position: relative;
      z-index: 2;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
    }
    .brand {
      display: flex;
      align-items: center;
      gap: 12px;
    }
    .logo-box {
      width: 48px;
      height: 48px;
      border-radius: 12px;
      background: #FAF8F5;
      border: 2px solid #1C2430;
      box-shadow: 3px 3px 0 #1C2430;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 5px;
    }
    .logo-box img {
      width: 36px;
      height: 36px;
      display: block;
    }
    .brand-title {
      font-family: "Bricolage Grotesque", sans-serif;
      font-size: 20px;
      font-weight: 800;
      letter-spacing: -0.03em;
      line-height: 1.1;
    }
    .brand-sub {
      font-family: "JetBrains Mono", monospace;
      font-size: 9.5px;
      font-weight: 700;
      letter-spacing: 0.16em;
      color: #5E6E88;
      margin-top: 3px;
    }
    .seals {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .seal-primary {
      background: #C3F53C;
      color: #1C2430;
      border: 1.8px solid #1C2430;
      box-shadow: 2px 2px 0 #1C2430;
      border-radius: 999px;
      padding: 6px 14px;
      font-family: "JetBrains Mono", monospace;
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 0.08em;
    }
    .seal-secondary {
      background: #EBE6DC;
      color: #1C2430;
      border: 1.8px solid #1C2430;
      border-radius: 999px;
      padding: 6px 12px;
      font-family: "JetBrains Mono", monospace;
      font-size: 9.5px;
      font-weight: 700;
      letter-spacing: 0.06em;
    }
    .center {
      position: relative;
      z-index: 2;
      text-align: center;
      max-width: 82%;
      margin: 0 auto;
    }
    .title {
      font-family: "Bricolage Grotesque", sans-serif;
      font-size: 32px;
      font-weight: 800;
      letter-spacing: 0.12em;
      text-transform: uppercase;
      color: #1C2430;
      margin: 0 0 10px;
    }
    .lead {
      font-size: 14px;
      color: #475569;
      margin: 0 0 8px;
    }
    .recipient-wrap {
      display: inline-block;
      position: relative;
      margin: 4px 0 12px;
      padding: 0 14px 6px;
    }
    .recipient {
      position: relative;
      z-index: 2;
      font-family: "Bricolage Grotesque", sans-serif;
      font-size: 40px;
      font-weight: 800;
      letter-spacing: -0.03em;
      color: #1C2430;
      line-height: 1.1;
    }
    .recipient-bar {
      position: absolute;
      left: 0;
      right: 0;
      bottom: 4px;
      height: 11px;
      background: #C3F53C;
      border-radius: 6px;
      z-index: 1;
    }
    .desc {
      font-size: 13.5px;
      color: #33425C;
      margin: 0 0 8px;
    }
    .course {
      font-family: "Bricolage Grotesque", sans-serif;
      font-size: 19px;
      font-weight: 800;
      color: #1668E8;
      margin: 0 0 8px;
      letter-spacing: -0.015em;
    }
    .subline {
      font-family: "JetBrains Mono", monospace;
      font-size: 10.5px;
      color: #5E6E88;
      letter-spacing: 0.04em;
      margin: 0;
    }
    .footer-grid {
      position: relative;
      z-index: 2;
      display: grid;
      grid-template-columns: 1fr 1fr 1fr;
      align-items: end;
      gap: 16px;
      padding-top: 12px;
      border-top: 1.5px dashed rgba(28, 36, 48, 0.25);
    }
    .meta-col {
      display: grid;
      gap: 6px;
      font-size: 11px;
    }
    .meta-label {
      font-size: 9px;
      text-transform: uppercase;
      letter-spacing: 0.1em;
      color: #5E6E88;
      font-weight: 700;
    }
    .meta-val {
      font-weight: 700;
      color: #1C2430;
    }
    .mono {
      font-family: "JetBrains Mono", monospace;
    }
    .sig-col {
      text-align: center;
      display: flex;
      flex-direction: column;
      align-items: center;
    }
    .sig-name {
      font-family: "Bricolage Grotesque", sans-serif;
      font-size: 14px;
      font-weight: 800;
      color: #1C2430;
      margin-top: 2px;
      padding-top: 5px;
      border-top: 1.5px solid #1C2430;
      min-width: 175px;
    }
    .sig-role {
      font-size: 10px;
      color: #5E6E88;
      margin-top: 2px;
    }
    .qr-col {
      display: flex;
      justify-content: flex-end;
      align-items: center;
      gap: 10px;
    }
    .qr-caption {
      text-align: right;
      font-size: 10px;
      color: #5E6E88;
    }
    .qr-caption strong {
      display: block;
      color: #1C2430;
      font-size: 11px;
      margin-bottom: 2px;
    }
    .qr-frame {
      background: #FFFFFF;
      border: 2px solid #1C2430;
      box-shadow: 3px 3px 0 #1C2430;
      border-radius: 10px;
      padding: 5px;
    }
    .qr-frame img {
      width: 68px;
      height: 68px;
      display: block;
    }
    .microbar {
      position: relative;
      z-index: 2;
      margin-top: 8px;
      padding-top: 6px;
      border-top: 1px solid rgba(28, 36, 48, 0.14);
      display: flex;
      justify-content: space-between;
      font-family: "JetBrains Mono", monospace;
      font-size: 9.5px;
      color: #5E6E88;
    }
  </style>
</head>
<body>
  <div class="page">
    <div class="frame">
      <div class="corner c-tl"></div>
      <div class="corner c-tr"></div>
      <div class="corner c-bl"></div>
      <div class="corner c-br"></div>

      <svg class="watermark" viewBox="0 0 1000 700" preserveAspectRatio="none" aria-hidden="true">
        <path d="M-40 160 C 200 60, 400 280, 680 150 S 940 90, 1060 200" fill="none" stroke="#1C2430" stroke-width="2" />
        <path d="M-40 240 C 220 130, 420 360, 700 220 S 940 160, 1060 280" fill="none" stroke="#1668E8" stroke-width="2" />
        <path d="M-40 340 C 200 240, 440 440, 720 310 S 940 260, 1060 360" fill="none" stroke="#1C2430" stroke-width="2" />
        <path d="M-40 460 C 240 360, 460 540, 740 420 S 960 380, 1060 480" fill="none" stroke="#1668E8" stroke-width="2" />
        <circle cx="500" cy="350" r="220" fill="none" stroke="#1C2430" stroke-width="1.5" stroke-dasharray="6 8" />
        <circle cx="500" cy="350" r="260" fill="none" stroke="#1668E8" stroke-width="1.2" stroke-dasharray="3 9" />
      </svg>

      <div class="header">
        <div class="brand">
          <div class="logo-box">
            <img src="${escapeHtml(logoUrl)}" alt="DentsWeb Motion" />
          </div>
          <div>
            <div class="brand-title">DentsWeb Motion</div>
            <div class="brand-sub">ACADEMY &amp; STUDIO</div>
          </div>
        </div>
        <div class="seals">
          <span class="seal-primary">OFFICIAL COMPLETION</span>
          <span class="seal-secondary">VERIFIED DIGITAL CREDENTIAL</span>
        </div>
      </div>

      <div class="center">
        <div class="title">CERTIFICATE OF COMPLETION</div>
        <p class="lead">Dengan bangga menyatakan bahwa</p>
        <div class="recipient-wrap">
          <div class="recipient">${escapeHtml(recipientName)}</div>
          <div class="recipient-bar"></div>
        </div>
        <p class="desc">telah menyelesaikan seluruh materi praktik (100%) dan dinyatakan lulus secara resmi dalam program</p>
        <div class="course">${escapeHtml(courseTitle)}</div>
        <p class="subline">Kurikulum Terstruktur · Prompt Engineering · 88 Gaya Visual · Remotion Workflow</p>
      </div>

      <div>
        <div class="footer-grid">
          <div class="meta-col">
            <div>
              <div class="meta-label">Tanggal Terbit</div>
              <div class="meta-val">${escapeHtml(issuedDateLabel)}</div>
            </div>
            <div>
              <div class="meta-label">ID Sertifikat</div>
              <div class="meta-val mono">${escapeHtml(certificateCode)}</div>
            </div>
            <div>
              <div class="meta-label">ID Member</div>
              <div class="meta-val mono">${escapeHtml(memberId)}</div>
            </div>
          </div>

          <div class="sig-col">
            <svg width="168" height="46" viewBox="0 0 220 60" fill="none" aria-hidden="true">
              <path d="M16 44 C26 16, 44 10, 50 38 C54 20, 68 14, 74 37 C82 26, 98 18, 108 35 C118 46, 134 22, 152 28 C164 32, 178 18, 204 22" stroke="#1C2430" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" />
              <path d="M28 49 C78 42, 136 40, 192 43" stroke="#1668E8" stroke-width="1.6" stroke-linecap="round" />
            </svg>
            <div class="sig-name">M. Aksa Arsyad</div>
            <div class="sig-role">Founder &amp; Director · DentsWeb Motion</div>
          </div>

          <div class="qr-col">
            <div class="qr-caption">
              <strong>Scan Verifikasi</strong>
              <span>Keaslian Sertifikat</span>
            </div>
            <div class="qr-frame">
              <img src="${escapeHtml(qrUrl)}" alt="QR Verifikasi Sertifikat" />
            </div>
          </div>
        </div>

        <div class="microbar">
          <span>Verifikasi keaslian resmi: ${escapeHtml(verifyUrl.replace(/^https?:\/\//, ""))}</span>
          <span>STATUS: OFFICIAL CREDENTIAL</span>
        </div>
      </div>
    </div>
  </div>
  <script>
    window.addEventListener("load", function() {
      setTimeout(function() {
        window.focus();
        window.print();
      }, 350);
    });
  </script>
</body>
</html>`;
}

export function OfficialCertificateCard({
  recipientName,
  memberId,
  completedCount,
  totalLessons,
  certificate,
  issuing = false,
  readOnly = false,
  onIssueCertificate,
}: OfficialCertificateCardProps) {
  const [localIssuing, setLocalIssuing] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);

  const isEligible = totalLessons > 0 && completedCount >= totalLessons;
  const remainingLessons = Math.max(0, totalLessons - completedCount);
  const isBusy = issuing || localIssuing;

  const displayName = (certificate?.recipientName || recipientName || "Member DentsWeb Motion").trim();
  const displayCode = certificate?.code || "DWM-CERT-PREVIEW";
  const displayMemberId = certificate?.memberId || memberId || "DWM-MEMBER";
  const displayCourseTitle = certificate?.courseTitle || DEFAULT_COURSE_TITLE;
  const displayIssuedAt = formatIndonesianDate(certificate?.issuedAt);

  const publicVerifyUrl = `https://${SITE_DOMAIN}/verify/${encodeURIComponent(displayCode)}`;
  const qrCodeSrc = `https://api.qrserver.com/v1/create-qr-code/?size=140x140&data=${encodeURIComponent(publicVerifyUrl)}`;

  const openPrintWindow = (cert: OfficialCertificateData) => {
    const origin =
      typeof window !== "undefined" ? window.location.origin : `https://${SITE_DOMAIN}`;
    const verifyUrl = `https://${SITE_DOMAIN}/verify/${encodeURIComponent(cert.code)}`;
    const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=140x140&data=${encodeURIComponent(verifyUrl)}`;
    const logoUrl = `${origin}/dentsweb-logo.svg`;

    const printWin = window.open("", "_blank", "noopener,noreferrer,width=1120,height=794");
    if (!printWin) {
      setActionFeedback(
        "Pop-up diblokir browser. Izinkan pop-up untuk situs ini lalu klik tombol unduh kembali."
      );
      return;
    }

    const html = buildPrintableCertificateHtml({
      recipientName: cert.recipientName || displayName,
      courseTitle: cert.courseTitle || DEFAULT_COURSE_TITLE,
      issuedDateLabel: formatIndonesianDate(cert.issuedAt),
      certificateCode: cert.code,
      memberId: cert.memberId || displayMemberId,
      verifyUrl,
      qrUrl,
      logoUrl,
    });

    printWin.document.open();
    printWin.document.write(html);
    printWin.document.close();
  };

  const handleIssueAndDownload = async () => {
    if (!isEligible || isBusy) return;
    setActionFeedback(null);

    try {
      let activeCert = certificate;
      if (!activeCert && onIssueCertificate) {
        setLocalIssuing(true);
        activeCert = await onIssueCertificate();
      }

      if (!activeCert) {
        setActionFeedback(
          "Sertifikat resmi belum berhasil diterbitkan. Coba muat ulang halaman atau hubungi dukungan."
        );
        return;
      }

      openPrintWindow(activeCert);
    } catch {
      setActionFeedback("Terjadi kendala saat menyiapkan cetak PDF sertifikat. Silakan coba lagi.");
    } finally {
      setLocalIssuing(false);
    }
  };

  const handleCopyVerifyLink = async () => {
    if (!certificate) return;
    const origin =
      typeof window !== "undefined" ? window.location.origin : `https://${SITE_DOMAIN}`;
    const targetUrl = `${origin}/verify/${certificate.code}`;
    try {
      await navigator.clipboard.writeText(targetUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2200);
    } catch {
      setActionFeedback(`Salin link verifikasi secara manual: ${targetUrl}`);
    }
  };

  return (
    <div className="w-full max-w-full space-y-4">
      {/* OUTER CLAY-BRUTALIST MAT FRAME */}
      <div className="relative w-full rounded-[24px] border-[2.5px] border-[#1C2430] bg-[#EBE6DC] p-2.5 shadow-[6px_6px_0px_#1C2430] sm:p-4 sm:shadow-[8px_8px_0px_#1C2430]">
        {/* INNER PARCHMENT CERTIFICATE SHEET */}
        <div
          className="relative flex w-full flex-col justify-between overflow-hidden rounded-[16px] border-2 border-[#1C2430] bg-[#FAF8F5] p-5 text-[#1C2430] sm:p-8 md:aspect-[1.414/1] md:p-10"
          style={{ fontFamily: "var(--f-body, system-ui, sans-serif)" }}
        >
          {/* CORNER GEOMETRIC REGISTRATION MARKS */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 border-l-[2.5px] border-t-[2.5px] border-[#1C2430]"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-2.5 top-2.5 h-4 w-4 border-r-[2.5px] border-t-[2.5px] border-[#1C2430]"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-2.5 left-2.5 h-4 w-4 border-b-[2.5px] border-l-[2.5px] border-[#1C2430]"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-2.5 right-2.5 h-4 w-4 border-b-[2.5px] border-r-[2.5px] border-[#1C2430]"
          />

          {/* LOW-OPACITY FLOWING GUILLOCHE / WAVE WATERMARK */}
          <svg
            aria-hidden="true"
            viewBox="0 0 1000 700"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 h-full w-full select-none opacity-[0.07]"
          >
            <path
              d="M-50 150 C 180 40, 410 280, 690 140 S 940 80, 1050 190"
              fill="none"
              stroke="#1C2430"
              strokeWidth="2.2"
            />
            <path
              d="M-50 240 C 210 130, 430 370, 710 220 S 940 160, 1050 270"
              fill="none"
              stroke="#1668E8"
              strokeWidth="2.2"
            />
            <path
              d="M-50 350 C 200 250, 440 450, 720 315 S 950 265, 1050 365"
              fill="none"
              stroke="#1C2430"
              strokeWidth="2"
            />
            <path
              d="M-50 470 C 230 370, 460 560, 750 430 S 960 390, 1050 490"
              fill="none"
              stroke="#1668E8"
              strokeWidth="1.8"
            />
            <circle
              cx="500"
              cy="350"
              r="210"
              fill="none"
              stroke="#1C2430"
              strokeWidth="1.5"
              strokeDasharray="6 8"
            />
            <circle
              cx="500"
              cy="350"
              r="255"
              fill="none"
              stroke="#1668E8"
              strokeWidth="1.2"
              strokeDasharray="3 10"
            />
          </svg>

          {/* TOP HEADER ROW */}
          <div className="relative z-10 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border-2 border-[#1C2430] bg-[#FAF8F5] p-1.5 shadow-[2.5px_2.5px_0px_#1C2430]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/dentsweb-logo.svg"
                  alt="Logo DentsWeb Motion"
                  width={40}
                  height={40}
                  className="h-9 w-9 object-contain"
                />
              </div>
              <div className="min-w-0">
                <div
                  className="text-base font-extrabold tracking-tight text-[#1C2430] sm:text-lg"
                  style={{ fontFamily: "var(--f-display, system-ui, sans-serif)" }}
                >
                  DentsWeb Motion
                </div>
                <div
                  className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#5E6E88]"
                  style={{ fontFamily: "var(--f-mono, monospace)" }}
                >
                  ACADEMY &amp; STUDIO
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span
                className="inline-flex items-center gap-1.5 rounded-full border-[1.5px] border-[#1C2430] bg-[#C3F53C] px-3 py-1 text-[10px] font-extrabold uppercase tracking-[0.08em] text-[#1C2430] shadow-[2px_2px_0px_#1C2430]"
                style={{ fontFamily: "var(--f-mono, monospace)" }}
              >
                <Award className="h-3.5 w-3.5 shrink-0" />
                OFFICIAL COMPLETION
              </span>
              <span
                className="inline-flex items-center gap-1.5 rounded-full border-[1.5px] border-[#1C2430] bg-[#EBE6DC] px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.06em] text-[#1C2430]"
                style={{ fontFamily: "var(--f-mono, monospace)" }}
              >
                <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#0E9F6E]" />
                VERIFIED DIGITAL CREDENTIAL
              </span>
            </div>
          </div>

          {/* CENTERPIECE OFFICIAL TYPOGRAPHY */}
          <div className="relative z-10 mx-auto my-6 max-w-2xl text-center sm:my-8 md:my-auto">
            <h2
              className="text-xl font-extrabold uppercase tracking-[0.11em] text-[#1C2430] sm:text-2xl md:text-3xl"
              style={{ fontFamily: "var(--f-display, system-ui, sans-serif)" }}
            >
              CERTIFICATE OF COMPLETION
            </h2>

            <p className="mt-2.5 text-xs font-medium text-[#5E6E88] sm:text-sm">
              Dengan bangga menyatakan bahwa
            </p>

            <div className="relative my-2.5 inline-block max-w-full px-3 pb-1.5 sm:my-3">
              <span
                className="relative z-10 block break-words text-2xl font-extrabold leading-tight tracking-tight text-[#1C2430] sm:text-4xl md:text-[2.6rem]"
                style={{ fontFamily: "var(--f-display, system-ui, sans-serif)" }}
              >
                {displayName}
              </span>
              <span
                aria-hidden="true"
                className="absolute inset-x-0 bottom-1 h-2.5 rounded-md bg-[#C3F53C] sm:h-3"
              />
            </div>

            <p className="mx-auto mt-1 max-w-xl text-xs leading-relaxed text-[#33425C] sm:text-sm">
              telah menyelesaikan seluruh materi praktik (100%) dan dinyatakan lulus secara resmi
              dalam program
            </p>

            <p
              className="mt-2 text-base font-extrabold leading-snug tracking-tight text-[#1668E8] sm:text-lg md:text-xl"
              style={{ fontFamily: "var(--f-display, system-ui, sans-serif)" }}
            >
              {displayCourseTitle}
            </p>

            <p
              className="mt-2 text-[10.5px] font-medium tracking-wide text-[#5E6E88] sm:text-xs"
              style={{ fontFamily: "var(--f-mono, monospace)" }}
            >
              Kurikulum Terstruktur · Prompt Engineering · 88 Gaya Visual · Remotion Workflow
            </p>
          </div>

          {/* BOTTOM 3-COLUMN OFFICIAL FOOTER + MICRO-BAR */}
          <div className="relative z-10 space-y-3">
            <div className="grid grid-cols-1 items-end gap-5 border-t-[1.5px] border-dashed border-[#1C2430]/25 pt-4 md:grid-cols-3">
              {/* LEFT: CREDENTIAL METADATA */}
              <div className="grid grid-cols-2 gap-2.5 text-left md:grid-cols-1 md:gap-1.5">
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-[#5E6E88]">
                    Tanggal Terbit
                  </div>
                  <div className="text-xs font-bold text-[#1C2430] sm:text-[13px]">
                    {displayIssuedAt}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-[#5E6E88]">
                    ID Sertifikat
                  </div>
                  <div
                    className="break-all text-xs font-bold text-[#1C2430]"
                    style={{ fontFamily: "var(--f-mono, monospace)" }}
                  >
                    {displayCode}
                  </div>
                </div>
                <div className="col-span-2 md:col-span-1">
                  <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-[#5E6E88]">
                    ID Member
                  </div>
                  <div
                    className="text-xs font-semibold text-[#33425C]"
                    style={{ fontFamily: "var(--f-mono, monospace)" }}
                  >
                    {displayMemberId}
                  </div>
                </div>
              </div>

              {/* CENTER: FOUNDER CALLIGRAPHIC SIGNATURE */}
              <div className="flex flex-col items-center text-center">
                <svg
                  width="156"
                  height="44"
                  viewBox="0 0 220 60"
                  fill="none"
                  aria-label="Tanda tangan M. Aksa Arsyad"
                  className="mb-0.5"
                >
                  <path
                    d="M16 44 C26 16, 44 10, 50 38 C54 20, 68 14, 74 37 C82 26, 98 18, 108 35 C118 46, 134 22, 152 28 C164 32, 178 18, 204 22"
                    stroke="#1C2430"
                    strokeWidth="2.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M28 49 C78 42, 136 40, 192 43"
                    stroke="#1668E8"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                  />
                </svg>
                <div
                  className="min-w-[170px] border-t-[1.5px] border-[#1C2430] pt-1 text-sm font-extrabold text-[#1C2430]"
                  style={{ fontFamily: "var(--f-display, system-ui, sans-serif)" }}
                >
                  M. Aksa Arsyad
                </div>
                <div className="text-[11px] font-medium text-[#5E6E88]">
                  Founder &amp; Director · DentsWeb Motion
                </div>
              </div>

              {/* RIGHT: VERIFICATION QR CODE */}
              <div className="flex items-center justify-center gap-3 md:justify-end">
                <div className="text-right">
                  <div className="text-[11px] font-extrabold text-[#1C2430]">Scan Verifikasi</div>
                  <div className="text-[10px] text-[#5E6E88]">Validasi Online</div>
                </div>
                <div className="shrink-0 rounded-xl border-2 border-[#1C2430] bg-white p-1.5 shadow-[2.5px_2.5px_0px_#1C2430]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={qrCodeSrc}
                    alt={`QR Verifikasi Sertifikat ${displayCode}`}
                    width={64}
                    height={64}
                    className="block h-16 w-16"
                  />
                </div>
              </div>
            </div>

            {/* BOTTOM MICRO-BAR */}
            <div
              className="flex flex-wrap items-center justify-between gap-2 border-t border-[#1C2430]/15 pt-2.5 text-[10px] text-[#5E6E88] sm:text-[11px]"
              style={{ fontFamily: "var(--f-mono, monospace)" }}
            >
              <span className="break-all">
                Verifikasi keaslian resmi: {SITE_DOMAIN}/verify/{displayCode}
              </span>
              <span className="font-bold text-[#1C2430]">
                {certificate?.status === "revoked"
                  ? "STATUS: REVOKED"
                  : certificate
                    ? "STATUS: VALID"
                    : "MODE PRATINJAU"}
              </span>
            </div>
          </div>

          {/* STRICT 100% COMPLETION LOCK OVERLAY (WHEN !readOnly && !isEligible) */}
          {!readOnly && !isEligible && (
            <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#EBE6DC]/80 p-4 backdrop-blur-[3px]">
              <div className="w-full max-w-md rounded-2xl border-[2.5px] border-[#1C2430] bg-[#FAF8F5] p-5 text-center shadow-[5px_5px_0px_#1C2430]">
                <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl border-2 border-[#1C2430] bg-[#EBE6DC] shadow-[2px_2px_0px_#1C2430]">
                  <Lock className="h-5 w-5 text-[#1C2430]" />
                </div>
                <div className="mb-1.5 inline-flex items-center gap-1.5 rounded-full border border-[#1C2430] bg-[#EBE6DC] px-2.5 py-0.5 text-[11px] font-bold text-[#1C2430]">
                  <span>
                    Progres Kurikulum: {completedCount}/{totalLessons} Materi
                  </span>
                </div>
                <p className="mt-1 text-sm font-bold leading-relaxed text-[#1C2430]">
                  Sertifikat Terkunci — Selesaikan {remainingLessons} materi lagi ({completedCount}/
                  {totalLessons}) untuk menerbitkan &amp; mengunduh sertifikat resmi.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ACTION BAR (HIDDEN IN READ-ONLY PUBLIC VERIFICATION MODE) */}
      {!readOnly && (
        <div className="space-y-3">
          {actionFeedback && (
            <div className="rounded-xl border-2 border-[#D97706] bg-[#FEF3C7] px-4 py-2.5 text-xs font-bold text-[#92400E]">
              {actionFeedback}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={!isEligible || isBusy}
              aria-disabled={!isEligible || isBusy}
              onClick={handleIssueAndDownload}
              className={`inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-[14px] border-[2.5px] border-[#1C2430] px-5 py-2.5 text-sm font-extrabold transition-transform sm:flex-none ${
                isEligible && !isBusy
                  ? "cursor-pointer bg-[#C3F53C] text-[#1C2430] shadow-[4px_4px_0px_#1C2430] hover:-translate-y-0.5 active:translate-x-[2px] active:translate-y-[2px] active:shadow-none"
                  : "cursor-not-allowed bg-[#EBE6DC] text-[#5E6E88] opacity-70 shadow-none"
              }`}
            >
              {isBusy ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Menerbitkan Sertifikat...</span>
                </>
              ) : isEligible ? (
                <>
                  <Download className="h-4 w-4" />
                  <span>Terbitkan &amp; Unduh Sertifikat (PDF)</span>
                </>
              ) : (
                <>
                  <Lock className="h-4 w-4" />
                  <span>Sertifikat Terkunci ({completedCount}/{totalLessons})</span>
                </>
              )}
            </button>

            {isEligible && certificate && (
              <>
                <button
                  type="button"
                  onClick={handleCopyVerifyLink}
                  className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-[14px] border-2 border-[#1C2430] bg-[#FAF8F5] px-4 py-2.5 text-sm font-bold text-[#1C2430] shadow-[3px_3px_0px_#1C2430] transition-transform hover:-translate-y-0.5"
                >
                  {copiedLink ? (
                    <>
                      <Check className="h-4 w-4 text-[#0E9F6E]" />
                      <span>Link Tersalin</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" />
                      <span>Salin Link Verifikasi</span>
                    </>
                  )}
                </button>

                <Link
                  href={`/verify/${certificate.code}`}
                  className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-[14px] border-2 border-[#1C2430] bg-[#1668E8] px-4 py-2.5 text-sm font-bold text-white shadow-[3px_3px_0px_#1C2430] transition-transform hover:-translate-y-0.5"
                >
                  <span>Buka Halaman Verifikasi</span>
                  <ExternalLink className="h-4 w-4" />
                </Link>
              </>
            )}
          </div>

          {isEligible && !certificate && (
            <p className="flex items-center gap-1.5 text-xs font-semibold text-[#5E6E88]">
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#1668E8]" />
              <span>
                Anda telah menuntaskan 100% materi. Klik tombol di atas untuk menerbitkan ID
                sertifikat resmi &amp; menyimpan file PDF A4 Landscape.
              </span>
            </p>
          )}

          {isEligible && certificate && (
            <p className="flex items-center gap-1.5 text-xs font-semibold text-[#0E9F6E]">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
              <span>
                Sertifikat resmi aktif dengan kode{" "}
                <span className="font-mono font-bold text-[#1C2430]">{certificate.code}</span> dan
                dapat diverifikasi publik kapan saja.
              </span>
            </p>
          )}
        </div>
      )}
    </div>
  );
}
