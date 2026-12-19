"use client";

import { useEffect, useState } from "react";
import {
  emptyProgress,
  exportProgress,
  importProgress,
  readProgress,
  writeProgress,
  type Progress,
} from "@/lib/progress";

export function ProgressView() {
  const [progress, setProgress] = useState<Progress>(emptyProgress);
  const [storageOk, setStorageOk] = useState<boolean | null>(null);
  const [importText, setImportText] = useState("");
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    setProgress(readProgress());
    try {
      setStorageOk(typeof window.localStorage !== "undefined");
    } catch {
      setStorageOk(false);
    }
  }, []);

  const lessonsDone = Object.values(progress.lessons).filter((l) => l.done).length;
  const drills = Object.entries(progress.drills);

  function onExport() {
    const blob = new Blob([exportProgress(progress)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "bb-progress.json";
    link.click();
    URL.revokeObjectURL(url);
  }

  function onImport() {
    const next = importProgress(importText);
    if (Object.keys(next.lessons).length === 0 && next.exams.length === 0) {
      setMessage("Teks itu tidak berisi data progres yang dikenali.");
      return;
    }
    setProgress(next);
    writeProgress(next);
    setMessage("Progres dipulihkan dari teks.");
  }

  return (
    <>
      <h1>Progres</h1>
      {storageOk === false && (
        <p className="card">
          Browser ini memblokir penyimpanan lokal. Progres hanya bertahan selama tab
          terbuka.
        </p>
      )}

      <div className="grid">
        <div className="card">
          <h2>{lessonsDone}</h2>
          <p className="muted">pelajaran ditandai selesai</p>
        </div>
        <div className="card">
          <h2>{progress.exams.length}</h2>
          <p className="muted">ujian dikerjakan</p>
        </div>
      </div>

      <h2>Latihan</h2>
      {drills.length === 0 ? (
        <p className="muted">Belum ada latihan yang dikerjakan.</p>
      ) : (
        <ul>
          {drills.map(([id, drill]) => (
            <li key={id}>
              {id}: {drill.correct} / {drill.total}
            </li>
          ))}
        </ul>
      )}

      <h2>Ujian</h2>
      {progress.exams.length === 0 ? (
        <p className="muted">Belum ada ujian yang dikerjakan.</p>
      ) : (
        <ul>
          {progress.exams.map((exam, index) => (
            <li key={`${exam.at}-${index}`}>
              {exam.level}: {exam.score} / {exam.total} — {exam.at.slice(0, 10)}
            </li>
          ))}
        </ul>
      )}

      <h2>Pindah perangkat</h2>
      <p className="muted">
        Progres disimpan di browser ini saja. Ekspor lalu impor untuk melanjutkan di
        perangkat lain.
      </p>
      <p>
        <button type="button" onClick={onExport}>
          Ekspor JSON
        </button>
      </p>
      <label htmlFor="import-progress">Impor JSON</label>
      <textarea
        id="import-progress"
        rows={5}
        style={{ width: "100%" }}
        value={importText}
        onChange={(event) => setImportText(event.target.value)}
        placeholder="Tempel isi bb-progress.json di sini"
      />
      <p>
        <button type="button" onClick={onImport}>
          Impor
        </button>
      </p>
      {message && <p className="muted">{message}</p>}
    </>
  );
}
