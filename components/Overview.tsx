import {
  ArrowRight,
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

export function localZone(now: Date) {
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
  actions,
  onFind,
}: {
  date: string;
  now: Date;
  blocks: Block[];
  actions: Actions;
  onFind: () => void;
}) {
  const minute = now.getHours() * 60 + now.getMinutes();
  const part = partOfDay(minute);
  const Icon = [Sunrise, Sun, Sunset, Moon][part];
  const isToday = date === localDay(now);
  const next = isToday && blocks.find((b) => !b.activity.completed && b.end > minute);
  const active = next && next.start <= minute;
  const allDone = blocks.length > 0 && blocks.every((b) => b.activity.completed);
  return (
    <div className="overview">
      <section className="welcome" data-sky={part}>
        <svg
          className="sky-light"
          viewBox="0 0 16 16"
          aria-hidden="true"
          shapeRendering="crispEdges"
        >
          <path
            fill="currentColor"
            d={part === 3
              ? "M6 1h3v1H7v2H6v4h1v2h2v1h4v-1h2v2h-2v2h-2v1H6v-1H4v-1H3v-2H2V6h1V4h1V3h2Z"
              : "M5 1h6v1h2v2h1v2h1v4h-1v2h-1v2h-2v1H5v-1H3v-2H2v-2H1V6h1V4h1V2h2Z"}
          />
        </svg>
        <div className="welcome-copy">
          <h1>
            {allDone
              ? "Semua selesai!"
              : isToday
                ? `Selamat ${periods[part].name.toLowerCase()}!`
                : "Jadwal harian"}
          </h1>
          <time className="date-line" dateTime={date}>{dateLabel(date)}</time>
          <button className="btn add-today" onClick={() => actions.onAdd()}>
            <Plus size={19} />
            Tambah kegiatan
          </button>
        </div>
        <Mascot scene={allDone ? "complete" : "agenda"} />
      </section>
      <section className="clock-panel" aria-label="Waktu sekarang">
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
