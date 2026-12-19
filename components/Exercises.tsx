"use client";

import { useState } from "react";
import { gradeChoice, gradeMatch, gradeText } from "@/lib/exercises";
import { readProgress, recordDrill, writeProgress } from "@/lib/progress";
import type { Exercise } from "@/lib/types";

type Answer = string | Record<string, string>;

function isCorrect(exercise: Exercise, answer: Answer | undefined): boolean {
  if (answer === undefined) return false;
  if (exercise.kind === "mcq") return typeof answer === "string" && gradeChoice(exercise, answer);
  if (exercise.kind === "typing") return typeof answer === "string" && gradeText(exercise, answer);
  return typeof answer === "object" && gradeMatch(exercise, answer);
}

export function Exercises({ items, drillId }: { items: Exercise[]; drillId: string }) {
  const [answers, setAnswers] = useState<Record<number, Answer>>({});
  const [checked, setChecked] = useState(false);

  if (items.length === 0) return null;

  const results = items.map((exercise, index) => isCorrect(exercise, answers[index]));
  const correct = results.filter(Boolean).length;

  function setAnswer(index: number, value: Answer) {
    setAnswers((current) => ({ ...current, [index]: value }));
    setChecked(false);
  }

  function check() {
    setChecked(true);
    writeProgress(
      recordDrill(readProgress(), drillId, correct, items.length, new Date().toISOString()),
    );
  }

  function reset() {
    setAnswers({});
    setChecked(false);
  }

  return (
    <section className="exercises" aria-labelledby="latihan">
      <h2 id="latihan">Latihan</h2>
      <ol>
        {items.map((exercise, index) => {
          const ok = results[index];
          return (
            <li key={exercise.prompt}>
              <ExerciseItem
                exercise={exercise}
                index={index}
                answer={answers[index]}
                onChange={(value) => setAnswer(index, value)}
                checked={checked}
                correct={ok}
              />
            </li>
          );
        })}
      </ol>

      <div className="exercise-actions">
        <button type="button" onClick={check} disabled={Object.keys(answers).length === 0}>
          Periksa jawaban
        </button>
        <button type="button" onClick={reset}>
          Ulangi
        </button>
        {checked && (
          <span role="status" className={correct === items.length ? "ok" : "bad"}>
            {correct} dari {items.length} benar
          </span>
        )}
      </div>
    </section>
  );
}

function ExerciseItem({
  exercise,
  index,
  answer,
  onChange,
  checked,
  correct,
}: {
  exercise: Exercise;
  index: number;
  answer: Answer | undefined;
  onChange: (value: Answer) => void;
  checked: boolean;
  correct: boolean;
}) {
  const status = checked ? (correct ? "✔ benar" : "✘ salah") : "";

  if (exercise.kind === "mcq") {
    return (
      <div className="exercise">
        <p>{exercise.prompt}</p>
        <fieldset>
          <legend className="visually-hidden">Pilih satu jawaban</legend>
          {exercise.choices.map((choice, choiceIndex) => (
            <label key={choice} className="choice">
              <input
                type="radio"
                name={`exercise-${index}`}
                checked={answer === String(choiceIndex)}
                onChange={() => onChange(String(choiceIndex))}
              />
              <span>{choice}</span>
            </label>
          ))}
        </fieldset>
        {checked && (
          <p className={correct ? "ok" : "bad"}>
            {status}
            {!correct && ` — jawaban benar: ${exercise.choices[exercise.answer]}`}
            {exercise.explain && <> · {exercise.explain}</>}
          </p>
        )}
      </div>
    );
  }

  if (exercise.kind === "typing") {
    return (
      <div className="exercise">
        <label>
          {exercise.prompt}
          <input
            type="text"
            value={typeof answer === "string" ? answer : ""}
            onChange={(event) => onChange(event.target.value)}
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
          />
        </label>
        {exercise.hint && !checked && <p className="muted">Petunjuk: {exercise.hint}</p>}
        {checked && (
          <p className={correct ? "ok" : "bad"}>
            {status}
            {!correct && <> — jawaban diterima: {exercise.accept.join(" / ")}</>}
          </p>
        )}
      </div>
    );
  }

  const mapping = typeof answer === "object" ? answer : {};
  const options = [...new Set(exercise.pairs.map(([, right]) => right))].sort((a, b) =>
    a.localeCompare(b),
  );

  return (
    <div className="exercise">
      <p>{exercise.prompt}</p>
      <table className="match">
        <tbody>
          {exercise.pairs.map(([left]) => (
            <tr key={left}>
              <th scope="row">{left}</th>
              <td>
                <select
                  aria-label={`Pasangan untuk ${left}`}
                  value={mapping[left] ?? ""}
                  onChange={(event) => onChange({ ...mapping, [left]: event.target.value })}
                >
                  <option value="">—</option>
                  {options.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {checked && (
        <p className={correct ? "ok" : "bad"}>
          {status}
          {!correct && (
            <> — pasangan benar: {exercise.pairs.map(([l, r]) => `${l}=${r}`).join(", ")}</>
          )}
        </p>
      )}
    </div>
  );
}
