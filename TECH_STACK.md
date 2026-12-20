# Pilihin · Arsitektur aplikasi jadwal

Pilihin memakai Next.js 16 dengan App Router, React 19 dan TypeScript. Tamu dan pengguna akun memakai antarmuka yang sama. Sumber data mengikuti mode yang dipilih.

## Antarmuka dan logika jadwal

- `components/PilihinDashboard.tsx` mengatur navigasi Beranda, Kalender, Kegiatan, dan Waktu luang. Tampilan memakai Tailwind CSS 4, CSS khusus, ikon Lucide, dan huruf Plus Jakarta Sans.
- `lib/planner.ts` mengelompokkan kegiatan per hari, mendeteksi jadwal yang bertabrakan, dan menghitung waktu luang. Kegiatan yang melewati tengah malam tetap disimpan sebagai satu entri.
- Tanggal dan jam lokal disimpan pada baris pertama `notes`. Data lama tanpa penanda jadwal yang valid tetap terbaca sebagai kegiatan tanpa jadwal. Lihat [format data dan kebijakan akses](DATABASE.md).

## Akses dan penyimpanan

`middleware.ts` memeriksa sesi Supabase. Pengunjung yang membuka `/` tanpa sesi aktif diarahkan ke `/langsung`. Halaman `/login` menyediakan Google OAuth serta email dan kata sandi melalui Supabase Auth. Klien browser dan server terpisah di `lib/supabase/`.

`components/useActivities.ts` memilih penyimpanan dan memuat ulang data saat tab kembali aktif.

| Mode | Penyimpanan | Pembaruan |
| --- | --- | --- |
| Tamu | `lib/local-items.ts` menyimpan kegiatan di `localStorage`. | Tab lain di browser dan alamat situs yang sama menerima perubahan melalui peristiwa `storage`. |
| Akun | `lib/items.ts` mengakses tabel PostgreSQL `public.items` di Supabase. Row Level Security membatasi akses ke pemilik data. | Supabase Realtime memberi tahu aplikasi saat data akun berubah. |

Masuk ke akun tidak memindahkan jadwal tamu.

## Cloudflare Workers

`vite.config.ts` menghubungkan vinext dengan plugin Cloudflare untuk Vite. `cloudflare.config.ts` menetapkan Worker `pilihin` dan aset statisnya. Gunakan `npm run build:vinext` untuk menyiapkan versi Cloudflare. Lihat [panduan pengembangan dan rilis](README.md) untuk konfigurasi Supabase dan langkah penerbitan.
