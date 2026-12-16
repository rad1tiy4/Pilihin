"use client";

import { useState } from "react";
import {
  Check,
  Compass,
  Loader2,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
} from "lucide-react";
import {
  BUDGET_LABELS,
  CATEGORY_MAP,
  DURATION_LABELS,
  ENERGY_LABELS,
  STATUS_FILTER_OPTIONS,
  WEATHER_LABELS,
  formatRelativeTime,
} from "@/lib/constants";
import type { Category, Item, ItemStatusFilter } from "@/types/database";

interface ItemListProps {
  activeCategory: Category;
  items: readonly Item[];
  totalCategoryItems: number;
  statusFilter: ItemStatusFilter;
  statusCounts: Record<ItemStatusFilter, number>;
  hasActiveContextFilters: boolean;
  busyItemId: string | null;
  onStatusFilterChange: (status: ItemStatusFilter) => void;
  onToggleComplete: (item: Item) => Promise<void> | void;
  onEditItem: (item: Item) => void;
  onDeleteItem: (item: Item) => Promise<void> | void;
  onAddNewClick: () => void;
  onResetFilters: () => void;
}

export function ItemList({
  activeCategory,
  items,
  totalCategoryItems,
  statusFilter,
  statusCounts,
  hasActiveContextFilters,
  busyItemId,
  onStatusFilterChange,
  onToggleComplete,
  onEditItem,
  onDeleteItem,
  onAddNewClick,
  onResetFilters,
}: ItemListProps) {
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const categoryMeta = CATEGORY_MAP[activeCategory];

  return (
    <section aria-label="Daftar pilihan" className="space-y-4">
      {/* Header & Add shortcut */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${categoryMeta.pillClass}`}
          >
            <span aria-hidden="true">{categoryMeta.emoji}</span>
            <span>{categoryMeta.label}</span>
          </span>
          <span className="font-mono text-xs font-medium tabular-nums text-zinc-500 dark:text-zinc-400">
            {items.length} tampil
            {totalCategoryItems !== items.length &&
              ` / ${totalCategoryItems} total`}
          </span>
        </div>

        <button
          type="button"
          onClick={onAddNewClick}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl border border-stone-200 bg-white px-3.5 text-xs font-bold text-zinc-800 transition-transform duration-150 hover:bg-stone-100 active:scale-95 motion-reduce:transition-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800"
        >
          <Plus className="h-4 w-4 text-amber-500 dark:text-amber-400" />
          <span>Tambah ke {categoryMeta.shortLabel}</span>
        </button>
      </div>

      {/* Status Filter Tabs */}
      <div
        role="tablist"
        aria-label="Filter status selesai"
        className="flex flex-wrap gap-2"
      >
        {STATUS_FILTER_OPTIONS.map((option) => {
          const isActive = statusFilter === option.value;
          const count = statusCounts[option.value] ?? 0;

          return (
            <button
              key={option.value}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onStatusFilterChange(option.value)}
              className={`inline-flex min-h-[44px] items-center gap-2 rounded-full border px-4 text-xs font-semibold transition-all duration-150 active:scale-95 motion-reduce:transition-none ${
                isActive
                  ? "border-amber-500/50 bg-amber-400/15 text-amber-800 dark:border-amber-400/50 dark:text-amber-300"
                  : "border-stone-200 bg-white text-zinc-600 hover:bg-stone-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800"
              }`}
            >
              <span>{option.label}</span>
              <span className="font-mono text-xs tabular-nums opacity-80">
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Empty States or Card Stack */}
      {totalCategoryItems === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-stone-300 bg-white/70 px-6 py-12 text-center dark:border-zinc-800 dark:bg-zinc-900/50">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-400/15 text-amber-600 dark:text-amber-300">
            <Compass className="h-6 w-6" />
          </div>
          <p className="text-base font-bold text-zinc-900 dark:text-zinc-100">
            Daftar {categoryMeta.label} masih kosong nih.
          </p>
          <p className="mt-1 max-w-sm text-sm text-zinc-500 dark:text-zinc-400">
            Yuk simpan beberapa opsi favoritmu di sini biar nanti tinggal acak
            saat bingung.
          </p>
          <button
            type="button"
            onClick={onAddNewClick}
            className="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-amber-400 px-4 py-2.5 text-sm font-bold text-zinc-950 transition-transform duration-150 hover:bg-amber-300 active:scale-95 motion-reduce:transition-none"
          >
            <Plus className="h-4 w-4 stroke-[2.5]" />
            <span>Tambah Pilihan Pertama</span>
          </button>
        </div>
      ) : items.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-stone-200 bg-white px-6 py-12 text-center dark:border-zinc-800 dark:bg-zinc-900">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-stone-100 text-zinc-500 dark:bg-zinc-800 dark:text-amber-300">
            <Compass className="h-6 w-6" />
          </div>
          <p className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
            Waduh, nggak ada pilihan yang pas sama kondisi ini.
          </p>
          <p className="mt-1 max-w-sm text-sm text-zinc-500 dark:text-zinc-400">
            Coba longgarkan filter atau pindah tab status di atas.
          </p>
          {(hasActiveContextFilters || statusFilter !== "semua") && (
            <button
              type="button"
              onClick={onResetFilters}
              className="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-stone-100 px-4 py-2.5 text-sm font-semibold text-amber-700 transition-transform duration-150 hover:bg-stone-200 active:scale-95 motion-reduce:transition-none dark:bg-zinc-800 dark:text-amber-300 dark:hover:bg-zinc-700"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Reset Filter</span>
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((item) => {
            const isBusy = busyItemId === item.id;
            const isConfirmingDelete = confirmDeleteId === item.id;
            const pickedAgo = formatRelativeTime(item.last_picked_at);

            return (
              <article
                key={item.id}
                className={`flex flex-col gap-3 rounded-2xl border p-4 transition-colors ${
                  item.is_completed
                    ? "border-stone-200/80 bg-stone-100/70 dark:border-zinc-800/70 dark:bg-zinc-900/60"
                    : "border-stone-200 bg-white hover:border-stone-300 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-zinc-700"
                }`}
              >
                {/* Top Row: Checkbox + Title + Edit/Delete */}
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 flex-1 items-start gap-2.5">
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={item.is_completed}
                      aria-label={
                        item.is_completed
                          ? `Tandai ${item.title} belum selesai`
                          : `Tandai ${item.title} selesai`
                      }
                      disabled={isBusy}
                      onClick={() => onToggleComplete(item)}
                      className="flex min-h-[44px] min-w-[44px] -ml-2 -mt-2 shrink-0 items-center justify-center rounded-xl transition-transform duration-150 active:scale-90 disabled:opacity-60 motion-reduce:transition-none"
                    >
                      <span
                        className={`flex h-6 w-6 items-center justify-center rounded-lg border transition-colors ${
                          item.is_completed
                            ? "border-amber-400 bg-amber-400 text-zinc-950"
                            : "border-stone-300 bg-stone-50 hover:border-amber-400 dark:border-zinc-700 dark:bg-zinc-950"
                        }`}
                      >
                        {isBusy ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : item.is_completed ? (
                          <Check className="h-4 w-4 stroke-[3]" />
                        ) : null}
                      </span>
                    </button>

                    <div className="min-w-0 flex-1 pt-0.5">
                      <h3
                        className={`break-words text-base font-semibold leading-snug ${
                          item.is_completed
                            ? "text-zinc-400 line-through dark:text-zinc-500"
                            : "text-zinc-900 dark:text-zinc-100"
                        }`}
                      >
                        {item.title}
                      </h3>
                    </div>
                  </div>

                  {/* Action buttons */}
                  <div className="flex shrink-0 items-center gap-1 -mr-1 -mt-1">
                    {isConfirmingDelete ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={async () => {
                            await onDeleteItem(item);
                            setConfirmDeleteId(null);
                          }}
                          className="min-h-[44px] rounded-xl bg-rose-500 px-3 text-xs font-bold text-white transition-transform duration-150 hover:bg-rose-400 active:scale-95 disabled:opacity-60 motion-reduce:transition-none"
                        >
                          Hapus
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => setConfirmDeleteId(null)}
                          className="min-h-[44px] rounded-xl border border-stone-200 bg-stone-100 px-2.5 text-xs font-medium text-zinc-700 transition-transform duration-150 hover:bg-stone-200 active:scale-95 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
                        >
                          Batal
                        </button>
                      </div>
                    ) : (
                      <>
                        <button
                          type="button"
                          disabled={isBusy}
                          aria-label={`Edit ${item.title}`}
                          onClick={() => onEditItem(item)}
                          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-zinc-400 transition-colors hover:bg-stone-100 hover:text-zinc-700 disabled:opacity-50 dark:text-zinc-500 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          aria-label={`Hapus ${item.title}`}
                          onClick={() => setConfirmDeleteId(item.id)}
                          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-zinc-400 transition-colors hover:bg-rose-500/10 hover:text-rose-500 disabled:opacity-50 dark:text-zinc-500 dark:hover:text-rose-400"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {/* Middle Row: Optional Notes */}
                {item.notes && (
                  <p
                    className={`line-clamp-2 break-words text-sm leading-relaxed ${
                      item.is_completed
                        ? "text-zinc-400 dark:text-zinc-500"
                        : "text-zinc-600 dark:text-zinc-400"
                    }`}
                  >
                    {item.notes}
                  </p>
                )}

                {/* Bottom Row: Condition Pill Badges + Last Picked */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded-full bg-stone-100 px-2.5 py-1 text-xs font-medium tracking-wide text-zinc-700 dark:bg-zinc-800/90 dark:text-zinc-300">
                      {BUDGET_LABELS[item.budget]}
                    </span>
                    <span className="rounded-full bg-stone-100 px-2.5 py-1 font-mono text-xs font-medium tabular-nums tracking-wide text-zinc-700 dark:bg-zinc-800/90 dark:text-zinc-300">
                      {DURATION_LABELS[item.duration]}
                    </span>
                    <span className="rounded-full bg-stone-100 px-2.5 py-1 text-xs font-medium tracking-wide text-zinc-700 dark:bg-zinc-800/90 dark:text-zinc-300">
                      {ENERGY_LABELS[item.energy]}
                    </span>
                    <span className="rounded-full bg-stone-100 px-2.5 py-1 text-xs font-medium tracking-wide text-zinc-700 dark:bg-zinc-800/90 dark:text-zinc-300">
                      {WEATHER_LABELS[item.weather]}
                    </span>
                  </div>

                  {pickedAgo && (
                    <span className="font-mono text-xs tabular-nums text-amber-700 dark:text-amber-300/90">
                      Digas {pickedAgo}
                    </span>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
