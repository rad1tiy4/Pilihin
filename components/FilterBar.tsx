"use client";

import { Clock3, CloudSun, RotateCcw, Shuffle, Wallet, Zap } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import {
  BUDGET_OPTIONS,
  DURATION_OPTIONS,
  ENERGY_OPTIONS,
  WEATHER_OPTIONS,
} from "@/lib/constants";
import type { FilterOptions } from "@/types/database";

interface FilterBarProps {
  filters: FilterOptions;
  matchingCount: number;
  hasActiveFilters: boolean;
  onChangeFilter: <K extends keyof FilterOptions>(
    key: K,
    value: FilterOptions[K]
  ) => void;
  onResetFilters: () => void;
  onShuffle: () => void;
}

type FilterKey = "budget" | "duration" | "energy" | "weather";

interface FilterGroupConfig {
  key: FilterKey;
  label: string;
  icon: LucideIcon;
  options: readonly { value: string; label: string }[];
}

const FILTER_GROUPS: readonly FilterGroupConfig[] = [
  {
    key: "budget",
    label: "Sisa Uang",
    icon: Wallet,
    options: [
      { value: "semua", label: "Semua" },
      ...BUDGET_OPTIONS.map((opt) => ({ value: opt.value, label: opt.label })),
    ],
  },
  {
    key: "duration",
    label: "Sisa Waktu",
    icon: Clock3,
    options: [
      { value: "semua", label: "Semua" },
      ...DURATION_OPTIONS.map((opt) => ({
        value: opt.value,
        label: opt.monoLabel,
      })),
    ],
  },
  {
    key: "energy",
    label: "Energi",
    icon: Zap,
    options: [
      { value: "semua", label: "Semua" },
      ...ENERGY_OPTIONS.map((opt) => ({ value: opt.value, label: opt.label })),
    ],
  },
  {
    key: "weather",
    label: "Cuaca",
    icon: CloudSun,
    options: [
      { value: "semua", label: "Semua" },
      ...WEATHER_OPTIONS.map((opt) => ({ value: opt.value, label: opt.label })),
    ],
  },
];

export function FilterBar({
  filters,
  matchingCount,
  hasActiveFilters,
  onChangeFilter,
  onResetFilters,
  onShuffle,
}: FilterBarProps) {
  return (
    <section
      aria-label="Filter kondisi saat ini"
      className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900 sm:p-5"
    >
      {/* Header */}
      <div className="mb-4 flex items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-zinc-900 dark:text-zinc-100">
            Kondisimu Sekarang
          </h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Atur filter biar rekomendasinya pas banget.
          </p>
        </div>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={onResetFilters}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-stone-200 bg-stone-100 px-3.5 text-xs font-semibold text-zinc-700 transition-transform duration-150 hover:bg-stone-200 active:scale-95 motion-reduce:transition-none dark:border-zinc-700 dark:bg-zinc-800 dark:text-amber-300 dark:hover:bg-zinc-700"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset</span>
          </button>
        )}
      </div>

      {/* Filter Groups */}
      <div className="space-y-4">
        {FILTER_GROUPS.map((group) => {
          const Icon = group.icon;
          const activeValue = filters[group.key];

          return (
            <div key={group.key}>
              <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold tracking-wide text-zinc-600 dark:text-zinc-300">
                <Icon className="h-3.5 w-3.5 text-amber-500 dark:text-amber-400" />
                <span>{group.label}</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {group.options.map((option) => {
                  const isSelected = activeValue === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() =>
                        onChangeFilter(
                          group.key,
                          option.value as FilterOptions[typeof group.key]
                        )
                      }
                      className={`min-h-[44px] rounded-full border px-3.5 text-xs font-medium tracking-wide transition-all duration-150 active:scale-95 motion-reduce:transition-none ${
                        group.key === "duration" && option.value !== "semua"
                          ? "font-mono tabular-nums"
                          : ""
                      } ${
                        isSelected
                          ? "border-amber-500/50 bg-amber-400/15 text-amber-800 dark:border-amber-400/50 dark:text-amber-300"
                          : "border-stone-200 bg-stone-100/80 text-zinc-600 hover:bg-stone-200/70 dark:border-zinc-800 dark:bg-zinc-950/70 dark:text-zinc-400 dark:hover:bg-zinc-800"
                      }`}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}

        {/* Anti-Bosen Toggle */}
        <div className="pt-1">
          <button
            type="button"
            role="switch"
            aria-checked={Boolean(filters.avoidRecent)}
            onClick={() =>
              onChangeFilter("avoidRecent", !Boolean(filters.avoidRecent))
            }
            className={`flex min-h-[44px] w-full items-center justify-between gap-3 rounded-2xl border px-3.5 py-2 text-left text-xs font-medium transition-colors ${
              filters.avoidRecent
                ? "border-amber-500/40 bg-amber-400/10 text-amber-800 dark:border-amber-400/40 dark:text-amber-200"
                : "border-stone-200 bg-stone-50 text-zinc-600 hover:bg-stone-100 dark:border-zinc-800 dark:bg-zinc-950/60 dark:text-zinc-400 dark:hover:bg-zinc-800/70"
            }`}
          >
            <span>Lewati yang baru dipilih (&lt; 24 jam)</span>
            <span
              aria-hidden="true"
              className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
                filters.avoidRecent
                  ? "bg-amber-400"
                  : "bg-stone-300 dark:bg-zinc-700"
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform duration-150 motion-reduce:transition-none ${
                  filters.avoidRecent ? "translate-x-4" : "translate-x-0.5"
                }`}
              />
            </span>
          </button>
        </div>
      </div>

      {/* Shuffle Action */}
      <div className="mt-5 border-t border-stone-200 pt-4 dark:border-zinc-800">
        <div className="mb-2.5 flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
          <span>Kandidat cocok</span>
          <span className="font-mono font-semibold tabular-nums text-zinc-700 dark:text-zinc-200">
            {matchingCount} pilihan
          </span>
        </div>

        <button
          type="button"
          onClick={onShuffle}
          disabled={matchingCount === 0}
          className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-amber-400 px-5 text-sm font-bold text-zinc-950 shadow-lg shadow-amber-400/15 transition-transform duration-150 hover:bg-amber-300 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none"
        >
          <Shuffle className="h-4 w-4 stroke-[2.25]" />
          <span>
            {matchingCount > 0 ? "Acak Pilihan" : "Nggak Ada Pilihan Cocok"}
          </span>
        </button>
      </div>
    </section>
  );
}
