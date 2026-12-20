# Pilihin · Perencana jadwal pribadi

Pengguna bisa menjawab tiga pertanyaan saat membuka Pilihin. Apa agenda hari ini? Kapan ada waktu luang? Kegiatan apa yang masih perlu dijadwalkan?

## Alur utama

| Halaman | Kebutuhan pengguna |
| --- | --- |
| Beranda | Lihat kegiatan yang sedang berlangsung atau berikutnya, cek agenda hari ini, dan tambahkan kegiatan pertama saat hari masih kosong. |
| Kalender | Beralih antara minggu dan bulan, pilih tanggal, lalu lihat atau ubah jadwal hari itu. Minggu dimulai pada Senin. |
| Kegiatan | Cari nama atau catatan, saring berdasarkan jadwal dan status selesai, lalu atur waktu untuk kegiatan yang belum terjadwal. |
| Waktu luang | Pilih tanggal, rentang jam dan durasi minimal. Untuk hari ini, pencarian bisa dimulai dari sekarang. Pilih jeda untuk membuat kegiatan baru. |

## Aturan kegiatan

- Nama wajib berisi 1–150 karakter setelah spasi di kedua ujung dihapus. Catatan dan jadwal bersifat opsional.
- Jika dijadwalkan, kegiatan perlu tanggal, jam mulai, dan jam selesai. Pilihan durasi cepat tersedia untuk 15, 30, 60, dan 90 menit.
- Jam mengikuti waktu lokal perangkat. Kegiatan pukul 09.00 tetap tampil pukul 09.00 saat dibuka di zona waktu lain.
- Jam mulai dan selesai harus berbeda. Jam selesai yang lebih awal berarti kegiatan berakhir besok. Kegiatan lintas tengah malam tampil di kedua hari dan tetap bisa diubah sebagai satu kegiatan.
- Tampilkan peringatan jika waktu bertabrakan. Pengguna bisa mengatur ulang jam atau memilih **Tetap simpan**. Dua kegiatan yang bersambung tepat pada jam yang sama boleh disimpan tanpa peringatan.
- Pengguna bisa mengubah, menyalin, atau menghapus kegiatan dengan konfirmasi penghapusan. Centang selesai dapat dibatalkan. Kegiatan selesai tetap menempati jadwal hingga waktunya diubah atau dihapus.

## Perhitungan waktu luang

Gabungkan rentang yang bertumpang tindih sebelum menghitung waktu terpakai. Misalnya, kegiatan pukul 09.00–10.00 dan 09.30–10.30 memakai total 90 menit. Jika pencarian sampai pukul 12.00 dan durasi minimal 30 menit, memilih jeda 10.30–12.00 akan mengisi formulir untuk 10.30–11.00. Pengguna bisa mengubah jam sebelum menyimpan.

## Penyimpanan dan data lama

Pengguna bisa memulai sebagai tamu tanpa akun. Jadwal tamu hanya tersedia di browser dan alamat situs asalnya. Jadwal akun tersimpan terpisah di Supabase dengan akses per pemilik. Masuk tidak mengimpor data tamu.

Kegiatan lama tetap tersedia di **Kegiatan** beserta catatan dan status selesainya. Pengguna dapat menambahkan tanggal dan jam kapan saja. Lihat [format penyimpanan](DATABASE.md).
