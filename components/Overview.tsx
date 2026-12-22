import {
  ArrowRight,
  CalendarDays,
  Clock3,
  Plus,
  Timer,
  Sunrise,
  Sunset,
  Sun,
  Moon,
} from "lucide-react";
import {
  type Block,
  dateLabel,
  localDay,
  partOfDay,
  timeLabel,
  periods,
} from "@/lib/planner";
import type { Actions } from "./Agenda";
import { Mascot } from "./Mascot";

function localZone(now: Date) {
  const name = Intl.DateTimeFormat().resolvedOptions().timeZone;
  if (name === "Asia/Jakarta" || name === "Asia/Pontianak") return "WIB";
  if (name === "Asia/Makassar") return "WITA";
  if (name === "Asia/Jayapura") return "WIT";
  const offset = -now.getTimezoneOffset();
  return (
    "UTC" +
    (offset >= 0 ? "+" : "-") +
    Math.floor(Math.abs(offset) / 60) +
    (offset % 60 ? ":" + String(Math.abs(offset) % 60).padStart(2, "0") : "")
  );
}
function ClockFace({ minute }: { minute: number }) {
  return (
    <svg className="clock-face" viewBox="0 0 120 120" aria-hidden="true">
      <circle cx="60" cy="62" r="55" fill="#de8551" opacity=".35" />
      <circle
        cx="60"
        cy="59"
        r="54"
        fill="#fff5e9"
        stroke="#ed915c"
        strokeWidth="6"
      />
      <g transform="translate(60 59)" strokeLinecap="round">
        {Array.from({ length: 12 }, (_, i) => (
          <path
            key={i}
            d={i % 3 ? "M0 -44v3" : "M0 -44v6"}
            stroke={i % 3 ? "#e5b797" : "#bc7757"}
            strokeWidth={i % 3 ? 2 : 3}
            transform={`rotate(${i * 30})`}
          />
        ))}
        <path
          d="M0 0V-23"
          stroke="#294f5a"
          strokeWidth="5"
          transform={`rotate(${minute * 0.5})`}
        />
        <path
          d="M0 0V-34"
          stroke="#294f5a"
          strokeWidth="3.5"
          transform={`rotate(${minute * 6})`}
        />
        <circle r="4.5" fill="#e5814a" />
      </g>
    </svg>
  );
}
export function Overview({
  date,
  now,
  blocks,
  todayBlocks,
  actions,
  onFind,
}: {
  date: string;
  now: Date;
  blocks: Block[];
  todayBlocks: Block[];
  actions: Actions;
  onFind: () => void;
}) {
  const minute = now.getHours() * 60 + now.getMinutes();
  const part = partOfDay(minute);
  const Icon = [Sunrise, Sun, Sunset, Moon][part];
  const next = todayBlocks.find((b) => !b.activity.completed && b.end > minute);
  const active = next && next.start <= minute;
  const isToday = date === localDay(now);
  const count = blocks.length;
  const allDone = count > 0 && blocks.every((b) => b.activity.completed);
  const summary = !count
    ? isToday
      ? "Apa rencanamu hari ini?"
      : "Belum ada kegiatan."
    : allDone
      ? "Semua kegiatan selesai!"
      : `${count} kegiatan terjadwal.`;
  return (
    <div className="overview">
      <section className="welcome">
        <div className="welcome-copy">
          <div className="date-line">
            <CalendarDays size={17} />
            {dateLabel(date)}
          </div>
          <h1>
            {isToday
              ? `Selamat ${periods[part].name.toLowerCase()}!`
              : "Jadwal harian"}
          </h1>
          <p>{summary}</p>
          <button className="btn add-today" onClick={() => actions.onAdd()}>
            <Plus size={19} />
            Tambah kegiatan
          </button>
        </div>
        <Mascot scene={allDone ? "complete" : "agenda"} />
      </section>
      <section className="clock-panel">
        <div className="clock-top">
          <div>
            <h2>
              <Icon size={18} />
              Waktu sekarang
            </h2>
            <div className="clock-time">
              <time>{timeLabel(minute)}</time>
              <span>{localZone(now)}</span>
            </div>
          </div>
          <ClockFace minute={minute} />
        </div>
        {next ? (
          <button
            className="clock-link"
            onClick={() => actions.onEdit(next.activity)}
          >
            <Clock3 size={19} />
            <span>
              <small>
                {active
                  ? "Berlangsung sampai " + timeLabel(next.end)
                  : "Berikutnya · " + timeLabel(next.start)}
              </small>
              <strong>{next.activity.title}</strong>
            </span>
            <ArrowRight size={18} />
          </button>
        ) : (
          <button className="clock-link" onClick={onFind}>
            <Timer size={20} />
            <strong>Cari waktu luang</strong>
            <ArrowRight size={18} />
          </button>
        )}
      </section>
    </div>
  );
}
