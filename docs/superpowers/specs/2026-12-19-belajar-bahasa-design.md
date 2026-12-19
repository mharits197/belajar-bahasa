# Design: Belajar Bahasa (JP / EN, dari nol sampai ujian)

Tanggal: 2026-12-19
Status: disetujui untuk masuk tahap plan

## 1. Intent dan why

Situs belajar bahasa untuk dipakai sendiri dan lingkaran terdekat dulu: penjelasan
dalam Bahasa Indonesia, kurikulum linear dari nol, sampai latihan ujian. Gratis,
donasi opsional. Materi tumbuh lewat kolaborasi dengan AI, disimpan sebagai file di
repo supaya bisa di-review sebagai diff.

Alasan proyek ini masuk akal: sumber belajar berbahasa Indonesia yang runtut sampai
persiapan ujian JP masih sedikit, dan yang ada umumnya berbayar atau terpisah-pisah
(video, PDF, grup chat).

## 2. Goals

1. Satu jalur belajar Jepang dari nol sampai siap JLPT N5: kana (tulis + baca),
   tata bahasa, kosakata, kanji dasar, lalu latihan ujian berformat JLPT N5.
2. Latihan interaktif yang benar-benar menguji baca/tulis, bukan hanya klik.
3. Progres tersimpan dan terlihat (per pelajaran, per unit, skor ujian).
4. Materi bisa ditulis/ditambah orang lain (termasuk AI) tanpa menyentuh kode.
5. Biaya operasional ~nol: satu container 64 MB di home-server, tanpa DB.
6. Jalur Inggris (A1) menyusul dengan struktur yang sama.

## 3. Non-goals (MVP)

- Tanpa akun, login, atau sinkronisasi progres antar perangkat.
- Tanpa aplikasi mobile, tanpa PWA offline (dievaluasi setelah materi jadi).
- Tanpa Bahasa Korea (fase setelah JP N5 dan EN A1 stabil).
- Tanpa admin panel / editor materi di browser.
- Tanpa pembayaran, langganan, atau gating materi.
- Tanpa listening test otomatis (JLPT punya choukai; fase awal pakai embed video
  latihan mendengar, bukan hosting audio sendiri).
- Tanpa SSR/API server.
- Tanpa audio recording / penilaian pelafalan.

## 4. Anti-goals

- Menjadi tiruan Duolingo (streak, liga, notifikasi). Fokus kedalaman materi.
- Menyalin/republish materi orang lain. Boleh: embed video resmi + rangkuman
  sendiri dengan atribusi. Tidak boleh: transkrip utuh, terjemahan orang, aset
  mereka, download lalu host ulang.
- Mengejar jumlah pelajaran sebelum kualitas. 40 pelajaran baik > 300 pelajaran
  hasil generate tanpa review.
- Menambah fitur sebelum ada yang menyelesaikan satu unit.

## 5. Constraints

- Hosting: home-server A10, Docker, satu project = satu repo + compose + network.
  Bind `127.0.0.1`, port `8085`, ingress Cloudflare Tunnel `a10-homelab`.
  Aturan server: `home-server/AGENTS.md`, `guides/port-allocation.md`,
  `guides/docker-laravel-a10.md`.
- Image produksi: `nginx:alpine` (tag eksplisit) menyajikan hasil `next build`
  dengan `output: 'export'`. Node hanya di stage build.
- Tanpa database dan tanpa volume data persisten.
- Dev di Windows; repo pakai `.gitattributes` `* text=auto eol=lf`.
- Konten berbahasa Indonesia; identifier/komentar kode berbahasa Inggris.
- Materi adalah pekerjaan terbesar. Kode ditargetkan selesai lebih dulu, isi
  menyusul bertahap.

## 6. Approaches yang dipertimbangkan

| Opsi | Isi | Trade-off | Keputusan |
|---|---|---|---|
| A. Next.js static export + nginx | Materi MDX di repo, progres localStorage, 1 container 64 MB | Tanpa akun, progres per perangkat | **Dipilih** |
| B. Next.js + Supabase | Auth + progres di DB | Menambah auth/RLS, latensi, pekerjaan sebelum ada materi bagus | Ditolak untuk MVP; jalur upgrade |
| C. Laravel + MySQL + admin panel | Stack familiar, edit materi lewat UI | 2 container ~1,3 GB, backup DB, dan materi di DB sulit di-diff | Ditolak |

