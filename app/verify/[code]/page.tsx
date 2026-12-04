import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  Fingerprint,
  GraduationCap,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { getCertificateByCode } from "@/lib/storage";
import {
  OfficialCertificateCard,
  type OfficialCertificateData,
} from "@/components/certificate/OfficialCertificateCard";

export const dynamic = "force-dynamic";

interface VerifyPageProps {
  params: Promise<{ code: string }>;
}

function formatIndonesianDate(isoString?: string): string {
  if (!isoString) return "-";
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) return isoString;
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(parsed);
}

export async function generateMetadata({ params }: VerifyPageProps): Promise<Metadata> {
  const { code } = await params;
  const cleanCode = decodeURIComponent(code || "").trim();
  const cert = cleanCode ? await getCertificateByCode(cleanCode) : null;

  if (cert && cert.status === "valid") {
    return {
      title: `Verifikasi Sertifikat ${cert.code} — ${cert.recipientName}`,
      description: `Sertifikat kelulusan resmi DentsWeb Motion atas nama ${cert.recipientName} (${cert.code}) berstatus VALID dan terverifikasi.`,
    };
  }

  return {
    title: "Verifikasi Sertifikat Digital",
    description: "Periksa keaslian sertifikat kelulusan resmi program DentsWeb Motion.",
  };
}

