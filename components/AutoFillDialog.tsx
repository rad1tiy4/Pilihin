"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  CalendarCheck2,
  Check,
  Clock3,
  Dices,
  Pencil,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import {
  alignSlotStart,
  buildAutoFillPlan,
  dateLabel,
  durationLabel,
  pickAutoFillActivity,
  timeLabel,
  type Activity,
  type AutoFillEntry,
  type Interval,
  type Schedule,
} from "@/lib/planner";
import { Dialog } from "./Dialog";
import { useLiquidPill } from "./useLiquidPill";

const PRESET_DURATIONS = [15, 30, 45, 60, 90, 120] as const;
const BUFFER_OPTIONS = [0, 10, 15] as const;

const SINGLE_TEASER_FRAMES = [
  "Mengecek jeda kosong...",
  "Menyesuaikan waktu...",
  "Ketemu yang pas!",
];

function buildShuffleFrames(
  candidates: readonly Activity[],
  winner: Activity,
): { text: string; delayMs: number }[] {
  if (candidates.length <= 1) {
    return [
      { text: SINGLE_TEASER_FRAMES[0], delayMs: 0 },
      { text: SINGLE_TEASER_FRAMES[1], delayMs: 120 },
      { text: SINGLE_TEASER_FRAMES[2], delayMs: 240 },
    ];
  }

  const titles = candidates.map((item) => item.title);
  const delays = [0, 62, 124, 186, 250, 316, 386, 466, 558];
  let cursor = Math.floor(Math.random() * titles.length);

  return delays.map((delayMs, index) => {
    const label = titles[cursor % titles.length];
    cursor += 1;
    if (index === delays.length - 1 && label === winner.title) {
      return { text: titles[cursor % titles.length], delayMs };
    }
    return { text: label, delayMs };
  });
}

function durationChoicesForWindow(windowLen: number): number[] {
  const choices: number[] = PRESET_DURATIONS.filter((d) => d <= windowLen);
  if (windowLen > 0 && !choices.includes(windowLen) && windowLen <= 180) {
    choices.push(windowLen);
  }
  if (!choices.length && windowLen > 0) {
    choices.push(windowLen);
  }
  return choices;
}

function PickStage({
  winner,
  candidates,
  onRevealed,
}: {
  winner: Activity;
  candidates: readonly Activity[];
  onRevealed: () => void;
}) {
  const [phase, setPhase] = useState<"shuffling" | "pop" | "revealed">(
    "shuffling",
  );
  const [slotText, setSlotText] = useState(
    candidates[0]?.title ?? winner.title,
  );
  const onRevealedRef = useRef(onRevealed);
  useEffect(() => {
    onRevealedRef.current = onRevealed;
  }, [onRevealed]);

  useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = [];
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (reduced) {
      timers.push(
        setTimeout(() => {
          setSlotText(winner.title);
          setPhase("revealed");
          onRevealedRef.current();
        }, 0),
      );
      return () => timers.forEach(clearTimeout);
    }

    const frames = buildShuffleFrames(candidates, winner);
    const totalMs = candidates.length <= 1 ? 360 : 650;

    for (const frame of frames) {
      timers.push(setTimeout(() => setSlotText(frame.text), frame.delayMs));
    }

    timers.push(
      setTimeout(() => {
        setSlotText(winner.title);
        setPhase("pop");
        onRevealedRef.current();
      }, totalMs),
    );

    timers.push(
      setTimeout(() => {
        setPhase("revealed");
      }, totalMs + 200),
    );

    return () => timers.forEach(clearTimeout);
  }, [candidates, winner]);

  const isShuffling = phase === "shuffling";

  return (
    <div className="autofill-stage" data-phase={phase}>
      <span className="autofill-kicker">
        <Sparkles size={15} className={isShuffling ? "animate-spin" : ""} />
        {isShuffling
          ? "Lagi pilihin kegiatan buat kamu..."
          : `Pilihan buat kamu · 1 dari ${candidates.length}`}
      </span>
      <strong className="autofill-title" aria-live="polite">
        {isShuffling ? slotText : winner.title}
      </strong>
      {!isShuffling && winner.note && (
        <p className="autofill-note">{winner.note}</p>
      )}
    </div>
  );
}

