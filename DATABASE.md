# DATABASE.md - Database Schema & Security Specification (Pilihin)

**DBMS:** PostgreSQL (Managed via Supabase)  
**Security Model:** Row Level Security (RLS) enforced per `auth.uid()`

---

## 1. Entity Relationship Overview

Aplikasi ini menggunakan skema single-table (`public.items`) yang terhubung langsung ke tabel autentikasi bawaan Supabase (`auth.users`). Setiap baris data terisolasi secara ketat milik satu pengguna.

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

## 2. SQL Schema & Indexes

Jalankan query berikut di **Supabase Dashboard → SQL Editor** untuk membuat tabel `public.items` beserta index untuk query per-user dan operasi RLS:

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

## 3. Row Level Security (RLS) Policies

Mengaktifkan RLS secara ketat agar setiap pengguna terautentikasi hanya bisa membaca, menambah, mengubah, dan menghapus datanya sendiri (`(select auth.uid()) = user_id`):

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
