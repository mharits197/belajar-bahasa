import { test } from "node:test";
import assert from "node:assert/strict";
import { scoreExam } from "./exam";
import type { ExamQuestion } from "./types";

const q = (
  id: string,
  answer: number,
  section: "moji-goi" | "bunpou-dokkai" = "moji-goi",
): ExamQuestion => ({ id, section, prompt: "?", choices: ["a", "b", "c"], answer });

test("scoreExam counts unanswered questions as wrong", () => {
  const r = scoreExam([q("q1", 0), q("q2", 1)], { q1: 0 });
  assert.equal(r.correct, 1);
  assert.equal(r.total, 2);
  assert.deepEqual(r.wrongIds, ["q2"]);
});

test("scoreExam reports per section totals", () => {
  const r = scoreExam([q("q1", 0), q("q2", 1, "bunpou-dokkai")], { q1: 0, q2: 1 });
  assert.deepEqual(r.sections["moji-goi"], { correct: 1, total: 1 });
  assert.deepEqual(r.sections["bunpou-dokkai"], { correct: 1, total: 1 });
});

test("scoreExam ignores answers for unknown ids", () => {
  const r = scoreExam([q("q1", 0)], { q1: 0, ghost: 2 });
  assert.equal(r.correct, 1);
  assert.equal(r.total, 1);
});