export function AutoFillPickDialog({
  date,
  windows,
  initialWindowIndex,
  defaultDuration,
  untimed,
  lastPickedById,
  busy,
  onClose,
  onConfirm,
  onEditDetail,
}: {
  date: string;
  windows: readonly Interval[];
  initialWindowIndex: number;
  defaultDuration: number;
  untimed: readonly Activity[];
  lastPickedById: ReadonlyMap<string, string | null>;
  busy: boolean;
  onClose: () => void;
  onConfirm: (activity: Activity, schedule: Schedule) => Promise<void>;
  onEditDetail: (activity: Activity, schedule: Schedule) => void;
}) {
  const safeInitialIdx = Math.min(
    Math.max(0, initialWindowIndex),
    Math.max(0, windows.length - 1),
  );
  const [windowIndex, setWindowIndex] = useState(safeInitialIdx);

  const [initialPick] = useState(() =>
    pickAutoFillActivity(untimed, { lastPickedById }),
  );
  const [picked, setPicked] = useState<Activity | null>(initialPick.activity);
  const [seenIds, setSeenIds] = useState<string[]>(() =>
    initialPick.activity ? [initialPick.activity.id] : [],
  );
  const [spinRunId, setSpinRunId] = useState(1);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");

  const activeWindow = windows[windowIndex] ?? windows[0];
  const windowLength = activeWindow ? activeWindow.end - activeWindow.start : 0;
  const durationOptions = useMemo(
    () => durationChoicesForWindow(windowLength),
    [windowLength],
  );

  const [selectedDuration, setSelectedDuration] = useState(() => {
    const initialLen = activeWindow ? activeWindow.end - activeWindow.start : 30;
    const initialChoices = durationChoicesForWindow(initialLen);
    if (initialChoices.includes(defaultDuration)) return defaultDuration;
    return initialChoices[0] ?? Math.min(defaultDuration, initialLen);
  });

  const effectiveDuration = durationOptions.includes(selectedDuration)
    ? selectedDuration
    : (durationOptions[durationOptions.length - 1] ?? windowLength);

  const durationTrackRef = useLiquidPill<HTMLDivElement>(effectiveDuration);

  const proposedSchedule = useMemo<Schedule | null>(() => {
    if (!activeWindow || effectiveDuration <= 0) return null;
    const start = alignSlotStart(activeWindow, effectiveDuration);
    const end = Math.min(start + effectiveDuration, activeWindow.end);
    return { date, start, end };
  }, [activeWindow, date, effectiveDuration]);

  function handleReroll() {
    if (busy || untimed.length <= 1) return;
    setError("");
    const result = pickAutoFillActivity(untimed, {
      excludeIds: seenIds,
      lastPickedById,
    });
    if (!result.activity) return;

    // Jika semua kandidat sudah sempat muncul, mulai siklus baru tanpa mengulang item sekarang
    if (result.resetCycle && picked) {
      const nextResult = pickAutoFillActivity(untimed, {
        excludeIds: [picked.id],
        lastPickedById,
      });
      const nextItem = nextResult.activity ?? result.activity;
      setPicked(nextItem);
      setSeenIds([nextItem.id]);
    } else {
      setPicked(result.activity);
      setSeenIds((prev) =>
        prev.includes(result.activity!.id)
          ? prev
          : [...prev, result.activity!.id],
      );
    }

    setReady(false);
    setSpinRunId((id) => id + 1);
  }

  async function handleConfirm() {
    if (!picked || !proposedSchedule || busy || !ready) return;
    setError("");
    try {
      await onConfirm(picked, proposedSchedule);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Belum bisa menjadwalkan kegiatan. Coba lagi ya.",
      );
    }
  }

  if (!picked || !proposedSchedule) return null;

  return (
    <Dialog title="Pilihin buat kamu" onClose={onClose} busy={busy}>
      <div className="autofill-body">
        <PickStage
          key={spinRunId}
          winner={picked}
          candidates={untimed}
          onRevealed={() => setReady(true)}
        />

        {/* Preview Jadwal */}
        <div className="autofill-slot-card">
          <div className="autofill-slot-summary">
            <Clock3 size={18} />
            <div>
              <strong>
                {timeLabel(proposedSchedule.start)} –{" "}
                {timeLabel(proposedSchedule.end)}
              </strong>
              <span>
                {dateLabel(date, "brief")} ·{" "}
                {durationLabel(proposedSchedule.end - proposedSchedule.start)}
              </span>
            </div>
          </div>

          {windows.length > 1 && (
            <label className="autofill-field">
              Pilih jeda kosong
              <select
                value={windowIndex}
                disabled={busy}
                onChange={(e) => {
                  const nextIdx = Number(e.target.value);
                  setWindowIndex(nextIdx);
                }}
              >
                {windows.map((win, idx) => (
                  <option key={win.start} value={idx}>
                    {timeLabel(win.start)} – {timeLabel(win.end)} (
                    {durationLabel(win.end - win.start)})
                  </option>
                ))}
              </select>
            </label>
          )}

          <div className="autofill-duration">
            <span className="autofill-label">Durasi</span>
            <div ref={durationTrackRef} className="inline-options liquid-track">
              {durationOptions.map((mins) => (
                <button
                  key={mins}
                  type="button"
                  disabled={busy}
                  aria-pressed={effectiveDuration === mins}
                  onClick={() => setSelectedDuration(mins)}
                >
                  {mins === windowLength &&
                  !PRESET_DURATIONS.includes(
                    mins as (typeof PRESET_DURATIONS)[number],
                  )
                    ? `Penuh (${durationLabel(mins)})`
                    : mins === 60
                      ? "1 jam"
                      : mins === 120
                        ? "2 jam"
                        : `${mins} mnt`}
                </button>
              ))}
            </div>
          </div>
        </div>

        {error && (
          <p role="alert" className="form-error">
            {error}
          </p>
        )}

        <div className="form-actions autofill-actions">
          <button
            type="button"
            className="btn light"
            disabled={busy || !ready}
            onClick={() => onEditDetail(picked, proposedSchedule)}
          >
            <Pencil size={16} />
            Ubah detail
          </button>
          <span className="grow" />
          <button
            type="button"
            className="btn light"
            disabled={busy || !ready || untimed.length <= 1}
            title={
              untimed.length <= 1
                ? "Cuma ada 1 kegiatan yang belum dijadwalkan"
                : "Acak pilihan lain"
            }
            onClick={handleReroll}
          >
            <RefreshCw size={16} />
            Acak lagi
          </button>
          <button
            type="button"
            className="btn primary"
            disabled={busy || !ready}
            data-focus
            onClick={handleConfirm}
          >
            <CalendarCheck2 size={17} />
            {busy ? "Menyimpan..." : "Jadwalkan"}
          </button>
        </div>
      </div>
    </Dialog>
  );
}

