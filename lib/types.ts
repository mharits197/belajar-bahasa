export type Lang = "ja" | "en";
export type Level = "N5" | "A1";
export type LessonType = "reading" | "writing" | "grammar" | "vocab" | "kanji" | "exam";

export type Source = {
  kind: "youtube";
  url: string;
  title: string;
  channel: string;
  accessed: string;
  /** false = video mematikan embed; tampilkan tautan saja. */
  embed?: boolean;
};

export type Exercise =
  | { kind: "mcq"; prompt: string; choices: string[]; answer: number; explain?: string }
  | { kind: "typing"; prompt: string; accept: string[]; hint?: string }
  | { kind: "match"; prompt: string; pairs: [string, string][] };

export type Frontmatter = {
  title: string;
  level: Level;
  type: LessonType;
  unit: number;
  order: number;
  objectives: string[];
  estimateMin: number;
  sources?: Source[];
  exercises?: Exercise[];
};

export type Lesson = Frontmatter & {
  lang: Lang;
  slug: string;
  file: string;
};

export type ExamSection = "moji-goi" | "bunpou-dokkai";

export type ExamQuestion = {
  id: string;
  section: ExamSection;
  prompt: string;
  choices: string[];
  answer: number;
};

export type ExamFile = {
  level: Level;
  durationMin: number;
  questions: ExamQuestion[];
};
