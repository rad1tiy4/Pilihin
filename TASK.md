# TASK.md - Development Checklist (Pilihin)

## Phase 1: Project Setup & Configuration

- [x] Buat file `PRD.md` di root proyek sesuai spesifikasi terbaru
- [x] Inisialisasi proyek Next.js (App Router, TypeScript, Tailwind CSS)
- [x] Install dependencies (`@supabase/supabase-js`, `@supabase/ssr`, `lucide-react`)
- [x] Setup struktur folder (`lib/supabase`, `components`, `types`, `utils`, `app/login`, `app/auth/callback`)
- [x] Buat file `.env.local` dan `.env.local.example` untuk `NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_ANON_KEY` (kredensial lokal masih perlu diisi)

## Phase 2: Database & Authentication (Supabase)

- [x] Buat project baru di Supabase
- [x] Jalankan query SQL pembuatan tabel `items`, index, dan Row Level Security (RLS) policies
- [x] Aktifkan Auth provider **Email/Password** dan **Google OAuth** di dashboard Supabase
- [x] Buat helper `lib/supabase/client.ts` dan `lib/supabase/server.ts`
- [x] Setup `middleware.ts` untuk proteksi route dan refresh session
- [x] Buat halaman `/login` (form Email/Password + tombol Login Google) dan `/auth/callback/route.ts`

## Phase 3: Core Logic & Data Layer

- [x] Definisikan TypeScript interfaces di `types/database.ts`
- [x] Buat fungsi CRUD item (Fetch, Add, Edit, Toggle `is_completed`, Delete) di `lib/items.ts`
- [x] Buat `utils/randomizer.ts` untuk filtering konteks (`budget`, `duration`, `energy`, `weather`)
- [x] Implementasikan bobot anti-bosen (`last_picked_at` < 24 jam) dan logika exclude item saat Reroll

## Phase 4: UI Components & Responsive Layout

- [x] Buat `Navbar.tsx` (judul aplikasi, toggle Dark Mode, tombol Logout)
- [x] Buat `CategoryTabs.tsx` untuk 4 kategori tetap (`Makanan`, `Tontonan`, `Tugas`, `Main Game`)
- [x] Buat `FilterBar.tsx` untuk filter Sisa Uang, Sisa Waktu, Energi, dan Cuaca
- [x] Buat tombol utama **"Acak Pilihan"** (mobile-friendly, min-height 44px)
- [x] Buat `RandomizerModal.tsx` dengan aksi **"Gas Ini!"** (update `last_picked_at`) dan **"Acak Ulang"**
- [x] Buat `ItemFormModal.tsx` untuk tambah dan edit item beserta tag kondisinya
- [x] Buat `ItemList.tsx` dengan filter status (_Belum Selesai_, _Sudah Selesai_, _Semua_) dan checkbox manual
- [x] Tambahkan _Empty State_ + tombol **"Reset Filter"** jika hasil filter kosong

## Phase 5: Testing & Deployment

- [x] Audit build (`next build`), `eslint`, `tsc --noEmit`, logika bisnis randomizer/CRUD, dan responsivitas mobile (`360px`)
- [x] Tes isolasi data antar akun (RLS verification via query lintas-user & Supabase security advisors)
- [ ] Tes sinkronisasi data real-time antara browser laptop dan HP
- [x] Push kode ke GitHub repository
- [ ] Deploy ke Cloudflare Workers (`https://pilihin.raditiaradtia853.workers.dev`) dan daftarkan URL callback ke Supabase Auth & Google Cloud Console
