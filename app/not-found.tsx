import Link from "next/link";

export default function NotFound() {
  return (
    <>
      <h1>Pelajaran tidak ditemukan</h1>
      <p className="muted">
        Halaman ini mungkin sudah diganti nama atau belum ditulis. Kembali ke peta
        kurikulum untuk melihat daftar terbaru.
      </p>
      <p>
        <Link href="/ja">Buka kurikulum Jepang</Link>
      </p>
    </>
  );
}
