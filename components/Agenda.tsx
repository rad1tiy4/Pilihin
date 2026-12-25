"use client";
import {
  Check,
  ChevronRight,
  Clock3,
  Plus,
  Sun,
  Moon,
  Sunrise,
  Sunset,
  CalendarPlus,
  CircleCheck,
  CalendarOff,
  ArrowRight,
  Repeat,
} from "lucide-react";
import {
  DAY,
  type Activity,
  type Block,
  dateLabel,
  durationLabel,
  localDay,
  occupiedMinutes,
  partOfDay,
  periods,
  repeatLabel,
  repeatShortLabel,
  scheduleLabel,
  timeLabel,
} from "@/lib/planner";
import { Arrows, WeekStrip } from "./Calendar";
import { useLiquidPill } from "./useLiquidPill";
import { useState } from "react";

export type Actions = {
  onToggle: (activity: Activity) => void;
  onEdit: (activity: Activity, scheduleNow?: boolean) => void;
  onAdd: (start?: number, minutes?: number, untimed?: boolean) => void;
  busy: boolean;
};

const icons = [Sunrise, Sun, Sunset, Moon];
function ActivityRow({
  activity: a,
  block,
  active,
  actions,
}: {
  activity: Activity;
  block?: Block;
  active?: boolean;
  actions: Actions;
}) {
  const s = a.schedule;
  const time = block?.start ?? s?.start;
  const Icon = time == null ? CalendarOff : icons[partOfDay(time)];
  const overnight = block && s && s.end > DAY;
  const prefix = overnight
    ? block.start === 0
      ? "Dari kemarin"
      : "Sampai besok"
    : null;
  return (
    <li
      className={
        "activity-row" +
        (a.completed ? " done" : "") +
        (active ? " active" : "")
      }
      data-period={time != null ? partOfDay(time) : undefined}
    >
      <button
        className="check-button"
        role="checkbox"
        aria-checked={a.completed}
        disabled={actions.busy}
        aria-label={`Tandai ${a.title} ${a.completed ? "belum selesai" : "selesai"}`}
        onClick={() => actions.onToggle(a)}
      >
        <span>{a.completed && <Check size={14} strokeWidth={3} />}</span>
      </button>
      <button className="event-details" onClick={() => actions.onEdit(a)}>
        <span className="sr-only">Edit </span>
        <span className="period-icon">
          <Icon size={22} />
        </span>
        <span className="event-title">
          <strong>{a.title}</strong>
          <span className="event-meta">
            <span>
              {block ? (
                <>
                  {timeLabel(block.start)} – {timeLabel(block.end)}
                  {prefix && <span> · {prefix}</span>}
                </>
              ) : s ? (
                <>
                  {dateLabel(s.date, "short")} · {scheduleLabel(s)}
                </>
              ) : (
                "Belum dijadwalkan"
              )}
            </span>
            {a.series && (
              <span
                className="repeat-tag"
                title={repeatLabel(a.series.rule, s?.date ?? "")}
              >
                <Repeat size={11} aria-hidden="true" />
                {repeatShortLabel(a.series.rule)}
              </span>
            )}
          </span>
          {a.note && <span className="event-note">{a.note}</span>}
        </span>
        {active ? (
          <span className="live-label">Berlangsung</span>
        ) : (
          s && (
            <span className="length-label">
              <Clock3 size={15} />
              {durationLabel(block ? block.end - block.start : s.end - s.start)}
            </span>
          )
        )}
        {s && <ChevronRight size={17} />}
      </button>
      {!s && (
        <button
          className="btn light schedule-now"
          onClick={() => actions.onEdit(a, true)}
          aria-label={"Jadwalkan " + a.title}
        >
          <CalendarPlus size={17} />
          <span>Jadwalkan</span>
        </button>
      )}
    </li>
  );
}

