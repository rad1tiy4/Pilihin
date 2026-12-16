"use client";

import { useEffect, useState, type FormEvent } from "react";
import { AlertCircle, Loader2, X } from "lucide-react";
import {
  BUDGET_OPTIONS,
  CATEGORIES,
  CATEGORY_MAP,
  DURATION_OPTIONS,
  ENERGY_OPTIONS,
  WEATHER_OPTIONS,
} from "@/lib/constants";
import type {
  Budget,
  Category,
  Duration,
  Energy,
  Item,
  NewItemInput,
  Weather,
} from "@/types/database";

interface ItemFormModalProps {
  isOpen: boolean;
  initialItem: Item | null;
  defaultCategory: Category;
  isSubmitting: boolean;
  onSubmit: (payload: NewItemInput, editId: string | null) => Promise<void>;
  onClose: () => void;
}

interface PillGroupProps<T extends string> {
  label: string;
  options: readonly { value: T; label: string; monoLabel?: string }[];
  value: T;
  onChange: (value: T) => void;
  disabled: boolean;
}

function PillGroup<T extends string>({
  label,
  options,
  value,
  onChange,
  disabled,
}: PillGroupProps<T>) {
  return (
    <div>
      <p className="mb-2 text-xs font-semibold tracking-wide text-zinc-600 dark:text-zinc-300">
        {label}
      </p>
      <div className="flex flex-wrap gap-2">
        {options.map((opt) => {
          const selected = value === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              disabled={disabled}
              aria-pressed={selected}
              onClick={() => onChange(opt.value)}
              className={`flex min-h-[44px] min-w-[92px] flex-1 items-center justify-center gap-1 rounded-full border px-3 py-2 text-center text-xs font-medium transition-all duration-150 active:scale-95 disabled:opacity-60 motion-reduce:transition-none ${
                selected
                  ? "border-amber-500/50 bg-amber-400/15 font-semibold text-amber-800 dark:border-amber-400/50 dark:text-amber-300"
                  : "border-stone-200 bg-stone-100 text-zinc-600 hover:bg-stone-200/70 dark:border-zinc-800 dark:bg-zinc-950/70 dark:text-zinc-400 dark:hover:bg-zinc-800"
              }`}
            >
              <span>{opt.label}</span>
              {opt.monoLabel && (
                <span className="font-mono text-xs tabular-nums opacity-80">
                  ({opt.monoLabel})
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function ItemFormModalBody({
  initialItem,
  defaultCategory,
  isSubmitting,
  onSubmit,
  onClose,
}: Omit<ItemFormModalProps, "isOpen">) {
  const isEditing = Boolean(initialItem);

  const [title, setTitle] = useState(initialItem?.title ?? "");
  const [notes, setNotes] = useState(initialItem?.notes ?? "");
  const [category, setCategory] = useState<Category>(
    initialItem?.category ?? defaultCategory
  );
  const [budget, setBudget] = useState<Budget>(initialItem?.budget ?? "bebas");
  const [duration, setDuration] = useState<Duration>(
    initialItem?.duration ?? "sedang"
  );
  const [energy, setEnergy] = useState<Energy>(initialItem?.energy ?? "normal");
  const [weather, setWeather] = useState<Weather>(
    initialItem?.weather ?? "bebas"
  );
  const [formError, setFormError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setFormError("Nama pilihannya wajib diisi ya.");
      return;
    }
    if (trimmedTitle.length > 150) {
      setFormError("Nama pilihan maksimal 150 karakter ya.");
      return;
    }

    try {
      await onSubmit(
        {
          title: trimmedTitle,
          notes: notes.trim() ? notes.trim() : null,
          category,
          budget,
          duration,
          energy,
          weather,
        },
        initialItem?.id ?? null
      );
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : "Gagal menyimpan pilihan. Coba lagi ya."
      );
    }
  }

  return (
    <div className="animate-modal-in relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-stone-200 bg-white p-5 shadow-2xl dark:border-zinc-800 dark:bg-zinc-900 sm:p-7">
      {/* Header */}
      <div className="mb-5 flex items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-extrabold tracking-tight text-zinc-900 dark:text-zinc-100">
            {isEditing ? "Edit Pilihan" : "Tambah Pilihan Baru"}
          </h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Lengkapi tag kondisinya biar gampang diacak nanti.
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          disabled={isSubmitting}
          aria-label="Tutup form"
          className="inline-flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-2xl text-zinc-500 transition-colors hover:bg-stone-100 hover:text-zinc-800 disabled:opacity-50 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {formError && (
        <div
          role="alert"
          className="mb-4 flex items-start gap-2 rounded-2xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-700 dark:text-rose-200"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-500 dark:text-rose-400" />
          <p>{formError}</p>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {/* Category */}
        <div>
          <p className="mb-2 text-xs font-semibold tracking-wide text-zinc-600 dark:text-zinc-300">
            Kategori
          </p>
          <div className="grid grid-cols-2 gap-2">
            {CATEGORIES.map((cat) => {
              const selected = category === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  disabled={isSubmitting}
                  aria-pressed={selected}
                  onClick={() => setCategory(cat.id)}
                  className={`flex min-h-[44px] items-center gap-2 rounded-2xl border px-3 text-xs font-semibold transition-all duration-150 active:scale-95 disabled:opacity-60 motion-reduce:transition-none ${
                    selected
                      ? cat.activeTabClass
                      : "border-stone-200 bg-stone-100 text-zinc-600 hover:bg-stone-200/70 dark:border-zinc-800 dark:bg-zinc-950/70 dark:text-zinc-400 dark:hover:bg-zinc-800"
                  }`}
                >
                  <span aria-hidden="true">{cat.emoji}</span>
                  <span>{cat.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Title */}
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label
              htmlFor="item-title"
              className="text-xs font-semibold tracking-wide text-zinc-600 dark:text-zinc-300"
            >
              Nama Pilihan <span className="text-amber-500">*</span>
            </label>
            <span className="font-mono text-xs tabular-nums text-zinc-400">
              {title.trim().length}/150
            </span>
          </div>
          <input
            id="item-title"
            type="text"
            maxLength={150}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            disabled={isSubmitting}
            placeholder={CATEGORY_MAP[category].placeholderExample}
            autoFocus
            className="min-h-[46px] w-full rounded-2xl border border-stone-200 bg-stone-50 px-3.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-amber-400/70 focus:outline-none focus:ring-2 focus:ring-amber-400/20 disabled:opacity-60 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100 dark:placeholder:text-zinc-500"
          />
        </div>

        {/* Notes */}
        <div>
          <label
            htmlFor="item-notes"
            className="mb-1.5 block text-xs font-semibold tracking-wide text-zinc-600 dark:text-zinc-300"
          >
            Catatan Singkat <span className="text-zinc-400">(opsional)</span>
          </label>
          <textarea
            id="item-notes"
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            disabled={isSubmitting}
            placeholder="Misal: nama tempat makan, episode terakhir, atau detail tugas..."
            className="w-full rounded-2xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-amber-400/70 focus:outline-none focus:ring-2 focus:ring-amber-400/20 disabled:opacity-60 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100 dark:placeholder:text-zinc-500"
          />
        </div>

        {/* Condition Tag Selectors */}
        <div className="space-y-3.5 pt-1">
          <PillGroup
            label="Budget / Biaya"
            options={BUDGET_OPTIONS}
            value={budget}
            onChange={setBudget}
            disabled={isSubmitting}
          />
          <PillGroup
            label="Perkiraan Durasi"
            options={DURATION_OPTIONS}
            value={duration}
            onChange={setDuration}
            disabled={isSubmitting}
          />
          <PillGroup
            label="Tingkat Energi"
            options={ENERGY_OPTIONS}
            value={energy}
            onChange={setEnergy}
            disabled={isSubmitting}
          />
          <PillGroup
            label="Cuaca yang Cocok"
            options={WEATHER_OPTIONS}
            value={weather}
            onChange={setWeather}
            disabled={isSubmitting}
          />
        </div>

        {/* Submit Actions */}
        <div className="flex flex-col-reverse gap-2.5 pt-3 sm:flex-row">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="inline-flex min-h-[46px] items-center justify-center rounded-2xl border border-stone-200 bg-stone-100 px-5 text-sm font-semibold text-zinc-700 transition-transform duration-150 hover:bg-stone-200 active:scale-95 disabled:opacity-50 motion-reduce:transition-none dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-2xl bg-amber-400 px-5 text-sm font-bold text-zinc-950 shadow-lg shadow-amber-400/15 transition-transform duration-150 hover:bg-amber-300 active:scale-95 disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Menyimpan...</span>
              </>
            ) : (
              <span>
                {isEditing ? "Simpan Perubahan" : "Simpan Pilihan"}
              </span>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}

export function ItemFormModal({
  isOpen,
  initialItem,
  defaultCategory,
  isSubmitting,
  onSubmit,
  onClose,
}: ItemFormModalProps) {
  useEffect(() => {
    if (!isOpen) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !isSubmitting) {
        onClose();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, isSubmitting, onClose]);

  if (!isOpen) {
    return null;
  }

  const formKey = initialItem ? `edit-${initialItem.id}` : `new-${defaultCategory}`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={initialItem ? "Edit pilihan" : "Tambah pilihan baru"}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      onClick={(event) => {
        if (event.target === event.currentTarget && !isSubmitting) {
          onClose();
        }
      }}
    >
      <ItemFormModalBody
        key={formKey}
        initialItem={initialItem}
        defaultCategory={defaultCategory}
        isSubmitting={isSubmitting}
        onSubmit={onSubmit}
        onClose={onClose}
      />
    </div>
  );
}
