# DESIGN.md - UI/UX & Visual Design System (Pilihin)

**Vibe:** Santai & Playful  
**Default Theme:** Dark Mode (dengan opsi toggle ke Light Mode)  
**Layout Approach:** Mobile-First Responsive (Single-column di HP, 2-column split di Desktop)

---

## 1. Design Principles

- **Dark-First & Nyaman di Mata:** Menggunakan latar gelap bernuansa hangat (`zinc-950` / `zinc-900`) agar tidak menyilaukan saat dipakai malam hari.
- **Santai & Playful:** Sudut membulat besar (`rounded-2xl` untuk kartu & modal, `rounded-full` untuk pill/badge), dipadukan dengan ikon/emoji ekspresif pada setiap kategori dan efek tekan tombol yang membal (`active:scale-95`).
- **Thumb-Friendly Mobile UX:** Semua tombol interaktif dan chip filter memiliki area sentuh minimal `44px` agar nyaman dijangkau satu tangan saat di luar rumah.

---

## 2. Color Palette (Tailwind CSS)

### Surface & Background

| Token                     | Dark Mode (Default) | Light Mode         | Penggunaan                         |
| :------------------------ | :------------------ | :----------------- | :--------------------------------- |
| **App Background**        | `bg-zinc-950`       | `bg-stone-50`      | Latar belakang utama halaman       |
| **Card / Surface**        | `bg-zinc-900`       | `bg-white`         | Kartu item, panel filter, modal    |
| **Card Hover / Elevated** | `bg-zinc-800/80`    | `bg-stone-100`     | Hover state kartu & input field    |
| **Border Subtle**         | `border-zinc-800`   | `border-stone-200` | Garis tepi kartu, input, & divider |

### Brand Accent & Interactive Colors

- **Primary Accent (Warm Amber/Orange):**
  - Tombol Utama (_Acak Pilihan_, _Gas Ini!_): `bg-amber-400 hover:bg-amber-300 text-zinc-950 font-bold` (kontras tinggi, cerah, dan terasa playful).
  - Active Tab / Active Filter Chip: `bg-amber-400/15 text-amber-300 border-amber-400/50`.
- **Category Accent Pills (Visual Cues):**
  - `Makanan`: `text-orange-400 bg-orange-400/10`
  - `Tontonan`: `text-purple-400 bg-purple-400/10`
  - `Tugas`: `text-sky-400 bg-sky-400/10`
  - `Main Game`: `text-emerald-400 bg-emerald-400/10`

### Text Colors

- **Primary Text:** `text-zinc-100` (Dark) / `text-zinc-900` (Light)
- **Secondary / Notes Text:** `text-zinc-400` (Dark) / `text-zinc-600` (Light)
- **Completed Item Text:** `text-zinc-500 line-through`

---

## 3. Typography & Shape

- **Font Family:** `Plus Jakarta Sans` (utama, berkarakter ramah & membulat) dengan fallback `Inter, sans-serif`.
- **Hierarchy:**
  - _App Logo / Header:_ `text-xl font-extrabold tracking-tight`
  - _Section Title:_ `text-base font-bold`
  - _Card Title:_ `text-base font-semibold`
  - _Card Notes:_ `text-sm text-zinc-400`
  - _Tag / Badge Pill:_ `text-xs font-medium px-2.5 py-1 rounded-full`
- **Border Radius:**
  - Kartu Item & Panel Utama: `rounded-2xl`
  - Modal Popup: `rounded-3xl`
  - Tombol Aksi Utama: `rounded-2xl`
  - Filter Chips & Badges: `rounded-full`

---

## 4. Layout Structure

### Mobile (`< 768px`)

1. **Top Navbar:** Logo **Pilihin** di kiri, tombol **Tambah Item (`+`)**, **Theme Toggle**, dan **Logout** di kanan.
2. **Category Tabs:** 4 tab horizontal membulat (`🍔 Makanan`, `🎬 Tontonan`, `📝 Tugas`, `🎮 Game`).
3. **Control & Shuffle Card:** Panel filter ringkas (Uang, Waktu, Energi, Cuaca) + tombol besar **"🎲 Acak Pilihan"** (`h-12 w-full`).
4. **Card List Section:** Daftar kartu item di bawah panel acakan dengan tab kecil filter status (_Belum Selesai_, _Selesai_, _Semua_).

### Desktop (`>= 768px`)

- Container utama `max-w-5xl mx-auto` dengan layout **2 Kolom (`grid-cols-12 gap-6`)**:
  - **Kolom Kiri (`col-span-5`, sticky):** Category Tabs + Panel Filter Kondisi + Tombol Utama **"🎲 Acak Pilihan"**.
  - **Kolom Kanan (`col-span-7`):** Header daftar item + tombol **"+ Tambah"** + filter status + tumpukan kartu item.

---

## 5. Key Component Specifications

### A. Animasi Acak Pilihan (Text Shuffle / Slot Effect)

Saat tombol **"Acak Pilihan"** atau **"Acak Ulang"** ditekan:

1. Modal terbuka dalam mode _shuffling_ selama **~700ms**.
2. Teks judul di tengah modal berganti cepat setiap `65ms` mengambil nama-nama dari kandidat yang lolos filter (efek _slot-machine_ / teks berputar vertikal ringan).
3. Pada `200ms` terakhir, pergantian melambat sedikit sebelum berhenti di hasil terpilih dengan efek _pop_ (`scale-105` ke `scale-100`) dan border bercahaya `border-amber-400/60`.
4. Jika kandidat yang lolos filter hanya **1 item**, animasi tetap berjalan singkat (`400ms`) dengan teks acak visual sebelum menampilkan item tersebut agar terasa konsisten.

### B. Randomizer Result Modal (`RandomizerModal.tsx`)

- Menampilkan badge kategori di atas, judul hasil acakan berukuran besar (`text-2xl font-extrabold text-center`), catatan (`notes`) jika ada, serta deretan badge kondisinya.
- **2 Tombol Aksi di Bawah:**
  - **"Gas Ini!"** (`bg-amber-400 text-zinc-950 font-bold flex-1 h-12 rounded-2xl`): Menyimpan `last_picked_at` dan menutup modal.
  - **"Acak Ulang"** (`bg-zinc-800 text-zinc-200 hover:bg-zinc-700 h-12 px-5 rounded-2xl`): Memicu ulang animasi teks muter tanpa mengulang item yang barusan ditolak.

### C. Card-Based Item List (`ItemList.tsx`)

Setiap item ditampilkan sebagai kartu mandiri (`bg-zinc-900 border border-zinc-800 p-4 rounded-2xl flex flex-col gap-3`):

- **Baris Atas:**
  - Kiri: Custom checkbox bulat/membulat (`w-6 h-6 rounded-lg`) untuk toggle manual `is_completed` + Judul item.
  - Kanan: Tombol ikon Edit (pensil) & Hapus (tempat sampah) yang subtle (`text-zinc-500 hover:text-zinc-200`).
- **Baris Tengah (Opsional):** Catatan singkat (`notes`) maksimal 2 baris.
- **Baris Bawah:** Deretan pill badge kecil untuk `budget`, `duration`, `energy`, dan `weather`.

### D. Empty State

- Jika tidak ada item yang cocok dengan filter aktif, tampilkan ilustrasi ikon santai (misal ikon kompas/kaca pembesar) dengan teks: _"Waduh, nggak ada pilihan yang pas sama kondisi ini."_ diikuti tombol **"Reset Filter"** (`bg-zinc-800 hover:bg-zinc-700 text-amber-300 rounded-xl px-4 py-2.5`).
