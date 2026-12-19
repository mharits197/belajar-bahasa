"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { Unit } from "@/lib/curriculum";
import { emptyProgress, readProgress, type Progress } from "@/lib/progress";

export function CurriculumMap({ units }: { units: Unit[] }) {
  const [progress, setProgress] = useState<Progress>(emptyProgress);

  useEffect(() => {
    setProgress(readProgress());
  }, []);

  const total = units.reduce((sum, unit) => sum + unit.lessons.length, 0);
  const done = units.reduce(
    (sum, unit) => sum + unit.lessons.filter((lesson) => progress.lessons[lesson.slug]?.done).length,
    0,
  );

  return (
    <>
      <p className="muted">
        {done} dari {total} pelajaran selesai. Semua unit terbuka — urutan di bawah
        anjuran, bukan syarat.
      </p>

      {units.map((unit) => (
        <section key={unit.unit} className="card">
          <h2>Unit {unit.unit}</h2>
          <ol>
            {unit.lessons.map((lesson) => (
              <li key={lesson.slug}>
                <Link href={`/ja/${lesson.slug}/`}>{lesson.title}</Link>{" "}
                <span className="muted">
                  {progress.lessons[lesson.slug]?.done ? "✔ " : ""}
                  {lesson.type} · {lesson.estimateMin} menit
                </span>
              </li>
            ))}
          </ol>
        </section>
      ))}
    </>
  );
}
