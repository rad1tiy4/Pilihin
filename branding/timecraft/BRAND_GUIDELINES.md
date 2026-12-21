# TimeCraft — Panduan Logo Ringkas

## 1. Logo
- **Konsep:** *Jam Pasir Waktu* — corong atas terbuka (waktu luang yang siap diisi) menyalurkan momen ke blok solid di bawah (jadwal harian yang sudah tertata rapi) dalam sudut 45° presisi.
- **Varian utama:**
  - Horizontal (`masters/timecraft-horizontal-color.svg`, `timecraft-horizontal-on-dark.svg`)
  - Bertumpuk / Stacked (`masters/timecraft-stacked-color.svg`)
  - Simbol saja (`masters/timecraft-symbol-color.svg`, `timecraft-symbol-on-dark.svg`, `timecraft-symbol-small.svg`)
  - Wordmark saja (`masters/timecraft-wordmark-color.svg`, `timecraft-wordmark-white.svg`)
  - Ikon aplikasi (`masters/timecraft-app-icon.svg`, `timecraft-apple-touch.svg`, `timecraft-maskable.svg`)
- **File ekspor:** `exports/symbol/` (hitam, putih, mono, square, favicon, web-icons), `exports/horizontal/` (hitam, putih, mono, PNG 1200 px), `exports/app-icons/` (ikon 2-warna resmi 192/512/maskable/180/ICO).

## 2. Ruang Kosong (Clear Space)
Sisakan ruang kosong minimal **1 × tinggi corong atas (sekitar 40% tinggi simbol)** di sekeliling logo pada seluruh sisi. Jarak ini selalu proporsional mengikuti ukuran logo, bukan angka piksel tetap.

## 3. Ukuran Minimum
| Varian | Layar (Digital) | Cetak (Print) |
|---|---|---|
| Horizontal Lockup | 112 px lebar | 28 mm lebar |
| Stacked Lockup | 72 px lebar | 20 mm lebar |
| Simbol saja | 16 px (pakai file `timecraft-symbol-small.svg` / `favicon`) | 6 mm |

## 4. Palet Warna
| Nama | HEX | RGB | CMYK | Kegunaan |
|---|---|---|---|---|
| **Deep Teal** | `#226C79` | `34, 108, 121` | `72, 11, 0, 53` | Corong atas (latar terang), ubin ikon aplikasi, aksen utama |
| **Warm Terracotta** | `#D97746` | `217, 119, 70` | `0, 45, 68, 15` | Blok bawah simbol pada latar terang (kontras grafis AA) |
| **Warm Peach** | `#FFCBAB` | `255, 203, 171` | `0, 20, 33, 0` | Blok bawah simbol pada latar gelap & ubin Deep Teal |
| **Slate Ink** | `#1D343D` | `29, 52, 61` | `52, 15, 0, 76` | Wordmark pada latar terang |
| **Deep Night** | `#14333D` | `20, 51, 61` | `67, 16, 0, 76` | Latar mode gelap & splash screen PWA |

**Pasangan warna yang disetujui:**
- Warna penuh (`#226C79` + `#D97746` + `#1D343D`) di latar putih atau terang netral.
- Versi gelap (`#FFFFFF` + `#FFCBAB` + `#FFFFFF`) di latar `#226C79` atau `#14333D`.
- Satu warna hitam (`#000000`) di latar terang; satu warna putih tipis (`timecraft-symbol-white-thinned.svg`) di latar gelap/foto tenang.

## 5. Tipografi
- **Wordmark logo:** Dibangun khusus sebagai vektor path geometris (`0` elemen `<text>`, bebas ketergantungan font).
- **UI & teks pendukung:** **Plus Jakarta Sans** (`400`, `500`, `600`, `700`, `800` — lisensi *SIL Open Font License 1.1*, bebas pakai komersial & pribadi), fallback `Segoe UI, system-ui, sans-serif`.

## 6. Yang Tidak Boleh Dilakukan
- Jangan meregangkan atau memipihkan rasio logo.
- Jangan mengganti warna di luar palet resmi atau menambahkan bayangan/glow/efek bevel pada logo master.
- Jangan memutar simbol atau mengubah posisi relatif antara simbol dan tulisan `TimeCraft`.
- Jangan mengetik ulang wordmark `TimeCraft` memakai font biasa untuk menggantikan file master lockup.
- Jangan menaruh logo langsung di atas foto ramai tanpa ubin `#226C79` atau versi satu warna di area tenang.

## 7. Catatan Penyerahan & Legal
- Seluruh file master dan ekspor tersimpan di folder `branding/timecraft/` pada repositori proyek.
- *Catatan merek dagang:* Panduan ini tidak menjamin ketersediaan hukum merek dagang; lakukan pengecekan resmi (DJKI / pangkalan data merek dagang) bila nama **TimeCraft** akan didaftarkan secara komersial.
