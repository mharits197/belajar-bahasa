# Belajar Bahasa MVP (Fase 1–2) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Situs statis Next.js yang menyajikan pelajaran Jepang N5 (MDX + embed YouTube + latihan interaktif + ujian mini) dengan progres di localStorage, ter-deploy sebagai satu container nginx 64 MB di A10.

**Architecture:** Materi adalah file `.mdx` di `content/<lang>/`, urutan diturunkan dari frontmatter (`unit`, `order`). `next build` dengan `output: 'export'` + `trailingSlash: true` menghasilkan `out/` berisi HTML statis. Logika murni (validasi konten, penilaian latihan, progres, skor ujian) tinggal di `lib/` dan diuji dengan `node --test`. Tidak ada server, DB, atau auth.

**Tech Stack:** Next.js 16.5.3 (App Router, static export), React 19.3.1, next-mdx-remote 6.0.0 (`compileMDX` di RSC saat build), remark-gfm 4.0.1, TypeScript, CSS Modules, `node --test` + `tsx`, Docker multi-stage `node:24-alpine` → `nginx:1.30-alpine`.

**Spec:** `docs/superpowers/specs/2026-12-19-belajar-bahasa-design.md`

## Global Constraints

- Node lokal 24.18.0; image build `node:24-alpine`; image runtime `nginx:1.30-alpine` (verifikasi tag ke Docker Hub pada hari deploy; pin minor/patch, jangan `:latest`).
- `next.config.ts`: `output: 'export'`, `trailingSlash: true`, `images.unoptimized: true`.
- Dilarang: database, auth, API route, `next/image` optimization server, fetch runtime dari klien.
- Semua teks materi dan UI berbahasa Indonesia. Nama file, variabel, tipe, komentar kode: Inggris.
- Materi berlisensi CC BY-SA 4.0, kode MIT. Atribusi sumber wajib tampil di tiap pelajaran yang memakai embed.
- Progres: satu kunci localStorage `bb:progress:v1`, tanpa sinkronisasi. Semua unit terbuka; status selesai hanya lewat tombol "Tandai selesai".
- Deploy: satu service, `mem_limit: 64m`, bind `127.0.0.1:8085:8080`, network `belajar-bahasa`, tanpa volume.
- Repo memakai `.gitattributes` `* text=auto eol=lf`; `*.sh` berakhiran LF.
- Tidak ada secret di repo.
- Setiap commit membawa satu task; pesan commit berbahasa Inggris.

## Review Focus

Hal yang spec tidak menjamin dan paling mungkin menggigit pemakai:

1. **localStorage berisi JSON rusak / milik versi lain / diblokir browser** → situs harus tetap jalan dengan progres kosong, tidak blank page.
2. **Slug pelajaran yang sudah dihapus/di-rename, dibuka dari bookmark lama** → `404`, bukan build gagal atau crash.
3. **Varian input Jepang**: huruf penuh (zenkaku), huruf besar, spasi di ujung, romaji vs kana → latihan `typing` menerima variasi wajar, dan salah ketik harus jelas dinyatakan salah.
4. **Frontmatter latihan cacat** (indeks jawaban di luar rentang, `accept` kosong) → build gagal berisik lewat `check:content`, bukan diam-diam menilai semua jawaban salah.
5. **URL YouTube non-standar** (`youtu.be`, `shorts`, ada `t=`, video non-embed) → fallback thumbnail + tautan; tidak pernah iframe kosong.

---

### Task 1: Scaffold proyek static export

**Files:**
- Create: `package.json`, `next.config.ts`, `tsconfig.json`, `.gitignore`, `.gitattributes`, `next-env.d.ts` (auto), `app/layout.tsx`, `app/page.tsx`, `app/globals.css`, `README.md`

**Interfaces:**
- Consumes: —
- Produces: `npm run build` → `out/index.html`; `npm run dev`; `npm test` (script siap, dipakai Task 2); `npm run check:content` (dipakai Task 2).

- [ ] **Step 1: Inisialisasi repo dan dependensi**

```bash
git init -b main
npm init -y
npm i next@16.5.3 react@19.3.1 react-dom@19.3.1 next-mdx-remote@6.0.0 remark-gfm@4.0.1 yaml@2
npm i -D typescript @types/react @types/react-dom @types/node tsx
```

`package.json` scripts:

```json
{
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "preview": "npx serve out",
    "test": "node --import tsx --test \"lib/**/*.test.ts\"",
    "check:content": "node --import tsx scripts/check-content.ts"
  }
}
```

- [ ] **Step 2: Konfigurasi Next.js static export**

`next.config.ts`:

```ts
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
};

export default nextConfig;
```

