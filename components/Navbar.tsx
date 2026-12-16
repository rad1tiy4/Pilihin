"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Dices, Loader2, LogOut, Moon, Plus, Sun } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

interface NavbarProps {
  userEmail: string;
  onAddClick: () => void;
}

export function Navbar({ userEmail, onAddClick }: NavbarProps) {
  const router = useRouter();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  function handleToggleTheme() {
    const root = document.documentElement;
    const isDark = root.classList.contains("dark");
    if (isDark) {
      root.classList.remove("dark");
      try {
        localStorage.setItem("pilihin-theme", "light");
      } catch {
        // Abaikan jika storage diblokir browser
      }
    } else {
      root.classList.add("dark");
      try {
        localStorage.setItem("pilihin-theme", "dark");
      } catch {
        // Abaikan jika storage diblokir browser
      }
    }
  }

  async function handleLogout() {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
    } finally {
      router.push("/login");
      router.refresh();
    }
  }

  return (
    <header className="sticky top-0 z-30 border-b border-stone-200 bg-stone-50/90 backdrop-blur-md dark:border-zinc-800 dark:bg-zinc-950/90">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-2 px-4 py-3">
        {/* Logo & Brand */}
        <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-amber-400 text-zinc-950 shadow-sm shadow-amber-400/20 sm:h-10 sm:w-10">
            <Dices className="h-5 w-5 stroke-[2.25]" />
          </div>
          <div className="min-w-0">
            <h1 className="text-xl font-extrabold tracking-tight text-zinc-900 dark:text-zinc-100 md:text-2xl">
              Pilihin
            </h1>
            {userEmail && (
              <p className="hidden truncate font-mono text-xs text-zinc-500 dark:text-zinc-400 sm:block">
                {userEmail}
              </p>
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={onAddClick}
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-2xl bg-amber-400 px-3 text-sm font-bold text-zinc-950 shadow-sm shadow-amber-400/20 transition-transform duration-150 hover:bg-amber-300 active:scale-95 motion-reduce:transition-none sm:px-4"
          >
            <Plus className="h-4 w-4 stroke-[2.5]" />
            <span>Tambah</span>
          </button>

          <button
            type="button"
            onClick={handleToggleTheme}
            aria-label="Ganti tema gelap atau terang"
            title="Ganti tema"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-2xl border border-stone-200 bg-white text-zinc-700 transition-transform duration-150 hover:bg-stone-100 active:scale-95 motion-reduce:transition-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
          >
            <Sun className="hidden h-4 w-4 text-amber-300 dark:block" />
            <Moon className="block h-4 w-4 text-zinc-700 dark:hidden" />
          </button>

          <button
            type="button"
            onClick={handleLogout}
            disabled={isLoggingOut}
            aria-label="Keluar dari akun"
            title="Keluar"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-2xl border border-stone-200 bg-white px-3 text-sm font-medium text-zinc-700 transition-transform duration-150 hover:bg-stone-100 active:scale-95 disabled:opacity-60 motion-reduce:transition-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800 sm:px-3.5"
          >
            {isLoggingOut ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <LogOut className="h-4 w-4" />
            )}
            <span className="hidden sm:inline">Keluar</span>
          </button>
        </div>
      </div>
    </header>
  );
}
