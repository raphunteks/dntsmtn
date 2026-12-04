/* =========================================================
   DentsWeb Motion — semua isi kelas ada di file ini.
   Ganti teks, harga, link video, dsb. di sini saja.
   ========================================================= */

window.OLM_CONFIG = {
  brand: "DentsWeb Motion",
  course: "DentsWeb Motion Class",
  instagram: "onelinemotion",            // tanpa @
  whatsapp: "6281234567890",             // nomor WA admin (format 62…)
  price: "Rp 149rb",
  priceFull: "Rp 149.000",
  priceStrike: "Rp 599.000",
  // Link produk di lynk.id (mis. "https://lynk.id/onelinemotion/kelas"). Kalau diisi, tombol beli langsung
  // ke lynk.id dan akses diaktifkan manual di admin.html. Kosongkan lagi untuk kembali ke checkout Mayar.
  lynkUrl: "https://lynk.id/onelinemotion/gx79gn1xj84g/checkout",
  payMode: "lynk",                       // "lynk" = sementara lewat lynk.id (form data & biaya payment disembunyikan); "mayar" = checkout Mayar
  checkoutUrl: "#daftar",                // ganti ke link checkout (Mayar, Lynk, Scalev, dll.)
  skillVersion: "2.2.0",
  skillDate: "17 November 2026",
  skillZip: "downloads/dentsweb-motion-v2.2.0.zip",
  skillSize: "788 KB",
  priceValue: 149000,
  // Biaya payment ditanggung pembeli = biaya platform Mayar (Starter, invoice 1,5%) + biaya channel.
  // pct = persen, flat = rupiah tetap. HARUS sama dengan CONFIG.fees di api/_lib.js.
  fees: { QRIS: { pct: 2.2 }, "VA BCA": { pct: 1.5, flat: 4000 }, "VA BNI": { pct: 1.5, flat: 4000 }, "VA BRI": { pct: 1.5, flat: 4000 }, "VA Mandiri": { pct: 1.5, flat: 4000 } },
};

/* ---------- KURIKULUM ----------
   yt: isi dengan ID video YouTube (unlisted) — contoh "dQw4w9WgXcQ".
   Kosong = tampil poster "video segera".                          */