`tsconfig.json`: `target: ES2022`, `module: esnext`, `moduleResolution: bundler`, `jsx: preserve`, `strict: true`, `noEmit: true`, `paths: { "@/*": ["./*"] }`, `plugins: [{ "name": "next" }]`.

`.gitattributes`: `* text=auto eol=lf`.
`.gitignore`: `node_modules/`, `.next/`, `out/`, `.env*`, `!.env.example`.

- [ ] **Step 3: Shell halaman `/`**

`app/layout.tsx`: `export const metadata = { title: "Belajar Bahasa", description: "Belajar Jepang dan Inggris dari nol, dalam Bahasa Indonesia." }`; `<html lang="id">`, `<body>`, footer berisi tautan `/tentang` dan `/dukungan`.

`app/page.tsx`: judul `Belajar Bahasa`, dua kartu tautan `/ja` (Jepang — JLPT N5) dan `/en` (Inggris — A1, segera), tautan `/progres`.

`app/globals.css`: token warna CSS variables (`--bg`, `--fg`, `--muted`, `--accent`, `--card`), font-size dasar `16px`, `line-height: 1.6`, `.card`, `.prose` (gaya `table`, `code`, `blockquote` untuk konten MDX).

- [ ] **Step 4: Verifikasi build**

Run: `npm run build`
Expected: sukses tanpa error, `out/index.html` ada.

