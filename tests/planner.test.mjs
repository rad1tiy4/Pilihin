// Run with node --test tests/planner.test.mjs on Node 22.18+.
import assert from "node:assert/strict";
import test from "node:test";
import {
  AUTO_FILL_RECENT_WEIGHT,
  DAY,
  REPEAT_LIMIT,
  activityWeight,
  alignSlotStart,
  buildAutoFillPlan,
  conflicts,
  datesFor,
  daysBetween,
  freeWindows,
  indexDays,
  isSchedule,
  localDay,
  maxDate,
  minDate,
  minutesOf,
  moveMonth,
  newSeriesId,
  nextStart,
  occupiedMinutes,
  pickAutoFillActivity,
  planSeriesEdit,
  repeatDates,
  repeatLabel,
  repeatShortLabel,
  scheduleLabel,
  seriesFollowing,
  shiftDay,
  spontaneousCandidatesForWindow,
  timeLabel,
  toActivity,
  toFields,
  validDay,
} from "../lib/planner.ts";
import { localItems, localKey, readLocal } from "../lib/local-items.ts";

const today = "2026-12-31";
const tomorrow = "2027-01-01";
const slot = (start, end, date = today) => ({ date, start, end });
const entry = (title, schedule) => ({
  id: title,
  title,
  schedule,
  completed: false,
  note: "",
});

test("calendar days are local dates, including leap days and year boundaries", () => {
  assert.equal(localDay(new Date(2026, 11, 31, 23, 58)), today);
  assert.equal(localDay(new Date(2027, 0, 1, 0, 2)), tomorrow);
  for (const d of [minDate, maxDate, "2000-02-29"]) assert.ok(validDay(d));
  for (const d of ["", "2026-1-02", "1900-02-29", "2026-06-31", "1899-12-31"]) {
    assert.equal(validDay(d), false);
  }
  assert.equal(shiftDay(today, 1), tomorrow);
  assert.equal(shiftDay(tomorrow, -1), today);
  assert.equal(shiftDay("2024-03-01", -1), "2024-02-29");
  assert.equal(moveMonth("2024-01-31", 1), "2024-02-29");
  assert.equal(moveMonth("2025-03-31", -1), "2025-02-28");
  assert.equal(moveMonth(today, 1), "2027-01-31");
});

test("calendar grids cover full Monday to Sunday weeks", () => {
  const week = datesFor(tomorrow, "week");
  assert.equal(week.length, 7);
  assert.equal(week[0], "2026-12-28");
  assert.equal(week.at(-1), "2027-01-03");
  for (const [date, length] of [
    ["2021-02-01", 28],
    ["2024-02-29", 35],
    ["2026-08-10", 42],
  ]) {
    const days = datesFor(date, "month");
    assert.equal(days.length, length);
    assert.ok(days.includes(date));
    assert.equal(new Date(days[0]).getUTCDay(), 1);
    assert.equal(new Date(days.at(-1)).getUTCDay(), 0);
    assert.deepEqual(
      days,
      days.map((_, i) => shiftDay(days[0], i)),
    );
  }
});

test("a schedule may end at midnight on the final date, but cannot spill beyond it", () => {
  assert.ok(isSchedule(slot(1380, DAY, maxDate)));
  assert.equal(isSchedule(slot(1380, DAY + 1, maxDate)), false);
  assert.equal(validDay(shiftDay(minDate, -1)), false);
  assert.equal(validDay(shiftDay(maxDate, 1)), false);
  assert.equal(validDay(moveMonth(maxDate, 1)), false);
});

test("clock input and labels distinguish midnight from the next day", () => {
  assert.equal(timeLabel(0), "00:00");
  assert.equal(timeLabel(DAY), "24:00");
  for (let m = 0; m < DAY; m++) assert.equal(minutesOf(timeLabel(m)), m);
  assert.equal(scheduleLabel(slot(1380, DAY)), "23:00–24:00");
  assert.equal(scheduleLabel(slot(1380, DAY + 30)), "23:00–00:30 (+1 hari)");
});

