# Pilihin

Aplikasi web pribadi buat ngilangin capek mikir (_decision fatigue_) saat milih aktivitas sehari-hari. Atur kondisi saat itu (sisa uang, waktu luang, tingkat energi, dan cuaca), lalu biarkan sistem ngacak pilihan dari daftarmu sendiri—sinkron otomatis antara laptop dan HP.

---

## Fitur Utama

- **4 Kategori Tetap:** `Makanan`, `Tontonan`, `Tugas`, dan `Main Game`.
- **Filter Kontekstual:** Saring pilihan berdasarkan **Sisa Uang**, **Sisa Waktu**, **Energi**, dan **Cuaca**.
- **Smart Randomizer:**
  - **Anti-Bosen:** Otomatis nurunin peluang item yang baru dipilih dalam 24 jam terakhir.
  - **Reroll Tanpa Duplikat:** Tombol _Acak Ulang_ nggak bakal ngulang opsi yang barusan ditolak selama kandidat lain masih ada.
- **Kontrol Status Manual:** Item yang kepilih nggak otomatis hilang; kamu bisa tandai selesai secara manual kapan saja.
- **Multi-Device Sync:** Login pakai akun **Google** atau **Email & Password**, data langsung nyambung di semua perangkat.

---

## Tech Stack

- **Framework:** Next.js (App Router, TypeScript)
- **Styling & Icons:** Tailwind CSS, Lucide React
- **Database & Auth:** Supabase (PostgreSQL + Row Level Security)
- **Deployment:** Vercel

---

## Cara Jalanin di Lokal

### 1. Install Dependencies

```bash
npm install
```

### 2. Setup Database & Auth di Supabase

1. Buat project baru di [Supabase](https://supabase.com).
2. Buka **SQL Editor**, lalu jalankan query pembuatan tabel `items` dan RLS policies yang ada di `DATABASE.md`.
3. Masuk ke **Authentication > Providers**, lalu aktifkan **Email** dan **Google** (masukkan Client ID & Secret dari Google Cloud Console).

### 3. Konfigurasi Environment Variables

Buat file `.env.local` di root folder proyek dan isi dengan kredensial Supabase-mu:

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
```

### 4. Jalankan Development Server

```bash
npm run dev
```

Buka `http://localhost:3000` di browser.

---

## Deploy & Setup Custom Domain

1. **Vercel:** Push repo ke GitHub, import ke Vercel, lalu masukkan kedua environment variables di atas. Masuk ke **Settings > Domains**, tambahkan domainmu, lalu pasang DNS record (**A Record** / **CNAME**) di penyedia domain.
2. **Supabase Auth:** Masuk ke **Authentication > URL Configuration**, ubah **Site URL** menjadi `https://domainmu.com` dan tambahkan `https://domainmu.com/auth/callback` ke **Redirect URLs**.
3. **Google Cloud Console:** Di pengaturan OAuth 2.0 Client ID, tambahkan `https://domainmu.com` pada **Authorized JavaScript origins**.

---

## Dokumentasi Proyek

- `AGENTS.md` — Aturan main, struktur folder, dan konvensi kode untuk AI coding assistant.
- `PRD.md` — Spesifikasi fitur, alur pengguna, dan kebutuhan produk.
- `DATABASE.md` — Skema tabel PostgreSQL, query RLS, dan tipe data TypeScript.
- `TECH_STACK.md` — Daftar teknologi yang digunakan.
- `TASK.md` — Checklist tahapan pengerjaan proyek.