export function AutoFillPlanDialog({
  date,
  windows,
  defaultDuration,
  untimed,
  lastPickedById,
  busy,
  onClose,
  onApply,
}: {
  date: string;
  windows: readonly Interval[];
  defaultDuration: number;
  untimed: readonly Activity[];
  lastPickedById: ReadonlyMap<string, string | null>;
  busy: boolean;
  onClose: () => void;
  onApply: (entries: AutoFillEntry[]) => Promise<void>;
}) {
  const longestWindow = useMemo(
    () =>
      windows.reduce((max, win) => Math.max(max, win.end - win.start), 0),
    [windows],
  );
  const durationOptions = useMemo(() => {
    const base = [15, 30, 45, 60, 90].filter((d) => d <= longestWindow);
    return base.length ? base : longestWindow > 0 ? [longestWindow] : [30];
  }, [longestWindow]);

  const [duration, setDuration] = useState(() =>
    durationOptions.includes(defaultDuration)
      ? defaultDuration
      : durationOptions[0],
  );
  const [buffer, setBuffer] = useState<number>(10);
  const [plan, setPlan] = useState<AutoFillEntry[]>(() =>
    buildAutoFillPlan(windows, untimed, {
      date,
      preferredDuration: durationOptions.includes(defaultDuration)
        ? defaultDuration
        : durationOptions[0],
      bufferMinutes: 10,
      lastPickedById,
    }),
  );
  const [excludedIds, setExcludedIds] = useState<Set<string>>(() => new Set());
  const [error, setError] = useState("");

  const durationTrackRef = useLiquidPill<HTMLDivElement>(duration);
  const bufferTrackRef = useLiquidPill<HTMLDivElement>(buffer);

  function rebuildPlan(nextDuration: number, nextBuffer: number) {
    setError("");
    const nextPlan = buildAutoFillPlan(windows, untimed, {
      date,
      preferredDuration: nextDuration,
      bufferMinutes: nextBuffer,
      lastPickedById,
    });
    setPlan(nextPlan);
    setExcludedIds(new Set());
  }

  function toggleRow(activityId: string) {
    setExcludedIds((prev) => {
      const next = new Set(prev);
      if (next.has(activityId)) next.delete(activityId);
      else next.add(activityId);
      return next;
    });
  }

  const selectedEntries = plan.filter(
    (entry) => !excludedIds.has(entry.activity.id),
  );

  async function handleApply() {
    if (!selectedEntries.length || busy) return;
    setError("");
    try {
      await onApply(selectedEntries);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Jadwal otomatis belum tersimpan. Coba lagi ya.",
      );
    }
  }

  return (
    <Dialog title="Susun jadwal otomatis" onClose={onClose} busy={busy}>
      <div className="autofill-body">
        <p className="helper">
          Pilihin menyusun kegiatan belum dijadwalkan ke jeda kosong di{" "}
          <strong>{dateLabel(date, "brief")}</strong> tanpa bertabrakan. Kamu
          bisa atur atau lepas centang sebelum disimpan.
        </p>

        <div className="autofill-controls">
          <div className="autofill-duration">
            <span className="autofill-label">Durasi per kegiatan</span>
            <div ref={durationTrackRef} className="inline-options liquid-track">
              {durationOptions.map((mins) => (
                <button
                  key={mins}
                  type="button"
                  disabled={busy}
                  aria-pressed={duration === mins}
                  onClick={() => {
                    setDuration(mins);
                    rebuildPlan(mins, buffer);
                  }}
                >
                  {mins === 60 ? "1 jam" : `${mins} mnt`}
                </button>
              ))}
            </div>
          </div>

          <div className="autofill-duration">
            <span className="autofill-label">Jeda istirahat</span>
            <div ref={bufferTrackRef} className="inline-options liquid-track">
              {BUFFER_OPTIONS.map((mins) => (
                <button
                  key={mins}
                  type="button"
                  disabled={busy}
                  aria-pressed={buffer === mins}
                  onClick={() => {
                    setBuffer(mins);
                    rebuildPlan(duration, mins);
                  }}
                >
                  {mins === 0 ? "Tanpa jeda" : `${mins} mnt`}
                </button>
              ))}
            </div>
          </div>
        </div>

        {plan.length > 0 ? (
          <ul className="autofill-plan-list">
            {plan.map((entry) => {
              const checked = !excludedIds.has(entry.activity.id);
              return (
                <li
                  key={entry.activity.id}
                  className={checked ? "" : "is-muted"}
                >
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={checked}
                    disabled={busy}
                    className="autofill-plan-item"
                    onClick={() => toggleRow(entry.activity.id)}
                  >
                    <span className="plan-check">
                      {checked && <Check size={14} strokeWidth={3} />}
                    </span>
                    <span className="plan-info">
                      <strong>{entry.activity.title}</strong>
                      {entry.activity.note && (
                        <span className="plan-note">{entry.activity.note}</span>
                      )}
                    </span>
                    <span className="plan-time">
                      {timeLabel(entry.schedule.start)}–
                      {timeLabel(entry.schedule.end)}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="warning" role="status">
            Durasi {durationLabel(duration)} belum muat di jeda kosong yang ada.
            Coba pilih durasi lebih singkat.
          </p>
        )}

        {error && (
          <p role="alert" className="form-error">
            {error}
          </p>
        )}

        <div className="form-actions autofill-actions">
          <button
            type="button"
            className="btn light"
            disabled={busy || untimed.length <= 1}
            onClick={() => rebuildPlan(duration, buffer)}
          >
            <Dices size={16} />
            Acak susunan
          </button>
          <span className="grow" />
          <button
            type="button"
            className="btn light"
            disabled={busy}
            onClick={onClose}
          >
            Batal
          </button>
          <button
            type="button"
            className="btn primary"
            disabled={busy || selectedEntries.length === 0}
            data-focus
            onClick={handleApply}
          >
            <CalendarCheck2 size={17} />
            {busy
              ? "Menyimpan..."
              : `Terapkan ${selectedEntries.length} jadwal`}
          </button>
        </div>
      </div>
    </Dialog>
  );
}