test("invalid schedules and empty or excessively long titles cannot be saved", () => {
  assert.ok(isSchedule(slot(1439, DAY + 60)));
  for (const schedule of [
    slot(60, 60),
    slot(60, 59),
    slot(-1, 10),
    slot(0, DAY + 1),
    slot(DAY, DAY + 15),
    slot(1.5, 60),
    slot(0, 30, "2026-02-29"),
  ]) {
    assert.equal(isSchedule(schedule), false);
    assert.throws(() => toFields(entry("Belajar", schedule)));
  }
  for (const title of ["  ", "x".repeat(151)]) {
    assert.throws(() => toFields(entry(title, null)));
  }
});

test("overnight entries share one record and only appear on occupied days", () => {
  const night = entry("Baca", slot(1380, DAY + 30));
  const sunset = entry("Jalan", slot(1080, 1125));
  const untilMidnight = entry("Tidur", slot(1410, DAY));
  const days = indexDays([night, untilMidnight, entry("Nanti", null), sunset]);
  assert.equal(days.size, 2);
  assert.deepEqual(
    days.get(today).map((b) => b.activity),
    [sunset, night, untilMidnight],
  );
  assert.equal(days.get(today)[1].end, DAY);
  assert.deepEqual(days.get(tomorrow), [
    { start: 0, end: 30, activity: night },
  ]);
  assert.equal(days.get(tomorrow)[0].activity, night);
  assert.equal(occupiedMinutes(days.get(tomorrow)), 30);
});

test("conflicts span midnight once, exclude self-edits and allow adjacent times", () => {
  const night = entry("Rapat", slot(1380, DAY + 60));
  const after = entry("Baca", slot(65, 95, tomorrow));
  const days = indexDays([night, after]);
  assert.deepEqual(conflicts(days, slot(1300, 1380)), []);
  assert.deepEqual(conflicts(days, slot(60, 65, tomorrow)), []);
  assert.deepEqual(conflicts(days, slot(15, 60, tomorrow)), [night]);
  assert.deepEqual(conflicts(days, slot(1390, DAY + 70)), [night, after]);
  assert.deepEqual(conflicts(days, slot(1390, DAY + 70), night.id), [after]);
});

test("free windows respect range, nested bookings and exact minimum duration", () => {
  const blocks = [
    slot(650, 680),
    slot(500, 540),
    slot(600, 640),
    slot(460, 600),
    slot(770, 850),
  ];
  const before = [...blocks];
  assert.deepEqual(freeWindows(blocks, 480, 800, 10), [
    { start: 640, end: 650 },
    { start: 680, end: 770 },
  ]);
  assert.deepEqual(freeWindows(blocks, 480, 765, 30), [
    { start: 680, end: 765 },
  ]);
  assert.deepEqual(freeWindows(blocks, 800, 830), []);
  assert.deepEqual(freeWindows([], 830, 800), []);
  assert.deepEqual(freeWindows([]), [{ start: 0, end: DAY }]);
  assert.equal(occupiedMinutes(blocks), 290);
  assert.deepEqual(blocks, before);
});

test("new activities start at a quarter hour or the next gap that fits", () => {
  assert.equal(nextStart([], 482), 495);
  assert.equal(nextStart([slot(510, 570), slot(590, 690)], 482, 30), 690);
  assert.equal(nextStart([slot(510, 570)], 480, 30), 480);
});

test("late-night suggestions never start in the past or after midnight", () => {
  assert.equal(nextStart([], 1426), 1426);
  for (let now = 1425; now < DAY; now++) {
    const suggested = nextStart([], now);
    assert.ok(suggested >= now && suggested < DAY);
  }
});

