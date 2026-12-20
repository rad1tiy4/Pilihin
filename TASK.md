# Pilihin · Daftar pemeriksaan rilis

Gunakan daftar ini untuk tiap rilis. Tandai setelah pemeriksaan pada versi yang akan diterbitkan.

## Jadwal dan waktu luang

- [ ] Tambahkan kegiatan tanpa jam, muat ulang, cari melalui **Kegiatan**, lalu beri jadwal.
- [ ] Ubah, salin, tandai selesai, batalkan tanda selesai, dan hapus salinan dengan konfirmasi.
- [ ] Periksa kalender mingguan dan bulanan saat berganti bulan. Coba kegiatan pukul 23.30–00.30 serta 23.30–00.00.
- [x] Pastikan jadwal bertabrakan memunculkan peringatan, sedangkan jam yang bersambung tidak.
- [x] Cari jeda dengan durasi minimal tertentu. Pastikan waktu yang bertumpang tindih hanya terhitung sekali dan jeda terpilih mengisi formulir dengan benar.

## Tampilan dan penyimpanan

- [ ] Coba empat halaman di HP dan desktop dalam tema terang dan gelap. Periksa ilustrasi chibi, navigasi papan ketik, opsi pengurangan gerakan, dan jangkauan tombol simpan.
- [x] Pastikan data tamu bertahan setelah muat ulang di browser yang sama dan tetap terpisah dari akun.
- [ ] Buka data lama tanpa penanda jadwal. Pastikan judul, catatan, dan status selesai tetap terbaca.
- [ ] Periksa login Google, email, kirim ulang konfirmasi bila diperlukan, dan keluar menggunakan akun uji.
- [ ] Periksa sinkronisasi dua perangkat dengan akun yang sama dan pemisahan data antar akun uji melalui RLS.

## Cloudflare Workers

- [ ] Periksa target Worker `pilihin`, variabel publik Supabase dan URL callback sesuai [README.md](README.md).
- [x] Jalankan `npm run lint`, `npx tsc --noEmit`, `npm run build`, dan `npm run build:vinext`.
- [x] Terbitkan dengan `npm run deploy:vinext` dan catat versi yang aktif.
- [x] Buka domain produksi. Coba akses tamu, simpan dan muat ulang kegiatan uji, lalu hapus kegiatan uji.
- [ ] Periksa alur masuk dengan akun uji baru di domain produksi.

## Rilis 20 Desember 2026

Worker [pilihin](https://pilihin.raditiaradtia853.workers.dev/) memakai versi `590cb600-622b-406c-8109-bc4804fce31e`. Sebanyak 15 tes di `node --test tests/planner.test.mjs` lolos. Pengunjung tanpa sesi diarahkan ke `/langsung`. Halaman masuk dan ilustrasi `teman-jadwal.svg` dapat diakses. Pengujian simpan dan hapus di produksi hanya memakai mode tamu.
