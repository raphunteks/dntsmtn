export interface LessonItem {
  id: string;
  code: string;
  title: string;
  duration: string;
  type: string;
  youtubeId: string;
  summary: string[];
  tasks: string[];
  chapters: { time: string; title: string }[];
}

export interface ModuleItem {
  id: string;
  code: string;
  title: string;
  subtitle: string;
  description: string;
  lessons: LessonItem[];
}

export interface PromptItem {
  id: string;
  number: string;
  stage: "Brief" | "Naskah" | "Suara" | "Animasi" | "Revisi" | "Render";
  title: string;
  text: string;
  tags: string[];
}

export interface StyleItem {
  id: string;
  name: string;
  category: string;
  useCase: string;
  prompt: string;
  image: string;
  troubleshooting?: { problem: string; fixPrompt: string }[];
}

export interface KamusItem {
  id: string;
  term: string;
  category: string;
  definition: string;
  promptSyntax: string;
}

export interface EffectItem {
  id: string;
  name: string;
  category: string;
  description: string;
  promptSyntax: string;
}

export interface UpdateItem {
  id: string;
  date: string;
  tag: string;
  title: string;
  description: string;
  version?: string;
  downloadUrl?: string;
  installPrompt?: string;
}

export const lmsModules: ModuleItem[] = [
  {
    id: "modul-0",
    code: "0",
    title: "Mulai di sini",
    subtitle: "Pembuka",
    description: "Satu video singkat tentang cara belajar di kelas ini. Tonton sebelum yang lain.",
    lessons: [
      {
        id: "0-1",
        code: "0.1",
        title: "Selamat datang & cara belajar",
        duration: "1:16",
        type: "video pembuka",
        youtubeId: "c4bXBP8_Neo",
        chapters: [
          { time: "0:00", title: "Sapa & contoh hasil" },
          { time: "0:25", title: "Urutan belajar" },
          { time: "0:50", title: "Studi kasus" },
          { time: "1:05", title: "Penutup" },
        ],
        summary: [
          "Tonton semua video berurutan dulu, baru praktik.",
          "Jalur dasarnya: Persiapan → Pasang skill & suara → Video pertamamu.",
          "Masih bingung setelah materi dasar? Buka Studi Kasus: dari nol sampai MP4.",
        ],
        tasks: [
          "Tonton video ini sampai habis",
          "Lanjut ke 1.1 dan ikuti urutannya",
          "Tandai selesai tiap lesson yang sudah kamu tonton",
        ],
      },
    ],
  },
  {
    id: "modul-1",
    code: "1",
    title: "Persiapan",
    subtitle: "Modul 1",
    description: "Siapkan akun Claude dan buka Claude Code untuk pertama kali.",
    lessons: [
      {
        id: "1-1",
        code: "1.1",
        title: "Bikin akun Claude & pilih paket",
        duration: "0:44",
        type: "layar",
        youtubeId: "c4bXBP8_Neo",
        chapters: [
          { time: "0:00", title: "Buka claude.ai" },
          { time: "0:15", title: "Perbandingan paket" },
          { time: "0:30", title: "Login & otorisasi" },
        ],
        summary: [
          "Daftar akun di claude.ai menggunakan email aktif.",
          "Pilih paket yang mendukung Claude Code CLI.",
          "Simpan kredensial login dengan aman.",
        ],
        tasks: [
          "Buka claude.ai dan buat akun",
          "Verifikasi email konfirmasi",
          "Pastikan akun siap digunakan untuk CLI",
        ],
      },
      {
        id: "1-2",
        code: "1.2",
        title: "Install & buka Claude Code",
        duration: "0:53",
        type: "layar",
        youtubeId: "c4bXBP8_Neo",
        chapters: [
          { time: "0:00", title: "Buka Terminal / Command Prompt" },
          { time: "0:20", title: "Jalankan npm install -g @anthropic-ai/claude-code" },
          { time: "0:40", title: "Cek instalasi berhasil" },
        ],
        summary: [
          "Pastikan Node.js v18+ sudah terpasang di komputer.",
          "Install Claude Code via perintah global terminal.",
          "Login pertama kali dengan membuka link browser.",
        ],
        tasks: [
          "Install Claude Code di terminal",
          "Jalankan claude untuk login",
          "Ketik /help untuk tes respon",
        ],
      },
      {
        id: "1-3",
        code: "1.3",
        title: "Chat pertama & folder proyek",
        duration: "0:49",
        type: "chat",
        youtubeId: "c4bXBP8_Neo",
        chapters: [
          { time: "0:00", title: "Bikin folder proyek baru" },
          { time: "0:20", title: "Masuk ke folder via cd" },
          { time: "0:35", title: "Mulai percakapan pertama" },
        ],
        summary: [
          "Selalu buat folder terpisah untuk setiap proyek video.",
          "Buka terminal tepat di dalam folder proyek tersebut.",
          "Ketik salam pembuka untuk mengecek kesiapan AI.",
        ],
        tasks: [
          "Buat folder bernama video-pertama",
          "Buka Claude Code di dalam folder tersebut",
          "Kirim chat tes Halo",
        ],
      },
    ],
  },
  {
    id: "modul-2",
    code: "2",
    title: "Pasang skill & suara",
    subtitle: "Modul 2",
    description: "Semua instalasi di satu tempat, beres sebelum video pertama.",
    lessons: [
      {
        id: "2-1",
        code: "2.1",
        title: "Pasang skill DentsWeb Motion dari zip",
        duration: "0:48",
        type: "chat",
        youtubeId: "c4bXBP8_Neo",
        chapters: [
          { time: "0:00", title: "Unduh zip skill dari dashboard" },
          { time: "0:20", title: "Kirim prompt pasang skill" },
          { time: "0:35", title: "Verifikasi file SKILL.md" },
        ],
        summary: [
          "Unduh file dentsweb-motion-v2.3.0.zip dari tombol Download Skill.",
          "Jangan ekstrak zip, seret langsung ke chat Claude Code.",
          "Ketik: pasang skill dari zip ini.",
        ],
        tasks: [
          "Unduh dentsweb-motion.zip",
          "Seret file ke terminal Claude Code",
          "Cek konfirmasi skill aktif",
        ],
      },
      {
        id: "2-2",
        code: "2.2",
        title: "Bikin akun ElevenLabs",
        duration: "0:44",
        type: "layar",
        youtubeId: "c4bXBP8_Neo",
        chapters: [
          { time: "0:00", title: "Buka elevenlabs.io" },
          { time: "0:20", title: "Daftar akun gratis" },
          { time: "0:35", title: "Pilih suara narator bahasa Indonesia" },
        ],
        summary: [
          "Daftar akun gratis di elevenlabs.io.",
          "Dapatkan kuota karakter bulanan gratis.",
          "Pilih karakter suara favorit Anda.",
        ],
        tasks: [
          "Daftar di elevenlabs.io",
          "Coba dengarkan sampel suara Indonesia",
          "Simpan nama karakter suara pilihan",
        ],
      },
      {
        id: "2-3",
        code: "2.3",
        title: "Hubungkan plugin ElevenLabs (tanpa API key)",
        duration: "0:41",
        type: "layar",
        youtubeId: "c4bXBP8_Neo",
        chapters: [
          { time: "0:00", title: "Integrasi plugin audio" },
          { time: "0:20", title: "Setup voice generator" },
          { time: "0:35", title: "Tes suara 3 detik" },
        ],
        summary: [
          "Integrasi audio cerdas tanpa perlu repot copy-paste API key manual.",
          "Engine otomatis mengatur sinkronisasi durasi suara.",
          "Tes generator suara dengan 1 kalimat pendek.",
        ],
        tasks: [
          "Ikuti petunjuk konfigurasi plugin di chat",
          "Jalankan tes suara satu kalimat",
          "Dengarkan hasil audio preview",
        ],
      },
      {
        id: "2-4",
        code: "2.4",
        title: "Cek skill & plugin sudah aktif",
        duration: "0:46",
        type: "chat",
        youtubeId: "c4bXBP8_Neo",
        chapters: [
          { time: "0:00", title: "Kirim perintah cek status" },
          { time: "0:25", title: "Verifikasi checklist engine" },
          { time: "0:40", title: "Kesiapan masuk Modul 3" },
        ],
        summary: [
          "Ketik: cek kesiapan skill dan plugin.",
          "Pastikan status engine berstatus SIAP.",
          "Anda siap memproduksi video pertama.",
        ],
        tasks: [
          "Kirim perintah verifikasi",
          "Konfirmasi status centang hijau",
          "Tandai selesai lesson",
        ],
      },
    ],
  },
  {
    id: "modul-3",
    code: "3",
    title: "Video pertamamu",
    subtitle: "Modul 3",
    description: "Dari brief sampai MP4 bersuara, cukup ngobrol lewat chat AI.",
    lessons: [
      {
        id: "3-1",
        code: "3.1",
        title: "Brief 5 unsur yang wajib ada",
        duration: "1:02",
        type: "chat + suara",
        youtubeId: "c4bXBP8_Neo",
        chapters: [
          { time: "0:00", title: "5 unsur brief wajib" },
          { time: "0:30", title: "Contoh brief explainer 30 detik" },
          { time: "0:50", title: "Menghindari brief ambigu" },
        ],
        summary: [
          "5 unsur wajib: Jenis video, Topik/ide, Audiens, Durasi & rasio, Pilihan gaya.",
          "Gunakan formulir Racik Prompt untuk membuat brief otomatis.",
          "Biarkan AI mengajukan 3 opsi sebelum mulai coding.",
        ],
        tasks: [
          "Salin template brief dari Racik Prompt",
          "Ganti topik dengan idemu sendiri",
          "Kirim brief ke Claude Code",
        ],
      },
      {
        id: "3-2",
        code: "3.2",
        title: "Pilih gaya & cek gambar uji adegan 1",
        duration: "0:47",
        type: "chat",
        youtubeId: "c4bXBP8_Neo",
        chapters: [
          { time: "0:00", title: "Meninjau 3 opsi gaya" },
          { time: "0:20", title: "Membuka file gambar uji adegan 1" },
          { time: "0:35", title: "Menyetujui arah visual" },
        ],
        summary: [
          "Claude akan membuatkan gambar uji adegan pertama terlebih dahulu.",
          "Buka file HTML/PNG untuk memastikan gaya visual sudah sesuai selera.",
          "Ketik 'Lanjut' jika sudah puas dengan visualnya.",
        ],
        tasks: [
          "Buka hasil gambar uji adegan 1",
          "Periksa palet warna dan komposisi",
          "Ketik 'Lanjut ke naskah dan suara'",
        ],
      },
      {
        id: "3-3",
        code: "3.3",
        title: "Naskah, voiceover & efek suara",
        duration: "0:52",
        type: "chat + suara",
        youtubeId: "c4bXBP8_Neo",
        chapters: [
          { time: "0:00", title: "Struktur naskah per adegan" },
          { time: "0:25", title: "Generate voiceover otomatis" },
          { time: "0:40", title: "Penempatan sound effect (SFX)" },
        ],
        summary: [
          "Naskah dipecah otomatis per kalimat untuk sinkronisasi waktu.",
          "Voiceover dirender dengan jeda napas natural.",
          "Efek suara (whoosh, pop, click) dipasang tepat saat elemen visual bergerak.",
        ],
        tasks: [
          "Dengarkan hasil audio naskah per adegan",
          "Periksa jeda timing suara",
          "Ketik 'Lanjut ke animasi'",
        ],
      },
      {
        id: "3-4",
        code: "3.4",
        title: "Preview & revisi satu kalimat",
        duration: "0:47",
        type: "chat",
        youtubeId: "c4bXBP8_Neo",
        chapters: [
          { time: "0:00", title: "Buka preview interaktif di browser" },
          { time: "0:20", title: "Revisi satu kalimat yang tepat sasaran" },
          { time: "0:35", title: "Cek hasil revisi instan" },
        ],
        summary: [
          "Buka file preview di browser untuk melihat gerak animasi real-time.",
          "Revisi cukup 1 kalimat: 'ganti warna latar jadi biru gelap'.",
          "Tidak perlu mengulang pembuatan video dari nol.",
        ],
        tasks: [
          "Buka preview video di browser",
          "Lakukan 1 revisi kecil lewat chat",
          "Pastikan animasi berjalan mulus",
        ],
      },
      {
        id: "3-5",
        code: "3.5",
        title: "Render MP4 9:16 & 16:9",
        duration: "0:49",
        type: "chat",
        youtubeId: "c4bXBP8_Neo",
        chapters: [
          { time: "0:00", title: "Perintah render MP4" },
          { time: "0:25", title: "Pilihan format 9:16 vs 16:9" },
          { time: "0:40", title: "Membuka file video final" },
        ],
        summary: [
          "Ketik: render jadi MP4 9:16 untuk Reels/Shorts.",
          "Engine merender frame demi frame dengan audio termuxing otomatis.",
          "Video MP4 siap diupload ke media sosial.",
        ],
        tasks: [
          "Jalankan render MP4 pertama Anda",
          "Putar file MP4 di media player",
          "Selamat! Video motion pertama Anda selesai",
        ],
      },
    ],
  },
  {
    id: "modul-s",
    code: "S",
    title: "Studi Kasus",
    subtitle: "Studi Kasus Rilis Bertahap",
    description: "Rekaman utuh dari tim DentsWeb Motion — prompt, balasan Claude, dan waktunya asli dari nol sampai jadi.",
    lessons: [
      {
        id: "s-1",
        code: "S.1",
        title: "Studi kasus: pasang skill & ElevenLabs",
        duration: "2:04",
        type: "rekaman utuh",
        youtubeId: "c4bXBP8_Neo",
        chapters: [
          { time: "0:00", title: "Uncut setup walkthrough" },
          { time: "1:00", title: "Mengatasi kendala koneksi" },
          { time: "1:45", title: "Pengecekan akhir" },
        ],
        summary: [
          "Rekaman layar tanpa potongan cara memasang skill dalam kondisi nyata.",
          "Lihat bagaimana tim menangani kendala teknis yang mungkin muncul.",
        ],
        tasks: ["Tonton rekaman studi kasus", "Bandingkan dengan hasil setup lokal Anda"],
      },
      {
        id: "s-2",
        code: "S.2",
        title: "Studi kasus: video pertama dari brief sampai MP4",
        duration: "2:35",
        type: "rekaman utuh",
        youtubeId: "c4bXBP8_Neo",
        chapters: [
          { time: "0:00", title: "Pengetikan brief nyata" },
          { time: "1:00", title: "Proses pembuatan visual adegan" },
          { time: "2:00", title: "Render akhir ke MP4" },
        ],
        summary: [
          "Saksikan proses pembuatan video utuh dalam durasi 2 menit.",
          "Pelajari gaya komunikasi efektif dengan AI agar hasil presisi.",
        ],
        tasks: ["Tonton alur kerja lengkap", "Praktikkan pola brief pada proyek Anda"],
      },
    ],
  },
  {
    id: "modul-r",
    code: "R",
    title: "Revisi Sampai Puas",
    subtitle: "Modul Revisi",
    description: "Hasil belum sreg? Video dari Studi Kasus direvisi sungguhan: teks, gaya, warna, suara, sampai rasio 9:16.",
    lessons: [
      {
        id: "r-1",
        code: "R.1",
        title: "Pola revisi yang langsung kena",
        duration: "0:50",
        type: "chat",
        youtubeId: "c4bXBP8_Neo",
        chapters: [{ time: "0:00", title: "Pola prompt revisi presisi" }],
        summary: ["Sebut adegan yang mau diubah, sebut elemennya, lalu sebut hasil yang diinginkan."],
        tasks: ["Pelajari 3 contoh kalimat revisi efektif"],
      },
      {
        id: "r-2",
        code: "R.2",
        title: "Ganti teks, caption & warna",
        duration: "0:50",
        type: "chat",
        youtubeId: "c4bXBP8_Neo",
        chapters: [{ time: "0:00", title: "Mengubah tipografi & palet" }],
        summary: ["Cara mengubah font, ukuran teks penekanan, dan warna aksen secara serentak."],
        tasks: ["Coba ubah warna aksen video Anda"],
      },
      {
        id: "r-3",
        code: "R.3",
        title: "Ganti gaya visual (termasuk 3D)",
        duration: "0:50",
        type: "chat",
        youtubeId: "c4bXBP8_Neo",
        chapters: [{ time: "0:00", title: "Switch gaya antar adegan" }],
        summary: ["Mengubah gaya dari 2D flat ke isometrik 3D tanpa merombak naskah audio."],
        tasks: ["Eksperimen ganti gaya pada proyek Anda"],
      },
      {
        id: "r-4",
        code: "R.4",
        title: "Ganti suara & efek suara",
        duration: "0:55",
        type: "chat + suara",
        youtubeId: "c4bXBP8_Neo",
        chapters: [{ time: "0:00", title: "Remixing audio & narator" }],
        summary: ["Mengganti karakter suara narator dan menyesuaikan volume musik latar."],
        tasks: ["Coba ganti karakter suara audio"],
      },
      {
        id: "r-5",
        code: "R.5",
        title: "Ubah durasi & rasio 9:16",
        duration: "0:54",
        type: "chat",
        youtubeId: "c4bXBP8_Neo",
        chapters: [{ time: "0:00", title: "Adaptasi rasio multi-platform" }],
        summary: ["Mengubah video horizontal 16:9 menjadi video vertikal 9:16 otomatis."],
        tasks: ["Render ulang video ke format vertikal"],
      },
      {
        id: "r-6",
        code: "R.6",
        title: "Kalau hasilnya masih meleset",
        duration: "0:51",
        type: "chat",
        youtubeId: "c4bXBP8_Neo",
        chapters: [{ time: "0:00", title: "Troubleshooting & hard reset" }],
        summary: ["Tips reset adegan spesifik tanpa merusak adegan lain yang sudah bagus."],
        tasks: ["Pahami cara rollback adegan"],
      },
    ],
  },
  {
    id: "modul-b",
    code: "B",
    title: "Bebas Berkarya",
    subtitle: "Bebas Berkarya",
    description: "Alurnya sudah kamu kuasai, sekarang bebas: racik prompt untuk video apa pun yang ada di kepalamu.",
    lessons: [
      {
        id: "b-1",
        code: "B.1",
        title: "Bebas bikin apa aja: racik prompt dari isi kepalamu",
        duration: "1:45",
        type: "racik prompt",
        youtubeId: "c4bXBP8_Neo",
        chapters: [{ time: "0:00", title: "Menerjemahkan imajinasi ke prompt" }],
        summary: ["Cara mengubah ide mentah di kepala menjadi formula prompt terstruktur."],
        tasks: ["Buat 1 ide video orisinal Anda"],
      },
      {
        id: "b-2",
        code: "B.2",
        title: "Cara pakai Racik Prompt: isi, salin, tempel ke Claude Code",
        duration: "0:54",
        type: "racik prompt",
        youtubeId: "c4bXBP8_Neo",
        chapters: [{ time: "0:00", title: "Workflow generator ke terminal" }],
        summary: ["Menggunakan dashboard Racik Prompt untuk mempercepat waktu produksi hingga 3x."],
        tasks: ["Gunakan Racik Prompt untuk proyek berikutnya"],
      },
    ],
  },
  {
    id: "modul-g",
    code: "G",
    title: "Resep Gaya",
    subtitle: "Resep Gaya",
    description: "Pakai rasa gaya dari seri DentsWeb Motion, lalu racik gayamu sendiri.",
    lessons: [
      {
        id: "g-1",
        code: "G.1",
        title: "Cara pakai Resep Gaya",
        duration: "0:51",
        type: "chat",
        youtubeId: "c4bXBP8_Neo",
        chapters: [{ time: "0:00", title: "Eksplorasi katalog 88 gaya" }],
        summary: ["Cara memilih gaya visual yang sesuai dengan persona audiens Anda."],
        tasks: ["Buka tab Resep Gaya dan pilih 3 favorit"],
      },
      {
        id: "g-2",
        code: "G.2",
        title: "Mode Cerita: bikin cerita fiktif",
        duration: "1:59",
        type: "chat + suara",
        youtubeId: "c4bXBP8_Neo",
        chapters: [{ time: "0:00", title: "Storytelling, tokoh & alur drama" }],
        summary: ["Mengaktifkan Mode Cerita untuk konten horor, dongeng, dan serial bersambung."],
        tasks: ["Buat skrip cerita fiktif 3 babak"],
      },
    ],
  },
];