Run: `grep -c "Belajar Bahasa" out/index.html`
Expected: angka `>= 1`.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "chore: scaffold next static export shell"
```

---

### Task 2: Skema konten, loader, dan validator

**Files:**
- Create: `lib/types.ts`, `lib/content.ts`, `lib/content.test.ts`, `scripts/check-content.ts`, `content/ja/01-kana/01-hiragana-vokal.mdx`, `content/ja/01-kana/02-hiragana-k-row.mdx`, `content/en/README.md`

**Interfaces:**
- Consumes: —
- Produces:
  - `type Lang = "ja" | "en"`, `type Level = "N5" | "A1"`, `type LessonType = "reading" | "writing" | "grammar" | "vocab" | "kanji" | "exam"`
  - `type Source = { kind: "youtube"; url: string; title: string; channel: string; accessed: string }`
  - `type Exercise` (Task 5 memakai): `{ kind: "mcq"; prompt: string; choices: string[]; answer: number; explain?: string } | { kind: "typing"; prompt: string; accept: string[]; hint?: string } | { kind: "match"; prompt: string; pairs: [string, string][] }`
  - `type Frontmatter = { title: string; level: Level; type: LessonType; unit: number; order: number; objectives: string[]; estimateMin: number; sources?: Source[]; exercises?: Exercise[] }`
  - `type Lesson = Frontmatter & { lang: Lang; slug: string; file: string }`
  - `validateLesson(fm: unknown, slug: string): string[]` — daftar error, kosong = valid
  - `parseFrontmatter(raw: string): { data: unknown; body: string }` — pakai `yaml` (dependensi `yaml@2`)
  - `listLessons(lang: Lang): Lesson[]` — rekursif baca `content/<lang>/**/*.mdx`, urut `unit` lalu `order`
  - `getLesson(lang: Lang, slug: string): { lesson: Lesson; body: string } | null`
  - `listExams(lang: Lang): { level: Level; questions: ExamQuestion[] }[]` — baca `content/<lang>/exams/*.json`

- [ ] **Step 1: Tulis test yang gagal untuk `validateLesson`**

`lib/content.test.ts`:

```ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { validateLesson, parseFrontmatter } from "./content";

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
    assert.ok(errors.some((e) => e.includes(field)), `missing ${field}`);
  }
});

test("validateLesson rejects an mcq answer outside its choices", () => {
  const errors = validateLesson({ ...valid, exercises: [{ kind: "mcq", prompt: "?", choices: ["a", "b"], answer: 2 }] }, "x");
  assert.ok(errors.some((e) => e.includes("answer")));
});

test("validateLesson rejects an empty accept list on typing", () => {
  const errors = validateLesson({ ...valid, exercises: [{ kind: "typing", prompt: "?", accept: [] }] }, "x");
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
```

- [ ] **Step 2: Jalankan test, pastikan gagal**

Run: `npm test`
Expected: FAIL — `Cannot find module './content'` / `validateLesson is not a function`.

- [ ] **Step 3: Implementasi `lib/types.ts` + `lib/content.ts`**

`lib/types.ts` berisi tipe di blok Interfaces. `lib/content.ts`: `parseFrontmatter` pakai `yaml.parse`; `validateLesson` mengembalikan array string dengan prefix slug (`hiragana-vokal: missing objectives`), memeriksa: tipe field, `exercises` per kind (`answer` dalam rentang `choices`, `accept` tidak kosong, `pairs` minimal 2), dan menolak string `TODO`/`FIXME`/`lorem ipsum` (case-insensitive) di `title`/`objectives`. `listLessons`/`getLesson`/`listExams` pakai `node:fs` + `node:path`, resolusi root `path.join(process.cwd(), "content", lang)`, buang file ber-prefix `_`, pakai `process.cwd()` supaya jalan di build dan di test.

Catatan: `listLessons` melempar `Error` bila `validateLesson` mengembalikan error, jadi build gagal keras saat frontmatter rusak.

- [ ] **Step 4: Tulis dua pelajaran nyata (tanpa latihan dulu)**

`content/ja/01-kana/01-hiragana-vokal.mdx` — frontmatter sesuai contoh spec §7.1 (`title`, `level: N5`, `type: reading`, `unit: 1`, `order: 1`, `objectives`, `estimateMin`), body: penjelasan あ い う え お + tabel romaji (markdown table), satu embed YouTube asli berbahasa Indonesia atau Inggris dengan `sources` terisi (judul, channel, tanggal akses), dan rangkuman 3–5 kalimat yang ditulis sendiri.

`content/ja/01-kana/02-hiragana-k-row.mdx` — sama untuk か き く け こ, `order: 2`.

`content/en/README.md` — catatan satu baris: modul Inggris menyusul fase 4.

- [ ] **Step 5: Implementasi `scripts/check-content.ts`**

`scripts/check-content.ts` memanggil `listLessons("ja")` dan `listLessons("en")` (abaikan yang kosong), cek slug unik per bahasa, lalu `listExams` untuk setiap bahasa. Cetak `OK: <n> lessons, <m> exam questions` dan `process.exit(0)`, atau cetak setiap error ke stderr dan `process.exit(1)`.

- [ ] **Step 6: Verifikasi**

Run: `npm test`
Expected: PASS, 6 test.

Run: `npm run check:content`
Expected: `OK: 2 lessons, 0 exam questions`.

Run: `npm run build`
Expected: sukses.

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "feat: content schema, loader, and validator"
```

---

### Task 3: Rute pelajaran + embed video

**Files:**
- Create: `app/ja/[slug]/page.tsx`, `app/not-found.tsx`, `components/VideoEmbed.tsx`, `components/LessonSources.tsx`, `lib/video.ts`, `lib/video.test.ts`, `app/globals.css` (modifikasi: gaya `.lesson`, `.sources`)

**Interfaces:**
- Consumes: `listLessons`, `getLesson` (Task 2)
- Produces:
  - `youtubeId(url: string): string | null` — menerima `watch?v=`, `youtu.be/`, `shorts/`, `embed/`, abaikan parameter `t=`
  - `components/VideoEmbed.tsx` — client component, props `{ source: Source }`, render tombol + thumbnail `https://i.ytimg.com/vi/<id>/hqdefault.jpg`, klik memasang `<iframe src="https://www.youtube-nocookie.com/embed/<id>" allowFullScreen>`; bila `youtubeId` null, render tautan biasa
  - `components/LessonSources.tsx` — daftar atribusi (judul, channel, tanggal akses, tautan)

- [ ] **Step 1: Tulis test `youtubeId` yang gagal**

`lib/video.test.ts`:

```ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { youtubeId } from "./video";

test("youtubeId reads watch urls and ignores timestamps", () => {
  assert.equal(youtubeId("https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=42s"), "dQw4w9WgXcQ");
});

test("youtubeId reads youtu.be and shorts", () => {
  assert.equal(youtubeId("https://youtu.be/dQw4w9WgXcQ?si=x"), "dQw4w9WgXcQ");
  assert.equal(youtubeId("https://www.youtube.com/shorts/dQw4w9WgXcQ"), "dQw4w9WgXcQ");
});

test("youtubeId returns null for other hosts", () => {
  assert.equal(youtubeId("https://example.com/video?v=dQw4w9WgXcQ"), null);
  assert.equal(youtubeId("bukan url"), null);
});
```

- [ ] **Step 2: Jalankan, pastikan gagal**

Run: `node --import tsx --test lib/video.test.ts`
Expected: FAIL — module tidak ditemukan.

- [ ] **Step 3: Implementasi `lib/video.ts`**

Pakai `new URL(url)`; host wajib `youtube.com`, `www.youtube.com`, `m.youtube.com`, atau `youtu.be`. Ambil dari `searchParams.get("v")`, path `/shorts/<id>`, `/embed/<id>`, `/live/<id>`, atau pathname `youtu.be`. Validasi id dengan `/^[\w-]{11}$/`. Bungkus `new URL` dalam try/catch → `null`.

- [ ] **Step 4: Jalankan test**

Run: `node --import tsx --test lib/video.test.ts`
Expected: PASS, 3 test.

- [ ] **Step 5: Implementasi rute pelajaran**

`app/ja/[slug]/page.tsx` (server component, `async`):

```tsx
export function generateStaticParams() {
  return listLessons("ja").map((l) => ({ slug: l.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) { /* title + description dari frontmatter */ }