window.OLM_MODULES = [
  {
    id: "0", code: "0", title: "Mulai di sini", tag: "Pembuka",
    desc: "Satu video singkat tentang cara belajar di kelas ini. Tonton sebelum yang lain.",
    lessons: [
      { id: "0-1", n: "0.1", title: "Selamat datang & cara belajar", dur: "1:16", kind: "video pembuka", yt: "c4bXBP8_Neo",
        chapters: ["Sapa & contoh hasil", "Urutan belajar", "Studi kasus", "Penutup"],
        summary: [
          "Tonton semua video berurutan dulu, baru praktik.",
          "Jalur dasarnya: Persiapan → Pasang skill & suara → Video pertamamu.",
          "Masih bingung setelah materi dasar? Buka Studi Kasus: dari nol sampai MP4.",
        ],
        tasks: ["Tonton video ini sampai habis", "Lanjut ke 1.1 dan ikuti urutannya", "Tandai selesai tiap lesson yang sudah kamu tonton"],
      },
    ],
  },
  {
    id: "1", code: "1", title: "Persiapan", tag: "Modul 1",
    desc: "Siapkan akun Claude dan buka Claude Code untuk pertama kali.",
    lessons: [
      { id: "1-1", n: "1.1", title: "Bikin akun Claude & pilih paket", dur: "0:44", kind: "layar", yt: "u0rFJmv2WKI",
        chapters: ["Daftar", "Pilih paket", "Cek akun"],
        summary: ["Daftar di claude.ai pakai email atau akun Google.", "Claude Code butuh paket berbayar (Pro atau Max).", "Pastikan bisa login di aplikasi desktop Claude."],
        tasks: ["Buat akun Claude", "Aktifkan paket yang mendukung Claude Code", "Login di aplikasi Claude desktop"] },
      { id: "1-2", n: "1.2", title: "Install & buka Claude Code", dur: "0:53", kind: "layar", yt: "bW-5ufPV510",
        chapters: ["Unduh aplikasi", "Buka tab Code", "Izin folder"],
        summary: ["Unduh aplikasi Claude desktop untuk Mac atau Windows.", "Buka tab Code — di situlah semua video dibuat.", "Izinkan akses ke folder kerja saat diminta."],
        tasks: ["Install aplikasi Claude desktop", "Buka tab Code", "Pilih folder kerja"] },
      { id: "1-3", n: "1.3", title: "Chat pertama & folder proyek", dur: "0:49", kind: "chat", yt: "HrvYg-TroWw",
        chapters: ["Bikin folder", "Sapa Claude", "Lihat hasilnya"],
        summary: ["Bikin satu folder khusus, misalnya \"DentsWeb Motion\".", "Semua video tersimpan rapi per proyek di folder itu.", "Coba satu chat ringan untuk memastikan semuanya jalan."],
        tasks: ["Buat folder \"DentsWeb Motion\"", "Buka folder itu di Claude Code", "Kirim chat pertama"],
        prompt: "halo! buatkan file catatan.md berisi 3 ide video edukasi singkat tentang [topik favoritmu]" },
    ],
  },
  {
    id: "2", code: "2", title: "Pasang skill & suara", tag: "Modul 2",
    desc: "Semua instalasi di satu tempat, beres sebelum video pertama.",
    lessons: [
      { id: "2-1", n: "2.1", title: "Pasang skill DentsWeb Motion dari zip", dur: "0:48", kind: "chat", yt: "IrHVC8Cj2Rk",
        chapters: ["Unduh zip", "Lampirkan di chat", "Restart Claude"],
        summary: ["Unduh zip skill dari halaman Download. Jangan diekstrak.", "Lampirkan zip di chat baru dan minta Claude memasangnya.", "Tutup lalu buka lagi aplikasi Claude setelah selesai."],
        tasks: ["Unduh zip skill", "Kirim prompt pemasangan", "Restart aplikasi Claude"],
        prompt: "pasang skill dari zip ini ke folder skill Claude Code. kalau sudah ada versi lama, ganti dengan yang ini" },
      { id: "2-2", n: "2.2", title: "Bikin akun ElevenLabs", dur: "0:44", kind: "layar", yt: "3_aiRWqyUR4",
        chapters: ["Daftar", "Kredit gratis", "Pilih paket"],
        summary: ["ElevenLabs dipakai untuk voiceover dan efek suara.", "Paket gratis cukup untuk mencoba beberapa video pendek.", "Kredit terpakai per karakter naskah."],
        tasks: ["Daftar akun ElevenLabs", "Cek sisa kredit di dashboard"] },
      { id: "2-3", n: "2.3", title: "Hubungkan plugin ElevenLabs (tanpa API key)", dur: "0:41", kind: "layar", yt: "6CVaC0sZBfs",
        chapters: ["Kustomisasi", "Konektor", "Izinkan akses"],
        summary: ["Buka Kustomisasi → Konektor di aplikasi Claude.", "Cari ElevenLabs lalu sambungkan dengan login biasa.", "Tidak perlu menyalin API key apa pun."],
        tasks: ["Sambungkan konektor ElevenLabs", "Izinkan akses saat diminta"] },
      { id: "2-4", n: "2.4", title: "Cek skill & plugin sudah aktif", dur: "0:46", kind: "chat", yt: "o-PLRYPcoS0",
        chapters: ["Tanya versi", "Tes suara", "Beres"],
        summary: ["Tanya Claude versi skill yang aktif — harus 2.2.0.", "Minta satu tes suara pendek untuk memastikan ElevenLabs tersambung."],
        tasks: ["Cek versi skill", "Tes satu kalimat suara"],
        prompt: "skill dentsweb-motion versi berapa yang aktif? lalu tes plugin ElevenLabs dengan satu kalimat pendek bahasa Indonesia" },
    ],
  },
  {
    id: "3", code: "3", title: "Video pertamamu", tag: "Modul 3",
    desc: "Dari brief sampai MP4 bersuara, cukup ngobrol.",
    lessons: [
      { id: "3-1", n: "3.1", title: "Brief 5 unsur yang wajib ada", dur: "1:02", kind: "chat + suara", yt: "6L3uo2LxuFA",
        chapters: ["Pembuka", "Chat di Claude Code", "Hasil", "Giliranmu"],
        summary: ["Lima unsur: jenis video · topik · penonton · durasi · format.", "Tambahkan suara: voiceover + efek suara ElevenLabs.", "Lampirkan logo atau foto kalau ada."],
        tasks: ["Tulis brief-mu dengan 5 unsur", "Lampirkan logo/foto bila ada", "Kirim — belum sebut gaya? Claude menawarkan 3 pilihan"],
        prompt: "bikin video explainer 60 detik: [kenapa langit berwarna biru?] untuk [pelajar SMP], format 9:16 untuk Reels. pakai voiceover dan efek suara dari ElevenLabs." },
      { id: "3-2", n: "3.2", title: "Pilih gaya & cek gambar uji adegan 1", dur: "0:47", kind: "chat", yt: "8MubY55oEZE",
        chapters: ["3 tawaran gaya", "Pilih satu", "Gambar uji"],
        summary: ["Claude menawarkan 3 gaya; pilih satu, boleh dengan sedikit ubahan.", "Adegan 1 dibuat dulu sebagai gambar uji — kredit suara belum terpakai.", "Revisi gaya di tahap ini paling murah."],
        tasks: ["Pilih satu gaya", "Periksa gambar uji adegan 1", "Minta revisi kalau perlu"],
        prompt: "aku pilih nomor [2], tapi [warnanya lebih hangat]. kirim gambar uji adegan 1 dulu" },
      { id: "3-3", n: "3.3", title: "Naskah, voiceover & efek suara", dur: "0:52", kind: "chat + suara", yt: "gvux_MP3MVk",
        chapters: ["Naskah per adegan", "Pilih suara", "Efek suara"],
        summary: ["Naskah dipecah per adegan: satu adegan, satu ide.", "Tes suara di adegan 1 dulu sebelum semua adegan.", "Efek suara ditaruh di bawah volume voiceover."],
        tasks: ["Setujui naskah", "Pilih suara", "Lanjutkan semua adegan"],
        prompt: "suaranya cocok. buat voiceover semua adegan, 1 variasi per adegan, lalu sebutkan total kredit yang terpakai" },
      { id: "3-4", n: "3.4", title: "Preview & revisi satu kalimat", dur: "0:47", kind: "chat", yt: "9ywwHpNC0FM",
        chapters: ["Buka preview", "Revisi", "Bandingkan"],
        summary: ["Buka preview di browser untuk melihat hasilnya.", "Revisi cukup satu kalimat — sebut adegan dan perubahannya.", "Bilang \"balikin yang tadi\" kalau hasil revisi malah kurang."],
        tasks: ["Tonton preview", "Kirim satu revisi", "Bandingkan sebelum & sesudah"],
        prompt: "revisi adegan [2]: [teksnya lebih besar dan muncul lebih cepat]. bagian lain jangan diubah" },
      { id: "3-5", n: "3.5", title: "Render MP4 9:16 & 16:9", dur: "0:49", kind: "chat", yt: "-pnhlDeBa_c",
        chapters: ["Cek 8 detik", "Render penuh", "Versi rasio lain"],
        summary: ["Render 8 detik pertama dulu untuk cek cepat.", "Setelah oke, render penuh jadi MP4 30 fps.", "Satu proyek bisa dibuat versi 9:16 dan 16:9."],
        tasks: ["Render cek 8 detik", "Render penuh", "Buat versi rasio kedua"],
        prompt: "render jadi mp4. cek 8 detik pertama dulu ya" },
    ],
  },
  {
    id: "s", code: "S", title: "Studi Kasus", tag: "Studi Kasus",
    desc: "Rekaman utuh dari tim DentsWeb Motion — prompt, balasan Claude, dan waktunya asli, dari awal sampai jadi.",
    badge: "Rilis bertahap",
    lessons: [
      { id: "s-1", n: "S.1", title: "Studi kasus: pasang skill & ElevenLabs", dur: "2:04", kind: "rekaman utuh", yt: "sFqcyd_vfO0",
        chapters: ["Mulai dari nol", "Pasang skill", "Sambung suara", "Tes"],
        summary: ["Semua langkah Modul 2 dalam satu rekaman tanpa potong.", "Lihat apa yang terjadi kalau ada langkah yang terlewat."],
        tasks: ["Tonton sampai habis", "Cocokkan dengan pemasanganmu"] },
      { id: "s-2", n: "S.2", title: "Studi kasus: video pertama dari brief sampai MP4", dur: "2:35", kind: "rekaman utuh", yt: "Oie_zUQZRNQ",
        chapters: ["Brief", "Gaya", "Naskah & suara", "Animasi", "Render"],
        summary: ["Satu video explainer dikerjakan dari nol sampai MP4.", "Prompt, waktu tunggu, dan kredit yang terpakai ditampilkan apa adanya."],
        tasks: ["Tonton sampai habis", "Ulangi dengan topikmu sendiri"] },
    ],
  },
  {
    id: "r", code: "R", title: "Revisi Sampai Puas", tag: "Revisi",
    desc: "Hasil belum sreg? Video dari Studi Kasus direvisi sungguhan: teks, gaya, warna, suara, durasi, sampai versi 9:16.",
    lessons: [
      { id: "r-1", n: "R.1", title: "Pola revisi yang langsung kena", dur: "0:50", kind: "chat", yt: "9IRJEK4vUYY",
        chapters: ["Sebut adegan", "Sebut perubahan", "Kunci sisanya"],
        summary: ["Pola: adegan berapa + apa yang diubah + apa yang jangan diubah.", "Satu revisi satu pesan supaya mudah dibandingkan."],
        tasks: ["Tulis revisi dengan pola 3 bagian"],
        prompt: "revisi adegan [nomor]: [perubahan]. bagian lain jangan diubah" },
      { id: "r-2", n: "R.2", title: "Ganti teks, caption & warna", dur: "0:50", kind: "chat", yt: "t6CsnpjXYK4",
        chapters: ["Teks", "Subtitle", "Warna brand"], summary: ["Ganti teks tanpa menyentuh animasi.", "Atur gaya subtitle kata per kata.", "Pakai kode warna brand-mu."], tasks: ["Ganti satu teks", "Ganti warna aksen"],
        prompt: "ganti semua warna aksen jadi [#FF6A3D]. pastikan teks tetap mudah dibaca di HP" },
      { id: "r-3", n: "R.3", title: "Ganti gaya visual (termasuk 3D)", dur: "0:50", kind: "chat", yt: "L9g7dwSmHPE",
        chapters: ["Pilih gaya baru", "Gambar uji", "Terapkan"], summary: ["Gaya bisa diganti tanpa menulis ulang naskah.", "Selalu minta gambar uji dulu sebelum semua adegan."], tasks: ["Coba satu gaya lain"],
        prompt: "ganti gayanya jadi [isometrik dibongkar]. naskah dan suara tetap. kirim gambar uji adegan 1 dulu" },
      { id: "r-4", n: "R.4", title: "Ganti suara & efek suara", dur: "0:55", kind: "chat + suara", yt: "ArKj_MQ47ME",
        chapters: ["Suara baru", "Tempo", "Efek suara"], summary: ["Cari suara lain yang lebih cocok.", "Atur tempo dan jeda.", "Tambah atau kurangi efek suara."], tasks: ["Ganti suara satu adegan"],
        prompt: "voiceover adegan [nomor] terlalu cepat. buat ulang dengan tempo lebih pelan dan jeda di akhir kalimat" },
      { id: "r-5", n: "R.5", title: "Ubah durasi & rasio 9:16", dur: "0:54", kind: "chat", yt: "VsNasGgAQBM",
        chapters: ["Padatkan", "Tata ulang", "Render"], summary: ["Padatkan durasi tanpa membuang adegan penting.", "Versi 9:16 ditata ulang, bukan sekadar dipotong."], tasks: ["Buat versi 9:16"],
        prompt: "buat versi 9:16 dari video yang sama untuk Reels dan TikTok. susun ulang tata letaknya supaya pas" },
      { id: "r-6", n: "R.6", title: "Kalau hasilnya masih meleset", dur: "0:51", kind: "chat", yt: "VgyEkQbMn58",
        chapters: ["Kembalikan", "Lampirkan contoh", "Mulai ulang adegan"], summary: ["Setiap revisi dicadangkan — bisa kembali kapan saja.", "Lampirkan screenshot contoh supaya Claude paham maksudmu."], tasks: ["Coba kembalikan satu revisi"],
        prompt: "perubahan terakhir malah kurang bagus. kembalikan adegan [nomor] seperti sebelumnya" },
    ],
  },
  {
    id: "b", code: "B", title: "Bebas Berkarya", tag: "Bebas Berkarya",
    desc: "Alurnya sudah kamu kuasai, sekarang bebas: racik prompt untuk video apa pun yang ada di kepalamu.",
    lessons: [
      { id: "b-1", n: "B.1", title: "Bebas bikin apa aja: racik prompt dari isi kepalamu", dur: "1:45", kind: "racik prompt", yt: "U0SAcGnat9s",
        chapters: ["Rumus 5 + 2", "Praktik Borobudur", "Ganti satu bagian"],
        summary: ["Alurnya sama, yang berubah cuma isi prompt-nya.", "Rumus: 5 hal brief + 2 bumbu (gaya dan detail visual), lalu suara.", "Ganti satu bagian saja — topik, gaya, atau format — videonya jadi baru."],
        tasks: ["Racik satu prompt untuk idemu sendiri", "Lampirkan gambar referensi kalau ada"],
        prompt: "bikin Shorts 9:16 sekitar [40] detik: [kenapa Borobudur pernah hilang?] untuk [orang awam yang suka sejarah].\nlangsung pakai gaya [Sejarah 3D Sinematik] dari skill DentsWeb Motion, jangan tawarkan gaya lain.\n[candi tertutup abu dan hutan, lalu kamera naik pelan memperlihatkan stupa].\nvoiceover bahasa Indonesia + efek suara pelan. kirim gambar uji adegan 1 dulu." },
      { id: "b-2", n: "B.2", title: "Cara pakai Racik Prompt: isi, salin, tempel ke Claude Code", dur: "0:54", kind: "racik prompt", yt: "gyzd3Nkdf2M",
        chapters: ["Buka Racik", "Isi kolom", "Salin & simpan"],
        summary: ["Menu Racik punya 6 tahap: Brief, Naskah, Suara, Animasi, Revisi, Render.", "Prompt di kotak hasil berubah langsung setiap kamu memilih.", "Salin lalu tempel ke Claude Code; klik Simpan untuk dipakai lagi."],
        tasks: ["Racik satu prompt Brief", "Simpan racikanmu"] },
    ],
  },
  {
    id: "g", code: "G", title: "Resep Gaya", tag: "Resep Gaya",
    desc: "Pakai rasa gaya dari seri DentsWeb Motion, lalu racik gayamu sendiri.",
    lessons: [
      { id: "g-1", n: "G.1", title: "Cara pakai Resep Gaya", dur: "0:51", kind: "chat", yt: "yGd58VyP6qY",
        chapters: ["Salin prompt", "Kirim", "Revisi sampai mirip"],
        summary: ["Pilih resep, ganti bagian [kurung], kirim ke Claude Code.", "Pilih revisi sesuai masalah di hasilmu.", "Kunci gaya favoritmu jadi GAYA-SAYA.md."],
        tasks: ["Coba satu resep gaya", "Kirim satu revisi dari daftar"] },
      { id: "g-2", n: "G.2", title: "Mode Cerita: bikin cerita fiktif", dur: "1:59", kind: "chat + suara", yt: "MkAz5QHTQVA",
        chapters: ["Brief cerita", "Pilih gaya dari genre", "Lembar tokoh", "Naskah & suara tokoh"],
        summary: ["Mode Cerita bukan gaya baru: ia dipasang di atas gaya mana pun — horor pakai noir, dongeng pakai cat air, komedi pakai kartun cel.", "Claude menulis lembar tokoh (tokoh.md) supaya wajah, warna, dan suara tokoh sama di setiap adegan dan setiap Part.", "Alurnya hook di tengah kejadian → pemicu → tegang naik → klimaks → twist yang menyambung ke hook."],
        tasks: ["Kirim brief cerita dengan genre, tokoh, dan jenis ending", "Setujui close-up tokoh utama di gambar uji", "Dengar tes semua suara tokoh sebelum lanjut"],
        prompt: "pakai mode cerita dari skill DentsWeb Motion. bikin cerita [horor] 9:16 sekitar [60] detik: [penjaga mercusuar melihat lampu yang sudah mati menyala lagi]. tokoh utama [Raka, 17 tahun]. ending [twist]. narator + suara tokoh + efek suara." },
    ],
  },
];

