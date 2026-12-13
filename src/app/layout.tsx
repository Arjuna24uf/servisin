import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

/** Font teks & tabel. */
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

/** Font judul (karya desainer Indonesia). */
const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
});

/** Font plat nomor, kode WO, dan nominal pada nota. */
const jetbrains = JetBrains_Mono({
  variable: "--font-jetbrains",
  subsets: ["latin"],
  weight: ["500", "700"],
});

export const metadata: Metadata = {
  title: "SERVISIN — Kasir & Manajemen Bengkel Mobil",
  description: "Kelola bengkel lebih mudah, cepat, dan terstruktur.",
};

/**
 * `viewportFit: "cover"` membuat `env(safe-area-inset-bottom)` bekerja di
 * iPhone, sehingga navigasi bawah tidak tertutup garis home.
 */
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="id"
      className={`${inter.variable} ${jakarta.variable} ${jetbrains.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