```

Body: `const { slug } = await params; const found = getLesson("ja", slug); if (!found) notFound();` lalu `compileMDX<Frontmatter>({ source: found.body, options: { parseFrontmatter: false, mdxOptions: { remarkPlugins: [remarkGfm] } } })`. Render: judul, breadcrumb (Unit `unit` · `type` · `estimateMin` menit), daftar `objectives`, `content` di dalam `<article className="prose">`, lalu `lesson.sources?.map((s) => <VideoEmbed key={s.url} source={s} />)` (embed tidak ditulis di dalam MDX: satu sumber, frontmatter), `LessonSources`, dan navigasi "Sebelumnya"/"Berikutnya" berdasarkan urutan `listLessons` (tautan biasa, tanpa status).

`app/not-found.tsx`: pesan "Pelajaran tidak ditemukan" + tautan `/ja`. Catat di komentar file: di static export, rute tak dikenal dilayani `404.html` hasil `notFound()`.

- [ ] **Step 6: Verifikasi**

Run: `npm run build`
Expected: sukses; `out/ja/hiragana-vokal/index.html` dan `out/ja/hiragana-k-row/index.html` ada.

Run: `grep -c "youtube-nocookie" out/ja/hiragana-vokal/index.html`
Expected: `>= 1`.

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "feat: lesson route with mdx rendering and video embeds"
```

---

### Task 4: Progres lokal

**Files:**
- Create: `lib/progress.ts`, `lib/progress.test.ts`, `app/progres/page.tsx`, `app/progres/ProgressView.tsx`

**Interfaces:**
- Consumes: —
- Produces:
  - `type Progress = { v: 1; lessons: Record<string, { done: boolean; at: string }>; drills: Record<string, { correct: number; total: number; at: string }>; exams: Array<{ level: string; score: number; total: number; at: string }> }`
  - `emptyProgress(): Progress`
  - `parseProgress(raw: string | null): Progress`
  - `toggleLesson(p: Progress, id: string, at: string): Progress`
  - `recordDrill(p: Progress, id: string, correct: number, total: number, at: string): Progress`
  - `recordExam(p: Progress, entry: Progress["exams"][number]): Progress`
  - `readProgress(): Progress` / `writeProgress(p: Progress): void` (guard `typeof window`, try/catch penuh)
  - `exportProgress(p: Progress): string` / `importProgress(raw: string): Progress`

- [ ] **Step 1: Tulis test yang gagal**

`lib/progress.test.ts`:

```ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { emptyProgress, parseProgress, toggleLesson, recordDrill, importProgress } from "./progress";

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
```

- [ ] **Step 2: Jalankan, pastikan gagal**

Run: `node --import tsx --test lib/progress.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implementasi `lib/progress.ts`**

Aturan: semua fungsi mengembalikan objek baru (spread), tidak pernah memutasi input. `parseProgress` memeriksa `v === 1` dan bentuk field (`lessons`/`drills` object, `exams` array); bentuk salah → `emptyProgress()`. `readProgress`/`writeProgress` memakai kunci `bb:progress:v1`, `readProgress` menangkap error `localStorage` (mode privat/penuh) → progres kosong. `importProgress` sama seperti `parseProgress` tetapi menerima string kosong juga.

- [ ] **Step 4: Implementasi `/progres`**

`app/progres/page.tsx`: server component tipis yang merender `<ProgressView />`.
`app/progres/ProgressView.tsx` (`"use client"`): `useEffect` memuat progres; tampilkan jumlah pelajaran selesai, daftar drill dengan skor terakhir, riwayat ujian, tombol "Ekspor JSON" (unduh blob `bb-progress.json`), textarea + tombol "Impor JSON" yang memanggil `importProgress` lalu `writeProgress`, dan satu penghitung `localStorage` tersedia/tidak.

- [ ] **Step 5: Verifikasi**

Run: `npm test`
Expected: PASS, semua test termasuk Task 2–4.

Run: `npm run build`
Expected: sukses; `out/progres/index.html` ada.

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat: local progress store with export and import"
```

---

### Task 5: Latihan interaktif

