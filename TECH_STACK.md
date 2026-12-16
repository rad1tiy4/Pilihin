# TECH_MARK.md - Technical Architecture & Stack Specification

**Project:** Pilihin (Personal Decision Maker)  
**Version:** 1.0  
**Architecture Style:** Serverless Full-Stack (Next.js + Supabase + Vercel)

---

## 1. Tech Stack (100% Free Tier)

| Layer               | Technology                      | Version / Spec            | Alasan Pemilihan & Batas Free Tier                                                               |
| :------------------ | :------------------------------ | :------------------------ | :----------------------------------------------------------------------------------------------- |
| **Framework**       | Next.js (App Router)            | v14 / v15 (TypeScript)    | SSR + Client Components ringan, routing rapi, dan paling dipahami AI coding assistant.           |
| **Styling & UI**    | Tailwind CSS + Lucide React     | v3.4+ / v4                | Utility-first CSS bikin styling mobile-first cepat tanpa file CSS terpisah yang numpuk.          |
| **Backend & DB**    | Supabase (PostgreSQL)           | Managed Cloud             | Free tier mencakup 500 MB database & 50.000 MAU — jauh lebih dari cukup untuk pemakaian pribadi. |
| **Authentication**  | Supabase Auth (`@supabase/ssr`) | Google OAuth + Email/Pass | Bawaan Supabase tanpa perlu setup backend auth manual; session otomatis sinkron via cookies.     |
| **Hosting / CI-CD** | Vercel                          | Hobby Plan (Free)         | Auto-deploy setiap `git push`, SSL gratis, edge network cepat di HP maupun laptop.               |

---

## 2. System Architecture & Data Flow

```text
[Mobile / Desktop Browser]
       │
       ├──► Next.js Middleware (Cek & refresh sesi Supabase Auth)
       │
       ├──► UI Components (Filter Panel, Randomizer Modal, Item List)
       │         │
       │         ▼
       │    utils/randomizer.ts (Filter & Anti-Boredom Logic di Client)
       │
       └──► Supabase Client (@supabase/ssr)
                 │
                 ├──► Supabase Auth (Google OAuth / Email & Password)
                 └──► PostgreSQL + Row Level Security (Filter otomatis by auth.uid())
```
