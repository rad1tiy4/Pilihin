"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2, RefreshCw, Rocket, Sparkles, X } from "lucide-react";
import {
  BUDGET_LABELS,
  CATEGORY_MAP,
  DURATION_LABELS,
  ENERGY_LABELS,
  WEATHER_LABELS,
} from "@/lib/constants";
import type { Item } from "@/types/database";
import { isRecentlyPicked } from "@/utils/randomizer";

interface RandomizerModalProps {
  isOpen: boolean;
  resultItem: Item | null;
  candidates: readonly Item[];
  spinRunId: number;
  isConfirming: boolean;
  onConfirmPick: (item: Item) => Promise<void> | void;
  onReroll: () => void;
  onClose: () => void;
}

const SINGLE_ITEM_TEASER_LABELS = [
  "Ngintip daftar kamu...",
  "Menimbang kondisi...",
  "Nyari yang paling pas...",
  "Ketemu nih!",
];

function buildShuffleFrames(
  candidates: readonly Item[],
  winner: Item
): { text: string; delayMs: number }[] {
  const isSingle = candidates.length <= 1;

  if (isSingle) {
    // 400ms total untuk kandidat tunggal agar tetap terasa konsisten
    return [
      { text: SINGLE_ITEM_TEASER_LABELS[0], delayMs: 0 },
      { text: SINGLE_ITEM_TEASER_LABELS[1], delayMs: 85 },
      { text: SINGLE_ITEM_TEASER_LABELS[2], delayMs: 175 },
      { text: SINGLE_ITEM_TEASER_LABELS[3], delayMs: 280 },
    ];
  }

  // ~700ms total: ~65ms per tick di 500ms awal, melambat di 200ms terakhir
  const titles = candidates.map((c) => c.title);
  const tickDelays = [0, 65, 130, 195, 260, 325, 390, 460, 540, 625];
  let cursor = Math.floor(Math.random() * titles.length);

  return tickDelays.map((delayMs, idx) => {
    const candidateTitle = titles[cursor % titles.length];
    cursor += 1;
    // Hindari menampilkan pemenang tepat sebelum frame akhir kalau kandidat >= 2
    if (idx === tickDelays.length - 1 && candidateTitle === winner.title) {
      return { text: titles[cursor % titles.length], delayMs };
    }
    return { text: candidateTitle, delayMs };
  });
}

