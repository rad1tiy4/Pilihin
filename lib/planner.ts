import type { Item, NewItemInput } from "@/types/database";

// Jam dinding lokal, bukan timestamp. 1440 berarti tepat tengah malam berikutnya.
export type Interval = { start: number; end: number };
export type Schedule = Interval & { date: string };
export type RepeatRule = "daily" | "weekdays" | "weekly";
export type Series = { id: string; rule: RepeatRule };
export type ActivityInput = {
  title: string;
  note: string;
  schedule: Schedule | null;
  series?: Series | null;
};
export type Activity = ActivityInput & { id: string; completed: boolean };
export type Block = Interval & { activity: Activity };
export const DAY = 1440;
export const minDate = "1900-01-01";
export const maxDate = "9999-12-31";
export const weekdays = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];

const two = (n: number) => String(n).padStart(2, "0");
export const localDay = (date: Date) =>
  [date.getFullYear(), two(date.getMonth() + 1), two(date.getDate())].join("-");
export function validDay(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value < minDate || value > maxDate)
    return false;
  const day = new Date(value + "T12:00Z");
  return !isNaN(day.valueOf()) && day.toISOString().slice(0, 10) === value;
}
export function shiftDay(date: string, days: number) {
  const d = new Date(date + "T12:00Z");
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().split("T")[0];
}
export function moveMonth(date: string, months: number) {
  const d = new Date(date + "T12:00Z");
  const day = d.getUTCDate();
  d.setUTCMonth(d.getUTCMonth() + months, 1);
  const last = new Date(
    Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0),
  ).getUTCDate();
  d.setUTCDate(Math.min(last, day));
  return d.toISOString().split("T")[0];
}
export function datesFor(date: string, view: "week" | "month") {
  const first = view === "week" ? date : date.slice(0, 8) + "01";
  const offset = (new Date(first + "T12:00Z").getUTCDay() + 6) % 7;
  const last = new Date(
    Date.UTC(Number(first.slice(0, 4)), Number(first.slice(5, 7)), 0),
  ).getUTCDate();
  const days = view === "week" ? 7 : Math.ceil((offset + last) / 7) * 7;
  return Array.from({ length: days }, (_, i) => shiftDay(first, i - offset));
}

const formats = {
  long: new Intl.DateTimeFormat("id-ID", {
    dateStyle: "full",
    timeZone: "UTC",
  }),
  month: new Intl.DateTimeFormat("id-ID", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }),
  short: new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }),
  brief: new Intl.DateTimeFormat("id-ID", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }),
};
export function dateLabel(day: string, format: keyof typeof formats = "long") {
  return formats[format].format(new Date(day + "T12:00Z"));
}
export function timeLabel(minutes: number) {
  if (minutes === DAY) return "24:00";
  return two(Math.floor((minutes % DAY) / 60)) + ":" + two(minutes % 60);
}
export function minutesOf(value: string) {
  const [h, m] = value.split(":").map(Number);
  return h * 60 + m;
}
export function durationLabel(minutes: number) {
  if (minutes < 60) return minutes + " menit";
  return (
    Math.floor(minutes / 60) +
    " jam" +
    (minutes % 60 ? " " + (minutes % 60) + " menit" : "")
  );
}
export function scheduleLabel(slot: Schedule) {
  return (
    timeLabel(slot.start) +
    "–" +
    timeLabel(slot.end) +
    (slot.end > DAY ? " (+1 hari)" : "")
  );
}

export function isSchedule(slot: Schedule) {
  return (
    validDay(slot.date) &&
    Number.isInteger(slot.start) &&
    Number.isInteger(slot.end) &&
    slot.start >= 0 &&
    slot.start < DAY &&
    slot.end > slot.start &&
    slot.end <= slot.start + DAY &&
    (slot.date !== maxDate || slot.end <= DAY)
  );
}

// One versioned, readable header keeps the complete activity in its existing RLS-protected row.
// A legacy note without a valid header is preserved verbatim and stays unscheduled.
// Optional ` r:<rule>:<id>` links occurrences of one recurring series.
const stamp =
  /^\[pilihin:agenda:1 (\d{4}-\d{2}-\d{2}) (\d{1,4}) (\d{1,4})(?: r:(daily|weekdays|weekly):([a-z0-9]{4,16}))?\](?:\n|$)/;
