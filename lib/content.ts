import fs from "node:fs";
import path from "node:path";
import { parse as parseYaml } from "yaml";
import type {
  ExamFile,
  ExamQuestion,
  Exercise,
  Frontmatter,
  Lang,
  Lesson,
  LessonType,
  Level,
  Source,
} from "./types";

const LEVELS: Level[] = ["N5", "A1"];
const TYPES: LessonType[] = ["reading", "writing", "grammar", "vocab", "kanji", "exam"];
const PLACEHOLDER = /todo|fixme|lorem ipsum/i;

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

export function parseFrontmatter(raw: string): { data: unknown; body: string } {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(raw);
  if (!match) return { data: {}, body: raw };
  return { data: parseYaml(match[1]), body: raw.slice(match[0].length) };
}

const isNonEmptyString = (v: unknown): v is string => typeof v === "string" && v.trim() !== "";

export function containsPlaceholder(text: string): boolean {
  return PLACEHOLDER.test(text);
}

function validateSource(value: unknown, where: string, errors: string[]): void {
  if (!isObject(value)) {
    errors.push(`${where}: source must be an object`);
    return;
  }
  if (value.kind !== "youtube") errors.push(`${where}: source kind must be "youtube"`);
  if (value.embed !== undefined && typeof value.embed !== "boolean") {
    errors.push(`${where}: source embed must be a boolean`);
  }
  for (const field of ["url", "title", "channel", "accessed"] as const) {
    if (!isNonEmptyString(value[field])) errors.push(`${where}: source missing ${field}`);
  }
}

function validateExercise(value: unknown, where: string, errors: string[]): void {
  if (!isObject(value)) {
    errors.push(`${where}: exercise must be an object`);
    return;
  }
  if (!isNonEmptyString(value.prompt)) errors.push(`${where}: prompt missing`);
  else if (PLACEHOLDER.test(value.prompt)) errors.push(`${where}: prompt has placeholder text`);

  switch (value.kind) {
    case "mcq": {
      const choices = value.choices;
      if (!Array.isArray(choices) || choices.length < 2 || !choices.every(isNonEmptyString)) {
        errors.push(`${where}: choices must be at least 2 strings`);
        break;
      }
      if (typeof value.answer !== "number" || !Number.isInteger(value.answer)) {
        errors.push(`${where}: answer must be an integer`);
      } else if (value.answer < 0 || value.answer >= choices.length) {
        errors.push(`${where}: answer ${value.answer} out of range for ${choices.length} choices`);
      }
      break;
    }
    case "typing": {
      const accept = value.accept;
      if (!Array.isArray(accept) || accept.length === 0 || !accept.every(isNonEmptyString)) {
        errors.push(`${where}: accept must be a non-empty list of strings`);
      }
      break;
    }
    case "match": {
      const pairs = value.pairs;
      if (
        !Array.isArray(pairs) ||
        pairs.length < 2 ||
        !pairs.every((p) => Array.isArray(p) && p.length === 2 && p.every(isNonEmptyString))
      ) {
        errors.push(`${where}: pairs must be at least 2 [left, right] string pairs`);
        break;
      }
      const lefts = pairs.map(([left]) => left as string);
      if (new Set(lefts).size !== lefts.length) {
        errors.push(`${where}: duplicate left key in pairs`);
      }
      break;
    }
    default:
      errors.push(`${where}: unknown exercise kind "${String(value.kind)}"`);
  }
}

export function validateLesson(data: unknown, slug: string): string[] {
  const errors: string[] = [];
  const where = slug || "(no slug)";

  if (!isObject(data)) return [`${where}: frontmatter must be a mapping`];

  if (!isNonEmptyString(data.title)) errors.push(`${where}: missing title`);
  else if (PLACEHOLDER.test(data.title)) errors.push(`${where}: title has placeholder text`);

  if (!LEVELS.includes(data.level as Level)) errors.push(`${where}: missing or invalid level`);
  if (!TYPES.includes(data.type as LessonType)) errors.push(`${where}: missing or invalid type`);

  for (const field of ["unit", "order"] as const) {
    const value = data[field];
    if (typeof value !== "number" || !Number.isInteger(value) || value < 1) {
      errors.push(`${where}: missing or invalid ${field}`);
    }
  }

  const objectives = data.objectives;
  if (!Array.isArray(objectives) || objectives.length === 0 || !objectives.every(isNonEmptyString)) {
    errors.push(`${where}: missing objectives`);
  } else if (objectives.some((o) => PLACEHOLDER.test(o))) {
    errors.push(`${where}: objectives have placeholder text`);
  }

  if (typeof data.estimateMin !== "number" || !(data.estimateMin > 0)) {
    errors.push(`${where}: missing or invalid estimateMin`);
  }

  if (data.sources !== undefined) {
    if (!Array.isArray(data.sources)) errors.push(`${where}: sources must be a list`);
    else data.sources.forEach((s, i) => validateSource(s, `${where}: sources[${i}]`, errors));
  }

  if (data.exercises !== undefined) {
    if (!Array.isArray(data.exercises)) errors.push(`${where}: exercises must be a list`);
    else data.exercises.forEach((e, i) => validateExercise(e, `${where}: exercises[${i}]`, errors));
  }

  return errors;
}