**Files:**
- Create: `lib/exercises.ts`, `lib/exercises.test.ts`, `components/Exercises.tsx`, `components/ExerciseItem.tsx`
- Modify: `app/ja/[slug]/page.tsx` (render `<Exercises items={lesson.exercises} drillId={lesson.slug} />`), `content/ja/01-kana/01-hiragana-vokal.mdx` + `02-hiragana-k-row.mdx` (tambah `exercises`)

**Interfaces:**
- Consumes: `Exercise` (Task 2), `recordDrill` (Task 4)
- Produces:
  - `normalize(text: string): string` — NFKC, trim, collapse whitespace, lowercase
  - `gradeChoice(ex: Extract<Exercise, { kind: "mcq" }>, choiceIndex: string): boolean`
  - `gradeText(ex: Extract<Exercise, { kind: "typing" }>, input: string): boolean` — benar bila `normalize(input)` sama dengan salah satu `normalize(accept)`; bila `accept` memuat kana, kana dicocokkan tanpa `normalize` lowercase (kana tidak berubah karena lowercase)
  - `gradeMatch(ex: Extract<Exercise, { kind: "match" }>, answer: Record<string, string>): boolean` — semua pasangan benar
  - `components/Exercises.tsx` — props `{ items: Exercise[]; drillId: string }`, menyimpan jawaban per indeks, tombol "Periksa jawaban" menampilkan benar/salah per soal + `explain`, lalu menulis skor ke progres

- [ ] **Step 1: Tulis test yang gagal**

`lib/exercises.test.ts`:

```ts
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
  const ex = { kind: "match" as const, prompt: "?", pairs: [["あ", "a"], ["い", "i"]] as [string, string][] };
  assert.equal(gradeMatch(ex, { あ: "a", い: "i" }), true);
  assert.equal(gradeMatch(ex, { あ: "a", い: "u" }), false);
  assert.equal(gradeMatch(ex, { あ: "a" }), false);
});
```

- [ ] **Step 2: Jalankan, pastikan gagal**

Run: `node --import tsx --test lib/exercises.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implementasi `lib/exercises.ts`**

Implementasi mengikuti test. `normalize` memakai `String.prototype.normalize("NFKC")` lalu `.trim().replace(/\s+/g, " ").toLowerCase()`. `gradeText` membuang input kosong (`""` → false).

- [ ] **Step 4: Implementasi komponen latihan**

`components/Exercises.tsx` (`"use client"`): state `Record<number, string | Record<string,string>>`; tiap soal dirender `ExerciseItem` sesuai kind:

- `mcq`: `fieldset` + `radio` dengan `name={`ex-${index}`}`.
- `typing`: `input` teks + petunjuk `hint`.
- `match`: dua kolom; kolom kiri label, kolom kanan `select` berisi pilihan teracak deterministik (urut abjad, tanpa random saat render agar tidak mismatch hidrasi).

Setelah "Periksa jawaban": hitung `correct`/`total`, tampilkan ✔/✘ + `explain` untuk `mcq`/`typing`, dan tampilkan `accept.join(" / ")` untuk jawaban salah. Simpan dengan `recordDrill(readProgress(), drillId, correct, total, new Date().toISOString())` → `writeProgress`. Tombol "Ulangi" mengosongkan state. Jika `items` kosong, komponen tidak merender apa pun.

- [ ] **Step 5: Tambah latihan ke dua pelajaran**

Tambah `exercises` di frontmatter kedua file: minimal 3 soal (campuran `mcq` 2 pilihan, `typing` dengan `accept` romaji + kana, satu `match` 5 pasangan pada pelajaran hafalan kana).

- [ ] **Step 6: Verifikasi**

Run: `npm test`
Expected: PASS semua.

Run: `npm run check:content`
Expected: `OK: 2 lessons, 0 exam questions` (tanpa error latihan).

Run: `npm run build`
Expected: sukses; `out/ja/hiragana-vokal/index.html` memuat teks "Periksa jawaban".

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "feat: interactive exercises with grading and local scores"
```

---

### Task 6: Peta kurikulum `/ja`

**Files:**
- Create: `app/ja/page.tsx`, `app/ja/CurriculumMap.tsx`, `lib/curriculum.ts`, `lib/curriculum.test.ts`
- Modify: `app/page.tsx` (tautan `/ja` aktif, `/en` tetap "segera")

**Interfaces:**
- Consumes: `Lesson` (Task 2), `readProgress` (Task 4)
- Produces: `type Unit = { unit: number; lessons: Pick<Lesson, "slug" | "title" | "type" | "estimateMin" | "objectives">[] }`; `groupByUnit(lessons: Lesson[]): Unit[]`

- [ ] **Step 1: Tulis test yang gagal**