const seriesIdPattern = /^[a-z0-9]{4,16}$/;
export function toActivity(row: Item): Activity {
  const base = { id: row.id, title: row.title, completed: row.is_completed };
  const note = row.notes ?? "";
  const match = stamp.exec(note);
  if (match) {
    const schedule = {
      date: match[1],
      start: Number(match[2]),
      end: Number(match[3]),
    };
    if (isSchedule(schedule)) {
      const activity: Activity = {
        ...base,
        note: note.slice(match[0].length),
        schedule,
      };
      if (match[4] && match[5])
        activity.series = { rule: match[4] as RepeatRule, id: match[5] };
      return activity;
    }
  }
  return {
    ...base,
    note: note.replace(/^\[pilihin:agenda:1 -\]\n/, ""),
    schedule: null,
  };
}
export function toFields(input: ActivityInput): Omit<NewItemInput, "category"> {
  const { schedule: s } = input;
  const title = input.title.trim();
  if (!title || title.length > 150)
    throw new Error("Tulis nama kegiatan sepanjang 1 sampai 150 karakter.");
  if (s && !isSchedule(s))
    throw new Error("Cek tanggal serta jam mulai dan selesai.");
  const note = input.note.trim();
  if (!s)
    return {
      title,
      notes:
        (note.startsWith("[pilihin:agenda:1 ")
          ? "[pilihin:agenda:1 -]\n" + note
          : note) || null,
    };
  const minutes = s.end - s.start;
  const series = input.series;
  if (series && !seriesIdPattern.test(series.id))
    throw new Error("Data jadwal berulang tidak valid.");
  const tag = series ? ` r:${series.rule}:${series.id}` : "";
  return {
    title,
    notes:
      `[pilihin:agenda:1 ${s.date} ${s.start} ${s.end}${tag}]` +
      (note ? "\n" + note : ""),
    duration: minutes < 30 ? "singkat" : minutes <= 60 ? "sedang" : "lama",
  };
}

// Only split at midnight for display. Both fragments always edit the same record.
export function indexDays(activities: Activity[]) {
  const days = new Map<string, Block[]>();
  function add(date: string, block: Block) {
    const blocks = days.get(date) ?? [];
    blocks.push(block);
    days.set(date, blocks);
  }
  for (const activity of activities) {
    const s = activity.schedule;
    if (!s) continue;
    add(s.date, { start: s.start, end: Math.min(DAY, s.end), activity });
    if (s.end > DAY)
      add(shiftDay(s.date, 1), { start: 0, end: s.end - DAY, activity });
  }
  for (const blocks of days.values())
    blocks.sort(
      (a, b) =>
        a.start - b.start ||
        a.end - b.end ||
        a.activity.title.localeCompare(b.activity.title, "id"),
    );
  return days;
}
export function overlaps(a: Interval, b: Interval) {
  return a.start < b.end && a.end > b.start;
}
export function conflicts(
  days: Map<string, Block[]>,
  slot: Schedule,
  exceptId?: string,
) {
  const found = new Map<string, Activity>();
  function check(date: string, part: Interval) {
    for (const block of days.get(date) ?? []) {
      if (block.activity.id !== exceptId && overlaps(part, block))
        found.set(block.activity.id, block.activity);
    }
  }
  check(slot.date, slot);
  if (slot.end > DAY)
    check(shiftDay(slot.date, 1), { start: 0, end: slot.end - DAY });
  return Array.from(found.values());
}

// Advance past the furthest end so that overlapping meetings never count twice.
export function freeWindows(
  blocks: readonly Interval[],
  from = 0,
  to = DAY,
  min = 1,
): Interval[] {
  let cursor = from;
  const result: Interval[] = [];
  for (const block of [...blocks].sort((a, b) => a.start - b.start)) {
    if (block.start >= to) break;
    if (block.start - cursor >= min)
      result.push({ start: cursor, end: block.start });
    cursor = Math.max(cursor, block.end);
  }
  if (to - cursor >= min) result.push({ start: cursor, end: to });
  return result;
}
export function occupiedMinutes(blocks: Interval[]) {
  return (
    DAY -
    freeWindows(blocks).reduce((sum, slot) => sum + slot.end - slot.start, 0)
  );
}
export function nextStart(blocks: Block[], from: number, length = 60) {
  const start = Math.ceil(from / 15) * 15;
  return (
    freeWindows(blocks, start, DAY, length)[0]?.start ??
    (start < DAY ? start : from)
  );
}