/* ---------- PERPUSTAKAAN PROMPT ---------- */
window.OLM_STAGES = ["Brief", "Konsep", "Naskah", "Suara", "Animasi", "Revisi", "Render"];

window.OLM_PROMPTS = [
  // BRIEF
  { s: "Brief", t: "Explainer edukasi", p: "bikin explainer [60] detik: [kenapa langit berwarna biru?] untuk [pelajar SMP], 9:16 untuk Reels. voiceover suara hangat + efek suara." },
  { s: "Brief", t: "Promo produk UMKM", p: "bikin video promo [20] detik untuk [Keripik Bu Ani], target [ibu muda], 9:16. pakai voiceover dan efek suara. logo dan foto produk terlampir." },
  { s: "Brief", t: "Iklan 15 detik, 3 keunggulan", p: "bikin iklan 15 detik untuk [nama produk]. tonjolkan 3 keunggulannya, 9:16 untuk Reels dan TikTok, akhiri dengan ajakan beli dan logo. voiceover + efek suara." },
  { s: "Brief", t: "Intro kanal YouTube", p: "bikin intro kanal 8 detik untuk channel [nama channel] tentang [topik], 16:9, energik, diakhiri logo. efek suara saja tanpa voiceover." },
  { s: "Brief", t: "Kinetic typography", p: "bikin kinetic typography 15 detik dari kalimat: \"[kalimatmu]\". huruf tebal, 9:16, efek suara di setiap kata penting." },
  { s: "Brief", t: "Promo aplikasi", p: "bikin video promo 30 detik untuk aplikasi [nama aplikasi]: masalah → fitur utama → hasil. tampilkan screenshot di mockup HP, 9:16, voiceover meyakinkan." },
  { s: "Brief", t: "Flash sale", p: "bikin video flash sale 10 detik: diskon [50]% untuk [produk] sampai [tanggal]. teks besar dan cepat, 9:16, efek suara seru tanpa voiceover." },
  { s: "Brief", t: "Fakta sejarah singkat", p: "bikin Shorts 40 detik: [kenapa Menara Pisa miring?] untuk penonton umum, 9:16, gaya sejarah 3D sinematik, voiceover + efek suara." },
  { s: "Brief", t: "Tips cepat untuk Reels", p: "bikin video tips 30 detik: [3 cara hemat listrik], untuk [anak kos]. hook kuat di 2 detik pertama, 9:16, voiceover + efek suara." },
  { s: "Brief", t: "Testimoni jadi video", p: "ubah testimoni ini jadi video 20 detik: \"[kutipan testimoni]\" dari [nama pelanggan]. kinetic typography, 9:16, efek suara lembut." },
  { s: "Brief", t: "Opener podcast", p: "bikin opener 6 detik untuk podcast [nama podcast], nuansa [santai], 16:9, logo muncul di akhir. efek suara saja tanpa voiceover." },
  { s: "Brief", t: "Pengumuman launching", p: "bikin video pengumuman 15 detik: [produk/acara] resmi rilis tanggal [tanggal]. meriah dan berani, 1:1 untuk feed, efek suara tanpa voiceover." },
  { s: "Brief", t: "Cerita fiktif (Mode Cerita)", p: "pakai mode cerita. bikin cerita [misteri] 9:16 sekitar [60] detik tentang [kucing yang selalu pulang membawa kunci asing]. tokoh utama [Nara, anak SMP]. ending [twist]. narator + suara tokoh." },
  { s: "Brief", t: "Cerita bersambung Part 1", p: "pakai mode cerita. bikin Part 1 dari seri [3] bagian: [desa yang jamnya berhenti setiap malam Jumat]. genre [horor ringan], 9:16 sekitar [50] detik. akhiri dengan pertanyaan yang bikin penasaran. simpan tokoh.md supaya Part 2 tokohnya sama." },
  // KONSEP
  { s: "Konsep", t: "Pilih gaya + sedikit ubahan", p: "aku pilih nomor [2], tapi [warnanya ikut logo]" },
  { s: "Konsep", t: "Minta 3 gaya lain", p: "ketiga gaya ini belum pas. tawarkan 3 gaya lain yang lebih [berani], tetap sesuai brief" },
  { s: "Konsep", t: "Gaya dari gambar referensi", p: "aku suka gaya gambar terlampir. tiru rasanya (kamera, cahaya, warna, tekstur) untuk topikku, lalu kirim gambar uji adegan 1" },
  { s: "Konsep", t: "Gaya sesuai brand", p: "racik gaya dari brand-ku: warna [#123456], font [nama font], nuansa [hangat]. logo terlampir. tulis lembar gayanya dulu" },
  { s: "Konsep", t: "Sederhanakan gambar uji", p: "gambar uji ini terlalu ramai. maksimal 2 warna utama dan satu fokus per adegan" },
  { s: "Konsep", t: "Gaya untuk seri konten", p: "aku mau bikin seri [5] video tentang [tema]. racik satu gaya yang konsisten untuk semua episode, tulis aturannya ke GAYA-SERI.md" },
  // NASKAH
  { s: "Naskah", t: "Naskah per adegan", p: "tulis naskah [6] adegan, total maksimal [45] detik. satu adegan satu ide, adegan 1 harus hook. tunjukkan dulu sebelum lanjut" },
  { s: "Naskah", t: "5 hook penahan scroll", p: "buat 5 pilihan kalimat pembuka, masing-masing maksimal 8 kata, yang bikin orang berhenti scroll" },
  { s: "Naskah", t: "Pangkas naskah", p: "naskahnya kepanjangan. pangkas jadi maksimal [30] detik tanpa menghilangkan poin utama" },
  { s: "Naskah", t: "Cek fakta", p: "cek semua fakta dan angka di naskah ini, sebutkan sumbernya, dan tandai yang meragukan" },
  { s: "Naskah", t: "Dari artikel jadi naskah", p: "ringkas artikel ini jadi naskah video [45] detik, 5 adegan, bahasa santai: [tempel artikel atau link]" },
  { s: "Naskah", t: "Ajakan di akhir", p: "tambahkan ajakan di akhir naskah: [follow untuk part 2]. maksimal 8 kata" },
  { s: "Naskah", t: "Naskah gaya cerita", p: "tulis ulang naskah ini sebagai cerita singkat: tokoh, masalah, lalu solusinya. tetap maksimal [45] detik" },
  { s: "Naskah", t: "3 versi pembuka", p: "buat 3 versi adegan pembuka dengan hook berbeda: pertanyaan, angka mengejutkan, dan masalah. sisa naskahnya sama" },
  // SUARA
  { s: "Suara", t: "Tes suara adegan 1", p: "buat voiceover adegan 1 dulu pakai suara [nama suara], 1 variasi saja" },
  { s: "Suara", t: "Cari suara yang cocok", p: "carikan 3 suara bahasa Indonesia yang [hangat] untuk video ini, sebutkan kelebihan masing-masing" },
  { s: "Suara", t: "Lanjut semua adegan", p: "suaranya cocok. buat voiceover semua adegan, 1 variasi per adegan, lalu sebutkan total kredit yang terpakai" },
  { s: "Suara", t: "Tambah efek suara", p: "tambahkan efek suara: pop saat teks muncul, whoosh saat pindah adegan, ding di penutup. volumenya di bawah voiceover" },
  { s: "Suara", t: "Ganti satu kalimat VO", p: "ganti kalimat voiceover adegan [3] jadi: \"[kalimat baru]\". buat ulang adegan itu saja" },
  { s: "Suara", t: "Musik latar", p: "tambahkan musik latar yang [tenang], volumenya jauh di bawah voiceover dan mengecil saat ada suara" },
  { s: "Suara", t: "Tanpa voiceover", p: "video ini tanpa voiceover. ganti dengan teks di layar dan efek suara di setiap pergantian adegan" },
  { s: "Suara", t: "Voiceover lebih pelan", p: "voiceover adegan [nomor] terlalu cepat. buat ulang dengan tempo lebih pelan dan jeda di akhir kalimat" },
  // ANIMASI
  { s: "Animasi", t: "Bangun semua adegan", p: "semua suara sudah siap. bangun semua adegan mengikuti durasi suara dan gaya.md, lalu tunjukkan preview" },
  { s: "Animasi", t: "Pakai resep gaya skill", p: "pakai gaya [isometrik dibongkar] dari skill DentsWeb Motion. kirim gambar uji adegan 1 dulu" },
  { s: "Animasi", t: "Bikin lebih hidup", p: "video ini masih terasa kaku. tambah gerak kamera dan pergantian sudut pandang, tanpa mengubah naskah" },
  { s: "Animasi", t: "Foto produk masuk", p: "tampilkan foto produk terlampir di adegan [2]: masuk dengan zoom pelan, beri bayangan, lalu label harganya muncul" },
  { s: "Animasi", t: "Angka jadi grafik", p: "ubah angka di adegan [3] jadi grafik batang yang tumbuh, dan angkanya dihitung naik" },
  { s: "Animasi", t: "Samakan transisi", p: "ganti semua transisi jadi [match cut], konsisten dari awal sampai akhir" },
  { s: "Animasi", t: "Mockup aplikasi di HP", p: "tampilkan screenshot aplikasi terlampir di dalam mockup HP, lalu sorot tombol [nama fitur] dengan kursor yang mengklik" },
  { s: "Animasi", t: "Tokoh ikut bicara", p: "pakai gaya kartun cel: tokoh di adegan [nomor] bicara mengikuti voiceover, mulutnya bergerak sesuai suara, ekspresi [senang]" },
  // REVISI
  { s: "Revisi", t: "Revisi satu adegan", p: "revisi adegan [nomor]: [perubahan]. bagian lain jangan diubah" },
  { s: "Revisi", t: "Atur tempo", p: "adegan [2] kelamaan, percepat 2 detik. sesuaikan timing voiceover-nya" },
  { s: "Revisi", t: "Teks lebih terbaca", p: "teks di adegan [nomor] susah dibaca di HP. perbesar dan beri kontras lebih kuat" },
  { s: "Revisi", t: "Balikin yang tadi", p: "perubahan terakhir malah kurang bagus. kembalikan adegan [nomor] seperti sebelumnya" },
  { s: "Revisi", t: "Warna brand", p: "ganti semua warna jadi warna brand-ku: [#kode1] dan [#kode2]. pastikan teks tetap mudah dibaca" },
  { s: "Revisi", t: "Padatkan durasi", p: "total videonya kepanjangan. padatkan jadi [30] detik tanpa menghapus adegan penting" },
  { s: "Revisi", t: "Ganti teks saja", p: "ganti teks di adegan [nomor] jadi: \"[teks baru]\". jangan ubah animasinya" },
  // RENDER
  { s: "Render", t: "Cek 8 detik", p: "render jadi mp4. cek 8 detik pertama dulu ya" },
  { s: "Render", t: "Render penuh", p: "sudah oke. render penuh jadi mp4 30 fps" },
  { s: "Render", t: "Versi 9:16", p: "buat versi 9:16 dari video yang sama untuk Reels dan TikTok, susun ulang tata letaknya supaya pas" },
  { s: "Render", t: "Versi 1:1 feed", p: "buat versi 1:1 untuk feed Instagram dari video yang sama, tata letaknya disesuaikan" },
  { s: "Render", t: "Thumbnail", p: "ambil satu frame terbaik jadi thumbnail 1280×720, lalu tambahkan judul besar: \"[judul]\"" },
];