`lib/curriculum.test.ts`:

```ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { groupByUnit } from "./curriculum";

const fm = { level: "N5" as const, objectives: ["a"], estimateMin: 10, sources: [] };
const lesson = (slug: string, unit: number, order: number) => ({ ...fm, slug, unit, order, title: slug, type: "reading" as const, lang: "ja" as const, file: slug + ".mdx" });

test("groupByUnit sorts units and lessons", () => {
  const units = groupByUnit([lesson("c", 2, 1), lesson("b", 1, 2), lesson("a", 1, 1)]);
  assert.deepEqual(units.map((u) => u.unit), [1, 2]);
  assert.deepEqual(units[0].lessons.map((l) => l.slug), ["a", "b"]);
});

test("groupByUnit keeps every lesson once", () => {
  const units = groupByUnit([lesson("a", 1, 1), lesson("b", 1, 1)]);
  assert.equal(units[0].lessons.length, 2);
});
```

- [ ] **Step 2: Jalankan, pastikan gagal**

Run: `node --import tsx --test lib/curriculum.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implementasi `lib/curriculum.ts` + `app/ja/page.tsx`**

`groupByUnit` mengurangi key `unit`, urut naik, pelajaran urut `order` lalu `slug`. `app/ja/page.tsx` (server): `listLessons("ja")` → wrap client `<CurriculumMap units={groupByUnit(lessons)} />`.

`CurriculumMap` (`"use client"`): muat progres di `useEffect`, render per unit: heading `Unit <n>`, daftar tautan `<slug>`, tiap baris menunjukkan ✔ bila `progress.lessons[slug]?.done`, dan `type · estimateMin menit`. Tampilkan total "x dari y pelajaran selesai" dan `aria-current` untuk halaman aktif tidak diperlukan. Tidak ada penguncian unit; tulis satu baris teks: "Semua unit terbuka — urutan di atas anjuran."

- [ ] **Step 4: Verifikasi**

Run: `npm test`
Expected: PASS.

Run: `npm run build`
Expected: sukses; `out/ja/index.html` ada dan memuat "Unit 1".

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: japanese curriculum map with progress marks"
```

---

### Task 7: Ujian mini N5

**Files:**
- Create: `lib/exam.ts`, `lib/exam.test.ts`, `components/ExamRunner.tsx`, `app/ja/ujian/n5/page.tsx`, `content/ja/exams/n5.json`
- Modify: `lib/types.ts` (tambah `ExamQuestion`, `ExamFile`)

**Interfaces:**
- Consumes: `recordExam` (Task 4), `listExams` (Task 2)
- Produces:
  - `type ExamQuestion = { id: string; section: "moji-goi" | "bunpou-dokkai"; prompt: string; choices: string[]; answer: number }`
  - `type ExamFile = { level: Level; durationMin: number; questions: ExamQuestion[] }`
  - `scoreExam(questions: ExamQuestion[], answers: Record<string, number>): { correct: number; total: number; wrongIds: string[]; sections: Record<string, { correct: number; total: number }> }`
  - `components/ExamRunner.tsx` — props `{ exam: ExamFile }`, timer hitung mundur `durationMin`, submit manual, hasil + daftar jawaban salah

- [ ] **Step 1: Tulis test yang gagal**

`lib/exam.test.ts`:

```ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { scoreExam } from "./exam";
import type { ExamQuestion } from "./types";

const q = (id: string, answer: number, section: "moji-goi" | "bunpou-dokkai" = "moji-goi"): ExamQuestion => ({ id, section, prompt: "?", choices: ["a", "b", "c"], answer });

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
```

- [ ] **Step 2: Jalankan, pastikan gagal**

Run: `node --import tsx --test lib/exam.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implementasi `lib/exam.ts` + tipe**

Implementasi mengikuti test; `sections` hanya memuat bagian yang ada di soal. Di `lib/content.ts`, `listExams` memvalidasi: setiap `answer` dalam rentang `choices`, `id` unik, minimal 5 soal, dan melempar error berisi nama file bila gagal.

- [ ] **Step 4: Tulis bank soal**

`content/ja/exams/n5.json`: `level: "N5"`, `durationMin: 10`, 10 soal — 6 `moji-goi` (baca kana, arti kosakata dasar) + 4 `bunpou-dokkai` (partikel は/が/を/に, bentuk ます). Tidak ada soal yang butuh audio.

- [ ] **Step 5: Implementasi halaman ujian**

`app/ja/ujian/n5/page.tsx` (server): ambil exam dari `listExams("ja")` yang `level === "N5"`, render `<ExamRunner exam={exam} />`. `components/ExamRunner.tsx` (`"use client"`): state jawaban, `useEffect` interval 1 detik, auto-submit saat waktu habis; setelah submit panggil `scoreExam` lalu `recordExam` (`level: "N5"`, `score`, `total`, `at`); tampilkan skor per bagian, daftar `wrongIds` beserta prompt + jawaban benar, tombol "Ulangi" (reset state + timer). Tanpa timer di server; hidrasi aman karena timer dimulai di `useEffect`.

- [ ] **Step 6: Verifikasi**

Run: `npm test`
Expected: PASS.

Run: `npm run check:content`
Expected: `OK: 2 lessons, 10 exam questions`.

Run: `npm run build`
Expected: sukses; `out/ja/ujian/n5/index.html` ada.

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "feat: mini n5 exam with scoring and timer"
```