Alasan A: tidak ada data yang perlu di-backup, image produksi bersih dari CVE
Node, dan materi sebagai file git membuat alur "AI usul materi → review diff"
menjadi alami. Jalur upgrade ke B tidak membuang apa pun: halaman tetap statis,
hanya progres pindah ke API kecil (pola `paket-jualan-ai`: Node + SQLite, 512m).

## 7. Keputusan yang sudah diambil

### 7.1 Struktur konten

```
content/
  ja/
    00-pengantar/
      01-cara-pakai.mdx
    01-kana/
      01-hiragana-vokal.mdx
      ...
    02-kosakata/ ...
    03-tata-bahasa/ ...
    04-kanji/ ...
  en/
    ...
  ja/exams/n5.json          # bank soal ujian
```

Urutan kurikulum diturunkan dari frontmatter (`unit` + `order`), bukan dari file
`curriculum.ts` terpisah: satu sumber kebenaran saja, dan tidak ada daftar yang
harus disinkronkan manual.

Frontmatter wajib per pelajaran:

```yaml
title: "Hiragana: あ い う え お"
level: N5
type: reading | writing | grammar | vocab | kanji | exam
unit: 1
order: 1
objectives: ["...", "..."]
estimateMin: 15
sources:
  - kind: youtube
    url: "https://www.youtube.com/watch?v=..."
    title: "..."
    channel: "..."
    accessed: "2026-12-19"
```

Aturan: video selalu di-embed lewat player resmi (klik-untuk-load, thumbnail
`i.ytimg.com`), disertai blok atribusi (judul, channel, link, tanggal akses) dan
rangkuman yang ditulis sendiri. Video yang mematikan embed ditampilkan sebagai
tautan biasa.

### 7.2 Bentuk latihan

Semua di sisi klien, didefinisikan sebagai data di dalam MDX (blok `exercises`),
supaya bisa ditulis AI dan divalidasi skrip:

- `mcq` — pilih satu jawaban (kana, kosakata, tata bahasa).
- `typing` — ketik romaji untuk kana/kanji yang ditampilkan, atau sebaliknya.
- `fill` — isi bagian rumpang kalimat.
- `match` — pasangkan kana ↔ romaji (drag/klik).

Tidak ada latihan yang butuh server. Skor per sesi latihan disimpan ke localStorage.

### 7.3 Ujian

Bank soal per level di `content/<lang>/exams/n5.json`, format mengikuti JLPT N5:
`moji-goi`, `bunpou-dokkai`. Timer klien, jumlah soal dan durasi proporsional
(versi mini, bukan tiruan ujian penuh 105 menit). Hasil: skor per bagian, daftar
jawaban salah untuk diulang, riwayat skor di `/progres`.

### 7.4 Progres

localStorage, satu kunci `bb:progress:v1`:

```ts
type Progress = {
  lessons: Record<string, { done: boolean; at: string }>; // done = tombol manual "tandai selesai"
  drills: Record<string, { correct: number; total: number; at: string }>;
  exams: Array<{ level: string; score: number; total: number; at: string }>;
};
```

Ada tombol ekspor/impor JSON di `/progres` (pindah perangkat manual, tanpa akun).
Bila `localStorage` tidak tersedia, situs tetap jalan tanpa menyimpan progres.

Status selesai pelajaran = tombol manual "Tandai selesai" (bukan otomatis dari
skor latihan), supaya orang yang sudah paham tidak dipaksa mengerjakan semua
latihan, dan yang mengerjakan semua tidak otomatis dianggap paham. Semua unit
selalu terbuka; urutan hanya ditampilkan sebagai anjuran, tidak dikunci.

### 7.5 Rute

- `/` — pilih bahasa + ringkasan progres.
- `/ja` — peta kurikulum N5 (unit → pelajaran, status selesai).
- `/ja/[lesson]` — pelajaran (MDX + sumber + latihan).
- `/ja/ujian/n5` — latihan ujian.
- `/en/...` — sama, level A1.
- `/progres` — progres + ekspor/impor.
- `/dukungan` — info donasi (tautan Saweria/Trakteer/Ko-fi), tanpa integrasi.
- `/tentang` — sumber, atribusi, lisensi materi.

### 7.6 Tipografi dan aksesibilitas