/* ---------- KAMUS MOTION ----------
   demo: nama animasi kecil yang diputar di kartu (lihat kelas.js)   */
window.OLM_KAMUS_CATS = ["Jenis video", "Gerak", "Transisi", "Teks", "Teknis"];
window.OLM_KAMUS = [
  { k: "Explainer", c: "Jenis video", d: "Video pendek yang menjelaskan satu hal pakai gambar bergerak dan narasi.", p: "bikin explainer 60 detik tentang …", demo: "explainer" },
  { k: "Video promo", c: "Jenis video", d: "Video singkat untuk memperkenalkan atau menjual produk.", p: "bikin video promo 20 detik untuk …", demo: "promo" },
  { k: "Intro / opener", c: "Jenis video", d: "Pembuka video atau kanal, biasanya 5–12 detik dan ditutup logo.", p: "bikin intro kanal 8 detik …", demo: "opener" },
  { k: "Bumper", c: "Jenis video", d: "Potongan sangat pendek (3–8 detik) di awal atau akhir video sebagai identitas brand.", p: "bikin bumper 5 detik dengan logo …", demo: "bumper" },
  { k: "Logo reveal", c: "Jenis video", d: "Animasi singkat yang memunculkan logo dengan cara yang menarik.", p: "akhiri dengan logo reveal …", demo: "logo" },
  { k: "Kinetic typography", c: "Jenis video", d: "Video yang tokoh utamanya teks, bergerak mengikuti irama suara.", p: "kinetic typography dari kalimat …", demo: "kinetic" },
  { k: "Lower third", c: "Jenis video", d: "Label nama dan jabatan di sepertiga bawah layar.", p: "tambah lower third nama pembicara", demo: "lower" },
  { k: "Keyframe", c: "Gerak", d: "Titik waktu yang mencatat posisi atau ukuran benda. Gerak terjadi di antara dua keyframe. Claude yang mengaturnya.", p: "(tidak perlu disebut)", demo: "keyframe" },
  { k: "Easing", c: "Gerak", d: "Cara benda mempercepat dan melambat. Tanpa easing, gerak terasa kaku seperti robot.", p: "gerakan pakai ease in-out", demo: "easing" },
  { k: "Timing", c: "Gerak", d: "Lama sebuah gerakan. Cepat terasa energik, pelan terasa tenang atau berat.", p: "teks masuk dalam 0,5 detik", demo: "timing" },
  { k: "Squash & stretch", c: "Gerak", d: "Benda gepeng saat membentur dan memanjang saat melaju, supaya terasa lentur dan hidup.", p: "bola memantul dengan squash & stretch", demo: "squash" },
  { k: "Anticipation", c: "Gerak", d: "Gerakan kecil ke arah berlawanan sebelum aksi utama — seperti ancang-ancang.", p: "kasih anticipation sebelum logo melesat", demo: "anticip" },
  { k: "Overshoot", c: "Gerak", d: "Gerak yang lewat sedikit dari tujuan lalu kembali, sehingga terasa memantul.", p: "grafik muncul dengan overshoot", demo: "overshoot" },
  { k: "Arcs", c: "Gerak", d: "Benda hidup bergerak melengkung, bukan lurus. Lintasan melengkung terasa lebih alami.", p: "lemparannya bergerak melengkung", demo: "arcs" },
  { k: "Follow through", c: "Gerak", d: "Bagian benda yang masih bergerak sesaat setelah benda utama berhenti, seperti ekor atau rambut.", p: "ekor kucingnya masih bergoyang setelah berhenti", demo: "follow" },
  { k: "Parallax", c: "Gerak", d: "Lapisan dekat bergerak lebih cepat dari lapisan jauh, sehingga ada kesan kedalaman.", p: "latar bukit pakai efek parallax", demo: "parallax" },
  { k: "Loop", c: "Gerak", d: "Animasi yang berulang mulus tanpa sambungan terlihat.", p: "buat animasi loop 6 detik", demo: "loop" },
  { k: "Cut", c: "Transisi", d: "Pergantian adegan langsung tanpa efek. Tegas dan cepat.", p: "pindah adegan pakai cut di ketukan", demo: "cut" },
  { k: "Wipe", c: "Transisi", d: "Adegan baru menyapu masuk dari satu sisi dan menutup adegan lama.", p: "pindah adegan pakai wipe ke kanan", demo: "wipe" },
  { k: "Push-through", c: "Transisi", d: "Kamera masuk menembus benda ke adegan berikutnya.", p: "push-through ke dalam mesin untuk pindah adegan", demo: "push" },
  { k: "Morph", c: "Transisi", d: "Satu bentuk berubah perlahan menjadi bentuk lain.", p: "lingkaran morph jadi logo", demo: "morph" },
  { k: "Match cut", c: "Transisi", d: "Pindah adegan lewat bentuk yang mirip, misalnya bola menjadi Bulan.", p: "match cut dari bola ke Bulan", demo: "match" },
  { k: "Fade", c: "Transisi", d: "Adegan memudar. Pakai hemat — terlalu sering terasa seperti slide presentasi.", p: "penutup fade ke hitam", demo: "fade" },
  { k: "Stagger", c: "Teks", d: "Beberapa elemen muncul bergantian dengan jeda kecil, bukan bersamaan.", p: "huruf judul muncul dengan stagger", demo: "stagger" },
  { k: "Subtitle per kata", c: "Teks", d: "Subtitle yang menyala kata demi kata mengikuti suara. Bawaan skill DentsWeb Motion.", p: "subtitle kata per kata, kata kunci warna aksen", demo: "karaoke" },
  { k: "Rasio", c: "Teknis", d: "Perbandingan lebar dan tinggi: 16:9 YouTube, 9:16 Reels/TikTok, 1:1 feed.", p: "format 9:16 untuk Reels", demo: "ratio" },
  { k: "FPS", c: "Teknis", d: "Jumlah gambar per detik. 30 fps cukup untuk media sosial, 60 fps lebih halus.", p: "render 30 fps", demo: "fps" },
  { k: "Resolusi", c: "Teknis", d: "Jumlah piksel video. 1080×1920 standar untuk 9:16, 1920×1080 untuk 16:9.", p: "render 1080p", demo: "res" },
  { k: "Safe area", c: "Teknis", d: "Area aman di tengah layar supaya teks tidak tertutup tombol aplikasi.", p: "teks tetap di safe area 9:16", demo: "safe" },
];

