# Pilihin · Panduan antarmuka

Buat agenda mudah dipindai. Pengguna perlu melihat tanggal, jam, kegiatan berikutnya, dan cara menambah jadwal begitu membuka Beranda.

## Tata letak

- **Desktop** memakai navigasi samping dengan empat tujuan. Sejajarkan agenda dengan kalender ringkas agar pengguna bisa melihat konteks bulan tanpa meninggalkan jadwal hari ini.
- **HP** memakai satu kolom dan navigasi bawah. Jaga agar tombol simpan dan baris terakhir tetap bisa dijangkau saat formulir atau papan ketik terbuka.
- **Hari kosong** menawarkan langkah pertama yang berguna, seperti menambah kegiatan pagi, siang, sore, atau malam. Jangan mengisi agenda dengan contoh yang bisa disalahartikan sebagai data pengguna.

## Warna dan ilustrasi

Gunakan variabel di `app/globals.css`. Aturan khusus agenda dan formulir ada di `app/schedule.css` dan `app/forms.css`.

| Fungsi | Variabel | Terang | Gelap |
| --- | --- | --- | --- |
| Bingkai | `--frame` | `#406675` | `#14333D` |
| Lembar agenda | `--sheet` | `#FFFFFF` | `#1D3942` |
| Teks utama | `--ink` | `#1D343D` | `#F3F7F7` |
| Aksen | `--accent` | `#226C79` | `#9FE1DF` |
| Sorotan hangat | `--peach` | `#F9DAC7` | `#F6CFB6` |

Gunakan ilustrasi chibi orisinal yang digambar tangan dalam SVG untuk menggantikan foto orang. Tempatkan karakter di samping teks dan beri ruang agar judul tetap terbaca. Gerakan kecil bersifat dekoratif. Hormati pengaturan `prefers-reduced-motion` dan sembunyikan dekorasi dari pembaca layar.

## Teks dan interaksi

- Gunakan Plus Jakarta Sans dan angka berlebar tetap untuk jam. Tampilkan ikon Lucide dengan label yang jelas.
- Pakai bahasa Indonesia yang akrab dan ringkas. Pilih kata kerja spesifik seperti **Tambah kegiatan**, **Tetap simpan**, dan **Kirim ulang email konfirmasi**.
- Gunakan sasaran sentuh setinggi setidaknya 44 piksel dan penanda fokus yang jelas. Bedakan status dengan teks atau ikon selain warna.
- Tampilkan rentang waktu dan nama kegiatan saat jadwal bertabrakan. Sediakan **Reset Filter** saat pencarian atau penyaringan tidak menemukan hasil.
- Jelaskan lokasi penyimpanan jadwal tamu sebelum pengguna beralih ke akun. Pastikan akses tanpa akun mudah ditemukan.
