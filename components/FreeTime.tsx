"use client";
import { useState } from "react";
import { useLiquidPill } from "./useLiquidPill";
import {
  CalendarDays,
  Clock3,
  Plus,
  ArrowRight,
  Timer,
  Coffee,
} from "lucide-react";
import {
  type Block,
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

type Props = {
  date: string;
  now: Date;
  blocks: Block[];
  onSelect: (d: string) => void;
  onAdd: (start: number, length: number) => void;
};
export function FreeTime({ date, now, blocks, onSelect, onAdd }: Props) {
  const today = localDay(now);
  const [min, setMin] = useState(30);
  const [start, setStart] = useState("06:00");
  const [end, setEnd] = useState("22:00");
  const [remaining, setRemaining] = useState(true);
  const [draftDate, setDraftDate] = useState<string | null>(null);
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
      <p className="muted">Cari waktu yang cukup panjang di sela kegiatanmu.</p>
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
              <div className="window-list">
                {windows.map((w) => (
                  <button
                    className="time-window"
                    key={w.start}
                    onClick={() => onAdd(w.start, min)}
                  >
                    <span className="slot-icon">
                      <Timer size={23} />
                    </span>
                    <span>
                      <strong>
                        {timeLabel(w.start)} – {timeLabel(w.end)}
                      </strong>
                      <span className="event-meta">
                        {durationLabel(w.end - w.start)}
                      </span>
                    </span>
                    <span className="ml-auto inline-flex items-center gap-2 font-bold">
                      <Plus size={17} />
                      <span className="hidden sm:inline">Jadwalkan</span>
                    </span>
                  </button>
                ))}
              </div>
              <p className="helper mt-3">
                Pilih waktu untuk mengisi {durationLabel(min)} pertama. Jamnya
                bisa kamu ubah.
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
    </section>
  );
}