/* ---------- RESEP GAYA (7 gaya dari skill DentsWeb Motion) ---------- */
window.OLM_STYLES = [
  {
    id: "isometrik", name: "Isometrik Dibongkar", hue: "#29B6FF", art: "iso",
    video: [{ c: "Lift", t: "Tali lift putus, kok nggak jatuh?", d: "0:41", yt: "VzuAmosnTEo", img: "lift-short.jpg" }, { c: "Mesin ATM", t: "Isi mesin ATM dibelah", d: "0:42", yt: "Xw_43T5i3yc", img: "atm-short.jpg" }, { c: "MCB", t: "Kenapa listrik rumah njeglek?", d: "0:36", yt: "VXAmD_MabrQ", img: "mcb-short.jpg" }, { c: "Meteran token", t: "Token listrik itu bukan pulsa", d: "0:46", yt: "Dwaa7sZzCjc", img: "token-short.jpg" }, { c: "Borobudur", t: "Borobudur ternyata isinya bukit", d: "0:38", yt: "Q3s5saq6lxw", img: "borobudur-short.jpg" }, { c: "Bus", t: "Bus ngerem, kamu nggak didorong", d: "0:53", yt: "v_HlUApK-b8", img: "bus-ngerem-short.jpg" }],
    tagline: "Benda sehari-hari dilihat dari pojok atas seperti maket, lalu dibelah dan cara kerjanya mengalir sebagai cahaya.",
    ciri: ["Kamera isometrik miring dari atas", "Dibelah lapis demi lapis", "Label titik + garis tipis", "Aliran bercahaya"],
    cocok: "cara kerja benda & mesin, isi bangunan, penjelasan produk fisik",
    contoh: ["Mesin cuci", "Kulkas", "Kincir angin", "Lift", "Rice cooker"],
    prompt: "langsung pakai gaya Isometrik Dibongkar dari skill DentsWeb Motion, jangan tawarkan gaya lain.\nbikin explainer 9:16 sekitar 40 detik: [kenapa kulkas bisa dingin?] untuk penonton awam. voiceover bahasa Indonesia + efek suara pelan.\n- buka dengan [kulkas] utuh di [dapur rumah] dari jauh, kamera mendekat pelan\n- bongkar mengikuti narasi: dibelah bidang lurus, permukaan potong diberi warna beda\n- label tipis: titik bercahaya + garis, muncul pas katanya diucapkan\n- aliran [udara dingin] digambar sebagai strip bercahaya\n- palet natural + 1 warna aksen [biru es]\nkerjakan adegan 1 dulu dan kirim 3 potret dari detik berbeda. suara dibuat setelah gambarnya kusetujui.",
    fixes: [
      { t: "Masih polos", p: "adegan [nomor] masih polos. tambahkan detail kecil yang realistis saat kamera dekat: baut, engsel, kabel, pipa, tekstur logam, bayangan kontak. suara dan timing jangan diubah." },
      { t: "Dalamnya belum terlihat", p: "bagian dalam belum kelihatan. belah bendanya lebih dalam dengan bidang lurus, warnai permukaan potongnya, dan buat bagian dalamnya punya ketebalan." },
      { t: "Belum terasa isometrik", p: "sudutnya belum isometrik. pakai kamera ortografik dari pojok (±45° diputar, ±30° dari atas), garis tegak tetap tegak, tanpa perspektif." },
      { t: "Aliran kurang jelas", p: "aliran [listrik/air] kurang terbaca. tebalkan strip cahayanya, pakai warna jenuh, dan taruh di dekat bidang potong supaya tidak tertutup." },
    ],
  },
  {
    id: "sejarah", name: "Sejarah 3D Sinematik", hue: "#E8A15A", art: "hist",
    video: [{ c: "Mercusuar", t: "Mercusuar Alexandria", d: "0:46", yt: "ilbpBHMQbqA", img: "mercusuar-short.jpg" }],
    tagline: "Cuplikan dokumenter 3D: bangunan atau kapal bersejarah dibangun dari kode dengan skala nyata, kabut, dan cahaya matahari rendah.",
    ciri: ["Kamera dokumenter selalu bergerak", "Matahari rendah satu arah", "Kabut bergulung", "Tembus pandang ala sinar-x"],
    cocok: "sejarah bangunan, kapal, monumen, dulu vs sekarang",
    contoh: ["Menara Pisa", "Piramida Giza", "Colosseum", "Titanic", "Borobudur"],
    prompt: "langsung pakai gaya Sejarah 3D Sinematik dari skill DentsWeb Motion.\nbikin Shorts 9:16 sekitar 40 detik: [kenapa Menara Pisa miring sejak awal?]. voiceover bahasa Indonesia + efek suara sinematik pelan.\n- hook: kamera rendah dekat [menara], lapisan depan bergerak (kabut, rumput)\n- objek terlihat utuh sekali di detik 3–8, sudut serong 3/4 agak tinggi\n- matahari rendah dari satu arah, kabut tipis\n- satu momen tembus pandang ala sinar-x untuk menunjukkan [fondasinya]\nkerjakan adegan 1 dulu dan kirim 3 potret dari detik berbeda.",
    fixes: [
      { t: "Terlihat seperti mainan", p: "bangunannya terasa seperti mainan. tambah detail yang berulang (bata, jendela, tiang), tekstur aus, dan skala manusia kecil sebagai pembanding." },
      { t: "Kamera terlalu diam", p: "kameranya terlalu diam. tiap adegan beri satu gerak utama (dolly, crane, orbit) plus goyang genggam kecil." },
      { t: "Cahaya datar", p: "cahayanya datar. pakai matahari rendah dari satu sisi supaya bayangan panjang, tambah kabut tipis di kejauhan." },
      { t: "Objek terlalu kecil", p: "objeknya terlalu kecil di layar 9:16. ambil sudut 3/4 agak tinggi supaya bagian tinggi mengisi layar." },
    ],
  },
  {
    id: "tubuh", name: "Tubuh Manusia Anime", hue: "#FF8FB1", art: "body",
    video: [{ c: "Lambung", t: "Lambung kok nggak ikut tercerna?", d: "0:38", yt: "rD6wugRl0GM", img: "lambung-short.jpg" }],
    tagline: "Organ tubuh dilukis seperti ilustrasi anime yang hangat, melayang di depan langit senja, lalu kamera masuk ke dalamnya.",
    ciri: ["Organ berkilau & bervolume", "Langit senja ungu-peach", "Kamera masuk ke dalam organ", "Tanpa klaim medis"],
    cocok: "biologi & anatomi, cara kerja tubuh, seri edukasi bernomor",
    contoh: ["Jantung", "Mata", "Lambung", "Otak", "Kulit"],
    prompt: "langsung pakai gaya Tubuh Manusia Anime dari skill DentsWeb Motion.\nbikin Shorts 9:16 sekitar 40 detik: [bagaimana jantung memompa darah?] untuk pelajar. voiceover hangat + efek suara lembut.\n- [jantung] melayang di depan langit senja ungu-peach, berkilau dan bervolume\n- kamera masuk perlahan ke dalam mengikuti narasi\n- label tipis muncul pas istilahnya diucapkan\n- organ bukan maskot: tanpa mata, tangan, atau wajah\nkerjakan adegan 1 dulu dan kirim 3 potret.",
    fixes: [
      { t: "Terasa kekanakan", p: "organnya terasa seperti maskot. hapus wajah dan anggota badan, buat lebih seperti ilustrasi anatomi anime yang elegan." },
      { t: "Kurang berkilau", p: "organnya kurang hidup. tambah kilau basah, rim light hangat, dan gradasi volume yang lebih dalam." },
      { t: "Latar kosong", p: "latarnya kosong. tambah langit senja berlapis dengan partikel cahaya yang melayang pelan." },
      { t: "Masuknya kurang terasa", p: "momen masuk ke dalam organ kurang terasa. buat kamera menembus dinding organ dengan transisi push-through." },
    ],
  },
  {
    id: "dunia2d", name: "Dunia 2D Bertekstur", hue: "#7EE0A8", art: "world",
    video: [{ c: "Bunga bangkai", t: "Bunga ini bisa demam?!", d: "0:44", yt: "7-TfeFcsXwk", img: "bunga-bangkai-short.jpg" }, { c: "Selat Bali", t: "Asal-usul Selat Bali", d: "0:44", yt: "aMqlzl33VaM", img: "selat-bali-short.jpg" }, { c: "Tarsius", t: "Tarsius: matanya sebesar otaknya", d: "0:33", yt: "wH04g6zrtTU", img: "tarsius-short.jpg" }],
    tagline: "Dunia 2D yang dilukis ulang tiap frame: berlapis, kaya tekstur dan cahaya — anime, noir, cat air, atau ukiran.",
    ciri: ["4 varian lukis", "Kabut & sinar cahaya", "Butiran kertas", "Kamera tak pernah diam"],
    cocok: "lanskap, legenda, sains alam, cerita suasana",
    contoh: ["Danau Toba", "Umur Bumi 24 jam", "Gua kristal", "Kapal noir"],
    prompt: "langsung pakai gaya Dunia 2D Bertekstur dari skill DentsWeb Motion, varian [anime], suasana [fajar].\nbikin Shorts 9:16 sekitar 40 detik: [bagaimana Danau Toba terbentuk?]. voiceover bahasa Indonesia + efek suara alam pelan.\n- dunia berlapis: [gunung, danau, pohon], dengan parallax\n- kabut tipis dan sinar cahaya menembus awan\n- tekstur butiran kertas halus di seluruh layar\nkerjakan adegan 1 dulu dan kirim 3 potret.",
    fixes: [
      { t: "Terlalu datar", p: "dunianya datar. tambah lebih banyak lapisan depan-tengah-belakang dengan parallax yang jelas." },
      { t: "Kurang tekstur", p: "teksturnya kurang. tambah butiran kertas dan sapuan kuas yang terlihat, terutama di langit." },
      { t: "Ganti varian", p: "ganti varian lukisnya jadi [cat air], suasana [pagi]. naskah dan suara tetap." },
      { t: "Cahaya kurang dramatis", p: "tambah sinar dewa yang menembus awan dan pendar hangat di objek utama." },
    ],
  },
  {
    id: "kartun", name: "Kartun Cel Cerah", hue: "#FFD25A", art: "toon",
    tagline: "Kartun ala anime siang hari: garis tinta tegas, bayangan cel 3 nada, dan tokoh yang menjelaskan lewat balon kata.",
    ciri: ["Garis tinta tegas", "Bayangan cel bertepi keras", "Tokoh bicara + lip-sync", "Latar paralaks cerah"],
    cocok: "\"kenapa …?\" sehari-hari, mitos vs fakta, dialog dua tokoh",
    contoh: ["Kenapa bawang bikin nangis", "Bunglon", "Kuping berdenging"],
    prompt: "langsung pakai gaya Kartun Cel Cerah dari skill DentsWeb Motion.\nbikin explainer 9:16 sekitar 35 detik: [kenapa memotong bawang bikin nangis?]. dua tokoh: [satu salah paham, satu menjelaskan]. voiceover dua suara + efek suara kartun.\n- garis tinta tegas, bayangan cel 3 nada\n- tokoh bicara lewat balon kata, mulut bergerak mengikuti suara\n- latar cerah berlapis paralaks tanpa garis\nkerjakan adegan 1 dulu dan kirim 3 potret.",
    fixes: [
      { t: "Tokoh terlalu bulat", p: "tokohnya terlalu chibi. buat proporsi ±6 kepala, wajah 3/4 berdagu lancip, mata anime tinggi." },
      { t: "Mulut tidak sinkron", p: "gerak mulut belum mengikuti suara. sinkronkan buka-tutup mulut dengan voiceover tiap tokoh." },
      { t: "Warna pucat", p: "warnanya pucat. naikkan saturasi, pakai bayangan cel bertepi keras dari kiri atas." },
      { t: "Tokoh kurang menonjol", p: "tokoh tenggelam di latar. latar tanpa garis dan sedikit berkabut biru supaya tokoh menonjol." },
    ],
  },
  {
    id: "peta", name: "Peta Relief Sinematik", hue: "#5AC8C8", art: "map",
    video: [{ c: "Garis Wallace", t: "Bali & Lombok beda dunia", d: "0:42", yt: "d2aMB3npM8g", img: "wallace-short.jpg" }],
    tagline: "Peta timbul terasa dokumenter: garis pantai asli, gunung berbayang, laut bergradasi, dan kamera terbang dari bola dunia ke selat.",
    ciri: ["Garis pantai asli", "Relief gunung berbayang", "Laut bergradasi kedalaman", "Rute yang menyala"],
    cocok: "geografi, jalur dagang & migrasi, bencana yang punya lokasi",
    contoh: ["Sundaland zaman es", "Cincin Api", "Selat Malaka", "Letusan Toba"],
    prompt: "langsung pakai gaya Peta Relief Sinematik dari skill DentsWeb Motion.\nbikin Shorts 9:16 sekitar 40 detik: [dulu kita bisa jalan kaki ke Kalimantan]. voiceover dokumenter + efek suara pelan.\n- kamera terbang dari bola dunia ke [Laut Jawa]\n- relief gunung berbayang, laut bergradasi kedalaman\n- muka laut turun perlahan memperlihatkan daratan [Sundaland]\n- label tempat muncul pas disebut\nkerjakan adegan 1 dulu dan kirim 3 potret.",
    fixes: [
      { t: "Peta terlalu datar", p: "petanya datar. naikkan relief gunung dan tambah bayangan jatuh dari satu arah cahaya." },
      { t: "Lokasi kurang jelas", p: "penonton bingung lokasinya. tambah peta kecil di pojok dan jejak lokasi yang menyala." },
      { t: "Rute kurang hidup", p: "rutenya kurang hidup. gambar rute sebagai garis bercahaya yang memanjang dengan titik bergerak." },
      { t: "Kamera terlalu cepat", p: "kamera terbang terlalu cepat. perlambat dan beri jeda di tiap lokasi penting." },
    ],
  },
  {
    id: "promo", name: "Promo Produk & Iklan", hue: "#FF6A3D", art: "promo",
    tagline: "Iklan jualan yang terasa mahal: produk jadi bintang, kalimat dihentak per kata, harga turun di depan mata.",
    ciri: ["Produk di bawah cahaya studio", "Teks dihentak per kata", "Harga coret + turun", "Ajakan pesan di akhir"],
    cocok: "UMKM, flash sale, launching, promo aplikasi & jasa",
    contoh: ["Kopi susu", "Skincare", "Flash sale", "Aplikasi"],
    prompt: "langsung pakai gaya Promo Produk & Iklan dari skill DentsWeb Motion.\nbikin iklan 9:16 15 detik untuk [Kopi Teras — kopi susu gula aren]. warna brand [hijau tua], logo dan foto produk terlampir. voiceover energik + efek suara.\n- produk jadi bintang di bawah cahaya studio, berputar pelan\n- kalimat dihentak per kata\n- harga [Rp 25.000 → Rp 18.000] turun di depan mata\n- penutup: jari mengetuk tombol \"Pesan\" + [handle/nomor]\njangan mengarang angka, rating, atau testimoni. kerjakan adegan 1 dulu.",
    fixes: [
      { t: "Produk kurang mewah", p: "produknya kurang mewah. tambah cahaya studio dari samping, pantulan di lantai, dan putaran pelan." },
      { t: "Teks kurang nendang", p: "teksnya kurang nendang. hentak per kata dengan skala besar dan efek suara di tiap kata penting." },
      { t: "Brand belum terasa", p: "warna dan font belum seperti brand-ku. pakai [#kode warna] dan font [nama font] di semua adegan." },
      { t: "Ajakan kurang jelas", p: "ajakan di akhir kurang jelas. tampilkan tombol besar \"Pesan sekarang\" + [nomor/handle] selama 2 detik." },
    ],
  },
];

