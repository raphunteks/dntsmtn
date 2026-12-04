import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, FileText, Lock, RotateCcw, ShieldAlert } from "lucide-react";

export const metadata: Metadata = {
  title: "Kebijakan Pengembalian Dana (Refund)",
  description:
    "Ketentuan pengembalian dana produk digital DentsWeb Motion serta prosedur klaim untuk pembayaran ganda atau kendala teknis SumoPod.",
};

const SECTIONS = [
  {
    number: "01",
    title: "Sifat Produk Digital & Akses Instan",
    body: [
      "DentsWeb Motion All-Access merupakan produk edukasi digital yang membuka akses instan dan penuh segera setelah pembayaran QRIS terverifikasi — mencakup 25 video lesson terstruktur, 56 Prompt Vault, 88 Gaya Visual Galeri, serta file skill Remotion Workflow.",
      "Karena seluruh aset digital dapat langsung diakses dan digunakan sejak aktivasi akun, transaksi yang telah berhasil dan aksesnya telah dibuka pada prinsipnya bersifat final (non-refundable).",
    ],
  },
  {
    number: "02",
    title: "Pengecualian Pengembalian Dana yang Disetujui",
    body: [
      "Pengembalian dana (refund) penuh atau penyesuaian saldo tetap kami proses untuk kondisi objektif berikut:",
      "1) Pembayaran ganda (double charge) untuk alamat email dan paket yang sama; 2) Kendala teknis pada gerbang pembayaran SumoPod QRIS di mana dana telah terpotong namun akses akun gagal diaktifkan dan tidak dapat diselesaikan oleh tim teknis kami.",
    ],
  },
  {
    number: "03",
    title: "Batas Waktu & Verifikasi 7 Hari Kerja",
    body: [
      "Laporan kendala pembayaran ganda atau error transaksi SumoPod wajib diajukan maksimal 7 (tujuh) hari kerja sejak tanggal transaksi dengan menyertakan Order ID, alamat email pemesan, serta bukti mutasi/struk QRIS yang sah.",
      "Setelah verifikasi kecocokan log transaksi SumoPod selesai dilakukan, proses pengembalian dana akan diselesaikan dalam waktu maksimal 7 (tujuh) hari kerja ke rekening bank atau e-wallet asal pengirim.",
    ],
  },
  {
    number: "04",
    title: "Bantuan Aktivasi Sebelum Refund",
    body: [
      "Jika Anda sudah membayar QRIS namun halaman pembuatan kata sandi belum muncul otomatis, gunakan fitur Cek Status Pembayaran pada halaman pendaftaran atau hubungi tim dukungan kami agar lisensi akun Anda segera diaktifkan secara manual.",
    ],
  },
];

export default function RefundPage() {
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
        <nav aria-label="Navigasi Dokumen Legal" className="mb-6 flex flex-wrap gap-2">
          <Link
            href="/terms"
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border-2 border-[#1C2430] bg-[#EBE6DC] px-3.5 py-1.5 text-xs font-extrabold text-[#1C2430] hover:bg-[#FAF8F5]"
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
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border-2 border-[#1C2430] bg-[#C3F53C] px-3.5 py-1.5 text-xs font-extrabold text-[#1C2430] shadow-[2.5px_2.5px_0px_#1C2430]"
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
              <ShieldAlert className="h-3.5 w-3.5 text-[#1668E8]" />
              Kebijakan Transaksi Digital
            </span>
            <h1
              className="mt-3 text-2xl font-extrabold tracking-tight text-[#1C2430] sm:text-4xl"
              style={{ fontFamily: "var(--f-display, system-ui, sans-serif)" }}
            >
              Kebijakan Pengembalian Dana
            </h1>
            <p className="mt-2 text-sm text-[#555F6D]">
              Terakhir diperbarui: April 2026 · Berlaku untuk seluruh pembelian paket akses DentsWeb
              Motion via SumoPod QRIS.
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
            <span>Mengalami kendala pembayaran QRIS atau butuh cek status pesanan?</span>
            <Link
              href="/register"
              className="inline-flex items-center rounded-lg bg-[#C3F53C] px-3.5 py-2 text-xs font-extrabold text-[#1C2430]"
            >
              Ke Halaman Pendaftaran
            </Link>
          </div>
        </article>
      </main>
    </div>
  );
}
