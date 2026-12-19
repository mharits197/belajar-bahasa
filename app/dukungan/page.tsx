import type { Metadata } from "next";

export const metadata: Metadata = { title: "Dukungan — Belajar Bahasa" };

const DONATION_URL = "";

export default function SupportPage() {
  return (
    <>
      <h1>Dukungan</h1>

      <section className="prose">
        <p>
          Semua materi di situs ini gratis dan tetap gratis. Tidak ada materi yang
          dikunci di balik donasi, tidak ada langganan.
        </p>
        <p>
          Bila situs ini membantu, kamu bisa memberi dukungan sukarela untuk menutup
          biaya server dan waktu penulisan materi. Donasi tidak membeli akses apa pun.
        </p>

        {DONATION_URL ? (
          <p>
            <a href={DONATION_URL} rel="noopener noreferrer" target="_blank">
              Dukung lewat Saweria
            </a>
          </p>
        ) : (
          <p className="muted">Tautan donasi belum dibuka.</p>
        )}

        <h2>Cara lain membantu</h2>
        <ul>
          <li>Laporkan kesalahan materi atau tautan video yang mati.</li>
          <li>Usulkan topik yang belum ada.</li>
          <li>Bagikan ke teman yang sedang belajar bahasa.</li>
        </ul>
      </section>
    </>
  );
}