/* ---------- MODE CERITA (lapisan cerita fiktif di atas gaya mana pun) ---------- */
window.OLM_STORY = {
  tagline: "Bukan gaya ke-8. Mode Cerita dipasang di atas gaya mana pun: gaya mengatur tampilannya, Mode Cerita mengatur alur, tokoh, shot, dan suaranya.",
  ciri: ["Hook di tengah kejadian", "Lembar tokoh (tokoh.md)", "Narator + suara tokoh", "Twist menyambung ke hook"],
  genres: [
    { g: "Horor, misteri", gaya: "Dunia 2D · noir", id: "dunia2d" },
    { g: "Dongeng, fabel", gaya: "Dunia 2D · cat air / ukiran", id: "dunia2d" },
    { g: "Drama, petualangan", gaya: "Dunia 2D · anime", id: "dunia2d" },
    { g: "Komedi, sekolah, kantor", gaya: "Kartun Cel Cerah", id: "kartun" },
    { g: "Kisah zaman dulu", gaya: "Sejarah 3D Sinematik", id: "sejarah" },
  ],
  prompt: "pakai mode cerita dari skill DentsWeb Motion, gaya [Dunia 2D varian noir].\nbikin cerita [horor] 9:16 sekitar [60] detik: [penjaga mercusuar melihat lampu yang sudah mati sepuluh tahun menyala lagi].\n- tokoh utama [Raka, 17 tahun, jaket kuning], tokoh kedua [kakeknya]\n- buka di tengah kejadian, bukan \"pada suatu hari\"\n- ending [twist] yang menyambung ke adegan pembuka\n- narator + suara tiap tokoh + suara latar [ombak dan angin]\ntulis tokoh.md dulu, lalu kirim gambar uji adegan 1 + close-up tokoh utama.",
  fixes: [
    { t: "Tokohnya beda-beda", p: "tokohnya terlihat beda di tiap adegan. ikuti tokoh.md persis: warna penanda, rambut, dan pakaian sama di semua adegan." },
    { t: "Twist kurang nendang", p: "twist-nya kurang nendang. tanam satu benda atau kalimat di adegan pembuka, lalu buka maknanya di twist." },
    { t: "Narator kebanyakan", p: "naratornya terlalu banyak menjelaskan. ganti kalimat yang menjelaskan hal yang sudah terlihat dengan gerak atau ekspresi tokoh." },
    { t: "Terasa datar", p: "ceritanya terasa datar. tambah satu rintangan sebelum klimaks, ganti shot tiap 2–4 detik, dan beri jeda hening 2 detik sebelum twist." },
    { t: "Lanjut ke Part 2", p: "bikin Part 2 dari cerita ini. pakai tokoh.md, gaya.md, dan suara yang sama. buka dengan rekap satu kalimat." },
  ],
};

