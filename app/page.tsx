import Link from "next/link";

export default function Home() {
  return (
    <div className="bento">
      <div className="card span-12">
        <h1>Belajar Bahasa</h1>
        <p className="muted">
          Materi berbahasa Indonesia, dari nol sampai latihan ujian. Gratis, tanpa
          akun.
        </p>
      </div>

      <Link href="/ja" className="card span-7">
        <span className="chip">JLPT N5</span>
        <h2 className="card-lead">Jepang</h2>
        <p className="muted">Kana, kosakata, tata bahasa, dan ujian mini berformat N5.</p>
      </Link>

      <div className="card span-5">
        <span className="chip">A1</span>
        <h2 className="card-lead">Inggris</h2>
        <p className="muted">Segera.</p>
      </div>

      <Link href="/progres" className="card span-4">
        <h2>Progres</h2>
        <p className="muted">Tersimpan di browser ini. Bisa ekspor dan impor.</p>
      </Link>

      <Link href="/ja/ujian/n5/" className="card span-4">
        <h2>Latihan ujian</h2>
        <p className="muted">10 soal mini N5 dengan penilaian dan timer.</p>
      </Link>

      <Link href="/tentang" className="card span-4">
        <h2>Tentang</h2>
        <p className="muted">Sumber video, lisensi, dan cara pakai.</p>
      </Link>
    </div>
  );
}
