import type { Metadata } from "next";
import Link from "next/link";
import { listLessons } from "@/lib/content";
import type { Source } from "@/lib/types";

export const metadata: Metadata = { title: "Tentang & sumber — Belajar Bahasa" };

export default function AboutPage() {
  const sources = new Map<string, Source>();
  for (const lesson of listLessons("ja")) {
    for (const source of lesson.sources ?? []) sources.set(source.url, source);
  }

  return (
    <>
      <h1>Tentang &amp; sumber</h1>

      <section className="prose">
        <h2>Untuk apa situs ini</h2>
        <p>
          Belajar bahasa Jepang (JLPT N5) dan Inggris (A1) dengan penjelasan dalam
          Bahasa Indonesia, dari nol sampai latihan ujian. Gratis, tanpa akun, tanpa
          iklan.
        </p>

        <h2>Cara pakai</h2>
        <ol>
          <li>
            Buka <Link href="/ja">kurikulum Jepang</Link> dan ikuti unit dari awal.
          </li>
          <li>Kerjakan latihan di akhir tiap pelajaran.</li>
          <li>
            Setelah satu unit, uji diri di <Link href="/ja/ujian/n5/">latihan ujian N5</Link>.
          </li>
          <li>
            Progres tersimpan di browser ini. Pindah perangkat lewat{" "}
            <Link href="/progres">halaman progres</Link>.
          </li>
        </ol>

        <h2>Sumber dan atribusi</h2>
        <p>
          Video disematkan lewat player resmi YouTube dan tidak diunduh ulang.
          Rangkuman, penjelasan, dan latihan ditulis sendiri. Bila sebuah video tidak
          bisa disematkan, situs menampilkan tautan biasa.
        </p>
        {sources.size > 0 && (
          <ul>
            {[...sources.values()].map((source) => (
              <li key={source.url}>
                <a href={source.url} rel="noopener noreferrer" target="_blank">
                  {source.title}
                </a>{" "}
                <span className="muted">
                  — {source.channel}, YouTube, diakses {source.accessed}
                </span>
              </li>
            ))}
          </ul>
        )}

        <h2>Lisensi</h2>
        <p>
          Materi di direktori <code>content/</code> berlisensi{" "}
          <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>:
          boleh dipakai dan diubah dengan atribusi, dan hasil turunannya memakai
          lisensi yang sama. Kode situs berlisensi MIT.
        </p>
        <p className="muted">
          Materi ditulis manusia bersama AI, lalu di-review sebelum tayang. Menemukan
          kesalahan? Laporkan lewat repo proyek.
        </p>
      </section>
    </>
  );
}
