import type { Metadata } from "next";
import Link from "next/link";
import { listLessons } from "@/lib/content";
import { groupByUnit } from "@/lib/curriculum";
import { CurriculumMap } from "./CurriculumMap";

export const metadata: Metadata = { title: "Jepang N5 — Belajar Bahasa" };

export default function JapanesePage() {
  const units = groupByUnit(listLessons("ja"));

  return (
    <>
      <h1>Jepang — JLPT N5</h1>
      <p className="muted">
        Mulai dari kana, lalu kosakata, tata bahasa, dan latihan ujian berformat N5.
      </p>
      <CurriculumMap units={units} />
      <p className="card">
        <Link href="/ja/ujian/n5/">Latihan ujian N5</Link>
      </p>
    </>
  );
}