const contentRoot = (lang: Lang) => path.join(process.cwd(), "content", lang);

function walk(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    if (entry.name.startsWith("_")) return [];
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return walk(full);
    return entry.name.endsWith(".mdx") ? [full] : [];
  });
}

export function slugFromFile(file: string): string {
  return path.basename(file, ".mdx").replace(/^\d+-/, "");
}

export function listLessons(lang: Lang): Lesson[] {
  const seen = new Set<string>();
  const lessons = walk(contentRoot(lang)).map((file) => {
    const slug = slugFromFile(file);
    if (seen.has(slug)) throw new Error(`${lang}: duplicate lesson slug "${slug}" (${file})`);
    seen.add(slug);

    const { data, body } = parseFrontmatter(fs.readFileSync(file, "utf8"));
    const errors = validateLesson(data, slug);
    if (containsPlaceholder(body)) errors.push(`${slug}: body contains placeholder text`);
    if (errors.length > 0) {
      throw new Error(`Invalid lesson frontmatter:\n${errors.join("\n")}\n(file: ${file})`);
    }
    return { ...(data as Frontmatter), lang, slug, file };
  });

  return lessons.sort((a, b) => a.unit - b.unit || a.order - b.order || a.slug.localeCompare(b.slug));
}

export function duplicateOrderErrors(lessons: Lesson[]): string[] {
  const seen = new Map<string, string>();
  const errors: string[] = [];
  for (const lesson of lessons) {
    const key = `${lesson.unit}:${lesson.order}`;
    const owner = seen.get(key);
    if (owner) errors.push(`${lesson.slug}: unit ${lesson.unit} order ${lesson.order} already used by ${owner}`);
    else seen.set(key, lesson.slug);
  }
  return errors;
}

export function getLesson(lang: Lang, slug: string): { lesson: Lesson; body: string } | null {
  const lesson = listLessons(lang).find((l) => l.slug === slug);
  if (!lesson) return null;
  return { lesson, body: parseFrontmatter(fs.readFileSync(lesson.file, "utf8")).body };
}

export function listExams(lang: Lang): ExamFile[] {
  const dir = path.join(contentRoot(lang), "exams");
  if (!fs.existsSync(dir)) return [];

  return fs
    .readdirSync(dir)
    .filter((name) => name.endsWith(".json"))
    .map((name) => {
      const file = path.join(dir, name);
      const exam = JSON.parse(fs.readFileSync(file, "utf8")) as ExamFile;
      const errors: string[] = [];

      if (!LEVELS.includes(exam.level)) errors.push("invalid level");
      if (!(exam.durationMin > 0)) errors.push("invalid durationMin");
      if (!Array.isArray(exam.questions) || exam.questions.length < 5) {
        errors.push("needs at least 5 questions");
      } else {
        const ids = new Set<string>();
        exam.questions.forEach((q: ExamQuestion, i) => {
          const where = `questions[${i}]`;
          if (!isNonEmptyString(q.id)) errors.push(`${where}: missing id`);
          else if (ids.has(q.id)) errors.push(`${where}: duplicate id "${q.id}"`);
          ids.add(q.id);
          if (q.section !== "moji-goi" && q.section !== "bunpou-dokkai") {
            errors.push(`${where}: invalid section`);
          }
          if (!isNonEmptyString(q.prompt)) errors.push(`${where}: missing prompt`);
          if (!Array.isArray(q.choices) || q.choices.length < 2) {
            errors.push(`${where}: choices must be at least 2`);
          } else if (!Number.isInteger(q.answer) || q.answer < 0 || q.answer >= q.choices.length) {
            errors.push(`${where}: answer out of range`);
          }
        });
      }

      if (errors.length > 0) throw new Error(`Invalid exam ${file}:\n${errors.join("\n")}`);
      return exam;
    });
}

export type { Exercise, Source };