function RandomizerModalBody({
  resultItem,
  candidates,
  isConfirming,
  onConfirmPick,
  onReroll,
  onClose,
}: Omit<RandomizerModalProps, "isOpen" | "spinRunId">) {
  const [phase, setPhase] = useState<"shuffling" | "pop" | "revealed">(
    "shuffling"
  );
  const [slotText, setSlotText] = useState<string>(
    candidates[0]?.title ?? resultItem?.title ?? ""
  );
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => {
    if (!resultItem) return;

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReducedMotion) {
      const immediateTimer = setTimeout(() => {
        setSlotText(resultItem.title);
        setPhase("revealed");
      }, 0);
      timersRef.current.push(immediateTimer);
      return () => {
        clearTimeout(immediateTimer);
      };
    }

    const frames = buildShuffleFrames(candidates, resultItem);
    const totalDuration = candidates.length <= 1 ? 400 : 710;

    frames.forEach((frame) => {
      const id = setTimeout(() => {
        setSlotText(frame.text);
      }, frame.delayMs);
      timersRef.current.push(id);
    });

    const popTimer = setTimeout(() => {
      setSlotText(resultItem.title);
      setPhase("pop");
    }, totalDuration);

    const settleTimer = setTimeout(() => {
      setPhase("revealed");
    }, totalDuration + 180);

    timersRef.current.push(popTimer, settleTimer);

    return () => {
      timersRef.current.forEach((timerId) => clearTimeout(timerId));
      timersRef.current = [];
    };
  }, [candidates, resultItem]);

  if (!resultItem) return null;

  const categoryMeta = CATEGORY_MAP[resultItem.category];
  const isShuffling = phase === "shuffling";
  const isRecent = isRecentlyPicked(resultItem);
  const canReroll = candidates.length > 1 && !isShuffling && !isConfirming;

  return (
    <div
      className={`animate-modal-in relative w-full max-w-md rounded-3xl border bg-white p-6 shadow-2xl transition-colors duration-300 dark:bg-zinc-900 sm:p-7 ${
        isShuffling
          ? "border-stone-200 dark:border-zinc-800"
          : "border-amber-400/60 shadow-amber-400/10"
      }`}
    >
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold tracking-wide ${categoryMeta.pillClass}`}
          >
            <span aria-hidden="true">{categoryMeta.emoji}</span>
            <span>{categoryMeta.label}</span>
          </span>
          <span className="font-mono text-xs font-medium tabular-nums text-zinc-500 dark:text-zinc-400">
            1 dari {candidates.length}
          </span>
        </div>

        <button
          type="button"
          onClick={onClose}
          disabled={isConfirming}
          aria-label="Tutup modal hasil acakan"
          className="inline-flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-2xl text-zinc-500 transition-colors hover:bg-stone-100 hover:text-zinc-800 disabled:opacity-50 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Main Slot / Result Box */}
      <div
        className={`mt-5 flex min-h-[168px] flex-col items-center justify-center rounded-2xl border px-4 py-6 text-center transition-transform duration-200 motion-reduce:transition-none ${
          phase === "pop"
            ? "scale-105 border-amber-400/50 bg-amber-400/10"
            : "scale-100 border-stone-200 bg-stone-50 dark:border-zinc-800 dark:bg-zinc-950/70"
        }`}
      >
        <div className="mb-2 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-300">
          <Sparkles
            className={`h-3.5 w-3.5 ${isShuffling ? "animate-spin" : ""}`}
          />
          <span>
            {isShuffling ? "Lagi ngacak pilihan..." : "Pilihan Terbaikmu"}
          </span>
        </div>

        <h3
          aria-live="polite"
          className={`break-words text-2xl font-extrabold leading-snug tracking-tight md:text-3xl ${
            isShuffling
              ? "text-zinc-500 dark:text-zinc-300"
              : "text-zinc-900 dark:text-zinc-100"
          }`}
        >
          {isShuffling ? slotText : resultItem.title}
        </h3>

        {!isShuffling && isRecent && (
          <span className="mt-2.5 inline-flex items-center rounded-full border border-amber-500/30 bg-amber-400/10 px-2.5 py-0.5 text-xs font-medium text-amber-700 dark:text-amber-300">
            Baru dipilih &lt; 24 jam lalu
          </span>
        )}

        {!isShuffling && resultItem.notes && (
          <p className="mt-3 max-w-sm break-words text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
            {resultItem.notes}
          </p>
        )}

        {!isShuffling && (
          <div className="mt-4 flex flex-wrap items-center justify-center gap-1.5">
            <span className="rounded-full border border-stone-200 bg-white px-2.5 py-1 text-xs font-medium text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300">
              {BUDGET_LABELS[resultItem.budget]}
            </span>
            <span className="rounded-full border border-stone-200 bg-white px-2.5 py-1 font-mono text-xs font-medium tabular-nums text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300">
              {DURATION_LABELS[resultItem.duration]}
            </span>
            <span className="rounded-full border border-stone-200 bg-white px-2.5 py-1 text-xs font-medium text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300">
              {ENERGY_LABELS[resultItem.energy]}
            </span>
            <span className="rounded-full border border-stone-200 bg-white px-2.5 py-1 text-xs font-medium text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300">
              {WEATHER_LABELS[resultItem.weather]}
            </span>
          </div>
        )}
      </div>

      {/* Action Buttons */}
      <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row">
        <button
          type="button"
          onClick={onReroll}
          disabled={!canReroll}
          title={
            candidates.length <= 1
              ? "Cuma ada 1 kandidat yang cocok dengan filter ini"
              : "Acak pilihan lain"
          }
          className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl border border-stone-200 bg-stone-100 px-5 text-sm font-semibold text-zinc-800 transition-transform duration-150 hover:bg-stone-200 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
        >
          <RefreshCw className="h-4 w-4" />
          <span>Acak Ulang</span>
        </button>

        <button
          type="button"
          onClick={() => onConfirmPick(resultItem)}
          disabled={isShuffling || isConfirming}
          className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-2xl bg-amber-400 px-5 text-sm font-bold text-zinc-950 shadow-lg shadow-amber-400/20 transition-transform duration-150 hover:bg-amber-300 active:scale-95 disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none"
        >
          {isConfirming ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Menyimpan...</span>
            </>
          ) : (
            <>
              <Rocket className="h-4 w-4 stroke-[2.25]" />
              <span>Gas Ini!</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}

export function RandomizerModal({
  isOpen,
  resultItem,
  candidates,
  spinRunId,
  isConfirming,
  onConfirmPick,
  onReroll,
  onClose,
}: RandomizerModalProps) {
  useEffect(() => {
    if (!isOpen) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !isConfirming) {
        onClose();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, isConfirming, onClose]);

  if (!isOpen || !resultItem) {
    return null;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Hasil acakan Pilihin"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      onClick={(event) => {
        if (event.target === event.currentTarget && !isConfirming) {
          onClose();
        }
      }}
    >
      <RandomizerModalBody
        key={spinRunId}
        resultItem={resultItem}
        candidates={candidates}
        isConfirming={isConfirming}
        onConfirmPick={onConfirmPick}
        onReroll={onReroll}
        onClose={onClose}
      />
    </div>
  );
}
