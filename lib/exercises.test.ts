import { test } from "node:test";
import assert from "node:assert/strict";
import { normalize, gradeChoice, gradeText, gradeMatch } from "./exercises";

test("normalize folds full-width latin, case, and stray spaces", () => {
  assert.equal(normalize("  ＫＡ  "), "ka");
});

test("gradeText accepts listed variants and rejects others", () => {
  const ex = { kind: "typing" as const, prompt: "Romaji dari か?", accept: ["ka", "か"] };
  assert.equal(gradeText(ex, " KA "), true);
  assert.equal(gradeText(ex, "か"), true);
  assert.equal(gradeText(ex, "ga"), false);
  assert.equal(gradeText(ex, ""), false);
});

test("gradeChoice only accepts the recorded index", () => {
  const ex = { kind: "mcq" as const, prompt: "?", choices: ["a", "b", "c"], answer: 1 };
  assert.equal(gradeChoice(ex, "1"), true);
  assert.equal(gradeChoice(ex, "0"), false);
  assert.equal(gradeChoice(ex, ""), false);
});

test("gradeMatch requires every pair", () => {
  const ex = {
    kind: "match" as const,
    prompt: "?",
    pairs: [
      ["あ", "a"],
      ["い", "i"],
    ] as [string, string][],
  };
  assert.equal(gradeMatch(ex, { あ: "a", い: "i" }), true);
  assert.equal(gradeMatch(ex, { あ: "a", い: "u" }), false);
  assert.equal(gradeMatch(ex, { あ: "a" }), false);
});