---

### Task 8: Halaman statis, lisensi, dan dukungan

**Files:**
- Create: `app/tentang/page.tsx`, `app/dukungan/page.tsx`, `LICENSE`, `LICENSE-content`
- Modify: `app/layout.tsx` (footer tautan), `app/page.tsx`

**Interfaces:**
- Consumes: —
- Produces: rute `/tentang`, `/dukungan`

- [ ] **Step 1: Tulis halaman**

`/tentang`: tujuan situs, cara pakai, sumber atribusi (daftar `sources` unik dari `listLessons("ja")`: judul, channel, tautan, tanggal akses — dihitung saat build), pernyataan lisensi materi CC BY-SA 4.0 + kode MIT, dan catatan bahwa materi ditulis manusia + AI lalu di-review.

`/dukungan`: penjelasan donasi sukarela, satu placeholder tautan donasi (`https://saweria.co/` , kosongkan username sampai kamu isi), pernyataan "semua materi tetap gratis".

`LICENSE`: teks MIT dengan pemegang hak 2026. `LICENSE-content`: baris `Materi di direktori content/ dilisensikan CC BY-SA 4.0 — https://creativecommons.org/licenses/by-sa/4.0/` + URL repo.

- [ ] **Step 2: Verifikasi**

Run: `npm run build`
Expected: sukses; `out/tentang/index.html` dan `out/dukungan/index.html` ada.

Run: `grep -c "CC BY-SA" out/tentang/index.html`
Expected: `>= 1`.

- [ ] **Step 3: Commit**

```bash
git add -A
git commit -m "feat: about, support, and license pages"
```

---

### Task 9: Container dan deploy A10

**Files:**
- Create: `Dockerfile`, `docker-compose.yml`, `nginx.conf`, `deploy.sh`, `DEPLOY.md`, `.dockerignore`

**Interfaces:**
- Consumes: hasil `out/` dari Task 1–8
- Produces: `docker compose up -d --build` → `http://127.0.0.1:8085/` 200

- [ ] **Step 1: `Dockerfile`**

```dockerfile
FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginx:1.30-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/out /usr/share/nginx/html
EXPOSE 8080
```

- [ ] **Step 2: `nginx.conf`**

`server { listen 8080; root /usr/share/nginx/html; index index.html; }` + `gzip on` untuk `text/html text/css application/javascript application/json`; `location / { try_files $uri $uri/ $uri.html =404; }`; `location /_next/static/ { add_header Cache-Control "public, max-age=31536000, immutable"; }`; `error_page 404 /404.html;` dan `location = /404.html { internal; }`; `access_log /dev/stdout; error_log /dev/stderr;`.

- [ ] **Step 3: `docker-compose.yml`**

```yaml
name: belajar-bahasa
services:
  app:
    build: .
    image: belajar-bahasa:local
    container_name: belajar-bahasa
    restart: unless-stopped
    ports:
      - "127.0.0.1:8085:8080"
    networks: [belajar-bahasa]
    mem_limit: 64m
    read_only: true
    tmpfs: ["/var/cache/nginx", "/var/run", "/tmp"]
    security_opt: ["no-new-privileges:true"]
    cap_drop: [ALL]
    cap_add: [CHOWN, DAC_OVERRIDE, SETGID, SETUID]
    healthcheck:
      test: ["CMD", "wget", "-qO-", "http://127.0.0.1:8080/"]
      interval: 30s
      timeout: 3s
      retries: 3
    logging:
      driver: json-file
      options: { max-size: "10m", max-file: "3" }
networks:
  belajar-bahasa:
    name: belajar-bahasa
```

`.dockerignore`: `.git`, `node_modules`, `out`, `.next`, `.env*`, `docs`.

- [ ] **Step 4: `deploy.sh`**