export const lmsPrompts: PromptItem[] = [
  {
    id: "p-01",
    number: "#01",
    stage: "Brief",
    title: "Explainer edukasi",
    text: "bikin explainer 60 detik: kenapa langit berwarna biru? untuk pelajar SMP, 9:16 untuk Reels. voiceover suara hangat + efek suara. tawarkan 3 gaya visual dulu.",
    tags: ["edukasi", "explainer", "reels"],
  },
  {
    id: "p-02",
    number: "#02",
    stage: "Brief",
    title: "Promo produk UMKM",
    text: "bikin video promo 20 detik untuk Keripik Bu Ani, target ibu muda, 9:16. pakai voiceover dan efek suara. logo dan foto produk saya lampirkan.",
    tags: ["promo", "umkm", "iklan"],
  },
  {
    id: "p-03",
    number: "#03",
    stage: "Brief",
    title: "Iklan 15 detik, 3 keunggulan",
    text: "bikin iklan 15 detik untuk [nama produk]. tonjolkan 3 keunggulannya, 9:16 untuk Reels dan TikTok, akhiri dengan ajakan beli diskon 30%.",
    tags: ["iklan", "tiktok", "penjualan"],
  },
  {
    id: "p-04",
    number: "#04",
    stage: "Brief",
    title: "Intro kanal YouTube",
    text: "bikin intro kanal 8 detik untuk channel [nama channel] tentang [topik], 16:9, energik, diakhiri logo reveal. efek suara saja tanpa narasi.",
    tags: ["intro", "youtube", "logo"],
  },
  {
    id: "p-05",
    number: "#05",
    stage: "Brief",
    title: "Kinetic typography",
    text: "bikin kinetic typography 15 detik dari kalimat: [kalimatmu]. huruf tebal bergaya editorial modern, 9:16, efek suara di setiap kata penting.",
    tags: ["typography", "reels", "teks"],
  },
  {
    id: "p-06",
    number: "#06",
    stage: "Brief",
    title: "Promo aplikasi mobile",
    text: "bikin video promo 30 detik untuk aplikasi [nama aplikasi], tampilkan mockup layar smartphone 3D melayang, transisi clean dan modern.",
    tags: ["aplikasi", "saas", "mockup"],
  },
  {
    id: "p-07",
    number: "#07",
    stage: "Brief",
    title: "Flash sale countdown",
    text: "bikin video bumper flash sale 10 detik, animasi angka hitung mundur dramatis, teks besar menyala, 9:16.",
    tags: ["promo", "diskon", "urgency"],
  },
  {
    id: "p-08",
    number: "#08",
    stage: "Brief",
    title: "Fakta sejarah singkat",
    text: "bikin video fakta sejarah 45 detik: Borobudur ternyata dibangun di atas bukit, gaya Sejarah 3D Sinematik, narasi berwibawa.",
    tags: ["sejarah", "3d", "sinematik"],
  },
  {
    id: "p-16",
    number: "#16",
    stage: "Naskah",
    title: "Naskah per adegan 3-babak",
    text: "susun naskah 3 babak untuk topik [topik]: Babak 1 (Hook penasaran 3 detik), Babak 2 (Penjelasan visual mudah dipahami), Babak 3 (Konklusi tak terduga).",
    tags: ["naskah", "storyboard"],
  },
  {
    id: "p-17",
    number: "#17",
    stage: "Naskah",
    title: "5 hook penahan scroll",
    text: "berikan 5 opsi hook pembuka 3 detik pertama yang sangat kuat untuk menahan penonton agar tidak scroll video Reels ini.",
    tags: ["hook", "retensi"],
  },
  {
    id: "p-26",
    number: "#26",
    stage: "Suara",
    title: "Generate voiceover natural",
    text: "generate voiceover untuk naskah ini menggunakan suara [nama karakter], intonasi ramah dan santai dengan jeda napas 0.3 detik antar kalimat.",
    tags: ["voiceover", "audio"],
  },
  {
    id: "p-27",
    number: "#27",
    stage: "Suara",
    title: "Sinkronisasi sound effect",
    text: "pasang sound effect pop ringan saat teks muncul, dan swoosh lembut saat kamera berpindah sudut pandang pada detik ke-5.",
    tags: ["sfx", "audio"],
  },
  {
    id: "p-36",
    number: "#36",
    stage: "Animasi",
    title: "Gaya Isometrik Dibongkar",
    text: "buat visual dengan gaya Isometrik Dibongkar: bagian luar mesin terbuka perlahan memperlihatkan roda gigi dan komponen internal berputar halus.",
    tags: ["isometrik", "3d"],
  },
  {
    id: "p-46",
    number: "#46",
    stage: "Revisi",
    title: "Ganti warna latar",
    text: "pada adegan 2, ubah warna latar belakang menjadi biru dongker gelap (#0B192C) agar teks putih terlihat jauh lebih kontras.",
    tags: ["revisi", "warna"],
  },
  {
    id: "p-53",
    number: "#53",
    stage: "Render",
    title: "Render MP4 9:16 resolusi tinggi",
    text: "render seluruh adegan menjadi file MP4 format 9:16 (1080x1920) 30fps dengan audio jernih dan subtitle per kata siap tayang.",
    tags: ["render", "mp4"],
  },
];

