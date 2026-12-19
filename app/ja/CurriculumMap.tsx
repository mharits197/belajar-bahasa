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
      <div className="card span-12">
        <p className="stat">
          {done} / {total}
        </p>
        <p className="muted">
          pelajaran selesai. Semua unit terbuka — urutan di bawah anjuran, bukan
          syarat.
        </p>
      </div>

      {units.map((unit) => (
        <section key={unit.unit} className="card span-6">
          <span className="chip">Unit {unit.unit}</span>
          <ul className="lesson-list">
            {unit.lessons.map((lesson) => (
              <li key={lesson.slug}>
                <Link href={`/ja/${lesson.slug}/`}>
                  {progress.lessons[lesson.slug]?.done ? "✔ " : ""}
                  {lesson.title}
                </Link>
                <span className="muted">
                  {lesson.type} · {lesson.estimateMin} menit
                </span>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}
