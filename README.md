# DENTSWEB MOTION — Landing Page & CMS

Platform landing page konversi tinggi untuk produk video generator bertenaga AI dengan beat-sync audio & motion graphics, dilengkapi CMS Admin Dashboard mandiri.

Dibuat menggunakan arsitektur **6-Agent DentsWeb**:
- **DentsWeb-Orchestrator**: Perancangan blueprint, struktur sistem, dan pembagian tugas.
- **DentsWeb-Frontend**: Desain UI modern berkelas dunia berbasis Tailwind CSS v4, shadcn/ui, dan Radix UI.
- **DentsWeb-Backend**: Arsitektur server-side, Server Actions type-safe, dan persistensi database CMS.
- **DentsWeb-Motion**: Animasi 60fps micro-interaction Framer Motion & scroll-driven visual GSAP ScrollTrigger.
- **DentsWeb-Performance**: Core Web Vitals optimization, OpenSEO metadata, Google Rich Snippets (JSON-LD).
- **DentsWeb-QA**: Audit strict TypeScript, ESLint zero-warning, dan verifikasi pipeline produksi.

---

## 🚀 Fitur Utama

1. **Landing Page Kloning Presisi (100% Zero-Dummy)**:
   - **Hero Section**: Value proposition tegas, 3 kartu pilar pembelajaran, CTA instan.
   - **Showcase Video Interaktif**: 22 video nyata (16 Shorts 9:16 + 6 Explainer 16:9) dengan thumbnail HD dan modal iframe player YouTube asli bebas iklan.
   - **Katalog 87 Gaya Visual**: 7 Resep Utama + 80 Gaya Galeri dengan generator prompt dinamis & tombol *Acak gaya ↻*.
   - **Simulator Chat 6 Langkah**: Visualisasi interaktif alur kerja pembuatan video motion langsung lewat chat AI.
   - **Target Audience Interaktif**: Tab komparasi *Masalah Lapangan (Pains)* vs *Solusi DentsWeb Motion (Fixes)* untuk 4 segmen pengguna.
   - **Kurikulum 8 Modul & 25 Lessons**: Silabus lengkap dengan durasi menit-detik asli.
   - **Pricing Box Promo**: Rincian pesanan, diskon 75% (Rp 599.000 → Rp 149.000), dan opsi pembayaran QRIS/VA.
   - **FAQ Accordion**: 7 tanya-jawab interaktif.

2. **CMS Admin Dashboard (`/admin`)**:
   - Kelola teks Hero, Tagline, dan CTA tanpa sentuh kode.
   - Tambah/edit/hapus Video Showcase beserta formatnya.
   - Tambah/edit Gaya visual dan prompt generator.
   - Update harga normal, harga promo diskon, dan link checkout.
   - Kelola pertanyaan dan jawaban FAQ.
   - Penyimpanan data lokal otomatis di `data/cms.json`.

3. **SEO Teknis & Performa Maksimal**:
   - Google Rich Snippets: Schema `Course`, `FAQPage`, dan `Organization`.
   - Dynamic Sitemap: `/sitemap.xml`.
   - SEO Crawler Rules: `/robots.txt`.
   - Resource Hints: Preconnect ke CDN thumbnail & player.

---

## 🛠️ Perintah Eksekusi

```bash
# Jalankan development server
pnpm dev

# Build untuk produksi
pnpm build

# Jalankan server produksi
pnpm start

# Cek tipe TypeScript (Strict)
pnpm typecheck

# Cek kualitas kode (ESLint)
pnpm lint
```

## 🌐 Akses Aplikasi Lokal
- **Landing Page**: [http://localhost:3000](http://localhost:3000)
- **CMS Admin Dashboard**: [http://localhost:3000/admin](http://localhost:3000/admin)