export const lmsStyles: StyleItem[] = [
  {
    id: "isometrik",
    name: "Isometrik Dibongkar",
    category: "Material & 3D",
    useCase: "Cara kerja mesin, teknologi, anatomi benda, gadget",
    prompt: "buat visual gaya Isometrik Dibongkar: objek teknik dipotong melintang memperlihatkan komponen dalam dengan grid blueprint presisi.",
    image: "/assets/dentsweb/sinematik.jpg",
    troubleshooting: [
      {
        problem: "Komponen terlihat terlalu rumit atau menumpuk",
        fixPrompt: "sederhanakan jumlah komponen yang dibongkar menjadi 3 bagian utama saja.",
      },
    ],
  },
  {
    id: "sejarah-3d",
    name: "Sejarah 3D Sinematik",
    category: "Sinema & Era",
    useCase: "Candi Borobudur, Menara Pisa, kapal kuno, peristiwa masa lampau",
    prompt: "buat visual gaya Sejarah 3D Sinematik: pencahayaan dramatis golden hour, tekstur batu kuno realistis, kamera drone mengelilingi bangunan.",
    image: "/assets/dentsweb/cat-air.jpg",
  },
  {
    id: "tubuh-anime",
    name: "Tubuh Manusia Anime",
    category: "Kartun & Anime",
    useCase: "Detak jantung, sistem saraf, sel darah, metabolisme",
    prompt: "buat visual gaya Tubuh Manusia Anime: sel dan pembuluh darah dengan glow neon estetik, garis tepi tajam bergaya anime edukatif.",
    image: "/assets/dentsweb/clay.jpg",
  },
  {
    id: "kartun-flat",
    name: "Kartun Flat Minimalis",
    category: "Cetak & Grafis",
    useCase: "Tips finansial, penjelasan psikologi, video explainer ramah",
    prompt: "buat visual gaya Kartun Flat Minimalis: warna pastel hangat, bentuk geometris bersih tanpa bayangan berat, karakter ekspresif.",
    image: "/assets/dentsweb/kartun-flat.jpg",
  },
  {
    id: "panel-komik",
    name: "Panel Komik Strip",
    category: "Gambar Tangan",
    useCase: "Cerita lucu, dialog tokoh, komedi, edukasi santai",
    prompt: "buat visual gaya Panel Komik Strip: garis tinta bertekstur, balon kata dinamis, efek teks suara BOOM dan WHOOSH bergaya pop art.",
    image: "/assets/dentsweb/komik.jpg",
  },
  {
    id: "lowpoly",
    name: "Low-poly 3D Geometri",
    category: "Material & 3D",
    useCase: "Lanskap alam, perkotaan modern, game explainer",
    prompt: "buat visual gaya Low-poly 3D: poligon bersih bersudut tegas, pencahayaan studio lembut, miniatur diorama melayang.",
    image: "/assets/dentsweb/lowpoly.jpg",
  },
  {
    id: "pixel",
    name: "Pixel 8-Bit Arkade",
    category: "Gim",
    useCase: "Nostalgia game retro, strategi bisnis, gamifikasi",
    prompt: "buat visual gaya Pixel 8-Bit Arkade: resolusi grid piksel klasik, palet warna Game Boy / NES, animasi sprite berkarakter.",
    image: "/assets/dentsweb/pixel.jpg",
  },
  {
    id: "synthwave",
    name: "Retro Synthwave Neon",
    category: "Sinema & Era",
    useCase: "Musik, masa depan futuristik 80-an, coding",
    prompt: "buat visual gaya Retro Synthwave: grid neon ungu dan magenta membentang ke horizon, matahari terbenam kawat, efek kaset VHS.",
    image: "/assets/dentsweb/retro.jpg",
  },
];

