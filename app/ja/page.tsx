import type { Metadata } from "next";
import Link from "next/link";
import { listLessons } from "@/lib/content";
import { groupByUnit } from "@/lib/curriculum";
import { CurriculumMap } from "./CurriculumMap";

export const metadata: Metadata = { title: "Jepang N5 — Belajar Bahasa" };

export default function JapanesePage() {
  const units = groupByUnit(listLessons("ja"));

  return (
    <div className="bento">
      <div className="card span-8">
        <span className="chip">JLPT N5</span>
        <h1>Jepang</h1>
        <p className="muted">
          Mulai dari kana, lalu kosakata, tata bahasa, dan latihan ujian berformat N5.
        </p>
      </div>

      <Link href="/ja/ujian/n5/" className="card span-4">
        <h2>Latihan ujian N5</h2>
        <p className="muted">10 soal mini, dinilai langsung.</p>
      </Link>

      <CurriculumMap units={units} />
    </div>
  );
}