test("legacy notes and unknown or invalid schedule headers stay unscheduled", () => {
  for (const note of [
    "Catatan lama\nBaris kedua",
    "[pilihin:agenda:2 2026-12-31 480 540]",
    "[pilihin:agenda:1 2026-02-30 480 540]\nCatatan",
    "[pilihin:agenda:1 2026-12-31 480 200]\nCatatan",
  ]) {
    const output = toActivity({
      id: "old",
      title: "Lama",
      notes: note,
      is_completed: true,
    });
    assert.equal(output.note, note);
    assert.equal(output.completed, true);
    assert.equal(output.schedule, null);
  }
});

test("round-trip preserves multiline notes, reserved prefixes and manual completion", () => {
  for (const note of [
    "",
    "Belajar – Bab 1\nLanjut bab 2",
    "[pilihin:agenda:1 2026-12-31 480 540]\nTeks biasa",
  ]) {
    for (const schedule of [null, slot(0, 60), slot(1410, DAY + 30)]) {
      const input = { title: "Belajar", note, schedule };
      const output = toActivity({
        id: "abc",
        is_completed: true,
        ...toFields(input),
      });
      assert.deepEqual(output, { id: "abc", completed: true, ...input });
    }
  }
});

// Replace only the test process's Web Storage object. Never touch a browser profile.
function fakeStorage(t, initial) {
  const previous = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  const saved = new Map([[localKey, initial]]);
  const storage = {
    getItem: (key) => saved.get(key) ?? null,
    setItem: (key, value) => saved.set(key, value),
  };
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: storage,
  });
  t.after(() => {
    if (previous) Object.defineProperty(globalThis, "localStorage", previous);
    else delete globalThis.localStorage;
  });
  return storage;
}

test("guest CRUD keeps old rows and only toggles completion explicitly", (t) => {
  const legacy = {
    id: "old",
    title: "Lama",
    category: "game",
    notes: "Bab 1",
    is_completed: true,
  };
  fakeStorage(t, JSON.stringify([legacy]));
  const first = localItems.createItem({
    ...toFields(entry("Rapat", slot(600, 660))),
    category: "tugas",
  });
  assert.equal(readLocal().length, 2);
  assert.equal(first.is_completed, false);
  assert.equal(readLocal()[0].id, first.id);
  localItems.toggleItemCompletion(first.id, true);
  localItems.updateItem(
    first.id,
    toFields(entry("Rapat tim", slot(720, 765, tomorrow))),
  );
  const [edited] = readLocal().map(toActivity);
  assert.equal(edited.completed, true);
  assert.equal(edited.title, "Rapat tim");
  assert.deepEqual(edited.schedule, slot(720, 765, tomorrow));
  localItems.toggleItemCompletion(first.id, false);
  assert.equal(readLocal()[0].is_completed, false);
  localItems.deleteItem(first.id);
  assert.throws(() =>
    localItems.updateItem(first.id, { title: "Sudah dihapus" }),
  );
  assert.deepEqual(readLocal(), [legacy]);
});

test("invalid guest data and write failures do not silently replace saved rows", (t) => {
  const storage = fakeStorage(t, "invalid JSON");
  assert.throws(() =>
    localItems.createItem({ title: "Baru", category: "tugas" }),
  );
  assert.equal(storage.getItem(localKey), "invalid JSON");
  storage.setItem(localKey, "[]");
  storage.setItem = () => {
    throw new Error("quota");
  };
  assert.throws(() =>
    localItems.createItem({ title: "Baru", category: "tugas" }),
  );
  assert.deepEqual(readLocal(), []);
});

test("well-formed JSON with malformed guest rows is rejected without data loss", (t) => {
  const storage = fakeStorage(t);
  const good = { id: "one", title: "Besok", notes: null, is_completed: false };
  for (const bad of [
    null,
    {},
    { ...good, id: "" },
    { ...good, notes: 1 },
    { ...good, title: null },
    { ...good, is_completed: "false" },
  ]) {
    const original = JSON.stringify([good, bad]);
    storage.setItem(localKey, original);
    assert.throws(readLocal);
    assert.throws(() =>
      localItems.createItem({ title: "Baru", category: "tugas" }),
    );
    assert.equal(storage.getItem(localKey), original);
  }
});

