"use client";
import { useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight, Plus, Repeat } from "lucide-react";
import { useLiquidPill } from "./useLiquidPill";
import {
  type Block,
  dateLabel,
  datesFor,
  moveMonth,
  partOfDay,
  shiftDay,
  validDay,
  timeLabel,
  weekdays,
} from "@/lib/planner";

type Props = {
  date: string;
  today: string;
  days: Map<string, Block[]>;
  onSelect: (date: string) => void;
};
function showDay(d: string, onSelect: Props["onSelect"]) {
  onSelect(d);
  if (window.matchMedia("(max-width: 840px)").matches) {
    requestAnimationFrame(() =>
      document
        .getElementById("agenda")
        ?.scrollIntoView({
          block: "nearest",
          behavior: window.matchMedia("(prefers-reduced-motion: reduce)")
            .matches
            ? "instant"
            : "smooth",
        }),
    );
  }
}
export function Arrows({
  date,
  unit,
  onSelect,
}: {
  date: string;
  unit: "hari" | "minggu" | "bulan";
  onSelect: (date: string) => void;
}) {
  const delta = (n: number) =>
    unit === "bulan"
      ? moveMonth(date, n)
      : shiftDay(date, unit === "minggu" ? 7 * n : n);
  return (
    <div className="arrows">
      <button
        className="icon-button"
        aria-label={unit + " sebelumnya"}
        disabled={!validDay(delta(-1))}
        onClick={() => onSelect(delta(-1))}
      >
        <ChevronLeft size={19} />
      </button>
      <button
        className="icon-button"
        aria-label={unit + " berikutnya"}
        disabled={!validDay(delta(1))}
        onClick={() => onSelect(delta(1))}
      >
        <ChevronRight size={19} />
      </button>
    </div>
  );
}
function DateButtons({ date, today, days, onSelect, range }: Props & {range: "week" | "month"}) {
  return datesFor(date, range).map((d, i) => {
    const count = days.get(d)?.length ?? 0;
    const available = validDay(d);
    return (
      <button
        key={d}
        disabled={!available}
        className={range === "month" && d.slice(0, 7) !== date.slice(0, 7) ? "outside" : ""}
        aria-pressed={d === date}
        aria-current={today === d ? "date" : undefined}
        aria-label={available ? dateLabel(d) + (count ? ", " + count + " kegiatan" : "") : undefined}
        onClick={() => onSelect(d)}
      >
        {range === "week" && <small>{weekdays[i]}</small>}
        {available && <span>{Number(d.slice(-2))}{count > 0 && <i />}</span>}
      </button>
    );
  });
}

export function WeekStrip(props: Props) {
  return (
    <div className="week-strip month-grid" role="group" aria-label="Pilih hari">
      <DateButtons {...props} range="week" />
    </div>
  );
}

export function MiniMonth(props: Props) {
  const { date, onSelect } = props;
  return (
    <section className="mini-month" aria-label="Kalender bulanan">
      <div className="section-title">
        <h2>{dateLabel(date, "month")}</h2>
        <Arrows date={date} unit="bulan" onSelect={onSelect} />
      </div>
      <div className="month-grid">
        {weekdays.map((d) => (
          <span key={d} className="weekday">
            {d}
          </span>
        ))}
        <DateButtons {...props} range="month" />
      </div>
    </section>
  );
}

export function PlannerCalendar({
  date,
  today,
  days,
  onSelect,
  onAdd,
}: { onAdd: () => void } & Props) {
  const [weekly, setWeekly] = useState(false);
  const viewSwitchRef = useLiquidPill<HTMLDivElement>(weekly);
  const dates = datesFor(date, weekly ? "week" : "month");
  return (
    <section className="full-calendar">
      <div className="page-title">
        <h1>Kalender</h1>
        <button className="btn primary" onClick={onAdd}>
          <Plus size={18} />
          Tambah kegiatan
        </button>
      </div>
      <div className="calendar-tools">
        <h2>{dateLabel(date, "month")}</h2>
        <Arrows
          date={date}
          unit={weekly ? "minggu" : "bulan"}
          onSelect={onSelect}
        />
        <button className="btn light" onClick={() => onSelect(today)}>
          <CalendarDays size={17} />
          Hari ini
        </button>
        <div ref={viewSwitchRef} className="segmented liquid-track">
          <button aria-pressed={!weekly} onClick={() => setWeekly(false)}>
            Bulan
          </button>
          <button aria-pressed={weekly} onClick={() => setWeekly(true)}>
            Minggu
          </button>
        </div>
      </div>
      <div className={"month-grid calendar-grid" + (weekly ? " weekly" : "")}>
        {weekdays.map((d) => (
          <span key={d} className="weekday">
            {d}
          </span>
        ))}
        {dates.map((d) => {
          const entries = days.get(d) ?? [];
          const shown = weekly ? entries : entries.slice(0, 2);
          const available = validDay(d);
          return (
            <button
              key={d}
              disabled={!available}
              aria-label={
                available
                  ? dateLabel(d) + ", " + entries.length + " kegiatan"
                  : undefined
              }
              className={
                !weekly && d.slice(0, 7) !== date.slice(0, 7) ? "outside" : ""
              }
              aria-pressed={date === d}
              aria-current={today === d ? "date" : undefined}
              onClick={() => showDay(d, onSelect)}
            >
              {available && (
                <>
                  <span className="day-number">
                    {weekly && <b>{weekdays[dates.indexOf(d)]} </b>}
                    {Number(d.slice(-2))}
                  </span>
                  <span className="calendar-lines">
                    {shown.map((b) => (
                      <span
                        data-period={partOfDay(b.start)}
                        className={
                          "cal-event" + (b.activity.completed ? " done" : "")
                        }
                        key={b.activity.id}
                      >
                        <span>
                          {timeLabel(b.start)}{" "}
                          {b.activity.series && (
                            <Repeat
                              size={10}
                              className="cal-repeat"
                              aria-hidden="true"
                            />
                          )}
                          {b.activity.title}
                        </span>
                      </span>
                    ))}
                    {shown.length < entries.length && (
                      <span className="extra-count">
                        +{entries.length - shown.length}
                      </span>
                    )}
                    {weekly && !shown.length && (
                      <span className="muted text-xs">Kosong</span>
                    )}
                  </span>
                </>
              )}
            </button>
          );
        })}
      </div>
    </section>
  );
}
