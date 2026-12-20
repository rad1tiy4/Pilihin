# Pilihin · Penyimpanan jadwal

**Mode tamu** menyimpan daftar kegiatan di `localStorage` dengan kunci `pilihin:guest:v1` pada alamat situs dan profil browser yang digunakan. Menghapus data situs akan menghapus daftar ini. Masuk ke akun tidak memindahkan data tamu ke Supabase.

**Mode akun** memakai tabel PostgreSQL `public.items` di Supabase. Setiap kegiatan terkait dengan satu pengguna melalui `user_id`. Menghapus pengguna dari `auth.users` juga menghapus kegiatan miliknya.

## Format jadwal dan data lama

Kedua mode memakai format yang sama. Fungsi `toFields` dan `toActivity` di `lib/planner.ts` menyimpan dan membaca jadwal pada baris pertama `notes`. Skema lama bisa dipakai tanpa menambah kolom. Contoh berikut menunjukkan kegiatan pada 20 Desember 2026 pukul 23.30–00.30 beserta catatan pengguna.

```text
[pilihin:agenda:1 2026-12-20 1410 1470]
Siapkan bahan presentasi
```

Dua angka terakhir menyatakan menit mulai dan selesai sejak tengah malam pada tanggal kegiatan. Nilai 1440 berarti tepat tengah malam berikutnya. Jam mengikuti waktu lokal dan tidak dikonversi ke UTC. Kalender dapat membagi kegiatan ke dua tanggal sambil tetap menyimpan satu baris.

- Catatan lama tanpa penanda jadwal yang valid tetap terbaca sebagai kegiatan tanpa jadwal. Status selesai berasal dari `is_completed`.
- Untuk catatan tanpa jadwal yang dimulai dengan `[pilihin:agenda:1 `, aplikasi menambahkan baris `[pilihin:agenda:1 -]` agar isi catatan tidak dibaca sebagai jadwal. Baris tersebut dilepas saat dibaca.
- Kegiatan baru memakai `category = 'tugas'`. Kategori lama tetap tersimpan. Kolom `duration` hanya mengelompokkan durasi. Jam persis diambil dari `notes`.
- Kolom lama `budget`, `energy`, `weather` dan `last_picked_at` dipertahankan untuk kompatibilitas.

## Relasi data akun

```text
auth.users (Supabase Auth)
  └── id (uuid, PK)
        │ 1
        │
        │ * (on delete cascade)
public.items
  ├── id (uuid, PK)
  ├── user_id (uuid, FK)
  ├── title (text)
  ├── notes (text, nullable)
  ├── category (text)
  ├── budget (text)
  ├── duration (text)
  ├── energy (text)
  ├── weather (text)
  ├── is_completed (boolean)
  ├── last_picked_at (timestamptz, nullable)
  └── created_at (timestamptz)
```

---

## Tabel dan indeks

Pada proyek Supabase baru, jalankan kedua blok SQL di **SQL Editor** secara berurutan. Untuk proyek lama, periksa skema dan kebijakan yang sudah ada dahulu. Perintah `create policy` akan gagal jika nama kebijakan sudah dipakai.

```sql
create table if not exists public.items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (length(btrim(title)) >= 1 and length(btrim(title)) <= 150),
  notes text,
  category text not null check (category in ('makanan', 'tontonan', 'tugas', 'game')),
  budget text not null default 'bebas' check (budget in ('gratis', 'hemat', 'bebas')),
  duration text not null default 'sedang' check (duration in ('singkat', 'sedang', 'lama')),
  energy text not null default 'normal' check (energy in ('low', 'normal', 'high')),
  weather text not null default 'bebas' check (weather in ('cerah', 'hujan', 'bebas')),
  is_completed boolean not null default false,
  last_picked_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists items_user_id_idx
  on public.items (user_id);

create index if not exists items_user_category_created_idx
  on public.items (user_id, category, created_at desc);

create index if not exists items_user_category_completed_idx
  on public.items (user_id, category, is_completed);
```

---

## Kebijakan akses per baris (RLS)

Kebijakan berikut membatasi operasi baca, tambah, ubah, dan hapus ke pemilik baris. Pemeriksaan saat mengubah data juga mencegah perpindahan kepemilikan ke pengguna lain.

```sql
alter table public.items enable row level security;

grant select, insert, update, delete on table public.items to authenticated;

create policy "items_select_own"
  on public.items for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "items_insert_own"
  on public.items for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "items_update_own"
  on public.items for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "items_delete_own"
  on public.items for delete
  to authenticated
  using ((select auth.uid()) = user_id);
```
