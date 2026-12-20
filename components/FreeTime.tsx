"use client";
import { useState } from "react";
import {
  CalendarDays,
  CalendarPlus,
  Clock3,
  Plus,
  ArrowRight,
  Timer,
  Coffee,
  Dices,
  Sparkles,
  WandSparkles,
} from "lucide-react";
import {
  type Activity,
  type AutoFillEntry,
  type Block,
  type Schedule,
  DAY,
  dateLabel,
  durationLabel,
  freeWindows,
  localDay,
  maxDate,
  minDate,
  minutesOf,
  timeLabel,
  validDay,
  shiftDay,
} from "@/lib/planner";
import { AutoFillPickDialog, AutoFillPlanDialog } from "./AutoFillDialog";
import { useLiquidPill } from "./useLiquidPill";

type Props = {
  date: string;
  now: Date;
  blocks: Block[];
  untimed: Activity[];
  lastPickedById: ReadonlyMap<string, string | null>;
  busy: boolean;
  onSelect: (d: string) => void;
  onAdd: (start?: number, length?: number, untimed?: boolean) => void;
  onSchedulePicked: (activity: Activity, schedule: Schedule) => Promise<void>;
  onApplyPlan: (entries: AutoFillEntry[]) => Promise<void>;
  onEditPicked: (activity: Activity, schedule: Schedule) => void;
};

type AutoModal =
  | { kind: "pick"; windowIndex: number }
  | { kind: "plan" }
  | null;

