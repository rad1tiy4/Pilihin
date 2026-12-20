import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});
export const metadata: Metadata = {
  title: "Pilihin — Jadwal harian",
  description:
    "Atur kegiatan, lihat jadwal mingguan, dan temukan waktu luang dalam satu kalender pribadi.",
  icons: { icon: "/pilihin.svg" },
};
const themeInitScript = `try{document.documentElement.classList.toggle('dark',localStorage.getItem('pilihin-theme')==='dark')}catch{}`;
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
      <body>{children}</body>
    </html>
  );
}
