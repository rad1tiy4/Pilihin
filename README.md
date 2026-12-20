# Pilihin

Pilihin membantu kamu menyusun jadwal harian di HP dan laptop. Buka **Kalender**, pilih tanggal, lalu tekan **Tambah kegiatan**. Kalau belum tahu jamnya, matikan **Jadwalkan kegiatan** dan simpan dulu. Nanti kamu bisa mencarinya di **Kegiatan**.

**Beranda** menampilkan agenda hari ini. **Waktu luang** membantu menemukan jeda yang cukup untuk kegiatan baru. Misalnya, pilih durasi minimal 30 menit dan ketuk salah satu jeda untuk mengisi jam mulai dan selesai.

## Pilih tempat menyimpan jadwal

| Mode | Cara pakai | Lokasi penyimpanan |
| --- | --- | --- |
| Tamu | Buka `/langsung` tanpa mendaftar. | Di browser dan alamat situs yang sama. Menghapus data situs juga menghapus jadwal tamu. |
| Akun | Masuk di `/login` dengan Google atau email dan kata sandi. | Di Supabase. Gunakan akun yang sama di HP dan laptop untuk menyinkronkan jadwal. |

**Jadwal tamu dan akun terpisah.** Masuk ke akun tidak memindahkan kegiatan tamu. Jika konfirmasi email diperlukan dan pesannya belum diterima, pilih **Kirim ulang email konfirmasi**, gunakan Google, atau lanjutkan sebagai tamu.

## Pengembangan

Proyek memakai Next.js App Router, TypeScript, Tailwind CSS dan Lucide. Mode tamu bisa berjalan tanpa konfigurasi Supabase.

```sh
npm ci
npm run dev
```

Server Next.js berjalan di [port 3000](http://localhost:3000). Untuk pengembangan dengan vinext di [port 3001](http://localhost:3001), jalankan `npm run dev:vinext`.

### Mengaktifkan akun

1. Untuk proyek Supabase baru, jalankan SQL tabel dan kebijakan akses di [DATABASE.md](DATABASE.md). Jika tabel lama sudah ada, periksa skema dan kebijakannya dulu. Jadwal memakai kolom `notes` yang sudah ada.
2. Salin `.env.local.example` ke `.env.local`. Isi `NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_ANON_KEY`. Jangan masukkan kunci `service_role` ke variabel publik.
3. Aktifkan penyedia Email dan Google di Supabase Auth. Untuk Google, daftarkan URL callback yang diberikan Supabase di klien OAuth Google, lalu isi ID dan rahasia klien di Supabase.
4. Atur **Site URL** ke alamat produksi. Tambahkan alamat aplikasi yang diakhiri `/auth/callback` ke **Redirect URLs**, termasuk untuk setiap server pengembangan yang dipakai.
5. Tambahkan `public.items` ke publikasi `supabase_realtime` untuk menerima pembaruan antarsesi.

### Rilis ke Cloudflare Workers

Target rilis adalah Worker `pilihin` di [pilihin.raditiaradtia853.workers.dev](https://pilihin.raditiaradtia853.workers.dev). Periksa `cloudflare.config.ts`, akun Cloudflare yang aktif, dan kedua variabel publik Supabase sebelum membangun versi produksi.

```sh
npm run lint
npx tsc --noEmit
npm run build
npm run build:vinext
```

Setelah pemeriksaan berhasil, jalankan `npm run deploy:vinext` untuk menerbitkan ke Worker. Periksa kembali alur tamu dan akun di domain produksi menggunakan [daftar pemeriksaan rilis](TASK.md).

Lihat juga [aturan penjadwalan](PRD.md) dan [panduan antarmuka](DESIGN.md).
