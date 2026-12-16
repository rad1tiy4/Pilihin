"use client";

import { CATEGORIES } from "@/lib/constants";
import type { Category } from "@/types/database";

interface CategoryTabsProps {
  activeCategory: Category;
  pendingCounts: Record<Category, number>;
  onSelectCategory: (category: Category) => void;
}

export function CategoryTabs({
  activeCategory,
  pendingCounts,
  onSelectCategory,
}: CategoryTabsProps) {
  return (
    <section aria-label="Pilih kategori aktivitas">
      <div className="grid grid-cols-2 gap-2">
        {CATEGORIES.map((category) => {
          const isActive = activeCategory === category.id;
          const count = pendingCounts[category.id] ?? 0;

          return (
            <button
              key={category.id}
              type="button"
              onClick={() => onSelectCategory(category.id)}
              aria-pressed={isActive}
              className={`flex min-h-[48px] items-center justify-between gap-1.5 rounded-2xl border px-2.5 py-2.5 text-left transition-all duration-150 active:scale-95 motion-reduce:transition-none sm:gap-2 sm:px-3.5 ${
                isActive
                  ? `${category.activeTabClass} shadow-sm`
                  : "border-stone-200 bg-white text-zinc-700 hover:bg-stone-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800/80"
              }`}
            >
              <span className="flex min-w-0 items-center gap-1.5 sm:gap-2">
                <span aria-hidden="true" className="text-base leading-none">
                  {category.emoji}
                </span>
                <span className="truncate text-[13px] font-bold sm:text-sm">
                  {category.label}
                </span>
              </span>
              <span
                className={`shrink-0 rounded-full px-2 py-0.5 font-mono text-xs font-semibold tabular-nums ${
                  isActive
                    ? "bg-black/10 dark:bg-white/10"
                    : "bg-stone-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400"
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
