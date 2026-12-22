import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { PwaRegister } from "@/components/InstallApp";
import { SplashIntro } from "@/components/SplashIntro";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});
export const metadata: Metadata = {
  metadataBase: new URL("https://pilihin.raditiaradtia853.workers.dev"),
  title: "TimeCraft — Jadwal harian",
  description:
    "Atur kegiatan, lihat jadwal mingguan, jadwal berulang, dan isi waktu luang otomatis dalam satu kalender pribadi.",
  applicationName: "TimeCraft",
  manifest: "/manifest.webmanifest",
  robots: { index: true, follow: true },
  openGraph: {
    type: "website",
    locale: "id_ID",
    siteName: "TimeCraft",
    title: "TimeCraft — Atur hari & isi waktu luang tanpa bingung",
    description:
      "Kalender harian pribadi, jadwal berulang, dan pengisi waktu luang otomatis — sinkron di laptop & HP.",
    url: "https://pilihin.raditiaradtia853.workers.dev",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "TimeCraft — Jadwal harian & pengisi waktu luang",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "TimeCraft — Atur hari & isi waktu luang tanpa bingung",
    description:
      "Kalender harian pribadi, jadwal berulang, dan pengisi waktu luang otomatis — tersedia di Web, Windows .exe, dan Android .apk.",
    images: ["/og-image.png"],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "TimeCraft",
  },
  icons: {
    icon: [
      { url: "/timecraft.svg", type: "image/svg+xml" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
  },
};
export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#226C79" },
    { media: "(prefers-color-scheme: dark)", color: "#14333d" },
  ],
};
const themeInitScript = `try{document.documentElement.classList.toggle('dark',localStorage.getItem('pilihin-theme')==='dark')}catch{}try{var nativeShell=navigator.userAgent.indexOf('TimeCraftApp')!==-1||!!window.TimeCraftNative||!!window.__TIMECRAFT_DESKTOP__;var reduced=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;if(!nativeShell&&!reduced&&sessionStorage.getItem('timecraft-splash-seen')!=='piko'){document.documentElement.setAttribute('data-splash','1')}}catch{}`;
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id" suppressHydrationWarning className={jakarta.variable}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body>
        <SplashIntro />
        {children}
        <PwaRegister />
      </body>
    </html>
  );
}
