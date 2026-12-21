"use client";
import { useState, type FormEvent } from "react";
import {
  Clock3,
  Copy,
  Trash2,
  TriangleAlert,
  CalendarClock,
  Check,
  Repeat,
} from "lucide-react";
import {
  conflicts,
  dateLabel,
  DAY,
  durationLabel,
  isSchedule,
  maxDate,
  minDate,
  minutesOf,
  newSeriesId,
  planSeriesEdit,
  REPEAT_LIMIT,
  repeatDates,
  repeatLabel,
  scheduleLabel,
  seriesFollowing,
  timeLabel,
  validDay,
  weekdayIndex,
  type Activity,
  type ActivityInput,
  type Block,
  type RepeatRule,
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
  activities: readonly Activity[];
  days: Map<string, Block[]>;
  busy: boolean;
  onClose: () => void;
  onSave: (data: ActivityInput, id?: string) => Promise<void>;
  onSaveSeries: (
    entries: { input: ActivityInput; id?: string }[],
    notice: string,
  ) => Promise<void>;
  onRemove: (activity: Activity) => Promise<void>;
  onRemoveMany: (ids: readonly string[], notice: string) => Promise<void>;
  onCopy: (data: ActivityInput) => void;
};
type RepeatChoice = "none" | RepeatRule;
type EditScope = "one" | "following";
const repeatOptions: readonly { id: RepeatChoice; label: string }[] = [
  { id: "none", label: "Sekali" },
  { id: "daily", label: "Harian" },
  { id: "weekdays", label: "Hari kerja" },
  { id: "weekly", label: "Mingguan" },
];
const weekSpans = [2, 4, 8, 12] as const;

