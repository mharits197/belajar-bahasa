import type { Metadata } from "next";
import Link from "next/link";
import { Noto_Sans_JP } from "next/font/google";
import "./globals.css";

const notoSansJP = Noto_Sans_JP({
  subsets: ["latin"],
  weight: ["400", "600", "700"],
  display: "swap",
  variable: "--font-sans",
});

export const metadata: Metadata = {
  title: "Belajar Bahasa",
  description: "Belajar Jepang dan Inggris dari nol, dalam Bahasa Indonesia.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={notoSansJP.variable}>
      <body>
        <header className="site-header">
          <Link href="/" className="brand">
            Belajar Bahasa
          </Link>
          <nav>
            <Link href="/ja">Jepang</Link>
            <Link href="/progres">Progres</Link>
          </nav>
        </header>
        <main>{children}</main>
        <footer className="site-footer">
          <Link href="/tentang">Tentang &amp; sumber</Link>
          <Link href="/dukungan">Dukungan</Link>
        </footer>
      </body>
    </html>
  );
}