`next/font` dengan Noto Sans JP (self-host saat build). Ukuran dasar minimal
16px, kontras WCAG AA, latihan bisa dikerjakan dengan keyboard, label ARIA pada
kontrol latihan, tanpa animasi wajib.

### 7.7 Alur kerja materi dengan AI

1. AI menulis/mengubah file di `content/`.
2. `npm run check:content` (tsx + `scripts/check-content.ts`) memvalidasi:
   frontmatter lengkap, slug unik, setiap soal punya jawaban benar yang valid,
   tidak ada TODO/placeholder.
   Urutan/duplikasi unit diperiksa di sini juga, karena tidak ada file
   kurikulum terpisah.
3. Review diff oleh manusia (kualitas bahasa dan kebenaran materi).
4. Deploy manual dari terminal: `bash deploy.sh --pull` (git pull + build + up -d).
   Tidak ada CI, cron deploy, atau watcher: aturan server melarang deploy lewat
   panel, dan tidak ada runner di A10. Materi baru tayang saat kamu jalankan itu.

### 7.8 Deploy

- Repo: `belajar-bahasa`. Compose: `name: belajar-bahasa`, satu service app.
- `Dockerfile` multi-stage: `node:<LTS>-alpine` build → `nginx:<stable>-alpine`.
- `mem_limit: 64m`, `read_only: true` + tmpfs, `cap_drop: [ALL]`,
  `no-new-privileges`, healthcheck `/`, log rotation, `restart: unless-stopped`.
- Repo publik di GitHub, materi berlisensi **CC BY-SA 4.0**, kode MIT. Atribusi
  dan lisensi ditulis di `/tentang` + file `LICENSE` dan `LICENSE-content`.
- Bind `127.0.0.1:8085:80`. Ingress `bahasa.harits.web.id` → `http://localhost:8085`.
  (Domain bisa diganti saat plan; ganti di satu tempat di `DEPLOY.md`.)
- Perubahan infra di repo `home-server` disiapkan sebagai patch: baris ingress di
  `stack/a10/cloudflared/config.yml` + entri port 8085 di
  `guides/port-allocation.md`. Restart cloudflared dan `tunnel route dns`
  dijalankan oleh pemilik server setelah konfirmasi.
- `DEPLOY.md` mengikuti `guides/project-deploy-template.md`.
- Tidak ada backup: tidak ada data. Yang perlu dijaga hanya repo git.

## 8. Ruang lingkup MVP (vertical slice)

Fase 1 — kerangka: rute, layout, pemuat MDX, halaman kurikulum, 2 pelajaran
hiragana nyata, latihan `mcq` + `typing`, progres localStorage, `/progres`.
Fase 2 — mesin latihan lengkap + validator konten + deploy ke A10.
Fase 3 — isi Jepang N5: kana lengkap (hiragana + katakana), 8 unit tata bahasa,
kosakata per unit, kanji dasar, bank soal ujian mini.
Fase 4 — Inggris A1 memakai mesin yang sama (tanpa modul kana).
Fase 5 — evaluasi: apakah perlu akun/sinkronisasi, SRS kosakata, dan listening.

Estimasi jujur: fase 1–2 beberapa hari kerja; fase 3 adalah pekerjaan terbesar
(±40–60 pelajaran, ~800 kosakata, ~50 poin tata bahasa), beberapa minggu dengan
review manusia per batch.

## 9. Definisi selesai fase 1–2

- `next build` menghasilkan `out/` tanpa error (`trailingSlash: true` supaya
  tiap rute jadi `index.html`, disajikan nginx tanpa rewrite).
- `npm run check:content` lolos pada semua konten yang ada.
- Pelajaran contoh bisa dibuka, latihan dinilai, progres bertahan setelah reload.
- Ujian mini bisa dikerjakan dan skornya muncul di `/progres`.
- `docker compose up -d --build` jalan, `curl -I http://127.0.0.1:8085/` → 200.
- Halaman publik via tunnel → 200, tidak ada secret di repo.

## 10. Yang diserahkan ke builder

- Pilihan library MDX dan cara memuat frontmatter (build-time, tanpa runtime fetch).
- Struktur komponen dan styling (Tailwind atau CSS modul), selama ringan dan
  memenuhi §7.6.
- Detail `curriculum.ts` (tipe, urutan) dan desain blok `exercises` di MDX.
- Nama domain final dan penomoran unit.
- Tingkat detail bank soal ujian mini.
