import Link from "next/link";

export default function Home() {
  return (
    <>
      <h1>Belajar Bahasa</h1>
      <p className="muted">
        Materi berbahasa Indonesia, dari nol sampai latihan ujian. Gratis.
      </p>
      <div className="grid">
        <Link href="/ja" className="card">
          <h2>Jepang</h2>
          <p className="muted">JLPT N5 — kana, kosakata, tata bahasa, ujian.</p>
        </Link>
        <div className="card">
          <h2>Inggris</h2>
          <p className="muted">A1 — segera.</p>
        </div>
      </div>
      <p>
        <Link href="/progres">Lihat progres saya</Link>
      </p>
    </>
  );
}
