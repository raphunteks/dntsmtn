import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, FileText, Lock, RotateCcw, ShieldCheck } from "lucide-react";

export const metadata: Metadata = {
  title: "Syarat & Ketentuan",
  description:
    "Syarat dan ketentuan penggunaan lisensi akses pribadi, perangkat HWID, dan hak kekayaan intelektual DentsWeb Motion.",
};

const SECTIONS = [
  {
    number: "01",
    title: "Lisensi Akses Pribadi & Batas Perangkat (HWID)",
    body: [
      "Setiap akun Member DentsWeb Motion diberikan lisensi akses pribadi (single-user lifetime access) untuk mengakses materi kelas, prompt vault, 88 gaya visual, dan pembaruan kurikulum.",
      "Satu lisensi akun dapat ditautkan pada maksimal 2 (dua) perangkat pribadi aktif (HWID) milik pemegang akun yang sama, misalnya satu laptop dan satu komputer meja. Pengguna dapat mengelola atau mereset slot perangkat melalui halaman profil member.",
    ],
  },
  {
    number: "02",
    title: "Larangan Berbagi Akun & Pembajakan Konten",
    body: [
      "Pengguna dilarang keras memperjualbelikan akun, menyewakan akses, patungan akun (account sharing), atau menyebarluaskan ulang video pembelajaran, file skill, preset, dan materi berhak cipta DentsWeb Motion tanpa izin tertulis.",
      "Sistem keamanan kami memantau anomali sesi login dan aktivitas perangkat. Pelanggaran atas ketentuan ini dapat mengakibatkan penangguhan atau pencabutan lisensi akun secara permanen tanpa pengembalian dana.",
    ],
  },
  {
    number: "03",
    title: "Hak Kekayaan Intelektual",
    body: [
      "Seluruh video lesson, struktur kurikulum, koleksi 56 prompt vault, galeri 88 gaya visual, template Remotion, serta identitas merek DentsWeb Motion merupakan hak kekayaan intelektual resmi DentsWeb Motion.",
      "Video MP4 dan karya kreatif yang Anda hasilkan menggunakan alur kerja serta prompt yang dipelajari sepenuhnya menjadi milik Anda dan bebas digunakan untuk proyek pribadi maupun komersial klien.",
    ],
  },
  {
    number: "04",
    title: "Dukungan Teknis & Pembaruan Layanan",
    body: [
      "DentsWeb Motion menyediakan pembaruan materi kurikulum serta bantuan teknis terkait akses akun, verifikasi pembayaran SumoPod, dan penggunaan Studio LMS.",
      "Kami berhak memperbarui struktur materi, fitur platform, maupun syarat ketentuan ini sewaktu-waktu demi menjaga kualitas layanan dan keamanan seluruh member.",
    ],
  },
];

export default function TermsPage() {
  return (
    <div
      className="min-h-[100dvh] w-full overflow-x-hidden bg-[#FAF8F5] text-[#1C2430]"
      style={{ fontFamily: "var(--f-body, system-ui, sans-serif)" }}
    >
      <header className="w-full border-b-2 border-[#1C2430] bg-[#EBE6DC]">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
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
            <span>Kembali</span>
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
        {/* LEGAL NAVIGATION PILLS */}
        <nav aria-label="Navigasi Dokumen Legal" className="mb-6 flex flex-wrap gap-2">
          <Link
            href="/terms"
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border-2 border-[#1C2430] bg-[#C3F53C] px-3.5 py-1.5 text-xs font-extrabold text-[#1C2430] shadow-[2.5px_2.5px_0px_#1C2430]"
          >
            <FileText className="h-3.5 w-3.5" />
            <span>Syarat &amp; Ketentuan</span>
          </Link>
          <Link
            href="/privacy"
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border-2 border-[#1C2430] bg-[#EBE6DC] px-3.5 py-1.5 text-xs font-extrabold text-[#1C2430] hover:bg-[#FAF8F5]"
          >
            <Lock className="h-3.5 w-3.5" />
            <span>Kebijakan Privasi</span>
          </Link>
          <Link
            href="/refund"
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border-2 border-[#1C2430] bg-[#EBE6DC] px-3.5 py-1.5 text-xs font-extrabold text-[#1C2430] hover:bg-[#FAF8F5]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Kebijakan Refund</span>
          </Link>
        </nav>

        <article className="rounded-[26px] border-[2.5px] border-[#1C2430] bg-[#EBE6DC] p-5 shadow-[6px_6px_0px_#1C2430] sm:p-8">
          <div className="mb-6 border-b-2 border-dashed border-[#1C2430]/20 pb-5">
            <span
              className="inline-flex items-center gap-1.5 rounded-full border-[1.5px] border-[#1C2430] bg-[#FAF8F5] px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-[#1C2430]"
              style={{ fontFamily: "var(--f-mono, monospace)" }}
            >
              <ShieldCheck className="h-3.5 w-3.5 text-[#1668E8]" />
              Dokumen Legal Resmi
            </span>
            <h1
              className="mt-3 text-2xl font-extrabold tracking-tight text-[#1C2430] sm:text-4xl"
              style={{ fontFamily: "var(--f-display, system-ui, sans-serif)" }}
            >
              Syarat &amp; Ketentuan Layanan
            </h1>
            <p className="mt-2 text-sm text-[#555F6D]">
              Terakhir diperbarui: April 2026 · Berlaku untuk seluruh pengguna dan member DentsWeb
              Motion.
            </p>
          </div>

          <div className="space-y-4">
            {SECTIONS.map((sec) => (
              <section
                key={sec.number}
                className="rounded-2xl border-2 border-[#1C2430] bg-[#FAF8F5] p-5"
              >
                <div className="mb-2.5 flex items-center gap-2.5">
                  <span
                    className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border-[1.5px] border-[#1C2430] bg-[#C3F53C] text-xs font-extrabold text-[#1C2430]"
                    style={{ fontFamily: "var(--f-mono, monospace)" }}
                  >
                    {sec.number}
                  </span>
                  <h2
                    className="text-base font-extrabold tracking-tight text-[#1C2430] sm:text-lg"
                    style={{ fontFamily: "var(--f-display, system-ui, sans-serif)" }}
                  >
                    {sec.title}
                  </h2>
                </div>
                <div className="space-y-2.5 text-sm leading-relaxed text-[#33425C]">
                  {sec.body.map((paragraph, idx) => (
                    <p key={idx}>{paragraph}</p>
                  ))}
                </div>
              </section>
            ))}
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-[#1C2430] bg-[#1C2430] p-4 text-xs text-white sm:px-5">
            <span>Ada pertanyaan mengenai lisensi atau syarat penggunaan?</span>
            <Link
              href="/login"
              className="inline-flex items-center rounded-lg bg-[#C3F53C] px-3.5 py-2 text-xs font-extrabold text-[#1C2430]"
            >
              Masuk Portal Member
            </Link>
          </div>
        </article>
      </main>
    </div>
  );
}
