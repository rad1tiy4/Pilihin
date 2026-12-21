import Link from "next/link";
import type { Metadata } from "next";
import { Brand, ThemeButton } from "@/components/Brand";

export const metadata: Metadata = {
  title: "Kebijakan Privasi — TimeCraft",
  description:
    "Penjelasan singkat tentang bagaimana TimeCraft menyimpan dan melindungi data jadwal pribadimu.",
};

export default function PrivacyPage() {
  return (
    <div className="access">
      <header className="topbar">
        <Link href="/">
          <Brand />
        </Link>
        <ThemeButton />
      </header>
      <main
        className="sheet"
        style={{
          maxWidth: 820,
          width: "100%",
          margin: "0 auto",
          borderRadius: 28,
        }}
      >
        <div className="help-list">
          <h1>Kebijakan Privasi TimeCraft</h1>
          <p>Terakhir diperbarui: 21 Desember 2026</p>

          <h3>1. Data yang kami simpan</h3>
          <p>
            Saat kamu masuk dengan akun Google atau Email, TimeCraft hanya
            menyimpan alamat email untuk autentikasi serta daftar jadwal dan
            catatan kegiatan yang kamu buat sendiri.
          </p>

          <h3>2. Mode Tamu</h3>
          <p>
            Jika kamu memakai Mode Tamu (<code>/langsung</code>), seluruh jadwal
            disimpan lokal di <code>localStorage</code> browser perangkatmu dan
            tidak dikirim ke server.
          </p>

          <h3>3. Keamanan &amp; isolasi data</h3>
          <p>
            Data akun disimpan di Supabase dengan aturan Row Level Security
            (RLS) ketat sehingga hanya akunmu sendiri yang bisa membaca,
            mengubah, atau menghapus jadwal milikmu. Kami tidak menjual atau
            membagikan datamu ke pihak ketiga.
          </p>

          <h3>4. Penghapusan data</h3>
          <p>
            Kamu bisa menghapus kegiatan kapan saja langsung dari dalam
            aplikasi. Untuk permintaan penghapusan akun penuh, hubungi pengelola
            melalui repositori GitHub resmi TimeCraft.
          </p>

          <div className="form-actions" style={{ justifyContent: "flex-start" }}>
            <Link href="/" className="btn primary">
              Kembali ke TimeCraft
            </Link>
            <a
              href="https://pilihin-download.raditiaradtia853.workers.dev"
              className="btn light"
            >
              Halaman Unduh
            </a>
          </div>
        </div>
      </main>
    </div>
  );
}
