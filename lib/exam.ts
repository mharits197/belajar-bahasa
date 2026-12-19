import type { ExamQuestion, ExamSection } from "./types";

export type ExamResult = {
  correct: number;
  total: number;
  wrongIds: string[];
  sections: Record<string, { correct: number; total: number }>;
};

export function scoreExam(
  questions: ExamQuestion[],
  answers: Record<string, number>,
): ExamResult {
  const sections: Record<string, { correct: number; total: number }> = {};
  const wrongIds: string[] = [];
  let correct = 0;

  for (const question of questions) {
    const bucket = (sections[question.section] ??= { correct: 0, total: 0 });
    bucket.total += 1;

    if (answers[question.id] === question.answer) {
      correct += 1;
      bucket.correct += 1;
    } else {
      wrongIds.push(question.id);
    }
  }

  return { correct, total: questions.length, wrongIds, sections };
}

export const SECTION_LABELS: Record<ExamSection, string> = {
  "moji-goi": "Moji · Goi (huruf & kosakata)",
  "bunpou-dokkai": "Bunpou · Dokkai (tata bahasa & bacaan)",
};
