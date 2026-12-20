"use client";
import { useState, type FormEvent } from "react";
import {
  Clock3,
  Copy,
  Trash2,
  TriangleAlert,
  CalendarClock,
  Check,
} from "lucide-react";
import {
  conflicts,
  DAY,
  durationLabel,
  isSchedule,
  maxDate,
  minDate,
  minutesOf,
  scheduleLabel,
  timeLabel,
  type Activity,
  type ActivityInput,
  type Block,
  type Schedule,
} from "@/lib/planner";
import { Dialog } from "./Dialog";
import { useLiquidPill } from "./useLiquidPill";

export type Draft = {
  activity?: Activity;
  slot: Schedule;
  untimed?: boolean;
  title?: string;
  note?: string;
};

type Props = {
  draft: Draft;
  days: Map<string, Block[]>;
  busy: boolean;
  onClose: () => void;
  onSave: (data: ActivityInput, id?: string) => Promise<void>;
  onRemove: (activity: Activity) => Promise<void>;
  onCopy: (data: ActivityInput) => void;
};
function inputTime(minutes: number) {
  return timeLabel(minutes % DAY);
}
export function Editor({
  draft,
  days,
  busy,
  onClose,
  onSave,
  onRemove,
  onCopy,
}: Props) {
  const { activity, slot } = draft;
  const [title, setTitle] = useState(activity?.title ?? draft.title ?? "");
  const [note, setNote] = useState(activity?.note ?? draft.note ?? "");
  const [timed, setTimed] = useState(!draft.untimed);
  const [date, setDate] = useState(slot.date);
  const [start, setStart] = useState(inputTime(slot.start));
  const [end, setEnd] = useState(inputTime(slot.end));
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");
  const startMin = minutesOf(start),
    endMin = minutesOf(end);
  const schedule = {
    date,
    start: startMin,
    end: endMin + (endMin < startMin ? DAY : 0),
  };
  const valid = isSchedule(schedule);
  const clashes = timed && valid ? conflicts(days, schedule, activity?.id) : [];
  const length = valid ? schedule.end - startMin : 0;
  const durationTrackRef = useLiquidPill<HTMLDivElement>(
    timed ? length : "untimed",
  );
  const values = { title, note, schedule: timed ? schedule : null };

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    if (!title.trim()) {
      setError("Tulis nama kegiatan dulu, ya.");
      return;
    }
    if (timed && !valid) {
      setError("Pilih tanggal dan dua jam yang berbeda.");
      return;
    }
    setError("");
    try {
      await onSave(values, activity?.id);
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Kegiatan belum tersimpan. Coba lagi.",
      );
    }
  }
  if (activity && deleting)
    return (
      <Dialog
        title="Hapus kegiatan?"
        busy={busy}
        onClose={() => setDeleting(false)}
      >
        <p className="muted break-words">
          Kegiatan “{activity.title}” akan dihapus dari daftar dan kalender.
        </p>
        {error && (
          <p role="alert" className="form-error">
            {error}
          </p>
        )}
        <div className="form-actions">
          <button
            className="btn light"
            disabled={busy}
            onClick={() => setDeleting(false)}
            data-focus
          >
            Batal
          </button>
          <button
            className="btn danger"
            disabled={busy}
            onClick={async () => {
              setError("");
              try {
                await onRemove(activity);
              } catch (e) {
                setError(
                  e instanceof Error ? e.message : "Kegiatan belum terhapus.",
                );
              }
            }}
          >
            {busy ? "Menghapus..." : "Hapus"}
          </button>
        </div>
      </Dialog>
    );
  return (
    <Dialog
      title={activity ? "Edit kegiatan" : "Tambah kegiatan"}
      busy={busy}
      onClose={onClose}
    >
      <form className="editor" onSubmit={submit}>
        <fieldset disabled={busy}>
          <label>
            Nama kegiatan
            <input
              name="title"
              maxLength={150}
              required
              autoComplete="off"
              placeholder="Misalnya, rapat tim"
              data-focus
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                setError("");
              }}
            />
          </label>
          <button
            className="time-toggle"
            type="button"
            role="switch"
            aria-checked={timed}
            onClick={() => {
              setTimed(!timed);
              setError("");
            }}
          >
            <CalendarClock size={19} /> Jadwalkan kegiatan{" "}
            <span className="switch-track" />
          </button>
          {timed ? (
            <div className="editor-times">
              <label>
                Tanggal
                <input
                  required
                  type="date"
                  min={minDate}
                  max={maxDate}
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                />
              </label>
              <div className="time-fields">
                <label>
                  Mulai
                  <input
                    type="time"
                    required
                    value={start}
                    onChange={(e) => {
                      const time = e.target.value;
                      setStart(time);
                      if (time && length)
                        setEnd(inputTime(minutesOf(time) + length));
                      setError("");
                    }}
                  />
                </label>
                <label>
                  Selesai{valid && endMin < startMin ? " besok" : ""}
                  <input
                    type="time"
                    required
                    value={end}
                    onChange={(e) => {
                      setEnd(e.target.value);
                      setError("");
                    }}
                  />
                </label>
              </div>
              <div className="duration-row">
                <span>
                  <Clock3 size={16} />
                  {valid ? durationLabel(length) : "Cek jam"}
                </span>
                <div ref={durationTrackRef} className="inline-options liquid-track">
                  {[15, 30, 60, 90].map((n) => (
                    <button
                      key={n}
                      type="button"
                      disabled={!start}
                      aria-pressed={length === n}
                      onClick={() => {
                        setEnd(inputTime(startMin + n));
                        setError("");
                      }}
                    >
                      {n === 60 ? "1 jam" : n + " mnt"}
                    </button>
                  ))}
                </div>
              </div>
              {clashes.length > 0 && (
                <div className="warning" role="status">
                  <TriangleAlert size={18} />
                  <p>
                    Waktunya bertabrakan dengan{" "}
                    <strong>{clashes[0].title}</strong> (
                    {scheduleLabel(clashes[0].schedule!)})
                    {clashes.length > 1
                      ? ` dan ${clashes.length - 1} kegiatan lain`
                      : ""}
                    . Ubah jam atau tetap simpan.
                  </p>
                </div>
              )}
            </div>
          ) : (
            <p className="muted text-sm">
              Tersimpan di Kegiatan. Kamu bisa atur waktunya nanti.
            </p>
          )}
          <label>
            Catatan <span className="muted font-normal">(opsional)</span>
            <textarea
              rows={2}
              placeholder="Tambahkan lokasi, tautan, atau detail lain"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </label>
          {error && (
            <p role="alert" className="form-error">
              {error}
            </p>
          )}
          <div className="form-actions">
            {activity && (
              <>
                <button
                  className="icon-button destructive"
                  type="button"
                  title="Hapus kegiatan"
                  aria-label="Hapus kegiatan"
                  onClick={() => {
                    setDeleting(true);
                    setError("");
                  }}
                >
                  <Trash2 size={19} />
                </button>
                <button
                  type="button"
                  className="icon-button"
                  title="Duplikat kegiatan"
                  aria-label="Duplikat kegiatan"
                  disabled={timed && !valid}
                  onClick={() => onCopy(values)}
                >
                  <Copy size={19} />
                </button>
                <span className="grow" />
              </>
            )}
            <button type="button" className="btn light" onClick={onClose}>
              Batal
            </button>
            <button type="submit" className="btn primary">
              {!busy && <Check size={17} />}
              {busy
                ? "Menyimpan..."
                : clashes.length
                  ? "Tetap simpan"
                  : "Simpan"}
            </button>
          </div>
        </fieldset>
      </form>
    </Dialog>
  );
}