Flag: `--pull` (`git pull --ff-only` + `docker compose build --pull` + `up -d` + curl cek), default (`build` + `up -d`), `--status` (`compose ps` + curl kode HTTP), `--logs`. `set -euo pipefail`; setelah `up -d`, tunggu healthcheck `healthy` maksimal 60 detik lalu `curl -fsS -o /dev/null -w '%{http_code}' http://127.0.0.1:8085/` dan gagal bila bukan `200`.

- [ ] **Step 5: `DEPLOY.md`**

Ikuti `home-server/guides/project-deploy-template.md` bagian B: slug `belajar-bahasa`, repo `<ISI URL GIT>`, stack Next.js 16.5.3 static + nginx, network `belajar-bahasa`, port `127.0.0.1:8085`, domain `bahasa.harits.web.id`, tidak ada data/volume/DB, env tidak ada, backup = repo git, rollback = `git switch --detach <sha> && bash deploy.sh`.

- [ ] **Step 6: Verifikasi lokal**

Run: `docker compose config -q`
Expected: tanpa output.

Run: `bash deploy.sh`
Expected: log diakhiri `HTTP 200`, `docker compose ps` menunjukkan `healthy`.

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "feat: docker packaging with nginx and deploy script"
```

---

### Task 10: Patch infra home-server

**Files:**
- Modify (repo `home-server`): `stack/a10/cloudflared/config.yml` (baris ingress), `guides/port-allocation.md` (baris port 8085)

**Interfaces:**
- Consumes: port `8085` dari Task 9
- Produces: ingress `bahasa.harits.web.id → http://localhost:8085`

- [ ] **Step 1: Tambah dua baris di repo home-server**

`stack/a10/cloudflared/config.yml`:

```yaml
  - hostname: bahasa.harits.web.id
    service: http://localhost:8085
```

`guides/port-allocation.md`, tabel "Port aktif":

```
| **8085** | **Belajar Bahasa** (repo terpisah `belajar-bahasa`) | 127.0.0.1 | `bahasa.harits.web.id` — container `belajar-bahasa` (nginx:1.30-alpine, 64m) |
```

- [ ] **Step 2: Commit di repo home-server**

```bash
git add -A
git commit -m "docs: add belajar-bahasa port 8085 and tunnel ingress"
```

- [ ] **Step 3: Handoff ke pemilik server (jangan dijalankan tanpa konfirmasi)**

```bash
# di A10, repo home-server
sudo install -m 600 stack/a10/cloudflared/config.yml /etc/cloudflared/config.yml
diff <(sudo cat /etc/cloudflared/config.yml) stack/a10/cloudflared/config.yml   # harus kosong
sudo systemctl restart cloudflared                                              # semua hostname putus beberapa detik
TUNNEL_ORIGIN_CERT=$HOME/.cloudflared/cert.pem cloudflared tunnel route dns a10-homelab bahasa.harits.web.id
```

- [ ] **Step 4: Verifikasi setelah tunnel aktif**

Run: `curl -I https://bahasa.harits.web.id`
Expected: `HTTP/2 200`.

Run: `curl -s -o /dev/null -w '%{http_code}\n' https://foto.harits.my.id https://files.harits.my.id https://dn.terusku.com`
Expected: `200`, `200`, `200` (tidak ada hostname lain yang rusak).

---

## Self-Review

- **Spec coverage:** §7.1 konten+frontmatter → Task 2; §7.2 latihan (mcq/typing/match; `fill` dihapus karena identik dengan `typing`) → Task 5; §7.3 ujian → Task 7; §7.4 progres → Task 4 (+ tombol manual di Task 5/6); §7.5 rute → Task 1, 3, 6, 7, 8; §7.6 tipografi/aksesibilitas → Task 1 (token CSS, 16px) + Task 5 (`fieldset`/`legend`, label); §7.7 alur AI + validator → Task 2; §7.8 deploy → Task 9 + 10; §9 definisi selesai → verifikasi tiap task.
- **Review Focus tertutup:** (1) `parseProgress` → Task 4; (2) slug hilang → `notFound()` + `404.html` di Task 3; (3) varian input → `normalize`/`gradeText` di Task 5; (4) frontmatter cacat → `validateLesson` + `listExams` di Task 2/7; (5) URL YouTube non-standar → `youtubeId` di Task 3.
- **Konsistensi tipe:** `Exercise` didefinisikan Task 2 dan dipakai Task 5; `Progress` Task 4 dipakai Task 5–7; `ExamQuestion` di `lib/types.ts` (Task 2 menambah tipe, Task 7 memakainya — implementer Task 2 wajib menulis `ExamQuestion`/`ExamFile` sekalian).
- **Proportion:** tidak ada task yang menulis seluruh isi materi N5; fase 3 dijadwalkan terpisah sesuai keputusan scope.