export const periods = [
  { name: "Pagi", start: 300, end: 720, defaultStart: 480 },
  { name: "Siang", start: 720, end: 900, defaultStart: 720 },
  { name: "Sore", start: 900, end: 1080, defaultStart: 960 },
  { name: "Malam", start: 1080, end: DAY, defaultStart: 1140 },
];
export function partOfDay(time: number) {
  const index = periods.findIndex((p) => p.start <= time && p.end > time);
  return index < 0 ? 3 : index;
}

export const AUTO_FILL_COOLDOWN_MS = 24 * 60 * 60 * 1000;
export const AUTO_FILL_RECENT_WEIGHT = 0.2;

export type AutoFillEntry = {
  activity: Activity;
  schedule: Schedule;
  window: Interval;
};

export function alignSlotStart(
  window: Interval,
  duration: number,
  step = 5,
): number {
  const rounded = Math.ceil(window.start / step) * step;
  return rounded + duration <= window.end ? rounded : window.start;
}

export function activityWeight(
  activityId: string,
  lastPickedById?: ReadonlyMap<string, string | null>,
  nowMs: number = Date.now(),
): number {
  const pickedIso = lastPickedById?.get(activityId);
  if (!pickedIso) return 1;
  const pickedMs = Date.parse(pickedIso);
  if (Number.isNaN(pickedMs)) return 1;
  return nowMs - pickedMs < AUTO_FILL_COOLDOWN_MS ? AUTO_FILL_RECENT_WEIGHT : 1;
}

function weightedSelect(
  pool: readonly Activity[],
  lastPickedById?: ReadonlyMap<string, string | null>,
  nowMs: number = Date.now(),
  randomFn: () => number = Math.random,
): Activity | null {
  if (!pool.length) return null;
  if (pool.length === 1) return pool[0];
  const weights = pool.map((a) => activityWeight(a.id, lastPickedById, nowMs));
  const total = weights.reduce((sum, w) => sum + w, 0);
  if (total <= 0) return pool[0];
  const clamped = Math.min(Math.max(randomFn(), 0), 0.999999999999) * total;
  let acc = 0;
  for (let i = 0; i < pool.length; i++) {
    acc += weights[i];
    if (clamped < acc) return pool[i];
  }
  return pool[pool.length - 1];
}

/**
 * Memilih 1 kegiatan dari daftar belum dijadwalkan untuk mengisi waktu luang.
 * Menurunkan bobot item yang baru dipilih < 24 jam dan mengecualikan ID yang baru ditolak.
 */
export function pickAutoFillActivity(
  activities: readonly Activity[],
  options: {
    excludeIds?: ReadonlySet<string> | readonly string[];
    lastPickedById?: ReadonlyMap<string, string | null>;
    now?: Date;
    randomFn?: () => number;
  } = {},
): { activity: Activity | null; candidates: Activity[]; resetCycle: boolean } {
  const candidates = activities.filter((a) => !a.completed && !a.schedule);
  if (!candidates.length)
    return { activity: null, candidates: [], resetCycle: false };

  const excluded =
    options.excludeIds instanceof Set
      ? options.excludeIds
      : new Set(options.excludeIds ?? []);
  const fresh = candidates.filter((a) => !excluded.has(a.id));
  const resetCycle = fresh.length === 0 && excluded.size > 0;
  const pool = fresh.length > 0 ? fresh : candidates;
  const nowMs = (options.now ?? new Date()).getTime();
  const picked = weightedSelect(
    pool,
    options.lastPickedById,
    nowMs,
    options.randomFn,
  );
  return { activity: picked, candidates, resetCycle };
}

/**
 * Menyusun rencana pengisian otomatis beberapa kegiatan belum dijadwalkan
 * ke dalam jeda-jeda waktu luang tanpa bentrok, lengkap dengan jeda istirahat opsional.
 */
