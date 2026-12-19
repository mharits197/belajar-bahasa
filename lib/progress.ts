export type Progress = {
  v: 1;
  lessons: Record<string, { done: boolean; at: string }>;
  drills: Record<string, { correct: number; total: number; at: string }>;
  exams: Array<{ level: string; score: number; total: number; at: string }>;
};

export const STORAGE_KEY = "bb:progress:v1";

export function emptyProgress(): Progress {
  return { v: 1, lessons: {}, drills: {}, exams: [] };
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isTimestamp = (value: unknown): value is string => typeof value === "string";

const isLessonEntry = (value: unknown): boolean =>
  isObject(value) && typeof value.done === "boolean" && isTimestamp(value.at);

const isDrillEntry = (value: unknown): boolean =>
  isObject(value) &&
  Number.isInteger(value.correct) &&
  Number.isInteger(value.total) &&
  isTimestamp(value.at);

const isExamEntry = (value: unknown): boolean =>
  isObject(value) &&
  typeof value.level === "string" &&
  Number.isInteger(value.score) &&
  Number.isInteger(value.total) &&
  isTimestamp(value.at);

const allEntries = (value: unknown, check: (entry: unknown) => boolean): boolean =>
  isObject(value) && Object.values(value).every(check);

export function parseProgress(raw: string | null): Progress {
  if (!raw) return emptyProgress();

  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return emptyProgress();
  }

  if (!isObject(data) || data.v !== 1) return emptyProgress();
  if (!allEntries(data.lessons, isLessonEntry)) return emptyProgress();
  if (!allEntries(data.drills, isDrillEntry)) return emptyProgress();
  if (!Array.isArray(data.exams) || !data.exams.every(isExamEntry)) return emptyProgress();

  return data as Progress;
}

export function hasProgress(progress: Progress): boolean {
  return (
    Object.keys(progress.lessons).length > 0 ||
    Object.keys(progress.drills).length > 0 ||
    progress.exams.length > 0
  );
}

export function toggleLesson(progress: Progress, id: string, at: string): Progress {
  const current = progress.lessons[id];
  return {
    ...progress,
    lessons: { ...progress.lessons, [id]: { done: !current?.done, at } },
  };
}

export function recordDrill(
  progress: Progress,
  id: string,
  correct: number,
  total: number,
  at: string,
): Progress {
  return { ...progress, drills: { ...progress.drills, [id]: { correct, total, at } } };
}

export function recordExam(progress: Progress, entry: Progress["exams"][number]): Progress {
  return { ...progress, exams: [...progress.exams, entry] };
}

export function readProgress(): Progress {
  if (typeof window === "undefined") return emptyProgress();
  try {
    return parseProgress(window.localStorage.getItem(STORAGE_KEY));
  } catch {
    return emptyProgress();
  }
}

export function writeProgress(progress: Progress): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // localStorage bisa diblokir atau penuh; situs tetap jalan tanpa menyimpan.
  }
}

export function exportProgress(progress: Progress): string {
  return JSON.stringify(progress, null, 2);
}

export function importProgress(raw: string): Progress {
  return parseProgress(raw);
}
