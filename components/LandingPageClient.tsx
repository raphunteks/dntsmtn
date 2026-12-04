"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Download, Monitor, Sparkles, Layers, Cpu, Volume2, ShieldCheck, Play, Check, ChevronLeft, ChevronRight, RotateCw, Tag, ArrowRight, CheckCircle2, Lock, QrCode, ExternalLink, X, Zap } from "lucide-react";
import { CmsData } from "@/lib/db/schema";
import { TurnstileWidget, isTurnstileClientEnabled } from "@/components/security/TurnstileWidget";

interface VideoModalData {
  yt: string;
  title: string;
  isWide?: boolean;
}

interface StyleItem {
  src: string;
  n: string;
  full?: string;
}

interface HowMessage {
  w: string;
  text: string;
  hasWave?: boolean;
  isRend?: boolean;
}

interface HowStep {
  t: string;
  d: string;
  m: HowMessage[];
}

export function LandingPageClient({ initialData }: { initialData: CmsData }) {
  const [data, setData] = useState<CmsData>(initialData);
  const activeMode = data.settings.activeLandingMode || "skill";

  // Re-sync with live CMS / Redis on mount
  useEffect(() => {
    fetch("/api/cms")
      .then((res) => res.json())
      .then((json) => {
        if (json.ok && json.data) {
          setData(json.data);
        }
      })
      .catch(() => {});
  }, []);

  // Navigation & Timecode
  const [timecode, setTimecode] = useState("00:00");
  const [scrollProgress, setScrollProgress] = useState(0);
  const [theme, setTheme] = useState<"light" | "dark">("light");

  const mainRef = useRef<HTMLElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const trkRef = useRef<SVGPathElement>(null);
  const inkRef = useRef<SVGPathElement>(null);
  const tipRef = useRef<SVGCircleElement>(null);
  const haloRef = useRef<SVGCircleElement>(null);
  const totalRef = useRef<number>(0);
  const samplesRef = useRef<[number, number][]>([]);

  // 10 DentsWeb Studio Presets
  const dentswebPresets = [
    { id: "cat-air", name: "Cat Air Artistik", file: "cat-air.mp4", thumb: "cat-air.jpg", tag: "Artistik · 0:45" },
    { id: "clay", name: "Clay Stopmotion", file: "clay.mp4", thumb: "clay.jpg", tag: "Stopmotion · 0:38" },
    { id: "kartun-flat", name: "Kartun Flat Minimalis", file: "kartun-flat.mp4", thumb: "kartun-flat.jpg", tag: "Kartun · 0:42" },
    { id: "komik", name: "Panel Komik Strip", file: "komik.mp4", thumb: "komik.jpg", tag: "Komik · 0:40" },
    { id: "lowpoly", name: "Low-poly 3D Geometri", file: "lowpoly.mp4", thumb: "lowpoly.jpg", tag: "3D Clean · 0:50" },
    { id: "papan-sains", name: "Papan Sains & Sketsa", file: "papan-sains.mp4", thumb: "papan-sains.jpg", tag: "Edukasi · 0:46" },
    { id: "pixel", name: "Pixel 8-Bit Arkade", file: "pixel.mp4", thumb: "pixel.jpg", tag: "Retro Gaming · 0:35" },
    { id: "retro", name: "Retro Synthwave Neon", file: "retro.mp4", thumb: "retro.jpg", tag: "Synthwave · 0:48" },
    { id: "sinematik", name: "Sinematik Blueprint", file: "sinematik.mp4", thumb: "sinematik.jpg", tag: "Blueprint · 0:52" },
    { id: "stickman", name: "Stickman Relatable", file: "stickman.mp4", thumb: "stickman.jpg", tag: "Humor · 0:30" },
  ];
  const [curPresetIdx, setCurPresetIdx] = useState(0);

  // SumoPod QRIS & Checkout State (Gbr 1-7)
  const [checkoutName, setCheckoutName] = useState("");
  const [checkoutEmail, setCheckoutEmail] = useState("");
  const [checkoutPhone, setCheckoutPhone] = useState("");
  const [couponCode, setCouponCode] = useState("");
  const [discountApplied, setDiscountApplied] = useState<{
    valid: boolean;
    discountPercent?: number;
    finalPrice?: number;
    discountAmount?: number;
    reason?: string;
    code?: string;
  } | null>(null);
  const [couponLoading, setCouponLoading] = useState(false);
  const [orderLoading, setOrderLoading] = useState(false);
  const [orderModal, setOrderModal] = useState<{
    orderId: string;
    amount: number;
    fee?: number;
    netAmount?: number;
    paymentLinkUrl: string;
    status: string;
  } | null>(null);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [checkoutTurnstileToken, setCheckoutTurnstileToken] = useState("");
  const [checkoutTurnstileReset, setCheckoutTurnstileReset] = useState(0);

  // Live SumoPod Payment Verification States
  const [paymentVerified, setPaymentVerified] = useState(false);
  const [checkingPayment, setCheckingPayment] = useState(false);
  const [paymentError, setPaymentError] = useState<string | null>(null);

  // Lock body scroll and auto-poll SumoPod payment status
  useEffect(() => {
    if (!orderModal) {
      if (typeof document !== "undefined") document.body.style.overflow = "";
      setPaymentVerified(false);
      setPaymentError(null);
      return;
    }

    if (typeof document !== "undefined") document.body.style.overflow = "hidden";

    // Auto-poll status every 3.5s
    const pollInterval = setInterval(async () => {
      try {
        const res = await fetch(`/api/payment/status?orderId=${encodeURIComponent(orderModal.orderId)}`);
        const json = await res.json();
        if (json.ok && json.isPaid) {
          setPaymentVerified(true);
          setPaymentError(null);
          clearInterval(pollInterval);
        }
      } catch {
        // Background polling fallback
      }
    }, 3500);

    return () => {
      clearInterval(pollInterval);
      if (typeof document !== "undefined") document.body.style.overflow = "";
    };
  }, [orderModal]);

  const handleCheckPaymentAndProceed = async () => {
    if (!orderModal) return;
    setCheckingPayment(true);
    setPaymentError(null);

    try {
      const res = await fetch(`/api/payment/status?orderId=${encodeURIComponent(orderModal.orderId)}`);
      const json = await res.json();

      if (json.ok && json.isPaid) {
        setPaymentVerified(true);
        window.location.href = `/register?step=set_password&email=${encodeURIComponent(checkoutEmail)}&name=${encodeURIComponent(checkoutName)}&phone=${encodeURIComponent(checkoutPhone)}&orderId=${encodeURIComponent(orderModal.orderId)}`;
      } else {
        setPaymentError("⚠️ Pembayaran QRIS belum terkonfirmasi oleh SumoPod. Silakan scan QRIS di aplikasi e-wallet/bank Anda terlebih dahulu, lalu klik periksa kembali.");
      }
    } catch {
      setPaymentError("Gagal menghubungi server verifikasi pembayaran.");
    } finally {
      setCheckingPayment(false);
    }
  };

  const handleApplyLandingCoupon = async () => {
    if (!couponCode.trim()) return;
    setCouponLoading(true);
    setCheckoutError(null);
    try {
      const res = await fetch(`/api/discounts?code=${encodeURIComponent(couponCode.trim())}`);
      const json = await res.json();
      if (json.ok) {
        setDiscountApplied({ ...json, code: couponCode.trim().toUpperCase() });
      } else {
        setDiscountApplied({ valid: false, reason: json.reason || "Kupon diskon tidak berlaku." });
      }
    } catch {
      setDiscountApplied({ valid: false, reason: "Gagal memverifikasi kupon." });
    } finally {
      setCouponLoading(false);
    }
  };

  const handleCreateSumopodOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setCheckoutError(null);
    if (!checkoutName.trim() || !checkoutEmail.trim()) {
      setCheckoutError("Mohon lengkapi nama lengkap dan alamat email Anda.");
      return;
    }
    if (isTurnstileClientEnabled() && !checkoutTurnstileToken) {
      setCheckoutError("Harap centang verifikasi keamanan Cloudflare terlebih dahulu.");
      return;
    }
    setOrderLoading(true);
    try {
      const res = await fetch("/api/payment/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: checkoutName,
          email: checkoutEmail,
          phone: checkoutPhone,
          couponCode: discountApplied?.valid ? discountApplied.code : undefined,
          turnstileToken: checkoutTurnstileToken || undefined,
        }),
      });
      const json = await res.json();
      if (json.ok && json.data) {
        setCheckoutTurnstileToken("");
        setCheckoutTurnstileReset((n) => n + 1);
        setOrderModal({
          orderId: json.data.orderId,
          amount: Math.round(Number(json.data.amount || 0)),
          fee: Math.round(Number(json.data.fee || 0)),
          netAmount: Math.round(Number(json.data.netAmount || json.data.amount || 0)),
          paymentLinkUrl: json.data.paymentLinkUrl,
          status: json.data.status,
        });
      } else {
        setCheckoutTurnstileToken("");
        setCheckoutTurnstileReset((n) => n + 1);
        setCheckoutError(json.message || "Gagal membuat pesanan QRIS SumoPod.");
      }
    } catch {
      setCheckoutError("Terjadi kesalahan koneksi saat memproses pesanan.");
    } finally {
      setOrderLoading(false);
    }
  };

  // Hero State for Skill Mode
  const ideas = [
    { chip: "Mesin cuci", q: "bikin explainer: gimana mesin cuci memeras baju?", t: "Gimana mesin cuci memeras baju?", gaya: "Isometrik Dibongkar", d: "0:52", vid: true, ph: "atm-short.jpg", yt: "ISVM9gDjMf0" },
    { chip: "Menara Pisa", q: "kenapa Menara Pisa miring? pakai gaya sejarah 3D", t: "Kenapa Menara Pisa miring?", gaya: "Sejarah 3D Sinematik", d: "0:51", img: "menara-pisa-yt.jpg", ph: "mercusuar-short.jpg", yt: "dcR-pfH8zIQ" },
    { chip: "Jantung", q: "jantung berdetak 100 ribu kali sehari, gaya anime", t: "Jantung berdetak 100 ribu kali sehari", gaya: "Tubuh Manusia Anime", d: "0:43", img: "jantung-yt.jpg", ph: "lambung-short.jpg", yt: "jzolVSm5fB4" },
    { chip: "Bawang", q: "kenapa bawang bikin nangis? kartun yang cerah ya", t: "Kenapa bawang bikin nangis?", gaya: "Kartun Cel Cerah", d: "0:38", img: "bawang-yt.jpg", ph: "kampung-hujan-short.jpg", yt: "4AuuxQw9v3I" },
    { chip: "Kalimantan", q: "dulu bisa jalan kaki ke Kalimantan, pakai peta relief", t: "Dulu bisa jalan kaki ke Kalimantan", gaya: "Peta Relief Sinematik", d: "0:46", img: "kalimantan-yt.jpg", ph: "wallace-short.jpg", yt: "ARK7bSqQZ_g" },
  ];
  const [curIdea, setCurIdea] = useState(0);
  const [askText, setAskText] = useState(ideas[0].q);
  const [activeWordIdx, setActiveWordIdx] = useState(0);

  // Hasil / Reel State
  const shortsList = [
    ["3D", "Keajaiban dunia di dasar laut", "0:46", "ilbpBHMQbqA", "mercusuar-short.jpg"],
    ["Isometrik", "Isi mesin ATM dibelah", "0:42", "Xw_43T5i3yc", "atm-short.jpg"],
    ["Bongkar Rumah", "Kenapa listrik rumah njeglek?", "0:36", "VXAmD_MabrQ", "mcb-short.jpg"],
    ["Stickman 3D", "Kenapa nggak bisa gelitik diri sendiri?", "0:27", "vqMtrp6LohI", "gelitik-short.jpg"],
    ["Astronomi", "Rebahan, tapi ngebut 1.600 km/jam", "0:47", "A7KyUFg73Mg", "rebahan-short.jpg"],
    ["Dunia Hewan", "Tarsius: matanya sebesar otaknya", "0:33", "wH04g6zrtTU", "tarsius-short.jpg"],
    ["Laut", "Laut Banda lebih dari 7 km", "0:35", "02wg0JxuB4s", "laut-banda-short.jpg"],
    ["Sains & Alam", "Bunga ini bisa demam?!", "0:44", "7-TfeFcsXwk", "bunga-bangkai-short.jpg"],
    ["Sejarah", "Borobudur ternyata isinya bukit", "0:38", "Q3s5saq6lxw", "borobudur-short.jpg"],
    ["Peta", "Kalau Indonesia dipindah ke Eropa", "0:28", "M5dsLlKJ-V0", "indonesia-eropa-short.jpg"],
  ];
  const wideList = [
    ["Isometrik", "Gimana mesin cuci memeras baju?", "0:52", "ISVM9gDjMf0", "mesin-cuci-yt.jpg"],
    ["3D", "Kenapa Menara Pisa miring?", "0:51", "dcR-pfH8zIQ", "menara-pisa-yt.jpg"],
    ["Anatomi", "Jantung berdetak 100 ribu kali sehari", "0:43", "jzolVSm5fB4", "jantung-yt.jpg"],
    ["Animasi 2D", "Danau Toba dulu gunung raksasa", "0:43", "JKwvFL7nzeI", "danau-toba-yt.jpg"],
    ["Kartun", "Kenapa bawang bikin nangis?", "0:38", "4AuuxQw9v3I", "bawang-yt.jpg"],
    ["Peta", "Dulu bisa jalan kaki ke Kalimantan", "0:46", "ARK7bSqQZ_g", "kalimantan-yt.jpg"],
  ];
  const [reelTab, setReelTab] = useState<"s" | "w">("s");
  const reelRef = useRef<HTMLDivElement>(null);
  const [modalVideo, setModalVideo] = useState<VideoModalData | null>(null);

  // Gaya State
  const coreStyles: StyleItem[] = [
    { src: "/assets/video/mesin-cuci-yt.jpg", n: "Isometrik", full: "Isometrik Dibongkar" },
    { src: "/assets/video/menara-pisa-yt.jpg", n: "Sejarah 3D", full: "Sejarah 3D Sinematik" },
    { src: "/assets/video/jantung-yt.jpg", n: "Tubuh Anime", full: "Tubuh Manusia Anime" },
    { src: "/assets/video/danau-toba-yt.jpg", n: "Dunia 2D", full: "Dunia 2D Bertekstur" },
    { src: "/assets/video/bawang-yt.jpg", n: "Kartun Cel", full: "Kartun Cel Cerah" },
    { src: "/assets/video/kalimantan-yt.jpg", n: "Peta Relief", full: "Peta Relief Sinematik" },
    { src: "/assets/video/hero-mesin-cuci.jpg", n: "Promo Produk", full: "Promo Produk & Iklan" },
  ];
  const galleryStyles: StyleItem[] = [
    { src: "/assets/galeri/watercolor.jpg", n: "Cat Air" },
    { src: "/assets/galeri/ukiyoe.jpg", n: "Ukiyo-e" },
    { src: "/assets/galeri/blueprint.jpg", n: "Cetak Biru" },
    { src: "/assets/galeri/pixel-rpg.jpg", n: "RPG Piksel" },
    { src: "/assets/galeri/shadow-puppet.jpg", n: "Wayang Bayangan" },
    { src: "/assets/galeri/risograph.jpg", n: "Risograph" },
    { src: "/assets/galeri/chalkboard.jpg", n: "Papan Kapur" },
    { src: "/assets/galeri/cel-anime-80s.jpg", n: "Anime 80-an" },
  ];
  const allStyles = [...coreStyles, ...galleryStyles];
  const [curStyleIdx, setCurStyleIdx] = useState(0);

  // Buat Siapa State
  const whoData = [
    {
      t: "Pemula",
      pains: [
        "Buka After Effects, lihat keyframe, langsung pusing.",
        "Mau bikin video edukasi tapi nggak bisa gambar atau animasi.",
        "Coba tools AI lain, hasilnya video aneh atau gerakannya patah-patah.",
      ],
      fix: [
        "Cukup ngobrol pakai bahasa sehari-hari di chat",
        "Animasi, teks bergerak, efek suara, dan voiceover dirangkai otomatis",
        "File MP4 siap diunggah ke TikTok, Reels, atau YouTube Shorts",
      ],
      ex: { t: "Kenapa listrik rumah njeglek?", img: "mcb-short.jpg", yt: "VXAmD_MabrQ", tall: true },
    },
    {
      t: "Kreator konten",
      pains: [
        "Punya segudang ide cerita menarik, tapi waktu habis buat ngedit berjam-jam.",
        "Satu video butuh After Effects, CapCut, rekaman suara, dan download musik.",
        "Konsistensi upload konten berantakan karena proses produksi terlalu lambat.",
      ],
      fix: [
        "Dari 1 kalimat ide mentah jadi draft video dalam hitungan detik",
        "Revisi gampang: sebut bagian yang mau diubah lewat satu baris instruksi",
        "Satu naskah otomatis diadaptasi ke format 9:16 (vertikal) dan 16:9 (horizontal)",
      ],
      ex: { t: "Keajaiban dunia di dasar laut", img: "mercusuar-short.jpg", yt: "ilbpBHMQbqA", tall: true },
    },
    {
      t: "Bisnis & UMKM",
      pains: [
        "Bayar animator mahal (jutaan rupiah per video), belum tentu pas selera.",
        "Produk atau jasamu butuh video penjelasan yang gampang dipahami pelanggan.",
        "Mau rajin bikin iklan video tapi terbatas budget dan tim kreatif.",
      ],
      fix: [
        "Bikin video promo produk 3D tanpa perlu keahlian grafis 3D sama sekali",
        "Visual terkesan profesional, mahal, dan meyakinkan calon pembeli",
        "Hemat jutaan rupiah ongkos agensi per bulan",
      ],
      ex: { t: "Isi mesin ATM dibelah", img: "atm-short.jpg", yt: "Xw_43T5i3yc", tall: true },
    },
    {
      t: "Guru & edukator",
      pains: [
        "Materi pelajaran butuh visual, tapi bikin animasi bisa makan berhari-hari.",
        "Slide presentasi bikin murid cepat bosan.",
        "Video di internet belum tentu pas dengan materi dan jenjang muridmu.",
      ],
      fix: [
        "Satu bab pelajaran jadi video 1 menit yang bisa diputar di kelas",
        "Bahasa dan contoh disesuaikan dengan jenjang murid",
        "Versi 16:9 untuk proyektor, 9:16 untuk grup kelas",
      ],
      ex: { t: "Jantung berdetak 100 ribu kali sehari", img: "jantung-yt.jpg", yt: "jzolVSm5fB4", tall: false },
    },
  ];
  const [curWho, setCurWho] = useState(0);

  // Cara Pakai State
  const waveHeights = [8, 14, 22, 12, 18, 26, 16, 9, 20, 24, 13, 7, 17, 23, 11, 19, 25, 15, 10, 21];
  const howSteps: HowStep[] = [
    {
      t: "Pasang skill",
      d: "Sekali pasang, dipakai terus untuk video berikutnya.",
      m: [
        { w: "u", text: "pasang skill dari zip ini ya: dentsweb-motion.zip" },
        { w: "c", text: "Skill dentsweb-motion terpasang. aktif\nTutup lalu buka lagi aplikasinya, setelah itu siap dipakai." },
      ],
    },
    {
      t: "Ceritakan idemu",
      d: "Mau bikin apa, untuk siapa, durasi, dan formatnya. Pakai bahasa sehari-hari.",
      m: [
        { w: "u", text: "bikin video explainer 35 detik: kenapa listrik rumah njeglek? untuk orang awam, format 9:16 untuk Reels." },
        { w: "c", text: "Siap. Aku siapkan 3 konsep dulu, kamu tinggal pilih." },
      ],
    },
    {
      t: "Pilih 1 dari 3 konsep",
      d: "Claude menawarkan 3 konsep. Pilih yang paling cocok.",
      m: [
        { w: "c", text: "Ini 3 konsepnya:\n1 · Isometrik Dibongkar: rumah dibelah, MCB diperbesar\n2 · Kartun Cel Cerah: tokoh menjelaskan\n3 · Papan Kapur: coretan guru fisika" },
        { w: "u", text: "aku pilih nomor 1, tapi rumahnya dibikin malam hari ya" },
      ],
    },
    {
      t: "Cek naskah & suaranya",
      d: "Naskah per adegan, voiceover, dan efek suara dibuat sebelum animasi.",
      m: [
        { w: "c", text: "Naskah 6 adegan siap. Ini voiceover adegan 1 (0:06).", hasWave: true },
        { w: "u", text: "naskahnya oke, lanjut semua adegan" },
      ],
    },
    {
      t: "Tunggu dirender",
      d: "Animasi dikerjakan lalu dirender jadi MP4 bersuara, siap upload.",
      m: [
        { w: "c", text: "Merender 6 adegan...\nSelesai: mcb-njeglek.mp4 (0:36 · 1080×1920 · bersuara)", isRend: true },
      ],
    },
    {
      t: "Kurang pas? Revisi 1 kalimat",
      d: "Sebut bagian yang mau diubah. Tidak perlu mengulang dari awal.",
      m: [
        { w: "u", text: "revisi adegan 1: tulisan JEGLEK-nya lebih besar dan muncul sambil memantul. bagian lain jangan diubah" },
        { w: "c", text: "Sudah. Hanya adegan 1 yang berubah.\nAdegan 2–6 tetap sama." },
      ],
    },
  ];
  const [curHow, setCurHow] = useState(0);

  // FAQ State
  const faqs = data.faqs;
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(null);

  // Marquee list
  const mqList = [
    "Cat Air", "Tinta Cina", "Wayang Bayangan", "Ukiyo-e", "Risograph", "Cukil Kayu", "Papan Kapur",
    "Anime 80-an", "Rubber Hose", "RPG Piksel", "HD-2D", "Low-poly", "Cetak Biru", "HUD Hologram",
    "Newsreel", "Film Bisu", "Mosaik Romawi", "Kaca Patri", "Art Deco", "Pop-up Kertas", "Lentera Kertas",
    "Teater Kertas", "Mesin Ketik", "ASCII CRT", "Tilt-shift", "Peta Transit", "Krayon", "Arang Gotik", "Dagerotipe", "Papan Tulis"
  ];

  // 6 AI Agents for Studio Mode
  const studioAgents = [
    { title: "Researcher Agent", desc: "Riset topik, data statistik, & sumber terpercaya secara otomatis." },
    { title: "Scriptwriter Agent", desc: "Menyusun struktur naskah 3-babak dengan hook emosional kuat." },
    { title: "FactChecker Agent", desc: "Memverifikasi akurasi data & angka sebelum masuk ke visual." },
    { title: "VoiceDirector Agent", desc: "Mengatur intonasi vokal, jeda napas, & efek audio latar." },
    { title: "MotionComposer Agent", desc: "Menyusun layer geometri, scene 3D, & transisi sinematik." },
    { title: "QA Inspector Agent", desc: "Pengecekan kualitas akhir resolusi, kontras teks, & timing audio." },
  ];

  useEffect(() => {
    try {
      const saved = sessionStorage.getItem("olm.theme") || (window.location.hash.match(/(?:^|[#&?])(light|dark)\b/) || [])[1] || "light";
      const initial = saved === "dark" ? "dark" : "light";
      setTheme(initial);
      document.documentElement.dataset.theme = initial;
    } catch {}
  }, []);

  const toggleTheme = () => {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    document.documentElement.dataset.theme = next;
    try {
      sessionStorage.setItem("olm.theme", next);
    } catch {}
  };

  // Scroll spy & line tracking
  useEffect(() => {
    const buildLine = () => {
      const main = mainRef.current;
      const svg = svgRef.current;
      const trk = trkRef.current;
      const ink = inkRef.current;
      if (!main || !svg || !trk || !ink) return;
      const mr = main.getBoundingClientRect();
      const W = mr.width;
      const H = main.scrollHeight;
      svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
      const gut = Math.max(7, (W - 1160) / 2 - 30);
      const xs = [gut, W - gut];
      const secs = Array.from(document.querySelectorAll<HTMLElement>("[data-line]")).map(
        (s) => s.getBoundingClientRect().top - mr.top
      );
      if (secs.length < 2) return;
      let side = 0;
      let d = `M ${xs[0]} ${secs[0] + 70}`;
      for (let i = 1; i < secs.length - 1; i++) {
        const y = secs[i];
        const a = xs[side];
        const b = xs[1 - side];
        d += ` L ${a} ${y + 8} C ${a} ${y + 96}, ${b} ${y + 44}, ${b} ${y + 132}`;
        side = 1 - side;
      }
      const fy = secs[secs.length - 1];
      const finalCard = document.getElementById("finalCard");
      const cy = finalCard ? finalCard.getBoundingClientRect().top - mr.top : fy + 100;
      const a = xs[side];
      d += ` L ${a} ${fy + 8} C ${a} ${fy + 110}, ${W / 2} ${fy + 40}, ${W / 2} ${cy}`;
      trk.setAttribute("d", d);
      ink.setAttribute("d", d);
      const total = ink.getTotalLength();
      ink.style.strokeDasharray = `${total}`;
      totalRef.current = total;
      const samples: [number, number][] = [];
      for (let i = 0; i <= 500; i++) {
        const l = (total * i) / 500;
        samples.push([ink.getPointAtLength(l).y, l]);
      }
      samplesRef.current = samples;
      handleScroll();
    };

    const handleScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const p = max > 0 ? Math.min(1, window.scrollY / max) : 0;
      setScrollProgress(p);
      const s = Math.round(p * 60);
      setTimecode(s >= 60 ? "01:00" : "00:" + String(s).padStart(2, "0"));

      const ink = inkRef.current;
      const tip = tipRef.current;
      const halo = haloRef.current;
      const total = totalRef.current;
      const main = mainRef.current;
      if (!ink || !tip || !halo || !total || !main) return;

      const mainTop = main.getBoundingClientRect().top + window.scrollY;
      const y = window.scrollY - mainTop + window.innerHeight * (0.5 + 0.38 * p);
      let l = total;
      for (const [sy, sl] of samplesRef.current) {
        if (sy >= y) {
          l = sl;
          break;
        }
      }
      l = Math.max(l, 1);
      ink.style.strokeDashoffset = `${total - l}`;
      const pt = ink.getPointAtLength(l);
      tip.setAttribute("cx", `${pt.x}`);
      tip.setAttribute("cy", `${pt.y}`);
      halo.setAttribute("cx", `${pt.x}`);
      halo.setAttribute("cy", `${pt.y}`);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    const ro = new ResizeObserver(buildLine);
    if (mainRef.current) ro.observe(mainRef.current);
    buildLine();

    return () => {
      window.removeEventListener("scroll", handleScroll);
      ro.disconnect();
    };
  }, []);

  // Karaoke subtitle loop
  const curIdeaObj = ideas[curIdea];
  const words = curIdeaObj.t.split(" ");
  useEffect(() => {
    const timer = setInterval(() => {
      setActiveWordIdx((prev) => (prev + 1) % words.length);
    }, 420);
    return () => clearInterval(timer);
  }, [words.length]);

  const selectIdea = (idx: number) => {
    setCurIdea(idx);
    setAskText(ideas[idx].q);
  };

  const scrollReel = (dir: number) => {
    if (reelRef.current) {
      reelRef.current.scrollBy({ left: dir * 450, behavior: "smooth" });
    }
  };

  const currentWho = whoData[curWho];
  const currentStyle = allStyles[curStyleIdx];
  const curPreset = dentswebPresets[curPresetIdx];

  return (
    <>
      {/* Top Navbar */}
      <div className="nav">
        <div className="wrap">
          <nav className="nav-in" aria-label="Utama" suppressHydrationWarning>
            <a className="logo" href="#top">
              <i>
                <svg viewBox="0 0 24 18" aria-hidden="true">
                  <path
                    d="M1 13 C4 13 5 3 9 3 S14 15 17 15 S21 7 23 7"
                    fill="none"
                    stroke="#fff"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                  />
                  <circle cx="23" cy="7" r="2.1" fill="#fff" />
                </svg>
              </i>
              <span>{activeMode === "studio" ? "DentsWeb Studio" : "DentsWeb Motion"}</span>
            </a>
            <div className="nav-links">
              {activeMode === "studio" ? (
                <>
                  <a href="#studio-hero">Fitur</a>
                  <a href="#desktop-download">Desktop App</a>
                  <a href="#studio-pipeline">AI Pipeline</a>
                  <a href="#studio-presets">10 Preset</a>
                  <a href="#harga">Harga</a>
                  <a href="#faq">FAQ</a>
                </>
              ) : (
                <>
                  <a href="#hasil">Hasil</a>
                  <a href="#gaya">Gaya</a>
                  <a href="#siapa">Buat siapa?</a>
                  <a href="#cara">Cara pakai</a>
                  <a href="#isi">Isi kelas</a>
                  <a href="#harga">Harga</a>
                  <a href="#faq">FAQ</a>
                </>
              )}
            </div>
            <span className="tc" aria-hidden="true" suppressHydrationWarning>
              <b>{timecode}</b> / 01:00
            </span>
            <button
              className="tbtn"
              type="button"
              aria-label={theme === "dark" ? "Mode terang" : "Mode gelap"}
              onClick={toggleTheme}
              suppressHydrationWarning
            >
              {theme === "dark" ? (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                  <circle cx="12" cy="12" r="4"/>
                  <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>
                </svg>
              ) : (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>
                </svg>
              )}
            </button>
            <Link className="btn btn-soft btn-sm masuk" href="/login" suppressHydrationWarning>
              Masuk Member
            </Link>
            {activeMode === "studio" ? (
              <a className="btn btn-blue btn-sm" href="#desktop-download">
                Download App
              </a>
            ) : (
              <a className="btn btn-blue btn-sm" href="#harga">
                Akses sekarang
              </a>
            )}
            <i
              className="nav-bar"
              style={{ transform: `scaleX(${scrollProgress})` }}
            />
          </nav>
        </div>
      </div>

      <main ref={mainRef} id="top">
        <svg id="line" ref={svgRef} aria-hidden="true">
          <path ref={trkRef} className="trk" />
          <path ref={inkRef} className="ink" />
          <circle ref={haloRef} className="halo" r="13" />
          <circle ref={tipRef} className="tip" r="6" />
        </svg>

        {/* -------------------- MODE 2: DENTSWEB STUDIO LANDING -------------------- */}
        {activeMode === "studio" ? (
          <>
            {/* HERO STUDIO */}
            <header className="hero" id="studio-hero" data-line>
              <div className="wrap">
                <div className="hero-grid">
                  <div>
                    <a className="pill" href="#desktop-download">
                      <b>STUDIO</b>v1.0.10 · macOS (.dmg) & Windows (.exe)
                    </a>
                    <h1>
                      <span className="ln">Create Motion.</span>
                      <span className="ln" style={{ animationDelay: ".12s" }}>
                        <span className="l2">
                          Powered by AI.
                          <svg viewBox="0 0 300 20" preserveAspectRatio="none" aria-hidden="true">
                            <path
                              pathLength="1"
                              d="M3 13 C50 2 90 18 140 9 S240 3 297 11"
                              vectorEffect="non-scaling-stroke"
                            />
                          </svg>
                        </span>
                      </span>
                    </h1>
                    <p className="sub">
                      Platform all-in-one produksi motion video sinematik. Dilengkapi 6-Agent AI Pipeline otomatis, Motion Lab timeline editor, VoiceStudio terintegrasi, dan Local Render Engine tanpa antre.
                    </p>

                    {/* Desktop Direct Downloads */}
                    <div style={{ display: "flex", flexWrap: "wrap", gap: "12px", marginTop: "24px" }} id="desktop-download">
                      <a className="btn btn-blue" href="/installers/DENTSWEB-STUDIO-1.0.10-arm64.dmg" download>
                        <Download size={18} />
                        <span>macOS Apple Silicon (.dmg)</span>
                      </a>
                      <a className="btn btn-soft" href="/installers/DENTSWEB-STUDIO-Setup-1.0.10.exe" download>
                        <Download size={18} />
                        <span>Windows 10/11 (.exe)</span>
                      </a>
                    </div>
                    <p style={{ marginTop: "12px", fontSize: "13px", color: "var(--muted)" }}>
                      Tersedia juga:{" "}
                      <a href="/installers/DENTSWEB-STUDIO-1.0.10-x64.dmg" style={{ textDecoration: "underline" }} download>
                        macOS Intel (.dmg) · 133MB
                      </a>{" "}
                      | Versi 1.0.10 Stabil
                    </p>

                    <p className="trust" style={{ marginTop: "28px" }}>
                      <span>Local GPU Render</span>
                      <span>6-Agent AI Auto</span>
                      <span>VoiceStudio Multi-TTS</span>
                    </p>
                  </div>

                  {/* Stage Interactive Preset Showcase */}
                  <div className="stage-w">
                    <div className="stage">
                      <div className="screen" id="screen">
                        <video
                          key={curPreset.file}
                          src={`/assets/dentsweb/${curPreset.file}`}
                          poster={`/assets/dentsweb/${curPreset.thumb}`}
                          muted
                          loop
                          autoPlay
                          playsInline
                        />
                        <div className="shim" />
                        <span className="tag">{curPreset.tag}</span>
                      </div>
                      <div className="steps">
                        <span className="on">1. Riset AI</span>
                        <span className="on">2. Naskah</span>
                        <span className="on">3. Voiceover</span>
                        <span className="on">4. Render MP4</span>
                      </div>
                      <div className="phone">
                        <div>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={`/assets/dentsweb/${curPreset.thumb}`} alt={curPreset.name} />
                          <span>9:16</span>
                        </div>
                      </div>
                      <span className="hand note">preset walking animasi asli studio ↑</span>
                    </div>

                    {/* Preset Picker Chips */}
                    <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", marginTop: "18px" }}>
                      {dentswebPresets.slice(0, 5).map((p, i) => (
                        <button
                          key={p.id}
                          type="button"
                          className="chip"
                          aria-pressed={curPresetIdx === i}
                          onClick={() => setCurPresetIdx(i)}
                        >
                          {p.name}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* 3 Studio Highlights Bento */}
                <div className="pack" style={{ marginTop: "48px" }}>
                  <p className="pack-h">
                    <span className="hand">arsitektur studio produksi modern:</span>
                  </p>
                  <div className="card pk">
                    <span className="k">Aplikasi Desktop & Web</span>
                    <b className="n">v1.0.10</b>
                    <h3>macOS (.dmg) & Windows (.exe)</h3>
                    <p>Bisa dijalankan offline dengan Local Render Engine tanpa antre server.</p>
                  </div>
                  <i className="plus" aria-hidden="true">+</i>
                  <div className="card pk">
                    <span className="k">Multi-Agent AI</span>
                    <b className="n">6 Agent</b>
                    <h3>Pipeline Produksi Otomatis</h3>
                    <p>Dari riset topik, penulisan naskah, cek fakta, hingga komposisi visual.</p>
                  </div>
                  <i className="plus" aria-hidden="true">+</i>
                  <div className="card pk">
                    <span className="k">VoiceStudio Engine</span>
                    <b className="n">32+</b>
                    <h3>Pilihan Karakter Suara</h3>
                    <p>Voiceover jernih terintegrasi sinkronisasi karaoke subtitle per kata.</p>
                  </div>
                </div>
              </div>
            </header>

            {/* SECTION: 6-AGENT PIPELINE */}
            <section className="sec" id="studio-pipeline" data-line>
              <div className="wrap">
                <div className="sh">
                  <span className="eyebrow">AUTOMATIC PRODUCTION PIPELINE</span>
                  <h2>6 AI Agent yang Bekerja Menyiapkan Videomu.</h2>
                  <p>
                    Anda hanya memesan ide lewat wizard, sistem agen cerdas menjalankan seluruh rantai produksi profesional secara berurutan.
                  </p>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: "20px" }}>
                  {studioAgents.map((ag, i) => (
                    <div
                      key={ag.title}
                      className="card"
                      style={{ padding: "24px", display: "flex", flexDirection: "column", gap: "10px" }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                        <span
                          style={{
                            width: "32px",
                            height: "32px",
                            borderRadius: "10px",
                            background: "var(--well)",
                            boxShadow: "var(--press)",
                            color: "var(--blue)",
                            display: "grid",
                            placeItems: "center",
                            fontWeight: 700,
                            fontFamily: "var(--f-mono)",
                          }}
                        >
                          0{i + 1}
                        </span>
                        <h3 style={{ fontSize: "18px", fontWeight: 700, margin: 0 }}>{ag.title}</h3>
                      </div>
                      <p style={{ color: "var(--muted)", fontSize: "14.5px", lineHeight: 1.5 }}>{ag.desc}</p>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* SECTION: 10 PRESETS SHOWCASE */}
            <section className="sec" id="studio-presets" data-line>
              <div className="wrap">
                <div className="sh">
                  <span className="eyebrow">NATIVE PRESET COLLECTION</span>
                  <h2>10 Preset Animasi Berjalan Asli DentsWeb Studio.</h2>
                  <p>
                    Tersedia langsung di dalam aplikasi desktop & web. Klik kartu untuk melihat preview gerak MP4.
                  </p>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: "20px" }}>
                  {dentswebPresets.map((p) => (
                    <div
                      key={p.id}
                      className="card"
                      style={{ padding: "16px", display: "flex", flexDirection: "column", gap: "12px" }}
                    >
                      <div style={{ position: "relative", aspectRatio: "16/9", borderRadius: "12px", overflow: "hidden", background: "#000" }}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={`/assets/dentsweb/${p.thumb}`} alt={p.name} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                        <span
                          style={{
                            position: "absolute",
                            bottom: "6px",
                            right: "6px",
                            background: "rgba(0,0,0,.75)",
                            color: "#fff",
                            fontSize: "11px",
                            padding: "2px 6px",
                            borderRadius: "6px",
                            fontFamily: "var(--f-mono)",
                          }}
                        >
                          {p.tag}
                        </span>
                      </div>
                      <div>
                        <h4 style={{ fontSize: "16px", fontWeight: 700, margin: 0 }}>{p.name}</h4>
                        <p style={{ fontSize: "12px", color: "var(--muted)", marginTop: "2px", fontFamily: "var(--f-mono)" }}>
                          {p.file}
                        </p>
                      </div>
                      <a
                        href={`/assets/dentsweb/${p.file}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-soft btn-sm"
                        style={{ marginTop: "auto", fontSize: "13px" }}
                      >
                        <Play size={14} />
                        <span>Putar MP4</span>
                      </a>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          </>
        ) : (
          /* -------------------- MODE 1: DENTSWEB MOTION (SKILL/KELAS) -------------------- */
          <>
            {/* HERO SKILL */}
            <header className="hero" data-line>
              <div className="wrap">
                <div className="hero-grid">
                  <div>
                    <a className="pill" href="#paket">
                      <b>KELAS</b>25 video + 80 gaya + Mode Cerita
                    </a>
                    <h1>
                      <span className="ln">Satu kalimat</span>
                      <span className="ln" style={{ animationDelay: ".12s" }}>
                        <span className="l2">
                          jadi video.
                          <svg viewBox="0 0 300 20" preserveAspectRatio="none" aria-hidden="true">
                            <path
                              pathLength="1"
                              d="M3 13 C50 2 90 18 140 9 S240 3 297 11"
                              vectorEffect="non-scaling-stroke"
                            />
                          </svg>
                        </span>
                      </span>
                    </h1>
                    <p className="sub">
                      Tanpa <s>After Effects</s>, tanpa <s>CapCut</s>. Ketik idemu di AI Chat, lalu terima MP4 yang sudah bergerak, bersuara, dan bersubtitle.
                    </p>
                    <div className="ask">
                      <div className="txt">
                        <span>{askText}</span>
                      </div>
                      <button className="btn btn-blue btn-sm" id="askGo" type="button">
                        Bikin ▸
                      </button>
                    </div>
                    <div className="ideas" id="ideas">
                      <small>coba ide lain:</small>
                      {ideas.map((it, i) => (
                        <button
                          key={it.chip}
                          type="button"
                          className="chip"
                          aria-pressed={curIdea === i}
                          onClick={() => selectIdea(i)}
                        >
                          {it.chip}
                        </button>
                      ))}
                    </div>
                    <p className="trust">
                      <span>Sekali bayar</span>
                      <span>Akses selamanya</span>
                      <span>Ramah pemula</span>
                    </p>
                  </div>

                  <div className="stage-w">
                    <div className="stage">
                      <div className="screen" id="screen">
                        {curIdeaObj.vid ? (
                          <video
                            id="heroVid"
                            src="/assets/video/hero-mesin-cuci.mp4"
                            poster="/assets/video/hero-mesin-cuci.jpg"
                            muted
                            loop
                            autoPlay
                            playsInline
                          />
                        ) : (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            id="heroImg"
                            src={`/assets/video/${curIdeaObj.img}`}
                            alt={`Contoh video: ${curIdeaObj.t}`}
                          />
                        )}
                        <div className="shim" />
                        <span className="tag" id="heroTag">
                          {curIdeaObj.gaya} · {curIdeaObj.d}
                        </span>
                        {!curIdeaObj.vid && (
                          <div className="subs" id="subs">
                            {words.map((w, idx) => (
                              <i key={idx} className={idx === activeWordIdx ? "on" : ""}>
                                {w}
                              </i>
                            ))}
                          </div>
                        )}
                      </div>
                      <div className="steps" id="steps">
                        <span className="on">naskah</span>
                        <span className="on">suara</span>
                        <span className="on">animasi</span>
                        <span className="on">render.mp4</span>
                      </div>
                      <div className="phone">
                        <div>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img id="phoneImg" src={`/assets/video/${curIdeaObj.ph}`} alt="Contoh Shorts 9:16" />
                          <span>9:16</span>
                        </div>
                      </div>
                      <span className="hand note">semua ini video asli buatan kelas ↑</span>
                    </div>
                  </div>
                </div>

                <div className="pack" id="paket">
                  <p className="pack-h">
                    <span className="hand">sekali bayar, dapat tiga-tiganya:</span>
                  </p>
                  <div className="card pk">
                    <span className="k">Kelas online</span>
                    <b className="n" data-count="25">
                      25
                    </b>
                    <h3>video lesson berurutan</h3>
                    <p>Dari pasang skill sampai render MP4 bersuara. Progres tersimpan otomatis.</p>
                  </div>
                  <i className="plus" aria-hidden="true">+</i>
                  <div className="card pk">
                    <span className="k">Galeri gaya</span>
                    <b className="n" data-count="80">
                      80
                    </b>
                    <h3>gaya visual tambahan</h3>
                    <p>Di luar 7 resep utama: cat air, wayang bayangan, RPG piksel, dan lainnya.</p>
                  </div>
                  <i className="plus" aria-hidden="true">+</i>
                  <div className="card pk">
                    <span className="k">Mode Cerita</span>
                    <b className="n" style={{ fontSize: "28px", letterSpacing: "-.02em" }}>
                      Cerita fiktif
                    </b>
                    <h3>dengan tokoh dan alur</h3>
                    <p>Horor, misteri, dongeng, drama, sampai seri bersambung.</p>
                  </div>
                </div>
              </div>
            </header>

            {/* HASIL SECTION */}
            <section className="sec" id="hasil" data-line>
              <div className="wrap">
                <div className="sh">
                  <span className="eyebrow">Hasilnya</span>
                  <h2>Tonton dulu, baru percaya.</h2>
                  <p>
                    21 video ini dibuat lewat chat di Claude Code dengan skill DentsWeb Motion. Ketuk kartunya untuk menonton di YouTube.
                  </p>
                </div>

                <div className="reel-h">
                  <div className="reel-tabs">
                    <button
                      type="button"
                      role="tab"
                      aria-selected={reelTab === "s"}
                      onClick={() => setReelTab("s")}
                    >
                      Shorts 9:16 · {shortsList.length}
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={reelTab === "w"}
                      onClick={() => setReelTab("w")}
                    >
                      Explainer 16:9 · {wideList.length}
                    </button>
                  </div>
                  <div className="reel-ctrl">
                    <button type="button" aria-label="Geser ke kiri" onClick={() => scrollReel(-1)} className="inline-flex items-center justify-center">
                      <ChevronLeft size={16} />
                    </button>
                    <button type="button" aria-label="Geser ke kanan" onClick={() => scrollReel(1)} className="inline-flex items-center justify-center">
                      <ChevronRight size={16} />
                    </button>
                  </div>
                </div>

                <div className={`reel ${reelTab === "w" ? "wide" : ""}`} ref={reelRef} id="reel">
                  {(reelTab === "s" ? shortsList : wideList).map((item, idx) => (
                    <article
                      key={idx}
                      className="vc"
                      onClick={() => setModalVideo({ yt: item[3], title: item[1], isWide: reelTab === "w" })}
                    >
                      <div className="thumb">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={`/assets/video/${item[4]}`} alt={item[1]} loading="lazy" />
                        <span className="dur">{item[2]}</span>
                        <div className="play">
                          <svg viewBox="0 0 24 24" aria-hidden="true">
                            <polygon points="6,4 20,12 6,20" fill="#fff" />
                          </svg>
                        </div>
                      </div>
                      <div className="meta">
                        <span className="tag">{item[0]}</span>
                        <h3>{item[1]}</h3>
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            </section>

            {/* GAYA SECTION */}
            <section className="sec" id="gaya" data-line>
              <div className="wrap">
                <div className="sh">
                  <span className="eyebrow">7 resep utama + 80 gaya Galeri</span>
                  <h2>Ganti gaya semudah ganti satu kata.</h2>
                  <p>
                    Sebut nama gayanya di chat. Naskah dan suaranya tetap, tampilannya yang berubah.
                  </p>
                </div>

                <div className="styles">
                  <div className="screen" id="styleScreen">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img id="styleImg" src={currentStyle.src} alt={currentStyle.n} />
                    <span className="tag" id="styleTag">
                      ganti gayanya jadi &ldquo;{currentStyle.full || currentStyle.n}&rdquo;
                    </span>
                    <button
                      className="btn btn-soft btn-sm"
                      id="styleRand"
                      type="button"
                      onClick={() => setCurStyleIdx((prev) => (prev + 1) % allStyles.length)}
                    >
                      Acak gaya
                    </button>
                  </div>
                  <div className="grid">
                    <p className="k-h">7 resep utama buatan DentsWeb Motion</p>
                    <div className="row" id="coreRow">
                      {coreStyles.map((st, i) => (
                        <button
                          key={st.n}
                          type="button"
                          className="chip"
                          aria-pressed={curStyleIdx === i}
                          onClick={() => setCurStyleIdx(i)}
                        >
                          {st.n}
                        </button>
                      ))}
                      <span className="chip" style={{ opacity: 0.6, cursor: "default" }}>
                        + Racik gayamu sendiri
                      </span>
                    </div>

                    <p className="k-h" style={{ marginTop: "16px" }}>
                      80 gaya Galeri · sebagian contohnya
                    </p>
                    <div className="row gal" id="galRow">
                      {galleryStyles.map((st, i) => {
                        const actualIdx = i + coreStyles.length;
                        return (
                          <button
                            key={st.n}
                            type="button"
                            className="chip"
                            aria-pressed={curStyleIdx === actualIdx}
                            onClick={() => setCurStyleIdx(actualIdx)}
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={st.src} alt="" loading="lazy" />
                            {st.n}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            </section>
          </>
        )}

        {/* SHARED PRICING SECTION */}
        <section className="sec" id="harga" data-line>
          <div className="wrap">
            <div className="sh">
              <span className="eyebrow">Sekali bayar, akses selamanya</span>
              <h2>{data.pricing.title}</h2>
              <p>Mulai buat motion video profesional Anda hari ini.</p>
            </div>

            <div className="buy" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: "24px", alignItems: "start" }}>
              {/* LEFT CARD (GBR 7 PERSIS) */}
              <div
                className="price card"
                style={{
                  background: "var(--surface, #EBE6DC)",
                  borderRadius: "24px",
                  border: "2.5px solid #1C2430",
                  boxShadow: "5px 5px 0px #1C2430",
                  padding: "32px 28px",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                }}
              >
                <div>
                  <div style={{ display: "inline-flex", background: "#FFE500", border: "1.5px solid #1C2430", padding: "4px 10px", borderRadius: "8px", fontSize: "11.5px", fontWeight: 800, marginBottom: "14px" }}>
                    {data.pricing?.discountBadge || "HEMAT 75%"}
                  </div>
                  <h3 style={{ fontSize: "26px", fontWeight: 800, letterSpacing: "-0.03em", color: "var(--ink, #1C2430)", margin: "0 0 10px" }}>
                    {data.pricing?.title || "DentsWeb Motion Class"}
                  </h3>
                  <div style={{ display: "flex", alignItems: "baseline", gap: "10px", marginBottom: "8px" }}>
                    <span style={{ fontSize: "15px", color: "var(--muted, #6B7280)", textDecoration: "line-through" }}>
                      Rp {(data.pricing?.originalPrice || 599000).toLocaleString("id-ID")}
                    </span>
                    <span style={{ fontSize: "36px", fontWeight: 900, color: "var(--ink, #1C2430)" }}>
                      Rp {(discountApplied?.valid && discountApplied.finalPrice !== undefined ? discountApplied.finalPrice : (data.pricing?.salePrice || 149000)).toLocaleString("id-ID")}
                    </span>
                  </div>
                  <p style={{ fontSize: "13.5px", color: "var(--muted, #555F6D)", marginBottom: "24px" }}>
                    Sekali bayar · akses selamanya · update gratis
                  </p>

                  <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: "12px", fontSize: "13.5px" }}>
                    {[
                      "Kelas: 25 video lesson berurutan + progres tersimpan",
                      "88 gaya Galeri Visual Motion + 7 Resep Gaya dengan prompt revisinya",
                      "Mode Cerita untuk edukasi visual dan seri bersambung",
                      "Skill DentsWeb Motion siap pasang ke AI Agent & Claude Code",
                      "Racik Prompt, 56 Prompt Vault & Kamus Motion Grafis",
                      "Revisi Sampai Puas (6 video) + studi kasus nyata",
                      "Akses selamanya + update gratis",
                    ].map((feat, i) => (
                      <li key={i} style={{ display: "flex", alignItems: "center", gap: "10px", color: "var(--ink, #1C2430)" }}>
                        <CheckCircle2 style={{ width: "16px", height: "16px", color: "#10B981", flexShrink: 0 }} />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* RIGHT CARD: PESANANMU & SUMOPOD CHECKOUT (GBR 7 PERSIS) */}
              <div
                className="form card"
                style={{
                  background: "var(--surface, #EBE6DC)",
                  borderRadius: "24px",
                  border: "2.5px solid #1C2430",
                  boxShadow: "5px 5px 0px #1C2430",
                  padding: "32px 28px",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                }}
              >
                <div>
                  <h3 style={{ fontSize: "20px", fontWeight: 800, color: "var(--ink, #1C2430)", margin: "0 0 16px" }}>
                    Pesananmu
                  </h3>

                  {/* PESANAN DETAIL BOX */}
                  <div
                    style={{
                      background: "var(--well, #FFFFFF)",
                      borderRadius: "16px",
                      border: "2px solid #1C2430",
                      padding: "16px",
                      marginBottom: "16px",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontWeight: 800, fontSize: "14.5px" }}>
                      <span>{data.pricing?.title || "DentsWeb Motion Class"}</span>
                      <span>Rp {(data.pricing?.salePrice || 149000).toLocaleString("id-ID")}</span>
                    </div>
                    <div style={{ fontSize: "12px", color: "var(--muted, #6B7280)", marginTop: "2px" }}>
                      Kelas DentsWeb Motion + 88 Gaya + Remotion Engine
                    </div>

                    {discountApplied?.valid && (
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", color: "#166534", fontWeight: 800, fontSize: "13px", marginTop: "10px", paddingTop: "8px", borderTop: "1px dashed rgba(28,36,48,0.15)" }}>
                        <span>Diskon ({discountApplied.discountPercent}%)</span>
                        <span>- Rp {discountApplied.discountAmount?.toLocaleString("id-ID")}</span>
                      </div>
                    )}
                  </div>

                  {/* STEP INDICATORS */}
                  <div style={{ display: "grid", gap: "8px", fontSize: "12.5px", color: "var(--muted, #555F6D)", marginBottom: "18px" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                      <span style={{ width: "20px", height: "20px", borderRadius: "50%", background: "#C3F53C", border: "1px solid #1C2430", display: "grid", placeItems: "center", fontWeight: 800, fontSize: "11px", color: "#1C2430" }}>1</span>
                      <span>Lengkapi data pemesan & kupon diskon</span>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                      <span style={{ width: "20px", height: "20px", borderRadius: "50%", background: "#5CE1E6", border: "1px solid #1C2430", display: "grid", placeItems: "center", fontWeight: 800, fontSize: "11px", color: "#1C2430" }}>2</span>
                      <span>Bayar instan via QRIS SumoPod (BCA/Mandiri/GoPay/OVO)</span>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                      <span style={{ width: "20px", height: "20px", borderRadius: "50%", background: "#FFE500", border: "1px solid #1C2430", display: "grid", placeItems: "center", fontWeight: 800, fontSize: "11px", color: "#1C2430" }}>3</span>
                      <span>Akses kelas otomatis dikirim ke emailmu</span>
                    </div>
                  </div>

                  {/* FORM PEMESAN */}
                  <form onSubmit={handleCreateSumopodOrder} style={{ display: "grid", gap: "12px", marginBottom: "18px" }}>
                    {checkoutError && (
                      <div style={{ background: "#FEE2E2", color: "#991B1B", border: "1.5px solid #EF4444", padding: "8px 12px", borderRadius: "10px", fontSize: "12.5px", fontWeight: 700 }}>
                        {checkoutError}
                      </div>
                    )}

                    <div>
                      <input
                        type="text"
                        required
                        value={checkoutName}
                        onChange={(e) => setCheckoutName(e.target.value)}
                        placeholder="Nama Lengkap Pemesan"
                        style={{
                          width: "100%",
                          height: "42px",
                          padding: "0 14px",
                          borderRadius: "10px",
                          background: "var(--well, #FFFFFF)",
                          border: "2px solid #1C2430",
                          fontSize: "13.5px",
                          fontWeight: 600,
                          color: "var(--ink, #1C2430)",
                          outline: "none",
                        }}
                      />
                    </div>

                    <div>
                      <input
                        type="email"
                        required
                        value={checkoutEmail}
                        onChange={(e) => setCheckoutEmail(e.target.value)}
                        placeholder="Alamat Email Aktif"
                        style={{
                          width: "100%",
                          height: "42px",
                          padding: "0 14px",
                          borderRadius: "10px",
                          background: "var(--well, #FFFFFF)",
                          border: "2px solid #1C2430",
                          fontSize: "13.5px",
                          fontWeight: 600,
                          color: "var(--ink, #1C2430)",
                          outline: "none",
                        }}
                      />
                    </div>

                    <div>
                      <input
                        type="tel"
                        value={checkoutPhone}
                        onChange={(e) => setCheckoutPhone(e.target.value)}
                        placeholder="No. WhatsApp (opsional)"
                        style={{
                          width: "100%",
                          height: "42px",
                          padding: "0 14px",
                          borderRadius: "10px",
                          background: "var(--well, #FFFFFF)",
                          border: "2px solid #1C2430",
                          fontSize: "13.5px",
                          fontWeight: 600,
                          color: "var(--ink, #1C2430)",
                          outline: "none",
                        }}
                      />
                    </div>

                    {/* KUPON INPUT */}
                    <div style={{ display: "flex", gap: "8px" }}>
                      <div style={{ position: "relative", flex: 1 }}>
                        <Tag style={{ position: "absolute", left: "10px", top: "50%", transform: "translateY(-50%)", width: "14px", height: "14px", color: "#6B7280" }} />
                        <input
                          type="text"
                          value={couponCode}
                          onChange={(e) => setCouponCode(e.target.value)}
                          placeholder="Kode Kupon Diskon"
                          style={{
                            width: "100%",
                            height: "38px",
                            padding: "0 10px 0 32px",
                            borderRadius: "10px",
                            background: "var(--well, #FFFFFF)",
                            border: "1.5px solid #1C2430",
                            fontSize: "12.5px",
                            fontWeight: 700,
                            textTransform: "uppercase",
                            color: "var(--ink, #1C2430)",
                            outline: "none",
                          }}
                        />
                      </div>
                      <button
                        type="button"
                        onClick={handleApplyLandingCoupon}
                        disabled={couponLoading || !couponCode.trim()}
                        style={{
                          background: "#C3F53C",
                          color: "#1C2430",
                          border: "1.5px solid #1C2430",
                          borderRadius: "10px",
                          padding: "0 14px",
                          fontWeight: 800,
                          fontSize: "12.5px",
                          cursor: "pointer",
                        }}
                      >
                        {couponLoading ? "Cek..." : "Terapkan"}
                      </button>
                    </div>

                    {discountApplied && (
                      <div style={{ fontSize: "12px", fontWeight: 700, color: discountApplied.valid ? "#166534" : "#991B1B" }}>
                        {discountApplied.valid ? `Kupon ${discountApplied.code} aktif! Diskon ${discountApplied.discountPercent}%.` : discountApplied.reason}
                      </div>
                    )}

                    {/* TOTAL ROW */}
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "10px", paddingTop: "12px", borderTop: "2px solid #1C2430" }}>
                      <span style={{ fontSize: "15px", fontWeight: 800 }}>Total Pembayaran:</span>
                      <span style={{ fontSize: "22px", fontWeight: 900, color: "#1668E8" }}>
                        Rp {(discountApplied?.valid && discountApplied.finalPrice !== undefined ? discountApplied.finalPrice : (data.pricing?.salePrice || 149000)).toLocaleString("id-ID")}
                      </span>
                    </div>

                    <TurnstileWidget
                      onVerify={setCheckoutTurnstileToken}
                      resetSignal={checkoutTurnstileReset}
                    />

                    <button
                      type="submit"
                      disabled={orderLoading}
                      style={{
                        width: "100%",
                        height: "48px",
                        background: "#1668E8",
                        color: "#FFFFFF",
                        border: "2px solid #1C2430",
                        boxShadow: "3px 3px 0px #1C2430",
                        borderRadius: "12px",
                        fontWeight: 800,
                        fontSize: "15px",
                        cursor: orderLoading ? "not-allowed" : "pointer",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: "8px",
                        marginTop: "4px",
                      }}
                    >
                      {orderLoading ? "Menyiapkan QRIS SumoPod..." : "Buat pesanan ▸ Bayar QRIS"}
                    </button>
                  </form>

                  {/* 3 CHECKMARKS TRUST (GBR 7) */}
                  <div style={{ display: "grid", gap: "8px", fontSize: "12.5px", color: "var(--ink, #1C2430)", paddingTop: "14px", borderTop: "1px dashed rgba(28,36,48,0.2)" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                      <CheckCircle2 style={{ width: "15px", height: "15px", color: "#10B981" }} />
                      <span>Sekali bayar, akses selamanya</span>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                      <CheckCircle2 style={{ width: "15px", height: "15px", color: "#10B981" }} />
                      <span>Update gaya baru gratis seumur hidup</span>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                      <CheckCircle2 style={{ width: "15px", height: "15px", color: "#10B981" }} />
                      <span>Bisa bayar pakai QRIS, e-wallet & transfer bank</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SHARED FAQ SECTION */}
        <section className="sec" id="faq" data-line>
          <div className="wrap">
            <div className="sh">
              <span className="eyebrow">Q & A</span>
              <h2>Yang sering ditanyakan.</h2>
            </div>
            <div className="faq">
              {faqs.map((f, i) => (
                <details
                  key={f.id}
                  open={openFaqIdx === i}
                  onClick={(e) => {
                    e.preventDefault();
                    setOpenFaqIdx(openFaqIdx === i ? null : i);
                  }}
                >
                  <summary>{f.question}</summary>
                  <p>{f.answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* FINAL CLOSING CARD */}
        <section className="final" id="final" data-line>
          <div className="wrap">
            <div className="card" id="finalCard">
              <i className="dock" aria-hidden="true" />
              <span className="hand">garisnya berhenti di sini</span>
              <h2>Idemu tinggal satu kalimat lagi.</h2>
              <p>Mulai bikin video motion pertamamu hari ini.</p>
              <a className="btn btn-blue" href={activeMode === "studio" ? "#desktop-download" : "#harga"}>
                {activeMode === "studio"
                  ? `Download Studio ${data.settings?.desktopReleases?.version || "v1.0.10"}`
                  : `Akses sekarang · Rp ${Math.round((data.pricing?.salePrice || 149000) / 1000)}rb`}
              </a>
            </div>
          </div>
        </section>
      </main>

      {/* FOOTER */}
      <footer>
        <div className="wrap">
          <a className="logo" href="#top">
            <i>
              <svg viewBox="0 0 24 18" aria-hidden="true">
                <path
                  d="M1 13 C4 13 5 3 9 3 S14 15 17 15 S21 7 23 7"
                  fill="none"
                  stroke="#fff"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                />
                <circle cx="23" cy="7" r="2.1" fill="#fff" />
              </svg>
            </i>
            <span>{activeMode === "studio" ? "DentsWeb Studio" : "DentsWeb Motion"}</span>
          </a>
          <nav className="foot-links" aria-label="Footer">
            <Link href="/login">Masuk Member</Link>
            <a href="#harga">Harga</a>
            <a href="#faq">FAQ</a>
            <Link href="/terms">Syarat &amp; Ketentuan</Link>
            <Link href="/privacy">Privasi</Link>
            <Link href="/refund">Kebijakan Refund</Link>
            <a id="igLink" href="https://instagram.com/onelinemotion" target="_blank" rel="noopener noreferrer">
              Instagram
            </a>
            <button
              className="tbtn"
              type="button"
              aria-label={theme === "dark" ? "Mode terang" : "Mode gelap"}
              onClick={toggleTheme}
              suppressHydrationWarning
            >
              {theme === "dark" ? (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                  <circle cx="12" cy="12" r="4"/>
                  <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>
                </svg>
              ) : (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>
                </svg>
              )}
            </button>
          </nav>
          <span className="copy">
            © 2026 {activeMode === "studio" ? "DentsWeb Studio" : "DentsWeb Motion"} · Multi-Agent Motion Engine.
          </span>
        </div>
      </footer>

      {/* COMPACT & NEAT LIVE SUMOPOD QRIS MODAL (FIX GBR 1 & 2) */}
      {orderModal && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 99999,
            background: "rgba(15, 20, 30, 0.78)",
            backdropFilter: "blur(5px)",
            WebkitBackdropFilter: "blur(5px)",
            display: "grid",
            placeItems: "center",
            padding: "16px",
            overflowY: "auto",
          }}
          onClick={() => setOrderModal(null)}
        >
          <div
            style={{
              background: "var(--surface, #FAF8F5)",
              borderRadius: "22px",
              border: "2.5px solid #1C2430",
              boxShadow: "6px 6px 0px #1C2430",
              padding: "20px 22px",
              maxWidth: "390px",
              width: "100%",
              textAlign: "center",
              margin: "auto",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* LIVE QRIS DISPLAY (150px COMPACT) */}
            <div
              style={{
                background: "#FFFFFF",
                padding: "8px",
                borderRadius: "14px",
                border: "2px solid #1C2430",
                boxShadow: "3px 3px 0px #1C2430",
                display: "inline-block",
                margin: "0 auto 10px",
              }}
            >
              <img
                src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(orderModal.paymentLinkUrl)}`}
                alt="QRIS SumoPod Live"
                style={{ width: "150px", height: "150px", display: "block" }}
              />
            </div>

            <h3 style={{ fontSize: "17px", fontWeight: 800, color: "var(--ink, #1C2430)", margin: "0 0 3px" }}>
              Instruksi Pembayaran QRIS SumoPod
            </h3>
            <p style={{ fontSize: "12px", color: "var(--muted, #555F6D)", margin: "0 0 10px" }}>
              Order: <b>{orderModal.orderId}</b> · Total: <b>Rp {Math.round(orderModal.amount).toLocaleString("id-ID", { maximumFractionDigits: 0 })}</b>
              {orderModal.fee && orderModal.fee > 0 ? ` (termasuk fee QRIS Rp ${Math.round(orderModal.fee).toLocaleString("id-ID", { maximumFractionDigits: 0 })})` : ""}
            </p>

            {/* STATUS BADGE */}
            <div
              style={{
                background: paymentVerified ? "#DCFCE7" : "#FEF3C7",
                border: paymentVerified ? "1.5px solid #16A34A" : "1.5px solid #D97706",
                borderRadius: "10px",
                padding: "8px 12px",
                marginBottom: "10px",
                fontSize: "12px",
                fontWeight: 700,
                color: paymentVerified ? "#166534" : "#92400E",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "6px",
              }}
            >
              {paymentVerified ? (
                <span>✅ Pembayaran Terverifikasi SumoPod!</span>
              ) : (
                <span>⏳ Menunggu Scan QRIS (BCA, Mandiri, GoPay, dsb)</span>
              )}
            </div>

            {paymentError && (
              <div
                style={{
                  background: "#FEE2E2",
                  border: "1.5px solid #EF4444",
                  color: "#991B1B",
                  borderRadius: "10px",
                  padding: "8px 10px",
                  fontSize: "11.5px",
                  fontWeight: 600,
                  marginBottom: "10px",
                  textAlign: "left",
                  lineHeight: 1.4,
                }}
              >
                {paymentError}
              </div>
            )}

            <div style={{ display: "grid", gap: "8px" }}>
              <a
                href={orderModal.paymentLinkUrl}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  background: "#1668E8",
                  color: "#FFFFFF",
                  border: "2px solid #1C2430",
                  boxShadow: "2.5px 2.5px 0px #1C2430",
                  padding: "9px 12px",
                  borderRadius: "10px",
                  fontWeight: 800,
                  fontSize: "13px",
                  textDecoration: "none",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "6px",
                }}
              >
                <span>Buka Halaman Pembayaran SumoPod</span>
                <ExternalLink style={{ width: "14px", height: "14px" }} />
              </a>

              <button
                type="button"
                onClick={handleCheckPaymentAndProceed}
                disabled={checkingPayment}
                style={{
                  background: paymentVerified ? "#10B981" : "#C3F53C",
                  color: paymentVerified ? "#FFFFFF" : "#1C2430",
                  border: "2px solid #1C2430",
                  boxShadow: "2.5px 2.5px 0px #1C2430",
                  padding: "10px 12px",
                  borderRadius: "10px",
                  fontWeight: 800,
                  fontSize: "13px",
                  cursor: checkingPayment ? "not-allowed" : "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "6px",
                }}
              >
                {checkingPayment ? (
                  "Memverifikasi ke SumoPod..."
                ) : paymentVerified ? (
                  <>
                    <span>Lanjut Buat Kata Sandi Akun</span>
                    <ArrowRight style={{ width: "15px", height: "15px" }} />
                  </>
                ) : (
                  <>
                    <span>Cek Status & Lanjut Buat Akun</span>
                    <ArrowRight style={{ width: "15px", height: "15px" }} />
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => setOrderModal(null)}
                style={{
                  background: "none",
                  border: "none",
                  color: "var(--muted, #6B7280)",
                  fontSize: "12px",
                  fontWeight: 700,
                  cursor: "pointer",
                  marginTop: "2px",
                }}
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Real YouTube Video Modal Player */}
      {modalVideo && (
        <div
          className="vmodal show"
          role="dialog"
          aria-modal="true"
          onClick={() => setModalVideo(null)}
        >
          <button
            className="vx"
            type="button"
            aria-label="Tutup video"
            onClick={() => setModalVideo(null)}
          >
            ×
          </button>
          <div
            className={`box ${!modalVideo.isWide ? "tegak" : ""}`}
            onClick={(e) => e.stopPropagation()}
          >
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${modalVideo.yt}?autoplay=1&rel=0&modestbranding=1`}
              title={modalVideo.title}
              width="100%"
              height="100%"
              style={{ border: 0 }}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
        </div>
      )}
    </>
  );
}