export function buildAutoFillPlan(
  windows: readonly Interval[],
  activities: readonly Activity[],
  options: {
    date: string;
    preferredDuration: number;
    bufferMinutes?: number;
    maxItems?: number;
    lastPickedById?: ReadonlyMap<string, string | null>;
    now?: Date;
    randomFn?: () => number;
  },
): AutoFillEntry[] {
  const {
    date,
    preferredDuration,
    bufferMinutes = 10,
    maxItems = 8,
    lastPickedById,
    randomFn = Math.random,
  } = options;
  if (!validDay(date) || preferredDuration < 1) return [];

  const remaining = activities.filter((a) => !a.completed && !a.schedule);
  if (!remaining.length || !windows.length) return [];

  const nowMs = (options.now ?? new Date()).getTime();
  const ordered: Activity[] = [];
  const pool = [...remaining];
  while (pool.length > 0 && ordered.length < maxItems) {
    const picked = weightedSelect(pool, lastPickedById, nowMs, randomFn);
    if (!picked) break;
    ordered.push(picked);
    const idx = pool.findIndex((a) => a.id === picked.id);
    if (idx >= 0) pool.splice(idx, 1);
  }

  const plan: AutoFillEntry[] = [];
  const sortedWindows = [...windows]
    .filter((w) => w.start >= 0 && w.end <= DAY && w.end > w.start)
    .sort((a, b) => a.start - b.start);

  let taskIndex = 0;
  for (const win of sortedWindows) {
    let cursor = win.start;
    while (taskIndex < ordered.length) {
      const available = win.end - cursor;
      if (available < preferredDuration) break;
      const start = alignSlotStart(
        { start: cursor, end: win.end },
        preferredDuration,
      );
      const end = Math.min(start + preferredDuration, win.end);
      const schedule: Schedule = { date, start, end };
      if (!isSchedule(schedule)) break;
      plan.push({
        activity: ordered[taskIndex],
        schedule,
        window: win,
      });
      taskIndex++;
      cursor = end + Math.max(0, bufferMinutes);
    }
    if (taskIndex >= ordered.length) break;
  }

  return plan;
}

export type IdeaVibe = "semua" | "produktif" | "santai" | "segar";

export type SpontaneousIdea = {
  id: string;
  title: string;
  note: string;
  vibe: Exclude<IdeaVibe, "semua">;
  periods: readonly number[]; // 0=Pagi, 1=Siang, 2=Sore, 3=Malam
  minMinutes: number;
  maxMinutes: number;
};

export const IDEA_VIBES: readonly { id: IdeaVibe; label: string }[] = [
  { id: "semua", label: "Semua" },
  { id: "produktif", label: "Produktif" },
  { id: "santai", label: "Santai" },
  { id: "segar", label: "Gerak & segar" },
];

