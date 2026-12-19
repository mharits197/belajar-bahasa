import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "Belajar Bahasa",
  description: "Belajar Jepang dan Inggris dari nol, dalam Bahasa Indonesia.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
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
