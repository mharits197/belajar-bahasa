import { listExams, listLessons, duplicateOrderErrors } from "../lib/content";
import type { Lang } from "../lib/types";

const LANGS: Lang[] = ["ja", "en"];

let lessonCount = 0;
let questionCount = 0;
const errors: string[] = [];

for (const lang of LANGS) {
  try {
    const lessons = listLessons(lang);
    lessonCount += lessons.length;
    errors.push(...duplicateOrderErrors(lessons));
  } catch (error) {
    errors.push(`[${lang}] lessons: ${(error as Error).message}`);
  }
  try {
    for (const exam of listExams(lang)) questionCount += exam.questions.length;
  } catch (error) {
    errors.push(`[${lang}] exams: ${(error as Error).message}`);
  }
}

if (errors.length > 0) {
  for (const error of errors) console.error(error);
  process.exit(1);
}

console.log(`OK: ${lessonCount} lessons, ${questionCount} exam questions`);
