"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { SECTION_LABELS, scoreExam, type ExamResult } from "@/lib/exam";
import { readProgress, recordExam, writeProgress } from "@/lib/progress";
import type { ExamFile } from "@/lib/types";

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export function ExamRunner({ exam }: { exam: ExamFile }) {
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [result, setResult] = useState<ExamResult | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(exam.durationMin * 60);
  const submitted = useRef(false);

  const questionsById = useMemo(
    () => new Map(exam.questions.map((question) => [question.id, question])),
    [exam.questions],
  );

  function submit(current: Record<string, number>) {
    if (submitted.current) return;
    submitted.current = true;
    const scored = scoreExam(exam.questions, current);
    setResult(scored);
    writeProgress(
      recordExam(readProgress(), {
        level: exam.level,
        score: scored.correct,
        total: scored.total,
        at: new Date().toISOString(),
      }),
    );
  }

  useEffect(() => {
    if (result) return;
    const timer = setInterval(() => {
      setSecondsLeft((current) => {
        if (current <= 1) {
          clearInterval(timer);
          setAnswers((latest) => {
            submit(latest);
            return latest;
          });
          return 0;
        }
        return current - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [result]);

  function restart() {
    submitted.current = false;
    setAnswers({});
    setResult(null);
    setSecondsLeft(exam.durationMin * 60);
  }

  if (result) {
    return (
      <section>
        <h2>
          Skor {result.correct} / {result.total}
        </h2>
        <ul>
          {Object.entries(result.sections).map(([section, stats]) => (
            <li key={section}>
              {SECTION_LABELS[section as keyof typeof SECTION_LABELS] ?? section}:{" "}
              {stats.correct} / {stats.total}
            </li>
          ))}
        </ul>

        {result.wrongIds.length > 0 && (
          <>
            <h3>Yang perlu diulang</h3>
            <ol>
              {result.wrongIds.map((id) => {
                const question = questionsById.get(id);
                if (!question) return null;
                return (
                  <li key={id}>
                    <p>{question.prompt}</p>
                    <p className="ok">Jawaban benar: {question.choices[question.answer]}</p>
                  </li>
                );
              })}
            </ol>
          </>
        )}

        <button type="button" onClick={restart}>
          Ulangi ujian
        </button>
      </section>
    );
  }

  return (
    <section>
      <p className="muted">
        Waktu tersisa: <strong>{formatTime(secondsLeft)}</strong> · {exam.questions.length} soal
      </p>

      <ol>
        {exam.questions.map((question, index) => (
          <li key={question.id} className="exercise">
            <p>{question.prompt}</p>
            <fieldset>
              <legend className="visually-hidden">Soal {index + 1}</legend>
              {question.choices.map((choice, choiceIndex) => (
                <label key={choice} className="choice">
                  <input
                    type="radio"
                    name={`exam-${question.id}`}
                    checked={answers[question.id] === choiceIndex}
                    onChange={() =>
                      setAnswers((current) => ({ ...current, [question.id]: choiceIndex }))
                    }
                  />
                  <span>{choice}</span>
                </label>
              ))}
            </fieldset>
          </li>
        ))}
      </ol>

      <button type="button" onClick={() => submit(answers)}>
        Kumpulkan
      </button>
    </section>
  );
}