test("auto-fill picker only picks unscheduled unfinished tasks, respects reroll exclusions and 24h cooldown", () => {
  const now = new Date("2026-12-31T12:00:00.000Z");
  const recentIso = new Date(now.getTime() - 2 * 60 * 60 * 1000).toISOString();
  const oldIso = new Date(now.getTime() - 30 * 60 * 60 * 1000).toISOString();

  const a = entry("Baca buku", null);
  const b = entry("Rapikan meja", null);
  const done = { ...entry("Sudah beres", null), completed: true };
  const scheduled = entry("Rapat", slot(600, 660));
  const pickedMap = new Map([
    [a.id, recentIso],
    [b.id, oldIso],
  ]);

  assert.equal(activityWeight(a.id, pickedMap, now.getTime()), AUTO_FILL_RECENT_WEIGHT);
  assert.equal(activityWeight(b.id, pickedMap, now.getTime()), 1);

  const first = pickAutoFillActivity([a, b, done, scheduled], {
    lastPickedById: pickedMap,
    now,
    randomFn: () => 0.5, // total weight 1.2 -> 0.6 >= 0.2 -> picks b
  });
  assert.equal(first.candidates.length, 2);
  assert.equal(first.activity?.id, b.id);
  assert.equal(first.resetCycle, false);

  const reroll = pickAutoFillActivity([a, b, done, scheduled], {
    excludeIds: [b.id],
    lastPickedById: pickedMap,
    now,
    randomFn: () => 0.99,
  });
  assert.equal(reroll.activity?.id, a.id);
  assert.equal(reroll.resetCycle, false);

  const exhausted = pickAutoFillActivity([a, b], {
    excludeIds: [a.id, b.id],
    lastPickedById: pickedMap,
    now,
    randomFn: () => 0.01,
  });
  assert.equal(exhausted.resetCycle, true);
  assert.ok(exhausted.activity);

  const empty = pickAutoFillActivity([done, scheduled], { now });
  assert.equal(empty.activity, null);
  assert.equal(empty.candidates.length, 0);
});

test("auto-fill plan packs unscheduled tasks into free windows without overlaps and respects buffer", () => {
  assert.equal(alignSlotStart({ start: 847, end: 900 }, 30), 850);
  assert.equal(alignSlotStart({ start: 847, end: 877 }, 30), 847);

  const tasks = [
    entry("Latihan soal", null),
    entry("Bersihin kamar", null),
    entry("Nulis catatan", null),
    entry("Sudah terjadwal", slot(640, 847)),
  ];
  const existing = indexDays([tasks[3]]);
  const windows = freeWindows(existing.get(today) ?? [], 540, 900, 45);
  // 540-640 (100 mnt -> 2 x 45m with 10m buffer) & 847-900 (53 mnt -> aligned 850-895)

  const plan = buildAutoFillPlan(windows, tasks, {
    date: today,
    preferredDuration: 45,
    bufferMinutes: 10,
    randomFn: () => 0,
  });

  assert.equal(plan.length, 3);
  assert.deepEqual(plan[0].schedule, { date: today, start: 540, end: 585 });
  assert.deepEqual(plan[1].schedule, { date: today, start: 595, end: 640 });
  assert.deepEqual(plan[2].schedule, { date: today, start: 850, end: 895 });

  // Verify zero conflicts between planned schedules and existing busy blocks
  for (const item of plan) {
    assert.ok(isSchedule(item.schedule));
    assert.deepEqual(conflicts(existing, item.schedule), []);
  }
});