function inputTime(minutes: number) {
  return timeLabel(minutes % DAY);
}
export function Editor({
  draft,
  activities,
  days,
  busy,
  onClose,
  onSave,
  onSaveSeries,
  onRemove,
  onRemoveMany,
  onCopy,
}: Props) {
  const { activity, slot } = draft;
  const existingSeries = activity?.series ?? null;
  const [title, setTitle] = useState(activity?.title ?? draft.title ?? "");
  const [note, setNote] = useState(activity?.note ?? draft.note ?? "");
  const [timed, setTimed] = useState(!draft.untimed);
  const [date, setDate] = useState(slot.date);
  const [start, setStart] = useState(inputTime(slot.start));
  const [end, setEnd] = useState(inputTime(slot.end));
  const [repeat, setRepeat] = useState<RepeatChoice>("none");
  const [weeks, setWeeks] = useState<number>(4);
  const [editScope, setEditScope] = useState<EditScope>("one");
  const [deleteScope, setDeleteScope] = useState<EditScope>("one");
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
  const length = valid ? schedule.end - startMin : 0;

  const following =
    activity && existingSeries ? seriesFollowing(activities, activity) : [];
  const seriesCount = following.length;
  const creatingSeries = timed && !existingSeries && repeat !== "none";
  const plannedDates =
    creatingSeries && valid ? repeatDates(date, repeat, weeks) : [];
  const isCapped =
    creatingSeries && repeat === "daily" && weeks * 7 > REPEAT_LIMIT;
  const startsOnWeekend =
    creatingSeries &&
    repeat === "weekdays" &&
    validDay(date) &&
    [0, 6].includes(weekdayIndex(date));

  let seriesEditPlan: { id: string; input: ActivityInput }[] | null = null;
  let rangeError = "";
  if (
    activity &&
    existingSeries &&
    timed &&
    valid &&
    editScope === "following" &&
    seriesCount > 1
  ) {
    try {
      seriesEditPlan = planSeriesEdit(activities, activity, {
        title,
        note,
        schedule,
        series: existingSeries,
      });
    } catch (e) {
      rangeError =
        e instanceof Error
          ? e.message
          : "Sebagian tanggal berulang melewati batas kalender.";
    }
  }

  let clashCount = 0;
  let firstClash: { date: string; item: Activity } | null = null;
  if (timed && valid) {
    if (creatingSeries && plannedDates.length > 0) {
      for (const d of plannedDates) {
        const found = conflicts(
          days,
          { date: d, start: startMin, end: schedule.end },
          activity?.id,
        );
        if (found.length) {
          clashCount++;
          if (!firstClash) firstClash = { date: d, item: found[0] };
        }
      }
    } else if (seriesEditPlan) {
      const ownIds = new Set(following.map((f) => f.id));
      for (const item of seriesEditPlan) {
        const s = item.input.schedule!;
        const found = conflicts(days, s).filter((c) => !ownIds.has(c.id));
        if (found.length) {
          clashCount++;
          if (!firstClash) firstClash = { date: s.date, item: found[0] };
        }
      }
    } else {
      const found = conflicts(days, schedule, activity?.id);
      clashCount = found.length;
      if (found.length) firstClash = { date: schedule.date, item: found[0] };
    }
  }

  const durationTrackRef = useLiquidPill<HTMLDivElement>(
    timed ? length : "untimed",
  );
  const repeatTrackRef = useLiquidPill<HTMLDivElement>(
    timed && !existingSeries ? repeat : "locked",
  );
  const spanTrackRef = useLiquidPill<HTMLDivElement>(
    creatingSeries ? `${repeat}:${weeks}` : "off",
  );
  const editScopeRef = useLiquidPill<HTMLDivElement>(
    timed && existingSeries && seriesCount > 1 && !deleting ? editScope : "off",
  );
  const deleteScopeRef = useLiquidPill<HTMLDivElement>(
    deleting && existingSeries && seriesCount > 1 ? deleteScope : "off",
  );
  const values: ActivityInput = {
    title,
    note,
    schedule: timed ? schedule : null,
  };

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
    if (rangeError) {
      setError(rangeError);
      return;
    }
    setError("");
    try {
      if (creatingSeries && plannedDates.length > 1) {
        const series = { id: newSeriesId(), rule: repeat };
        const entries = plannedDates.map((d, index) => ({
          id: index === 0 ? activity?.id : undefined,
          input: {
            title,
            note,
            schedule: { date: d, start: startMin, end: schedule.end },
            series,
          },
        }));
        await onSaveSeries(
          entries,
          activity
            ? `${entries.length} jadwal berulang disimpan.`
            : `${entries.length} jadwal berulang ditambahkan.`,
        );
        return;
      }
      if (seriesEditPlan) {
        await onSaveSeries(
          seriesEditPlan,
          `${seriesEditPlan.length} jadwal berulang diperbarui.`,
        );
        return;
      }
      if (activity && existingSeries) {
        await onSave(
          timed
            ? { title, note, schedule, series: existingSeries }
            : { title, note, schedule: null, series: null },
          activity.id,
        );
        return;
      }
      await onSave(values, activity?.id);
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Kegiatan belum tersimpan. Coba lagi.",
      );
    }
  }
  if (activity && deleting) {
    const deletingSeries = existingSeries && seriesCount > 1;
    const anchorDate = activity.schedule?.date;
    return (
      <Dialog
        title={deletingSeries ? "Hapus jadwal berulang?" : "Hapus kegiatan?"}
        busy={busy}
        onClose={() => setDeleting(false)}
      >
        {deletingSeries ? (
          <>
            <p className="muted break-words">
              {deleteScope === "following"
                ? `${seriesCount} kejadian “${activity.title}” mulai ${anchorDate ? dateLabel(anchorDate, "brief") : "hari ini"} ke depan akan dihapus.`
                : `Hanya kejadian ${anchorDate ? dateLabel(anchorDate, "brief") : "ini"} untuk “${activity.title}” yang dihapus.`}
            </p>
            <div className="scope-block">
              <span className="repeat-label">
                <Repeat size={15} aria-hidden="true" />
                Yang dihapus
              </span>
              <div
                ref={deleteScopeRef}
                className="inline-options liquid-track repeat-track"
              >
                <button
                  type="button"
                  aria-pressed={deleteScope === "one"}
                  onClick={() => setDeleteScope("one")}
                >
                  Hanya ini
                </button>
                <button
                  type="button"
                  aria-pressed={deleteScope === "following"}
                  onClick={() => setDeleteScope("following")}
                >
                  Ini &amp; berikutnya ({seriesCount})
                </button>
              </div>
            </div>
          </>
        ) : (
          <p className="muted break-words">
            Kegiatan “{activity.title}” akan dihapus dari daftar dan kalender.
          </p>
        )}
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
                if (deletingSeries && deleteScope === "following") {
                  await onRemoveMany(
                    following.map((f) => f.id),
                    `${seriesCount} jadwal berulang dihapus.`,
                  );
                } else {
                  await onRemove(activity);
                }
              } catch (e) {
                setError(
                  e instanceof Error ? e.message : "Kegiatan belum terhapus.",
                );
              }
            }}
          >
            {busy
              ? "Menghapus..."
              : deletingSeries && deleteScope === "following"
                ? `Hapus ${seriesCount}`
                : "Hapus"}
          </button>
        </div>
      </Dialog>
    );
  }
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
                  onChange={(e) => {
                    setDate(e.target.value);
                    setError("");
                  }}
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
              {existingSeries ? (
                <div className="repeat-block">
                  <div className="repeat-preview">
                    <Repeat size={16} aria-hidden="true" />
                    <span>
                      Bagian dari jadwal berulang ·{" "}
                      <strong>
                        {repeatLabel(
                          existingSeries.rule,
                          activity?.schedule?.date ?? date,
                        )}
                      </strong>
                    </span>
                  </div>
                  {seriesCount > 1 && (
                    <>
                      <span className="repeat-label">Terapkan perubahan ke</span>
                      <div
                        ref={editScopeRef}
                        className="inline-options liquid-track repeat-track"
                      >
                        <button
                          type="button"
                          aria-pressed={editScope === "one"}
                          onClick={() => {
                            setEditScope("one");
                            setError("");
                          }}
                        >
                          Hanya ini
                        </button>
                        <button
                          type="button"
                          aria-pressed={editScope === "following"}
                          onClick={() => {
                            setEditScope("following");
                            setError("");
                          }}
                        >
                          Ini &amp; berikutnya ({seriesCount})
                        </button>
                      </div>
                    </>
                  )}
                </div>
              ) : (
                <div className="repeat-block">
                  <span className="repeat-label">
                    <Repeat size={15} aria-hidden="true" />
                    Ulangi
                  </span>
                  <div
                    ref={repeatTrackRef}
                    className="inline-options liquid-track repeat-track"
                  >
                    {repeatOptions.map((option) => (
                      <button
                        key={option.id}
                        type="button"
                        aria-pressed={repeat === option.id}
                        onClick={() => {
                          setRepeat(option.id);
                          setError("");
                        }}
                      >
                        {option.label}
                      </button>
                    ))}
                  </div>
                  {repeat !== "none" && (
                    <>
                      <span className="repeat-label repeat-sublabel">
                        Selama
                      </span>
                      <div
                        ref={spanTrackRef}
                        className="inline-options liquid-track repeat-track"
                      >
                        {weekSpans.map((span) => (
                          <button
                            key={span}
                            type="button"
                            aria-pressed={weeks === span}
                            onClick={() => {
                              setWeeks(span);
                              setError("");
                            }}
                          >
                            {span} mgg
                          </button>
                        ))}
                      </div>
                      {valid && plannedDates.length > 0 && (
                        <div className="repeat-preview" role="status">
                          <Repeat size={16} aria-hidden="true" />
                          <span>
                            <strong>{plannedDates.length} kegiatan</strong> ·{" "}
                            {repeatLabel(repeat, date)} · sampai{" "}
                            {dateLabel(plannedDates.at(-1)!, "brief")}
                            {isCapped
                              ? ` (maks. ${REPEAT_LIMIT} kegiatan sekaligus)`
                              : ""}
                            {startsOnWeekend
                              ? " (termasuk hari mulai ini, lalu Sen–Jum)"
                              : ""}
                            .
                          </span>
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}
              {rangeError && (
                <p role="alert" className="form-error">
                  {rangeError}
                </p>
              )}
              {!rangeError && clashCount > 0 && firstClash && (
                <div className="warning" role="status">
                  <TriangleAlert size={18} />
                  {creatingSeries || seriesEditPlan ? (
                    <p>
                      {clashCount} jadwal berulang bertabrakan dengan waktu
                      lain. Pertama:{" "}
                      <strong>{dateLabel(firstClash.date, "brief")}</strong> —{" "}
                      {firstClash.item.title} (
                      {scheduleLabel(firstClash.item.schedule!)}). Ubah jam atau
                      tetap simpan.
                    </p>
                  ) : (
                    <p>
                      Waktunya bertabrakan dengan{" "}
                      <strong>{firstClash.item.title}</strong> (
                      {scheduleLabel(firstClash.item.schedule!)})
                      {clashCount > 1
                        ? ` dan ${clashCount - 1} kegiatan lain`
                        : ""}
                      . Ubah jam atau tetap simpan.
                    </p>
                  )}
                </div>
              )}
            </div>
          ) : (
            <p className="muted text-sm">
              {existingSeries
                ? "Jadwal ini akan dilepas dari seri berulang dan masuk ke daftar Kegiatan. Kejadian lain tetap aman."
                : "Tersimpan di Kegiatan. Kamu bisa atur waktunya nanti."}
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
                    setDeleteScope("one");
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
            <button
              type="submit"
              className="btn primary"
              disabled={Boolean(rangeError)}
            >
              {!busy && <Check size={17} />}
              {busy
                ? "Menyimpan..."
                : clashCount > 0
                  ? "Tetap simpan"
                  : creatingSeries && plannedDates.length > 1
                    ? `Simpan ${plannedDates.length}`
                    : "Simpan"}
            </button>
          </div>
        </fieldset>
      </form>
    </Dialog>
  );
}