export const SPONTANEOUS_IDEAS: readonly SpontaneousIdea[] = [
  // Pagi (0)
  {
    id: "idea-pagi-target",
    title: "Tentukan 3 prioritas utama hari ini",
    note: "Tulis singkat hal terpenting biar seharian nggak kebingungan.",
    vibe: "produktif",
    periods: [0],
    minMinutes: 15,
    maxMinutes: 45,
  },
  {
    id: "idea-pagi-jalan",
    title: "Jalan kaki pagi & cari udara segar",
    note: "Bantu badan lebih melek tanpa langsung menatap layar.",
    vibe: "segar",
    periods: [0],
    minMinutes: 15,
    maxMinutes: 60,
  },
  {
    id: "idea-pagi-fokus",
    title: "Sesi fokus dalam satu tugas penting",
    note: "Matikan notifikasi sejenak dan selesaikan langkah pertama.",
    vibe: "produktif",
    periods: [0, 1, 2],
    minMinutes: 30,
    maxMinutes: 120,
  },
  {
    id: "idea-pagi-sarapan",
    title: "Sarapan santai & minum air yang cukup",
    note: "Nikmati waktu pagi pelan-pelan sebelum jadwal padat.",
    vibe: "santai",
    periods: [0],
    minMinutes: 15,
    maxMinutes: 45,
  },
  // Siang (1)
  {
    id: "idea-siang-nap",
    title: "Power nap singkat isi ulang energi",
    note: "Pasang alarm 20–25 menit biar bangun tetap segar.",
    vibe: "segar",
    periods: [1],
    minMinutes: 15,
    maxMinutes: 45,
  },
  {
    id: "idea-siang-pesan",
    title: "Berantas pesan & email yang tertunda",
    note: "Balas chat penting supaya nggak numpuk sampai malam.",
    vibe: "produktif",
    periods: [0, 1, 2],
    minMinutes: 15,
    maxMinutes: 45,
  },
  {
    id: "idea-siang-jeda",
    title: "Rehat mata jauh dari layar",
    note: "Minum air, regangkan bahu, dan lihat keluar jendela sebentar.",
    vibe: "segar",
    periods: [1, 2],
    minMinutes: 15,
    maxMinutes: 30,
  },
  {
    id: "idea-siang-belajar",
    title: "Belajar satu materi baru atau tonton tutorial",
    note: "Cukup satu topik kecil biar langsung ada progres hari ini.",
    vibe: "produktif",
    periods: [0, 1, 2, 3],
    minMinutes: 30,
    maxMinutes: 90,
  },
  // Sore (2)
  {
    id: "idea-sore-olahraga",
    title: "Olahraga ringan atau peregangan sore",
    note: "Bikin badan rileks setelah duduk berjam-jam.",
    vibe: "segar",
    periods: [2],
    minMinutes: 20,
    maxMinutes: 90,
  },
  {
    id: "idea-sore-rapikan",
    title: "Rapikan meja kerja & catatan harian",
    note: "Area rapi bikin pikiran ikut lega.",
    vibe: "produktif",
    periods: [0, 2, 3],
    minMinutes: 15,
    maxMinutes: 45,
  },
  {
    id: "idea-sore-santai",
    title: "Dengarkan musik atau podcast sambil ngopi",
    note: "Kasih jeda sejenak biar nggak burn out.",
    vibe: "santai",
    periods: [1, 2, 3],
    minMinutes: 15,
    maxMinutes: 60,
  },
  // Malam (3)
  {
    id: "idea-malam-besok",
    title: "Siapkan rencana & perlengkapan untuk besok",
    note: "Biar besok pagi tinggal jalan tanpa buru-buru.",
    vibe: "produktif",
    periods: [3],
    minMinutes: 15,
    maxMinutes: 45,
  },
  {
    id: "idea-malam-baca",
    title: "Baca buku santai sebelum tidur",
    note: "Targetkan 1 bab atau beberapa halaman tanpa distraksi HP.",
    vibe: "santai",
    periods: [0, 2, 3],
    minMinutes: 15,
    maxMinutes: 90,
  },
  {
    id: "idea-malam-stretch",
    title: "Peregangan ringan & tarik napas relaksasi",
    note: "Kendurkan punggung dan leher supaya tidur lebih nyenyak.",
    vibe: "segar",
    periods: [3],
    minMinutes: 15,
    maxMinutes: 45,
  },
  {
    id: "idea-malam-nonton",
    title: "Nonton 1 episode tontonan favorit",
    note: "Waktu hiburan terjadwal biar tetap terkendali.",
    vibe: "santai",
    periods: [2, 3],
    minMinutes: 30,
    maxMinutes: 120,
  },
  {
    id: "idea-malam-jurnal",
    title: "Tulis evaluasi singkat 3 hal hari ini",
    note: "Catat apa yang berjalan baik dan 1 hal kecil untuk besok.",
    vibe: "santai",
    periods: [3],
    minMinutes: 15,
    maxMinutes: 45,
  },
  {
    id: "idea-malam-game",
    title: "Main game santai sesuai batas waktu",
    note: "Lepas penat secukupnya lalu berhenti tepat waktu.",
    vibe: "santai",
    periods: [2, 3],
    minMinutes: 30,
    maxMinutes: 120,
  },
  {
    id: "idea-malam-kamar",
    title: "Bereskan kamar & rapikan barang 15 menit",
    note: "Bikin suasana istirahat malam jauh lebih nyaman.",
    vibe: "segar",
    periods: [0, 2, 3],
    minMinutes: 15,
    maxMinutes: 60,
  },
];

/**
 * Mengubah bank ide spontan menjadi kandidat Activity sementara (tidak disimpan
 * ke agenda pengguna sebelum pengguna menekan tombol Jadwalkan / Terapkan).
 */
