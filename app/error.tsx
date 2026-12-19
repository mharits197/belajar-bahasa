"use client";

import Link from "next/link";
import { useEffect } from "react";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <>
      <h1>Ada yang rusak di halaman ini</h1>
      <p className="muted">
        Bukan masalah di perangkatmu. Coba muat ulang, atau kembali ke kurikulum. Bila
        halaman ini terus gagal, data progres di browser mungkin rusak — buka{" "}
        <Link href="/progres">halaman progres</Link> dan impor ulang berkas yang benar.
      </p>
      <p>
        <button type="button" onClick={reset}>
          Coba lagi
        </button>
      </p>
    </>
  );
}