type AgendaProps = {
  date: string;
  now: Date;
  blocks: Block[];
  days: Map<string, Block[]>;
  actions: Actions;
  onSelect: (date: string) => void;
  compact?: boolean;
};
export function Agenda({
  date,
  now,
  blocks,
  days,
  actions,
  onSelect,
  compact = false,
}: AgendaProps) {
  const today = localDay(now);
  const current = now.getHours() * 60 + now.getMinutes();
  const completed = blocks.filter((b) => b.activity.completed).length;
  const isToday = today === date;
  return (
    <section className="daily-agenda" id="agenda" aria-label="Agenda harian">
      <div className="section-title">
        <h2>{isToday ? "Agenda hari ini" : dateLabel(date, "brief")}</h2>
        <div className="flex items-center gap-1">
          {!isToday && (
            <button className="text-action" onClick={() => onSelect(today)}>
              Hari ini
            </button>
          )}
          {!compact && <Arrows date={date} unit="hari" onSelect={onSelect} />}
          {compact && (
            <button className="btn light" onClick={() => actions.onAdd()}>
              <Plus size={17} />
              Tambah
            </button>
          )}
        </div>
      </div>
      {!compact && <WeekStrip date={date} days={days} today={today} onSelect={onSelect} />}
      {blocks.length ? (
        <>
          <div className="day-summary">
            <span>
              <CircleCheck size={16} />
              {completed} dari {blocks.length} selesai
            </span>
            <span>
              <Clock3 size={16} />
              {durationLabel(occupiedMinutes(blocks))} terjadwal
            </span>
          </div>
          <ul className="row-list">
            {blocks.map((block) => (
              <ActivityRow
                block={block}
                activity={block.activity}
                active={
                  isToday &&
                  !block.activity.completed &&
                  current >= block.start &&
                  current < block.end
                }
                key={block.activity.id}
                actions={actions}
              />
            ))}
          </ul>
          {!compact && (
            <button
              className="text-action mt-3"
              onClick={() => actions.onAdd()}
            >
              <Plus size={17} />
              Tambah kegiatan
            </button>
          )}
        </>
      ) : (
        <>
          <p className="helper">Pilih waktu untuk menambah kegiatan.</p>
          <div className="quick-list">
            {periods.map((period, i) => {
              const Icon = icons[i];
              let start = period.defaultStart;
              if (isToday && current >= period.start && current < period.end) {
                const rounded = Math.ceil(current / 15) * 15;
                start = rounded < period.end ? rounded : current;
              }
              return (
                <button
                  key={period.name}
                  aria-label={"Tambah kegiatan " + period.name.toLowerCase()}
                  data-period={i}
                  onClick={() => actions.onAdd(start)}
                >
                  <span className="period-icon">
                    <Icon size={23} />
                  </span>
                  <strong>{period.name}</strong>
                  <span className="period-time">
                  {timeLabel(period.start)}–{timeLabel(period.end)}
                  </span>
                  <span className="quick-plus">
                    <Plus size={19} />
                  </span>
                </button>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}

const filters = ["Semua", "Terjadwal", "Tanpa jadwal", "Selesai"];
export function Collection({
  activities,
  actions,
  search,
  setSearch,
  filter,
  setFilter,
}: {
  activities: Activity[];
  actions: Actions;
  search: string;
  setSearch: (value: string) => void;
  filter: number;
  setFilter: (n: number) => void;
}) {
  const [limit, setLimit] = useState(40);
  const filterTrackRef = useLiquidPill<HTMLDivElement>(filter);
  const query = search.trim().toLocaleLowerCase("id");
  const entries = activities
    .filter(
      (a) =>
        [
          true,
          !!a.schedule && !a.completed,
          !a.schedule && !a.completed,
          a.completed,
        ][filter] &&
        (a.title + " " + a.note).toLocaleLowerCase("id").includes(query),
    )
    .sort((a, b) => {
      if (a.completed !== b.completed) return a.completed ? 1 : -1;
      if (!a.schedule || !b.schedule)
        return Number(!!a.schedule) - Number(!!b.schedule);
      return (
        a.schedule.date.localeCompare(b.schedule.date) ||
        a.schedule.start - b.schedule.start
      );
    });
  return (
    <section className="collection">
      <div className="page-title">
        <h1>Kegiatan</h1>
        <button
          className="btn primary"
          onClick={() => actions.onAdd(undefined, undefined, filter === 2)}
        >
          <Plus size={18} />
          Tambah kegiatan
        </button>
      </div>
      <div className="collection-controls">
        <input
          type="search"
          id="activity-search"
          aria-label="Cari kegiatan"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setLimit(40);
          }}
          placeholder="Cari nama atau catatan"
        />
        <div ref={filterTrackRef} className="filter-buttons liquid-track">
          {filters.map((f, n) => (
            <button
              key={f}
              aria-pressed={filter === n}
              onClick={() => {
                setFilter(n);
                setLimit(40);
              }}
            >
              {f}
            </button>
          ))}
        </div>
      </div>
      {entries.length ? (
        <>
          <p className="helper">{entries.length} kegiatan</p>
          <ul className="row-list">
            {entries.slice(0, limit).map((a) => (
              <ActivityRow activity={a} key={a.id} actions={actions} />
            ))}
          </ul>
          {entries.length > limit && (
            <button
              className="text-action mt-4"
              onClick={() => setLimit(limit + 40)}
            >
              Tampilkan lagi <ArrowRight size={17} />
            </button>
          )}
        </>
      ) : (
        <div className="empty">
          <CalendarPlus size={34} />
          {filter || query ? (
            <>
              <h2>Nggak ada kegiatan yang cocok</h2>
              <button
                className="btn light"
                onClick={() => {
                  setSearch("");
                  setFilter(0);
                }}
              >
                Reset Filter
              </button>
            </>
          ) : (
            <>
              <h2>Mulai dari satu kegiatan</h2>
              <p className="muted">
                Belum tahu jamnya? Simpan dulu, lalu jadwalkan nanti.
              </p>
              <button
                  className="btn light"
                onClick={() => actions.onAdd(undefined, undefined, true)}
              >
                Simpan tanpa jadwal
              </button>
            </>
          )}
        </div>
      )}
    </section>
  );
}