export function FreeTime({
  date,
  now,
  blocks,
  untimed,
  lastPickedById,
  busy,
  onSelect,
  onAdd,
  onSchedulePicked,
  onApplyPlan,
  onEditPicked,
}: Props) {
  const today = localDay(now);
  const [min, setMin] = useState(30);
  const [start, setStart] = useState("06:00");
  const [end, setEnd] = useState("22:00");
  const [remaining, setRemaining] = useState(true);
  const [draftDate, setDraftDate] = useState<string | null>(null);
  const [autoModal, setAutoModal] = useState<AutoModal>(null);
  const daySwitchRef = useLiquidPill<HTMLDivElement>(date);
  const from = minutesOf(start),
    to = end === "00:00" ? DAY : minutesOf(end);
  const current = now.getHours() * 60 + now.getMinutes();
  const valid = !!start && !!end && from < to;
  const windows = valid
    ? freeWindows(
        blocks,
        date === today && remaining ? Math.max(current, from) : from,
        to,
        min,
      )
    : [];
  const tomorrow = shiftDay(today, 1);
  return (
    <section className="free-time">
      <div className="page-title">
        <h1>Waktu luang</h1>
      </div>
      <p className="muted">
        Cari jeda kosong di sela kegiatanmu, atau biarkan Pilihin mengisinya
        otomatis.
      </p>
      <div className="availability">
        <div className="range-controls">
          <label>
            Tanggal
            <input
              type="date"
              min={minDate}
              max={maxDate}
              value={draftDate ?? date}
              onChange={(e) => {
                const value = e.target.value;
                if (validDay(value)) {
                  setDraftDate(null);
                  onSelect(value);
                } else setDraftDate(value);
              }}
              onBlur={() => setDraftDate(null)}
            />
          </label>
          <div ref={daySwitchRef} className="segmented liquid-track">
            <button
              aria-pressed={date === today}
              onClick={() => onSelect(today)}
            >
              Hari ini
            </button>
            <button
              aria-pressed={date === tomorrow}
              onClick={() => onSelect(tomorrow)}
            >
              Besok
            </button>
          </div>
          <div className="time-fields">
            <label>
              Dari jam
              <input
                type="time"
                value={start}
                onChange={(e) => setStart(e.target.value)}
              />
            </label>
            <label>
              Sampai jam
              <input
                type="time"
                value={end}
                onChange={(e) => setEnd(e.target.value)}
              />
            </label>
          </div>
          {!valid && (
            <p role="alert" className="form-error">
              Pilih rentang jam dalam satu hari.
            </p>
          )}
          <label>
            Durasi minimal
            <select
              value={min}
              onChange={(e) => setMin(Number(e.target.value))}
            >
              {[15, 30, 45, 60, 90, 120, 180, 240].map((value) => (
                <option value={value} key={value}>
                  {durationLabel(value)}
                </option>
              ))}
            </select>
          </label>
          {date === today && (
            <label className="check-label">
              <input
                type="checkbox"
                checked={remaining}
                onChange={(e) => setRemaining(e.target.checked)}
              />
              Mulai dari sekarang
            </label>
          )}
          <button
            className="text-action"
            onClick={() => {
              setStart("00:00");
              setEnd("00:00");
              setRemaining(false);
            }}
          >
            Lihat seharian
          </button>
        </div>
        <div>
          <div className="section-title">
            <h2>{dateLabel(date, "long")}</h2>
          </div>
          {windows.length ? (
            <>
              <p className="helper" role="status">
                {windows.length} waktu tersedia · Total{" "}
                {durationLabel(
                  windows.reduce((acc, w) => acc + w.end - w.start, 0),
                )}
              </p>

              {/* Kartu Liquid Glass: Isi Waktu Luang Otomatis */}
              <div className="autofill-banner">
                <div className="autofill-banner-copy">
                  <div className="autofill-banner-head">
                    <span className="autofill-badge">
                      <Sparkles size={14} />
                      {untimed.length > 0
                        ? `${untimed.length} belum dijadwalkan`
                        : "Belum ada antrean"}
                    </span>
                  </div>
                  <h3>
                    {untimed.length > 0
                      ? "Isi waktu luang otomatis"
                      : "Simpan dulu ide kegiatanmu"}
                  </h3>
                  <p>
                    {untimed.length > 0
                      ? "Biar Pilihin memilihkan kegiatan dari daftar belum dijadwalkan dan langsung pasin ke jeda kosong."
                      : "Tambahkan kegiatan tanpa jam terlebih dulu agar Pilihin bisa langsung memasukkannya ke jeda kosong."}
                  </p>
                </div>
                <div className="autofill-banner-actions">
                  {untimed.length > 0 ? (
                    <>
                      <button
                        type="button"
                        className="btn primary"
                        disabled={busy}
                        onClick={() =>
                          setAutoModal({ kind: "pick", windowIndex: 0 })
                        }
                      >
                        <Dices size={17} />
                        Pilihin buat aku
                      </button>
                      {untimed.length >= 2 && (
                        <button
                          type="button"
                          className="btn light"
                          disabled={busy}
                          onClick={() => setAutoModal({ kind: "plan" })}
                        >
                          <WandSparkles size={16} />
                          Susun otomatis
                        </button>
                      )}
                    </>
                  ) : (
                    <button
                      type="button"
                      className="btn primary"
                      disabled={busy}
                      onClick={() => onAdd(undefined, undefined, true)}
                    >
                      <CalendarPlus size={17} />
                      Simpan tanpa jadwal
                    </button>
                  )}
                </div>
              </div>

              <div className="window-list">
                {windows.map((w, idx) => (
                  <div className="time-window" key={w.start}>
                    <button
                      type="button"
                      className="time-window-main"
                      onClick={() => onAdd(w.start, min)}
                    >
                      <span className="slot-icon">
                        <Timer size={23} />
                      </span>
                      <span className="window-copy">
                        <strong>
                          {timeLabel(w.start)} – {timeLabel(w.end)}
                        </strong>
                        <span className="event-meta">
                          {durationLabel(w.end - w.start)}
                        </span>
                      </span>
                      <span className="window-manual">
                        <Plus size={16} />
                        <span>Manual</span>
                      </span>
                    </button>
                    {untimed.length > 0 && (
                      <button
                        type="button"
                        className="btn light time-window-pick"
                        disabled={busy}
                        aria-label={`Pilihin kegiatan untuk ${timeLabel(w.start)} sampai ${timeLabel(w.end)}`}
                        onClick={() =>
                          setAutoModal({ kind: "pick", windowIndex: idx })
                        }
                      >
                        <Dices size={16} />
                        <span>Pilihin</span>
                      </button>
                    )}
                  </div>
                ))}
              </div>
              <p className="helper mt-3">
                Ketuk jeda untuk isi manual ({durationLabel(min)} pertama), atau
                tekan <strong>Pilihin</strong> untuk isi otomatis dari daftar
                kegiatanmu.
              </p>
            </>
          ) : valid ? (
            <div className="empty">
              <Coffee size={34} />
              <h2>
                {date === today && remaining && current >= to
                  ? "Jam yang kamu pilih sudah lewat"
                  : "Belum ada waktu yang cukup"}
              </h2>
              <div className="flex flex-wrap justify-center gap-2">
                <button
                  className="btn light"
                  onClick={() => {
                    setStart("06:00");
                    setEnd("22:00");
                    setRemaining(true);
                    setMin(30);
                  }}
                >
                  Reset Filter
                </button>
                <button
                  className="btn primary"
                  disabled={!validDay(shiftDay(date, 1))}
                  onClick={() => onSelect(shiftDay(date, 1))}
                >
                  Cek hari berikutnya <ArrowRight size={16} />
                </button>
              </div>
            </div>
          ) : null}
          <div className="reserved">
            <h3>
              <CalendarDays size={18} />
              Sudah terjadwal
            </h3>
            {blocks.length ? (
              blocks.map((b) => (
                <div key={b.activity.id}>
                  <Clock3 size={15} />
                  {timeLabel(b.start)} – {timeLabel(b.end)}
                  <strong>{b.activity.title}</strong>
                </div>
              ))
            ) : (
              <p className="helper">Belum ada kegiatan di tanggal ini.</p>
            )}
          </div>
        </div>
      </div>

      {autoModal?.kind === "pick" && windows.length > 0 && untimed.length > 0 && (
        <AutoFillPickDialog
          date={date}
          windows={windows}
          initialWindowIndex={autoModal.windowIndex}
          defaultDuration={min}
          untimed={untimed}
          lastPickedById={lastPickedById}
          busy={busy}
          onClose={() => setAutoModal(null)}
          onConfirm={async (activity, schedule) => {
            await onSchedulePicked(activity, schedule);
            setAutoModal(null);
          }}
          onEditDetail={(activity, schedule) => {
            setAutoModal(null);
            onEditPicked(activity, schedule);
          }}
        />
      )}

      {autoModal?.kind === "plan" && windows.length > 0 && untimed.length > 0 && (
        <AutoFillPlanDialog
          date={date}
          windows={windows}
          defaultDuration={min}
          untimed={untimed}
          lastPickedById={lastPickedById}
          busy={busy}
          onClose={() => setAutoModal(null)}
          onApply={async (entries) => {
            await onApplyPlan(entries);
            setAutoModal(null);
          }}
        />
      )}
    </section>
  );
}