test("spontaneous candidates adapt to time of day, duration, and vibe without touching user agenda", () => {
  // Malam 21:02–22:00 (58 mnt)
  const nightIdeas = spontaneousCandidatesForWindow({ start: 1262, end: 1320 });
  assert.ok(nightIdeas.length >= 4);
  assert.ok(nightIdeas.every((i) => !i.completed && i.schedule === null));

  const nightChill = spontaneousCandidatesForWindow(
    { start: 1262, end: 1320 },
    "santai",
  );
  assert.ok(nightChill.length >= 2);

  // Jeda singkat 20 mnt siang
  const shortNoon = spontaneousCandidatesForWindow({ start: 780, end: 800 });
  assert.ok(shortNoon.length >= 2);

  const plan = buildAutoFillPlan([{ start: 1262, end: 1320 }], nightIdeas, {
    date: today,
    preferredDuration: 30,
    bufferMinutes: 10,
    randomFn: () => 0,
  });
  assert.equal(plan.length, 1);
  assert.deepEqual(plan[0].schedule, { date: today, start: 1265, end: 1295 });
});

test("recurring header round-trips cleanly and rejects malformed series tags", () => {
  const sid = newSeriesId();
  assert.match(sid, /^[a-z0-9]{4,16}$/);

  for (const rule of ["daily", "weekdays", "weekly"]) {
    const input = {
      title: "Olahraga pagi",
      note: "Pakai sepatu lari\nBawa air",
      schedule: slot(360, 420),
      series: { id: sid, rule },
    };
    const row = { id: "rec-1", is_completed: true, ...toFields(input) };
    const out = toActivity(row);
    assert.deepEqual(out, { id: "rec-1", completed: true, ...input });
    assert.ok(repeatLabel(rule, today).length > 0);
    assert.ok(repeatShortLabel(rule).length > 0);
  }

  // Non-recurring items keep `series` omitted
  const plain = toActivity({
    id: "plain",
    is_completed: false,
    ...toFields(entry("Sekali saja", slot(600, 660))),
  });
  assert.equal("series" in plain, false);

  // Unscheduling drops any stale series tag cleanly
  const unscheduled = toActivity({
    id: "u1",
    is_completed: false,
    ...toFields({
      title: "Lepas seri",
      note: "Catatan",
      schedule: null,
      series: { id: sid, rule: "daily" },
    }),
  });
  assert.equal(unscheduled.schedule, null);
  assert.equal("series" in unscheduled, false);

  // Malformed series tags stay unscheduled with note preserved verbatim
  for (const badNote of [
    "[pilihin:agenda:1 2026-12-31 480 540 r:monthly:abcd1234]\nTeks",
    "[pilihin:agenda:1 2026-12-31 480 540 r:daily:ab]\nTeks",
    "[pilihin:agenda:1 2026-12-31 480 540 r:daily:BAD_ID]\nTeks",
  ]) {
    const out = toActivity({
      id: "bad",
      title: "Lama",
      notes: badNote,
      is_completed: false,
    });
    assert.equal(out.schedule, null);
    assert.equal(out.note, badNote);
    assert.equal("series" in out, false);
  }

  // Invalid series ID fails explicitly before saving
  assert.throws(() =>
    toFields({
      title: "Invalid",
      note: "",
      schedule: slot(480, 540),
      series: { id: "BAD!", rule: "daily" },
    }),
  );
});

