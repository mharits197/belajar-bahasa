import { test } from "node:test";
import assert from "node:assert/strict";
import { emptyProgress, hasProgress, parseProgress, toggleLesson, recordDrill, importProgress } from "./progress";

test("parseProgress falls back to empty on corrupt or foreign data", () => {
  assert.deepEqual(parseProgress("{not json"), emptyProgress());
  assert.deepEqual(parseProgress(JSON.stringify({ v: 99 })), emptyProgress());
  assert.deepEqual(parseProgress(null), emptyProgress());
});

test("parseProgress keeps valid data", () => {
  const p = toggleLesson(emptyProgress(), "hiragana-vokal", "2026-12-19T10:00:00.000Z");
  assert.equal(parseProgress(JSON.stringify(p)).lessons["hiragana-vokal"].done, true);
});

test("toggleLesson is pure and flips status", () => {
  const base = emptyProgress();
  const done = toggleLesson(base, "a", "2026-12-19T10:00:00.000Z");
  const undone = toggleLesson(done, "a", "2026-12-19T11:00:00.000Z");
  assert.equal(base.lessons.a, undefined);
  assert.equal(done.lessons.a.done, true);
  assert.equal(undone.lessons.a.done, false);
});

test("recordDrill keeps the latest score per drill", () => {
  const p = recordDrill(emptyProgress(), "kana-1", 3, 5, "2026-12-19T10:00:00.000Z");
  assert.deepEqual(p.drills["kana-1"], { correct: 3, total: 5, at: "2026-12-19T10:00:00.000Z" });
});

test("importProgress returns empty progress for garbage", () => {
  assert.deepEqual(importProgress("bukan json"), emptyProgress());
});

test("parseProgress rejects nested malformed entries", () => {
  assert.deepEqual(
    parseProgress(JSON.stringify({ v: 1, lessons: { a: null }, drills: {}, exams: [] })),
    emptyProgress(),
  );
  assert.deepEqual(
    parseProgress(
      JSON.stringify({ v: 1, lessons: {}, drills: { d: {} }, exams: [{ level: "N5" }] }),
    ),
    emptyProgress(),
  );
});

test("hasProgress sees drills-only progress", () => {
  assert.equal(hasProgress(emptyProgress()), false);
  assert.equal(hasProgress(recordDrill(emptyProgress(), "d", 1, 2, "2026-12-19T10:00:00.000Z")), true);
});
