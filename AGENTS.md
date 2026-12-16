# AGENTS.md - Pilihin (Personal Decision Maker)

## 1. Project Context

A private, mobile-responsive web application to help the user decide daily choices across 4 fixed categories: `makanan`, `tontonan`, `tugas`, and `game`. Choices are filtered by real-time context (`budget`, `duration`, `energy`, `weather`) and synced across desktop and mobile devices.

## 2. Tech Stack

- **Framework:** Next.js (App Router) with TypeScript
- **Styling:** Tailwind CSS + Lucide React icons (Dark mode supported)
- **Backend/Auth/DB:** Supabase (PostgreSQL, Supabase Auth with Google OAuth & Email/Password, Row Level Security)
- **Deployment:** Vercel

## 3. Core Business Logic & Rules

- **Categories:** Strictly 4 categories (`makanan`, `tontonan`, `tugas`, `game`).
- **Filtering Rules:**
  - Only include items where `is_completed === false` during randomization.
  - If user selects a specific weather (`cerah` or `hujan`), match items tagged with that weather OR `bebas`.
  - If user selects `gratis` for budget, only match `gratis`. If `hemat`, match `gratis` and `hemat`. If `bebas`, match all.
- **Smart Anti-Boredom (Randomizer):**
  - Penalize or deprioritize items where `last_picked_at` is within the last 24 hours.
  - "Acak Ulang" (Reroll) must exclude the currently displayed rejected item if other valid candidates exist.
  - Clicking "Gas Ini!" updates `last_picked_at` in Supabase to the current timestamp.
- **Manual Completion:** Never auto-delete or auto-complete an item upon selection. The user manually toggles `is_completed` from the list view.

## 4. Database & Security Conventions

- Always enforce Supabase Row Level Security (RLS) so `auth.uid() = user_id` on all `SELECT`, `INSERT`, `UPDATE`, and `DELETE` operations.
- Keep Supabase client initialization separated into `lib/supabase/client.ts` and `lib/supabase/server.ts`.

## 5. UX & Code Standards

- **Language:** All UI labels, placeholders, and toast notifications must be in casual, natural Indonesian.
- **Responsive Design:** Optimize touch targets (min 44px height) for mobile on-the-go usage while providing a clean split-view layout on desktop.
- **Error Handling:** Handle empty filter matches gracefully with a one-click "Reset Filter" button.
