import { test } from "node:test";
import assert from "node:assert/strict";
import { validateLesson, parseFrontmatter, slugFromFile } from "./content";

const valid = {
  title: "Hiragana: あ い う え お",
  level: "N5",
  type: "reading",
  unit: 1,
  order: 1,
  objectives: ["Mengenali 5 vokal hiragana"],
  estimateMin: 15,
};

test("validateLesson accepts a complete lesson", () => {
  assert.deepEqual(validateLesson(valid, "hiragana-vokal"), []);
});

test("validateLesson reports every missing field", () => {
  const errors = validateLesson({}, "x");
  for (const field of ["title", "level", "type", "unit", "order", "objectives", "estimateMin"]) {
    assert.ok(
      errors.some((e) => e.includes(field)),
      `missing ${field}`,
    );
  }
});

test("validateLesson rejects an mcq answer outside its choices", () => {
  const errors = validateLesson(
    { ...valid, exercises: [{ kind: "mcq", prompt: "?", choices: ["a", "b"], answer: 2 }] },
    "x",
  );
  assert.ok(errors.some((e) => e.includes("answer")));
});

test("validateLesson rejects an empty accept list on typing", () => {
  const errors = validateLesson(
    { ...valid, exercises: [{ kind: "typing", prompt: "?", accept: [] }] },
    "x",
  );
  assert.ok(errors.some((e) => e.includes("accept")));
});

test("validateLesson rejects placeholder text", () => {
  const errors = validateLesson({ ...valid, title: "TODO isi nanti" }, "x");
  assert.ok(errors.some((e) => e.includes("placeholder")));
});

test("parseFrontmatter splits yaml and body", () => {
  const { data, body } = parseFrontmatter("---\ntitle: Halo\n---\n# Isi\n");
  assert.equal((data as { title: string }).title, "Halo");
  assert.equal(body.trim(), "# Isi");
});

test("slugFromFile strips numeric ordering prefixes", () => {
  assert.equal(slugFromFile("/content/ja/01-kana/02-hiragana-k-row.mdx"), "hiragana-k-row");
  assert.equal(slugFromFile("/content/ja/01-kana/hiragana-vokal.mdx"), "hiragana-vokal");
});
