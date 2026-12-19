import type { Lesson } from "./types";

export type Unit = {
  unit: number;
  lessons: Pick<Lesson, "slug" | "title" | "type" | "estimateMin" | "objectives" | "order">[];
};

export function groupByUnit(lessons: Lesson[]): Unit[] {
  const units = new Map<number, Unit["lessons"]>();

  for (const lesson of lessons) {
    const list = units.get(lesson.unit) ?? [];
    list.push({
      slug: lesson.slug,
      title: lesson.title,
      type: lesson.type,
      estimateMin: lesson.estimateMin,
      objectives: lesson.objectives,
      order: lesson.order,
    });
    units.set(lesson.unit, list);
  }

  return [...units.entries()]
    .sort(([a], [b]) => a - b)
    .map(([unit, items]) => ({
      unit,
      lessons: items.sort((a, b) => a.order - b.order || a.slug.localeCompare(b.slug)),
    }));
}