export const lmsKamus: KamusItem[] = [
  {
    id: "k-1",
    term: "Explainer",
    category: "Jenis video",
    definition: "Video pendek yang menjelaskan satu hal spesifik menggunakan gambar bergerak dan narasi padat.",
    promptSyntax: "bikin explainer 30 detik tentang [topik], format 9:16",
  },
  {
    id: "k-2",
    term: "Kinetic Typography",
    category: "Jenis video",
    definition: "Animasi yang tokoh utamanya adalah teks, bergerak mengikuti irama dan tekanan kata pada voiceover.",
    promptSyntax: "buat kinetic typography dinamis dari kalimat ini: [teks]",
  },
  {
    id: "k-3",
    term: "Bumper",
    category: "Jenis video",
    definition: "Potongan animasi sangat pendek (3–8 detik) di awal atau akhir video sebagai penegasan identitas brand.",
    promptSyntax: "akhiri video dengan bumper logo reveal 3 detik",
  },
  {
    id: "k-4",
    term: "Match Cut",
    category: "Transisi",
    definition: "Perpindahan adegan di mana bentuk objek di akhir adegan pertama persis sama dengan objek di awal adegan kedua.",
    promptSyntax: "gunakan transisi match cut dari bentuk koin menjadi roda jam tangan",
  },
  {
    id: "k-5",
    term: "Camera Pan",
    category: "Gerakan kamera",
    definition: "Gerakan lensa kamera menoleh secara horizontal ke kiri atau ke kanan mengikuti alur cerita.",
    promptSyntax: "kamera panning halus dari kiri ke kanan memperlihatkan kota",
  },
];