test("repeatDates respects daily, weekdays, weekly, leap days, boundaries, and REPEAT_LIMIT", () => {
  assert.deepEqual(repeatDates("2026-02-30", "daily", 2), []);
  assert.deepEqual(repeatDates(today, "daily", 0), []);
  assert.deepEqual(repeatDates(maxDate, "daily", 2), [maxDate]);

  // 2026-12-31 is Thursday
  assert.deepEqual(repeatDates("2026-12-31", "daily", 1), [
    "2026-12-31",
    "2027-01-01",
    "2027-01-02",
    "2027-01-03",
    "2027-01-04",
    "2027-01-05",
    "2027-01-06",
  ]);
  // Weekdays skips Sat (02) and Sun (03)
  assert.deepEqual(repeatDates("2026-12-31", "weekdays", 1), [
    "2026-12-31",
    "2027-01-01",
    "2027-01-04",
    "2027-01-05",
    "2027-01-06",
  ]);
  // Starting on Saturday keeps anchor then follows Mon-Fri
  assert.deepEqual(repeatDates("2027-01-02", "weekdays", 1), [
    "2027-01-02",
    "2027-01-04",
    "2027-01-05",
    "2027-01-06",
    "2027-01-07",
    "2027-01-08",
  ]);
  // Weekly steps +7 days exactly
  assert.deepEqual(repeatDates("2024-02-29", "weekly", 3), [
    "2024-02-29",
    "2024-03-07",
    "2024-03-14",
  ]);
  // Leap year daily rollover
  assert.deepEqual(repeatDates("2024-02-28", "daily", 1).slice(0, 3), [
    "2024-02-28",
    "2024-02-29",
    "2024-03-01",
  ]);
  // Capped at REPEAT_LIMIT (60)
  const capped = repeatDates(today, "daily", 12);
  assert.equal(capped.length, REPEAT_LIMIT);
  assert.equal(daysBetween(capped[0], capped.at(-1)), REPEAT_LIMIT - 1);
});

test("seriesFollowing and planSeriesEdit target only matching future occurrences and guard bounds", () => {
  const s1 = { id: "series1a", rule: "weekly" };
  const s2 = { id: "series2b", rule: "weekly" };
  const past = {
    id: "p1",
    title: "Latihan",
    note: "",
    completed: true,
    schedule: slot(480, 540, "2026-12-17"),
    series: s1,
  };
  const anchor = {
    id: "a1",
    title: "Latihan",
    note: "",
    completed: false,
    schedule: slot(480, 540, "2026-12-24"),
    series: s1,
  };
  const next1 = {
    id: "n1",
    title: "Latihan",
    note: "",
    completed: false,
    schedule: slot(480, 540, "2026-12-31"),
    series: s1,
  };
  const other = {
    id: "o1",
    title: "Seri lain",
    note: "",
    completed: false,
    schedule: slot(480, 540, "2026-12-31"),
    series: s2,
  };

  const following = seriesFollowing([next1, other, past, anchor], anchor);
  assert.deepEqual(
    following.map((a) => a.id),
    ["a1", "n1"],
  );

  // Move anchor +1 day and shift time to 09:00–10:30
  const plan = planSeriesEdit([next1, other, past, anchor], anchor, {
    title: "Latihan sore",
    note: "Lapangan",
    schedule: slot(540, 630, "2026-12-25"),
    series: s1,
  });
  assert.deepEqual(plan, [
    {
      id: "a1",
      input: {
        title: "Latihan sore",
        note: "Lapangan",
        schedule: slot(540, 630, "2026-12-25"),
        series: s1,
      },
    },
    {
      id: "n1",
      input: {
        title: "Latihan sore",
        note: "Lapangan",
        schedule: slot(540, 630, "2027-01-01"),
        series: s1,
      },
    },
  ]);

  // Shifting beyond maxDate throws a clear error instead of corrupting dates
  const lateA = {
    id: "la",
    title: "Akhir",
    note: "",
    completed: false,
    schedule: slot(480, 540, "9999-12-24"),
    series: s1,
  };
  const lateB = {
    id: "lb",
    title: "Akhir",
    note: "",
    completed: false,
    schedule: slot(480, 540, "9999-12-31"),
    series: s1,
  };
  assert.throws(() =>
    planSeriesEdit([lateA, lateB], lateA, {
      title: "Akhir",
      note: "",
      schedule: slot(480, 540, "9999-12-25"),
      series: s1,
    }),
  );
});
