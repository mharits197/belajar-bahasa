import { test } from "node:test";
import assert from "node:assert/strict";
import { groupByUnit } from "./curriculum";
import type { Lesson } from "./types";

const base = {
  level: "N5" as const,
  objectives: ["a"],
  estimateMin: 10,
  sources: [],
};

const lesson = (slug: string, unit: number, order: number): Lesson => ({
  ...base,
  slug,
  unit,
  order,
  title: slug,
  type: "reading",
  lang: "ja",
  file: `${slug}.mdx`,
});

test("groupByUnit sorts units and lessons", () => {
  const units = groupByUnit([lesson("c", 2, 1), lesson("b", 1, 2), lesson("a", 1, 1)]);
  assert.deepEqual(
    units.map((u) => u.unit),
    [1, 2],
  );
  assert.deepEqual(
    units[0].lessons.map((l) => l.slug),
    ["a", "b"],
  );
});

test("groupByUnit keeps every lesson once", () => {
  const units = groupByUnit([lesson("a", 1, 1), lesson("b", 1, 1)]);
  assert.equal(units[0].lessons.length, 2);
});
