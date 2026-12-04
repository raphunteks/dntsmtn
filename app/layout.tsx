import type { Metadata, Viewport } from "next";
import Script from "next/script";
import "./globals.css";
import { getCmsData } from "@/lib/db";
import { JsonLd } from "@/components/seo/JsonLd";
import { HydrationCleaner } from "@/components/HydrationCleaner";

export const viewport: Viewport = {
  themeColor: "#E8ECF3",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://dentswebmotion.my.id").replace(/\/$/, "");

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "DENTSWEB MOTION — Satu kalimat jadi video bergerak dan bersuara",
    template: "%s | DENTSWEB MOTION",
  },
  description:
    "Ubah satu kalimat ide menjadi video motion graphic MP4 bersuara dan bergaya sinematik dalam hitungan menit lewat chat AI.",
  keywords: [
    "motion graphics",
    "video generator",
    "AI motion",
    "dentsweb motion",
    "remotion",
    "video visual",
    "claude code",
    "animasi ai",
    "video shorts otomatis",
  ],
  authors: [{ name: "DentsWeb Motion" }],
  creator: "DentsWeb Motion",
  publisher: "DentsWeb Motion",
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  alternates: {
    canonical: "/",
  },
  icons: {
    icon: [
      { url: "/dentsweb-logo.svg", type: "image/svg+xml" },
      { url: "/favicon.svg", type: "image/svg+xml" },
    ],
    shortcut: "/dentsweb-logo.svg",
    apple: "/dentsweb-logo.svg",
  },
  openGraph: {
    title: "DENTSWEB MOTION — Satu kalimat jadi video bergerak dan bersuara",
    description:
      "Ubah satu kalimat ide menjadi video motion graphic MP4 bersuara dan bergaya sinematik dalam hitungan menit lewat chat AI.",
    url: siteUrl,
    siteName: "DENTSWEB MOTION",
    locale: "id_ID",
    type: "website",
    images: [
      {
        url: "https://img.youtube.com/vi/VXAmD_MabrQ/maxresdefault.jpg",
        width: 1280,
        height: 720,
        alt: "DentsWeb Motion Studio",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "DENTSWEB MOTION — Satu kalimat jadi video bergerak dan bersuara",
    description:
      "Ubah satu kalimat ide menjadi video motion graphic MP4 bersuara dalam hitungan menit.",
    images: ["https://img.youtube.com/vi/VXAmD_MabrQ/maxresdefault.jpg"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const cmsData = getCmsData();

  return (
    <html lang="id" data-theme="light" suppressHydrationWarning>
      <body
        className="antialiased min-h-screen selection:bg-[#1668e8] selection:text-white"
        suppressHydrationWarning
      >
        <Script
          id="anti-bis"
          strategy="beforeInteractive"
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var ce=console.error;console.error=function(){var msg=Array.prototype.join.call(arguments," ");if(msg.indexOf("bis_skin_checked")!==-1||msg.indexOf("bis_register")!==-1||msg.indexOf("__processed_")!==-1||msg.indexOf("cz-shortcut-listen")!==-1||msg.indexOf("fdprocessedid")!==-1||(msg.indexOf("hydration")!==-1&&(msg.indexOf("__next_metadata_boundary__")!==-1||msg.indexOf("bis_")!==-1)))return;return ce.apply(console,arguments);};var s=Element.prototype.setAttribute;Element.prototype.setAttribute=function(n,v){if(n&&(n.indexOf("bis_")===0||n.indexOf("__processed_")===0||n==="cz-shortcut-listen"||n==="fdprocessedid"))return;return s.apply(this,arguments);};var t=sessionStorage.getItem("olm.theme");if(t==="dark"||t==="light"){document.documentElement.dataset.theme=t;}}catch(e){}})();`,
          }}
        />
        <JsonLd data={cmsData} />
        <HydrationCleaner />
        {children}
      </body>
    </html>
  );
}