window.OLM_OWN_STYLE = [
  { t: "Dari gambar yang kamu suka", d: "Lampirkan screenshot atau poster. Claude membaca cirinya lalu meracik versi baru.", p: "baca gaya gambar terlampir: kamera, cahaya, palet, tekstur, dan cara teksnya muncul. tulis jadi lembar gaya, lalu kirim gambar uji adegan 1 untuk topik [topikmu]" },
  { t: "Campur dua gaya", d: "Cara tercepat dapat gaya yang terasa baru.", p: "campur gaya [isometrik dibongkar] dengan [kolase kertas]. ambil sudut kamera dari yang pertama dan tekstur dari yang kedua. kirim gambar uji adegan 1" },
  { t: "Pakai warna brand-ku", d: "Satu langkah yang langsung membedakan videomu.", p: "terapkan warna brand-ku [#kode1, #kode2] dan font [nama font] ke gaya ini. sisanya tetap" },
  { t: "Kunci jadi gayamu", d: "Setelah cocok, simpan aturannya. Video berikutnya tinggal sebut namanya.", p: "gaya ini sudah pas. tulis semua aturannya ke GAYA-SAYA.md supaya video berikutnya cukup bilang \"pakai GAYA-SAYA.md\"" },
];

window.OLM_FAQ = [
  { q: "Aku nol soal animasi. Bisa ikut?", a: "Bisa. Materinya mulai dari menyiapkan Claude Code dan memasang skill, lalu langsung bikin video pertama yang sudah bersuara. Semuanya lewat chat." },
  { q: "Harus bisa coding atau punya After Effects?", a: "Tidak. Kamu cukup menulis permintaan dengan bahasa sehari-hari. Claude Code yang menulis kodenya dan merender MP4." },
  { q: "Apa saja yang perlu disiapkan?", a: "Laptop/PC (Mac atau Windows), akun Claude berbayar yang mendukung Claude Code, dan akun ElevenLabs (paket gratis cukup untuk mencoba)." },
  { q: "Bisa bikin selain explainer?", a: "Bisa: promo produk, iklan, intro kanal, kinetic typography, bumper, cerita fiktif (horor, misteri, dongeng, drama, sampai seri bersambung lewat Mode Cerita), dalam 87 gaya, sampai video YouTube panjang. Alurnya sama, tinggal ganti brief." },
  { q: "Perlu jago menulis prompt?", a: "Tidak. Ada 56 prompt siap tempel dan Racik Prompt — isi beberapa kolom, prompt langsung jadi." },
  { q: "Sekali bayar atau langganan?", a: "Sekali bayar, akses selamanya, termasuk update materi dan skill." },
  { q: "Kalau aku stuck, tanya ke siapa?", a: "Kirim DM ke Instagram DentsWeb Motion. Kami bantu jawab." },
  { q: "Aksesnya berapa lama?", a: "Selamanya. Selama kelas masih berjalan, kamu juga dapat update materi dan skill tanpa biaya tambahan." },
  { q: "Hasil videonya boleh dipakai untuk klien?", a: "Boleh. Video yang kamu buat sepenuhnya milikmu, termasuk untuk klien dan konten berbayar." },
];

