import type { Metadata } from "next";
import Link from "next/link";
import { ExamRunner } from "@/components/ExamRunner";
import { listExams } from "@/lib/content";

export const metadata: Metadata = { title: "Latihan ujian N5 — Belajar Bahasa" };

export default function N5ExamPage() {
  const exam = listExams("ja").find((item) => item.level === "N5");

  if (!exam) {
    return (
      <>
        <h1>Latihan ujian N5</h1>
        <p className="muted">Bank soal belum tersedia.</p>
        <p>
          <Link href="/ja">Kembali ke kurikulum</Link>
        </p>
      </>
    );
  }

  return (
    <>
      <p className="muted">
        <Link href="/ja">Jepang N5</Link> · ujian mini
      </p>
      <h1>Latihan ujian N5</h1>
      <p className="muted">
        Format mengikuti JLPT N5 (moji-goi dan bunpou-dokkai), dalam versi mini.
        Skor disimpan di browser ini.
      </p>
      <ExamRunner exam={exam} />
    </>
  );
}