export function spontaneousCandidatesForWindow(
  window: Interval,
  vibe: IdeaVibe = "semua",
): Activity[] {
  const period = partOfDay(window.start);
  const length = Math.max(0, window.end - window.start);

  const byVibe =
    vibe === "semua"
      ? SPONTANEOUS_IDEAS
      : SPONTANEOUS_IDEAS.filter((idea) => idea.vibe === vibe);

  const exact = byVibe.filter(
    (idea) => idea.periods.includes(period) && idea.minMinutes <= length,
  );
  const periodFallback =
    exact.length > 0
      ? exact
      : byVibe.filter((idea) => idea.periods.includes(period));
  const finalPool = periodFallback.length > 0 ? periodFallback : byVibe;

  return finalPool.map((idea) => ({
    id: idea.id,
    title: idea.title,
    note: idea.note,
    schedule: null,
    completed: false,
  }));
}

// ---------------------------------------------------------------------------
// Jadwal berulang: setiap kejadian disimpan sebagai baris sendiri agar status
// selesai tetap manual per hari, lalu dihubungkan lewat ID seri yang sama.
// ---------------------------------------------------------------------------
export const REPEAT_LIMIT = 60;
const weekdayNames = [
  "Minggu",
  "Senin",
  "Selasa",
  "Rabu",
  "Kamis",
  "Jumat",
  "Sabtu",
];

export function weekdayIndex(date: string) {
  return new Date(date + "T12:00Z").getUTCDay();
}
export function weekdayName(date: string) {
  return weekdayNames[weekdayIndex(date)];
}
export function repeatLabel(rule: RepeatRule, anchor: string) {
  if (rule === "daily") return "Setiap hari";
  if (rule === "weekdays") return "Hari kerja (Sen–Jum)";
  return "Setiap " + weekdayName(anchor);
}
export function repeatShortLabel(rule: RepeatRule) {
  return rule === "daily" ? "Harian" : rule === "weekdays" ? "Hari kerja" : "Mingguan";
}
export function newSeriesId() {
  const raw =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : Math.random().toString(36).slice(2) + Date.now().toString(36);
  return raw.replace(/[^a-z0-9]/gi, "").toLowerCase().slice(0, 12);
}
export function daysBetween(from: string, to: string) {
  return Math.round(
    (Date.parse(to + "T12:00Z") - Date.parse(from + "T12:00Z")) / 86_400_000,
  );
}

/** Tanggal kejadian mulai dari tanggal pilihan (selalu ikut), maksimal REPEAT_LIMIT. */
export function repeatDates(anchor: string, rule: RepeatRule, weeks: number) {
  if (!validDay(anchor) || weeks < 1) return [];
  const dates = [anchor];
  for (let i = 1; i < weeks * 7 && dates.length < REPEAT_LIMIT; i++) {
    const day = shiftDay(anchor, i);
    if (!validDay(day)) break;
    const weekday = weekdayIndex(day);
    if (
      rule === "daily" ||
      (rule === "weekdays" && weekday >= 1 && weekday <= 5) ||
      (rule === "weekly" && i % 7 === 0)
    )
      dates.push(day);
  }
  return dates;
}

/** Kejadian di seri yang sama mulai dari tanggal kegiatan ini ke depan. */
export function seriesFollowing(
  activities: readonly Activity[],
  anchor: Activity,
): Activity[] {
  const series = anchor.series;
  const from = anchor.schedule?.date;
  if (!series || !from) return [anchor];
  return activities
    .filter(
      (a) =>
        a.series?.id === series.id && !!a.schedule && a.schedule.date >= from,
    )
    .sort(
      (a, b) =>
        a.schedule!.date.localeCompare(b.schedule!.date) ||
        a.schedule!.start - b.schedule!.start,
    );
}

/** Rencana perubahan untuk "ini & berikutnya": geser tanggal sama rata, samakan jam. */
export function planSeriesEdit(
  activities: readonly Activity[],
  anchor: Activity,
  input: ActivityInput,
): { id: string; input: ActivityInput }[] {
  const target = input.schedule;
  if (!target || !anchor.schedule || !anchor.series)
    return [{ id: anchor.id, input }];
  const delta = daysBetween(anchor.schedule.date, target.date);
  return seriesFollowing(activities, anchor).map((a) => {
    const shifted = {
      date: shiftDay(a.schedule!.date, delta),
      start: target.start,
      end: target.end,
    };
    if (!isSchedule(shifted))
      throw new Error(
        "Sebagian tanggal berulang melewati batas kalender. Ubah tanggal atau pilih hanya kegiatan ini.",
      );
    return {
      id: a.id,
      input: {
        title: input.title,
        note: input.note,
        schedule: shifted,
        series: anchor.series,
      },
    };
  });
}
