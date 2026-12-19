"use client";

import { useEffect, useState } from "react";
import { readProgress, toggleLesson, writeProgress } from "@/lib/progress";

export function LessonDone({ slug }: { slug: string }) {
  const [done, setDone] = useState<boolean | null>(null);

  useEffect(() => {
    setDone(readProgress().lessons[slug]?.done ?? false);
  }, [slug]);

  function toggle() {
    const next = toggleLesson(readProgress(), slug, new Date().toISOString());
    writeProgress(next);
    setDone(next.lessons[slug]?.done ?? false);
  }

  return (
    <p className="lesson-done">
      <button type="button" onClick={toggle} aria-pressed={done === true}>
        {done === true ? "✔ Sudah selesai" : "Tandai selesai"}
      </button>
    </p>
  );
}