export default async function VerifyCertificatePage({ params }: VerifyPageProps) {
  const { code } = await params;
  const cleanCode = decodeURIComponent(code || "").trim();
  const record = cleanCode ? await getCertificateByCode(cleanCode) : null;

  const isValidCertificate = Boolean(record && record.status === "valid");

  const certificateData: OfficialCertificateData | null = record
    ? {
        code: record.code,
        recipientName: record.recipientName,
        courseTitle: record.courseTitle,
        totalLessons: record.totalLessons,
        completedLessons: record.completedLessons,
        issuedAt: record.issuedAt,
        memberId: record.memberId,
        status: record.status,
      }
    : null;

  return (
    <div
      className="min-h-[100dvh] w-full overflow-x-hidden bg-[#FAF8F5] text-[#1C2430]"
      style={{ fontFamily: "var(--f-body, system-ui, sans-serif)" }}
    >
      {/* TOP BAR */}
      <header className="w-full border-b-2 border-[#1C2430] bg-[#EBE6DC]">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <Link href="/" className="inline-flex items-center gap-2.5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-[#1C2430] bg-[#FAF8F5] p-1 shadow-[2px_2px_0px_#1C2430]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/dentsweb-logo.svg"
                alt="Logo DentsWeb Motion"
                width={32}
                height={32}
                className="h-8 w-8 object-contain"
              />
            </span>
            <span
              className="text-base font-extrabold tracking-tight text-[#1C2430] sm:text-lg"
              style={{ fontFamily: "var(--f-display, system-ui, sans-serif)" }}
            >
              DentsWeb Motion
            </span>
          </Link>

          <Link
            href="/"
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border-2 border-[#1C2430] bg-[#FAF8F5] px-3.5 py-1.5 text-xs font-extrabold text-[#1C2430] shadow-[2.5px_2.5px_0px_#1C2430] transition-transform hover:-translate-y-0.5 sm:text-sm"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Beranda</span>
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
        {isValidCertificate && certificateData ? (
          <div className="space-y-8">
            {/* STATUS BANNER */}
            <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border-[2.5px] border-[#1C2430] bg-[#DCFCE7] p-5 shadow-[5px_5px_0px_#1C2430] sm:flex-row sm:items-center sm:p-6">
              <div className="flex items-start gap-3.5">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 border-[#1C2430] bg-[#C3F53C] shadow-[2px_2px_0px_#1C2430]">
                  <ShieldCheck className="h-6 w-6 text-[#1C2430]" />
                </div>
                <div>
                  <div className="inline-flex items-center gap-1.5 rounded-full border-[1.5px] border-[#1C2430] bg-white px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-[#166534]">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Sertifikat Resmi Terverifikasi
                  </div>
                  <h1
                    className="mt-1.5 text-xl font-extrabold tracking-tight text-[#1C2430] sm:text-2xl"
                    style={{ fontFamily: "var(--f-display, system-ui, sans-serif)" }}
                  >
                    Kredensial Kelulusan Valid &amp; Tercatat Resmi
                  </h1>
                  <p className="mt-1 text-xs font-medium text-[#166534] sm:text-sm">
                    Sertifikat ini diterbitkan secara resmi oleh DentsWeb Motion setelah peserta
                    menyelesaikan 100% kurikulum praktik.
                  </p>
                </div>
              </div>

              <span
                className="shrink-0 rounded-xl border-2 border-[#1C2430] bg-[#1C2430] px-4 py-2 text-xs font-extrabold uppercase tracking-widest text-[#C3F53C]"
                style={{ fontFamily: "var(--f-mono, monospace)" }}
              >
                STATUS: VALID
              </span>
            </div>

            {/* OFFICIAL CERTIFICATE RENDER (READ-ONLY) */}
            <OfficialCertificateCard
              recipientName={certificateData.recipientName}
              memberId={certificateData.memberId}
              completedCount={certificateData.completedLessons}
              totalLessons={certificateData.totalLessons}
              certificate={certificateData}
              readOnly
            />

            {/* STRUCTURED VERIFICATION DETAILS */}
            <section className="rounded-2xl border-[2.5px] border-[#1C2430] bg-[#EBE6DC] p-5 shadow-[5px_5px_0px_#1C2430] sm:p-6">
              <h2
                className="mb-4 text-lg font-extrabold tracking-tight text-[#1C2430]"
                style={{ fontFamily: "var(--f-display, system-ui, sans-serif)" }}
              >
                Detail Verifikasi Kredensial
              </h2>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                <div className="rounded-xl border-2 border-[#1C2430] bg-[#FAF8F5] p-4">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#5E6E88]">
                    <UserCheck className="h-3.5 w-3.5 text-[#1668E8]" />
                    <span>Nama Penerima</span>
                  </div>
                  <div className="mt-1.5 text-sm font-extrabold text-[#1C2430]">
                    {certificateData.recipientName}
                  </div>
                </div>

                <div className="rounded-xl border-2 border-[#1C2430] bg-[#FAF8F5] p-4 sm:col-span-2 lg:col-span-2">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#5E6E88]">
                    <GraduationCap className="h-3.5 w-3.5 text-[#1668E8]" />
                    <span>Program</span>
                  </div>
                  <div className="mt-1.5 text-sm font-extrabold text-[#1C2430]">
                    {certificateData.courseTitle}
                  </div>
                </div>

                <div className="rounded-xl border-2 border-[#1C2430] bg-[#FAF8F5] p-4">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#5E6E88]">
                    <CalendarDays className="h-3.5 w-3.5 text-[#1668E8]" />
                    <span>Tanggal Terbit</span>
                  </div>
                  <div className="mt-1.5 text-sm font-extrabold text-[#1C2430]">
                    {formatIndonesianDate(certificateData.issuedAt)}
                  </div>
                </div>

                <div className="rounded-xl border-2 border-[#1C2430] bg-[#FAF8F5] p-4">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#5E6E88]">
                    <Fingerprint className="h-3.5 w-3.5 text-[#1668E8]" />
                    <span>ID Sertifikat</span>
                  </div>
                  <div
                    className="mt-1.5 break-all text-sm font-extrabold text-[#1C2430]"
                    style={{ fontFamily: "var(--f-mono, monospace)" }}
                  >
                    {certificateData.code}
                  </div>
                </div>

                <div className="rounded-xl border-2 border-[#1C2430] bg-[#FAF8F5] p-4">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#5E6E88]">
                    <ShieldCheck className="h-3.5 w-3.5 text-[#0E9F6E]" />
                    <span>Status &amp; Progres</span>
                  </div>
                  <div className="mt-1.5 flex items-center gap-2">
                    <span className="inline-flex items-center rounded-md border border-[#1C2430] bg-[#C3F53C] px-2 py-0.5 text-xs font-extrabold text-[#1C2430]">
                      VALID
                    </span>
                    <span className="text-xs font-bold text-[#33425C]">
                      {certificateData.completedLessons}/{certificateData.totalLessons} Materi (100%)
                    </span>
                  </div>
                </div>
              </div>
            </section>
          </div>
        ) : (
          /* NOT FOUND OR REVOKED STATE */
          <div className="mx-auto max-w-xl py-8 sm:py-14">
            <div className="rounded-[26px] border-[2.5px] border-[#1C2430] bg-[#EBE6DC] p-6 text-center shadow-[6px_6px_0px_#1C2430] sm:p-9">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-[#1C2430] bg-[#FEE2E2] shadow-[3px_3px_0px_#1C2430]">
                <ShieldAlert className="h-7 w-7 text-[#991B1B]" />
              </div>

              <span
                className="inline-block rounded-full border border-[#1C2430] bg-[#FEE2E2] px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-[#991B1B]"
                style={{ fontFamily: "var(--f-mono, monospace)" }}
              >
                {record?.status === "revoked" ? "STATUS: DICABUT" : "VERIFIKASI GAGAL"}
              </span>

              <h1
                className="mt-3 text-2xl font-extrabold tracking-tight text-[#1C2430] sm:text-3xl"
                style={{ fontFamily: "var(--f-display, system-ui, sans-serif)" }}
              >
                Sertifikat Tidak Ditemukan atau Tidak Valid
              </h1>

              <p className="mt-3 text-sm leading-relaxed text-[#33425C]">
                {record?.status === "revoked"
                  ? `Sertifikat dengan kode ${cleanCode} telah dicabut status keabsahannya oleh administrator DentsWeb Motion.`
                  : `Kode sertifikat "${cleanCode || "-"}" tidak terdaftar di basis data resmi DentsWeb Motion. Pastikan tautan atau kode verifikasi sudah benar.`}
              </p>

              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <Link
                  href="/"
                  className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl border-2 border-[#1C2430] bg-[#1668E8] px-5 py-2.5 text-sm font-extrabold text-white shadow-[3px_3px_0px_#1C2430] transition-transform hover:-translate-y-0.5"
                >
                  <ArrowLeft className="h-4 w-4" />
                  <span>Kembali ke Beranda</span>
                </Link>
                <Link
                  href="/login"
                  className="inline-flex min-h-[46px] items-center justify-center rounded-xl border-2 border-[#1C2430] bg-[#FAF8F5] px-5 py-2.5 text-sm font-extrabold text-[#1C2430] shadow-[3px_3px_0px_#1C2430] transition-transform hover:-translate-y-0.5"
                >
                  Masuk Member Studio
                </Link>
              </div>
            </div>
          </div>
        )}
      </main>

      <footer className="mt-8 border-t border-[#1C2430]/15 py-6">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-center gap-4 px-4 text-xs font-semibold text-[#5E6E88]">
          <span>© 2026 DentsWeb Motion</span>
          <span aria-hidden="true">·</span>
          <Link href="/terms" className="hover:text-[#1C2430] hover:underline">
            Syarat &amp; Ketentuan
          </Link>
          <Link href="/privacy" className="hover:text-[#1C2430] hover:underline">
            Privasi
          </Link>
          <Link href="/refund" className="hover:text-[#1C2430] hover:underline">
            Refund
          </Link>
        </div>
      </footer>
    </div>
  );
}