/* ---------- GAMBAR KARTU RESEP GAYA ----------
   Cuplikan video kita sendiri untuk tiap resep utama (dipakai di menu Resep Gaya kelas). */
(() => {
  const T = { isometrik: "video/mesin-cuci-yt.jpg", sejarah: "video/menara-pisa-yt.jpg", tubuh: "video/jantung-yt.jpg", dunia2d: "video/danau-toba-yt.jpg", kartun: "video/bawang-yt.jpg", peta: "video/kalimantan-yt.jpg", promo: "gaya-promo.svg" };
  window.OLM_STYLES.forEach((s) => { if (T[s.id]) s.thumb = "assets/" + T[s.id]; });
})();

/* ---------- LOG UPDATE ----------
   Pembaruan kelas, TERBARU DI ATAS. Tambah entri baru di paling atas; beranda & menu
   otomatis menampilkan tanda BARU untuk murid yang belum membukanya.
   tag: BARU | VIDEO | SKILL | FITUR.  links: [teks, "#/rute"] */
window.OLM_UPDATES = [
  { id: "2026-11-24-efek", date: "24 November 2026", tag: "BARU", title: "Menu baru: Video Efek",
    items: [
      "Skill baru Video Efek: edit video kamu ngomong ke kamera lewat chat. 51 efek yang mengikuti wajah, dari kata raksasa di belakang badan, spotlight, zoom, sampai kartu centang dan grafik.",
      "Plus subtitle per kata bahasa Indonesia dan efek suara.",
      "Skill terpisah dari DentsWeb Motion: unduh zip-nya di menu Video Efek, lalu pasang dengan prompt yang ada di sana.",
    ],
    links: [["Buka Video Efek", "#/efek"]] },
  { id: "2026-11-17-galeri", date: "17 November 2026", tag: "BARU", title: "Skill v2.2: 80 gaya Galeri + Mode Cerita",
    items: [
      "Skill DentsWeb Motion v2.2.0: 80 gaya tambahan di Galeri Gaya (cat air, tinta Cina, wayang bayangan, ukiyo-e, RPG piksel, dan lainnya). Cari gayanya, salin prompt, ganti topik.",
      "Mode Cerita untuk cerita fiktif: horor, misteri, dongeng, drama, sampai seri bersambung, lengkap dengan suara tiap tokoh. Video baru G.2.",
      "Sudah punya skill versi lama? Unduh ulang di halaman Download, lalu kirim prompt ganti versi.",
    ],
    links: [["Buka Galeri Gaya", "#/gaya"], ["Tonton G.2", "#/kelas/g-2"], ["Download skill", "#/unduh"]] },
  { id: "2026-11-17-bebas", date: "17 November 2026", tag: "VIDEO", title: "Section Bebas Berkarya + Racik Prompt",
    items: [
      "Video B.1: racik prompt dari isi kepalamu sendiri, tanpa terpaku template.",
      "Video B.2: cara pakai Racik Prompt, isi kolom, salin, tempel ke Claude Code.",
    ],
    links: [["Tonton B.1", "#/kelas/b-1"], ["Buka Racik Prompt", "#/racik"]] },
  { id: "2026-11-16-kelas", date: "16 November 2026", tag: "VIDEO", title: "Semua video kelas tayang",
    items: [
      "Materi dasar 0.1 sampai 3.5: persiapan, pasang skill & ElevenLabs, sampai video pertamamu jadi MP4.",
      "Studi kasus S.1 dan S.2 dari proses asli: pasang skill, lalu video MCB dari brief sampai MP4.",
      "Section Revisi Sampai Puas R.1 sampai R.6: teks, gaya, suara, durasi & rasio, dan kalau hasilnya masih meleset.",
    ],
    links: [["Mulai dari 0.1", "#/kelas/0-1"], ["Tonton S.2", "#/kelas/s-2"]] },
  { id: "2026-11-skill-v2", date: "November 2026", tag: "SKILL", title: "Skill DentsWeb Motion v2",
    items: [
      "Skill ditulis ulang dengan 7 resep gaya bawaan: Isometrik Dibongkar, Sejarah 3D, Tubuh Manusia Anime, Dunia 2D, Kartun Cel, Peta Relief, dan Promo Produk.",
      "Gambar uji adegan 1 dibuat dulu, suara belakangan, jadi kredit ElevenLabs lebih hemat.",
    ],
    links: [["Buka Resep Gaya", "#/gaya"]] },
];