export const lmsEffects: EffectItem[] = [
  {
    id: "e-1",
    name: "RGB Split Glitch",
    category: "Distortion",
    description: "Memecah kanal warna Merah, Hijau, dan Biru sesaat saat terjadi dentuman beat atau transisi.",
    promptSyntax: "/efek beri distorsi RGB split glitch 0.2 detik saat transisi",
  },
  {
    id: "e-2",
    name: "VHS Retro Tape 1995",
    category: "Nostalgia",
    description: "Garis scanline CRT, gangguan tracking pita kaset, dan teks timecode hijau di pojok kiri atas.",
    promptSyntax: "/efek terapkan filter kaset VHS lawas dengan garis tracking",
  },
  {
    id: "e-3",
    name: "Film Grain 35mm",
    category: "Cinematic",
    description: "Tekstur bintik film analog organik untuk menghilangkan kesan digital kaku.",
    promptSyntax: "/efek tambahkan tekstur grain film 35mm tipis di seluruh video",
  },
  {
    id: "e-4",
    name: "Zoom Blur Punch",
    category: "Motion",
    description: "Hentakan zoom cepat yang mengaburkan tepi frame untuk memberi tekanan emosi kuat.",
    promptSyntax: "/efek berikan zoom blur punch saat kata penting diucapkan",
  },
];

export const lmsUpdates: UpdateItem[] = [
  {
    id: "u-1",
    date: "25 November 2026",
    tag: "SKILL UPDATE",
    title: "Rilis DentsWeb Motion v2.4.0",
    description: "Engine diperbarui dengan nama resmi DentsWeb Motion. Menambahkan resep Bikin dari Nol, integrasi ElevenLabs tanpa API key, dan 10 walking cycle studio presets.",
    version: "v2.4.0",
    installPrompt: "Pasang skill DentsWeb Motion v2.4.0 dari file zip ini tanpa diekstrak, lalu verifikasi file SKILL.md dan plugin suara ElevenLabs sudah aktif.",
  },
  {
    id: "u-2",
    date: "24 November 2026",
    tag: "ADDON",
    title: "Modul Video Efek 51 Presets",
    description: "Rilis paket addon Video Efek terpisah untuk mengedit video rekaman wajah langsung lewat chat AI.",
  },
  {
    id: "u-3",
    date: "20 November 2026",
    tag: "FITUR",
    title: "Pembaruan Galeri 88 Resep Gaya",
    description: "Penambahan katalog gaya visual tradisional Asia, ukiyo-e, wayang bayangan, dan teknik stopmotion clay.",
  },
];
