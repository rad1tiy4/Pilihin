# Product Requirements Document (PRD)

**Nama Proyek:** Pilihin (Personal Decision Maker)  
**Versi:** 1.0 (MVP)  
**Target Pengguna:** Pribadi (Private Multi-Device)  
**Tanggal:** 16 Desember 2026

---

## 1. Konsep & Tujuan Produk

**Pilihin** adalah aplikasi web pribadi (*Personal Decision Maker*) untuk menghilangkan kelelahan mengambil keputusan (*decision fatigue*) saat menentukan aktivitas sehari-hari. Aplikasi ini membantu pengguna memilih aktivitas dari daftar pribadi mereka sendiri berdasarkan kondisi nyata saat itu — sisa uang, waktu luang, tingkat energi, dan cuaca — dengan data yang tersinkronisasi secara *real-time* antara laptop dan HP.

---

## 2. Tech Stack & Arsitektur

- **Frontend:** Next.js (App Router, TypeScript) + Tailwind CSS + Lucide React
- **Tipografi:** `Plus Jakarta Sans` (utama) & `JetBrains Mono` (angka durasi, jumlah item, timestamp)
- **Backend, Database & Auth:** Supabase (PostgreSQL, Row Level Security, Supabase Auth dengan Google OAuth & Email/Password via `@supabase/supabase-js` dan `@supabase/ssr`)
- **Hosting & Deploy:** Cloudflare (siap untuk custom domain)

---

## 3. Gambaran Besar Fitur & Kebutuhan Fungsional

### A. Autentikasi & Sinkronisasi Multi-Device
- Halaman `/login` mendukung autentikasi **Google OAuth** dan **Email/Password**.
- Callback OAuth ditangani di `/auth/callback/route.ts`.
- Proteksi route dan penyegaran sesi dilakukan melalui `middleware.ts`.
- Isolasi data pengguna ditegakkan di level database menggunakan Supabase Row Level Security (`auth.uid() = user_id`), sehingga perubahan data di laptop langsung tersinkronisasi ke HP secara aman.
- Klien Supabase dipisahkan ketat antara browser (`lib/supabase/client.ts`) dan server (`lib/supabase/server.ts`).

### B. 4 Kategori Aktivitas Tetap
Kategori bersifat tetap (*hardcoded* di level aplikasi, tanpa fitur penambahan atau penghapusan kategori baru):
1. `makanan` (**Makanan**) — contoh: Nasi Goreng, Mie Ayam, Masak Telur
2. `tontonan` (**Tontonan**) — contoh: Nonton Anime, Film Action, YouTube
3. `tugas` (**Tugas**) — contoh: Beresin Kamar, Ngerjain Laporan, Belajar Coding
4. `game` (**Main Game**) — contoh: Valorant, Game Santai Offline, Catur

### C. Manajemen Daftar Item & Kontrol Status Manual
- Pengguna dapat menambah, mengedit, menghapus, dan melihat daftar item pada tiap kategori.
- **Atribut tiap item:**
  - `title` (wajib): Nama pilihan aktivitas.
  - `notes` (opsional): Catatan singkat tambahan (misal nama tempat makan, episode terakhir, atau detail tugas).
  - `category`: `makanan` | `tontonan` | `tugas` | `game`.
  - `budget`: `gratis` | `hemat` | `bebas`.
  - `duration`: `singkat` (< 30 menit) | `sedang` (30–60 menit) | `lama` (> 1 jam).
  - `energy`: `low` | `normal` | `high`.
  - `weather`: `cerah` | `hujan` | `bebas`.
  - `is_completed`: Boolean, default `false`.
  - `last_picked_at`: Timestamp (`timestamptz`, nullable) kapan terakhir kali item dipilih lewat tombol **"Gas Ini!"**.
  - `created_at`: Timestamp (`timestamptz`) waktu pembuatan item.
- **Kontrol Status Manual:** Item yang terpilih oleh mesin pengacak **tidak otomatis hilang atau otomatis ditandai selesai**. Pengguna menandai status `is_completed` secara manual kapan saja dari daftar item.
- **Filter Status Daftar:** Pengguna dapat menyaring daftar item berdasarkan status (*Belum Selesai*, *Selesai*, *Semua*).

### D. Filter Kontekstual & Smart Randomizer
- **Filter Kondisi Saat Ini:** Pengguna memilih satu kategori aktif, lalu mengatur filter **Sisa Uang**, **Sisa Waktu**, **Energi**, dan **Cuaca**. Setiap dimensi filter memiliki opsi *Semua/Bebas* jika pengguna tidak ingin membatasi kondisi tersebut.
- **Aturan Pencocokan Filter:**
  - Hanya menyertakan item dengan `is_completed === false`.
  - **Cuaca:** Jika pengguna memilih `cerah` atau `hujan`, sistem mencocokkan item bertag cuaca tersebut **atau** `bebas`. Jika filter cuaca diset ke *Semua/Bebas*, seluruh tag cuaca lolos.
  - **Sisa Uang (Budget):**
    - Jika filter `gratis` → hanya mencocokkan item bertag `gratis`.
    - Jika filter `hemat` → mencocokkan item bertag `gratis` dan `hemat`.
    - Jika filter `bebas` → mencocokkan semua item (`gratis`, `hemat`, `bebas`).
  - **Sisa Waktu (Duration) & Energi (Energy):** Mencocokkan nilai yang dipilih, atau seluruh nilai saat filter diset ke *Semua/Bebas*.
