import type { Exercise } from "./types";

export function normalize(text: string): string {
  return text.normalize("NFKC").trim().replace(/\s+/g, " ").toLowerCase();
}

export function gradeChoice(ex: Extract<Exercise, { kind: "mcq" }>, choiceIndex: string): boolean {
  if (choiceIndex === "") return false;
  return Number(choiceIndex) === ex.answer;
}

export function gradeText(ex: Extract<Exercise, { kind: "typing" }>, input: string): boolean {
  const value = normalize(input);
  if (value === "") return false;
  return ex.accept.some((accepted) => normalize(accepted) === value);
}

export function gradeMatch(
  ex: Extract<Exercise, { kind: "match" }>,
  answer: Record<string, string>,
): boolean {
  return ex.pairs.every(([left, right]) => answer[left] === right);
}