- **Smart Anti-Boredom:** Item yang baru dipilih dalam 24 jam terakhir (`last_picked_at` < 24 jam) otomatis diturunkan bobot peluangnya agar pilihan tidak terasa monoton.
- **Modal Hasil & Animasi Acak:**
  - Saat tombol **"Acak Pilihan"** atau **"Acak Ulang"** ditekan, modal menampilkan animasi teks acak berputar selama **~700ms** (pergantian nama kandidat tiap ~65ms, melambat di 200ms terakhir, lalu berhenti dengan efek *pop*).
  - **Tombol "Gas Ini!":** Memperbarui `last_picked_at = now()` di Supabase dan menutup modal (tanpa mengubah `is_completed`).
  - **Tombol "Acak Ulang (Reroll)":** Mengacak kembali dari kandidat valid tanpa mengulang item yang baru saja ditolak selama masih tersedia kandidat lain.

---

## 4. UI/UX & Responsivitas

- **Tema Default & Toggle:** Default **Dark Mode** (`bg-zinc-950`, kartu `bg-zinc-900`, border `border-zinc-800`, aksen tombol aksi utama `bg-amber-400 text-zinc-950`), dilengkapi toggle untuk beralih ke **Light Mode** (`bg-stone-50`, kartu `bg-white`, border `border-stone-200`).
- **Gaya Visual Santai & Playful:**
  - Sudut membulat konsisten: `rounded-2xl` (kartu & tombol aksi utama), `rounded-3xl` (modal), `rounded-full` (filter chips & badge).
  - Tipografi: `Plus Jakarta Sans` untuk keterbacaan ramah, dipadukan `JetBrains Mono` (`tabular-nums`) untuk angka durasi, jumlah item, dan timestamp.
- **Responsivitas Mobile-First:**
  - **Mobile (`< 768px`):** Layout 1 kolom yang nyaman satu tangan, dengan tinggi area sentuh tombol/chip minimal `44px` (`min-h-[44px]`).
  - **Desktop (`>= 768px`):** Layout 2 kolom (`grid-cols-12`), kolom kiri (panel kategori, filter, dan tombol acak) dan kolom kanan (daftar manajemen item).
- **Empty State & Bahasa:**
  - Jika kombinasi filter menghasilkan 0 kandidat, tampilkan pesan ramah dengan tombol **"Reset Filter"** sekali klik.
  - Seluruh label UI, placeholder, empty state, dan notifikasi toast menggunakan **bahasa Indonesia kasual yang natural**.

---

## 5. Skema Database & Keamanan (Supabase PostgreSQL)

Mengacu pada `DATABASE.md`, aplikasi menggunakan satu tabel utama `public.items` yang terhubung ke `auth.users` (`on delete cascade`):

| Nama Kolom | Tipe Data | Keterangan |
| :--- | :--- | :--- |
| `id` | `uuid` (PK) | Auto-generated (`gen_random_uuid()`) |
| `user_id` | `uuid` (FK) | Referensi ke `auth.users(id)` (NOT NULL) |
| `title` | `text` | Nama item (NOT NULL) |
| `notes` | `text` (Nullable) | Catatan opsional |
| `category` | `text` | `makanan`, `tontonan`, `tugas`, `game` |
| `budget` | `text` | `gratis`, `hemat`, `bebas` |
| `duration` | `text` | `singkat`, `sedang`, `lama` |
| `energy` | `text` | `low`, `normal`, `high` |
| `weather` | `text` | `cerah`, `hujan`, `bebas` |
| `is_completed` | `boolean` | Default `false` |
| `last_picked_at` | `timestamptz` (Nullable) | Waktu terakhir dipilih |
| `created_at` | `timestamptz` | Default `now()` |

**Row Level Security (RLS):**
- RLS wajib aktif pada tabel `public.items`.
- Seluruh operasi `SELECT`, `INSERT`, `UPDATE`, dan `DELETE` hanya diizinkan apabila `auth.uid() = user_id`.

---

## 6. Alur Pengguna (*User Flow*)

1. Pengguna membuka aplikasi di HP atau laptop, lalu masuk di `/login` menggunakan **Google** atau **Email/Password**.
2. Pengguna mengisi daftar pilihan di dalam 4 kategori tetap beserta tag kondisi (`budget`, `duration`, `energy`, `weather`) dan catatan opsional.
3. Saat butuh menentukan aktivitas, pengguna memilih kategori, menyesuaikan filter kondisi saat ini, lalu menekan **"Acak Pilihan"**.
4. Modal memutar animasi teks acak (~700ms) dan menampilkan 1 rekomendasi. Pengguna memilih **"Gas Ini!"** (mencatat `last_picked_at`) atau **"Acak Ulang"** (tanpa mengulang item barusan).
5. Pengguna menandai item sebagai selesai (`is_completed`) secara manual dari daftar item setelah aktivitas benar-benar dikerjakan.

---

## 7. Batasan Scope MVP (*Non-Goals*)

- Tidak menyediakan fitur tambah/hapus/ubah kategori di luar 4 kategori tetap.
- Tidak menandai atau menghapus item secara otomatis hanya karena terpilih di randomizer.
- Tidak menambahkan fitur sosial, berbagi daftar ke pengguna lain, atau profil publik.
