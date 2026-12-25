"use client";

import Link from "next/link";
import {
  useEffect,
  useState,
  useSyncExternalStore,
  useMemo,
  useRef,
} from "react";
import {
  LayoutGrid,
  CalendarDays,
  ListChecks,
  Timer,
  Search,
  ChevronDown,
  CircleHelp,
  UserRound,
  LogOut,
  LogIn,
  ChevronRight,
  Clock3,
  ArrowRight,
  Check,
  X,
  CalendarPlus,
  Dices,
  Download,
  Smartphone,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { Item } from "@/types/database";
import {
  dateLabel,
  indexDays,
  localDay,
  nextStart,
  shiftDay,
  timeLabel,
  validDay,
  type ActivityInput,
} from "@/lib/planner";
import { Brand, ThemeButton } from "./Brand";
import { useActivities } from "./useActivities";
import { Agenda, Collection, type Actions } from "./Agenda";
import { MiniMonth, PlannerCalendar } from "./Calendar";
import { FreeTime } from "./FreeTime";
import type { AutoFillSelection } from "./AutoFillDialog";
import { Overview, localZone } from "./Overview";
import { Dialog } from "./Dialog";
import { Editor, type Draft } from "./Editor";
import { DownloadLink, useInstallApp } from "./InstallApp";

type Props = { initialItems: Item[]; userId: string | null; userEmail: string };
const sections = [
  { id: "beranda", label: "Beranda", Icon: LayoutGrid },
  { id: "kalender", label: "Kalender", Icon: CalendarDays },
  { id: "kegiatan", label: "Kegiatan", Icon: ListChecks },
  { id: "luang", label: "Waktu luang", Icon: Timer },
] as const;
type Section = (typeof sections)[number]["id"];
function observeHash(cb: () => void) {
  window.addEventListener("hashchange", cb);
  return () => window.removeEventListener("hashchange", cb);
}
function currentView(): Section {
  return sections.find((s) => location.hash === "#" + s.id)?.id ?? "beranda";
}
function observeTime(cb: () => void) {
  const timer = setInterval(cb, 1000);
  document.addEventListener("visibilitychange", cb);
  return () => {
    clearInterval(timer);
    document.removeEventListener("visibilitychange", cb);
  };
}
const minuteNow = () => Math.floor(Date.now() / 60000);
const serverTime = () => 0;

export function PilihinDashboard(props: Props) {
  const tick = useSyncExternalStore(observeTime, minuteNow, serverTime);
  const store = useActivities(props.initialItems, props.userId);
  if (!tick || store.loading)
    return (
      <div className="loading" role="status" aria-label="Menyiapkan jadwal" />
    );
  return (
    <Planner
      now={new Date(tick * 60000)}
      store={store}
      userEmail={props.userEmail}
      guest={props.userId === null}
    />
  );
}

function Planner({
  now,
  store,
  userEmail,
  guest,
}: {
  now: Date;
  store: ReturnType<typeof useActivities>;
  userEmail: string;
  guest: boolean;
}) {
  const { activities, busy } = store;
  const today = localDay(now);
  const [selected, setSelected] = useState<string | null>(null);
  const date = selected ?? today;
  const view = useSyncExternalStore(
    observeHash,
    currentView,
    () => "beranda" as const,
  );
  const [filter, setFilter] = useState(0);
  const [search, setSearch] = useState("");
  const install = useInstallApp();
  const [panel, setPanel] = useState<"help" | "account" | "install" | null>(
    () =>
      install.canOffer && new URLSearchParams(window.location.search).get("install") === "1"
        ? "install"
        : null,
  );
  const [editor, setEditor] = useState<Draft | null>(null);
  const [toast, setToast] = useState<{
    text: string;
    failed: boolean;
    action?: { label: string; onClick: () => void };
  } | null>(null);
  const [leaving, setLeaving] = useState(false);
  const avatar = guest || !userEmail ? <UserRound size={20} /> : userEmail[0].toUpperCase();
  const days = useMemo(() => indexDays(activities), [activities]);
  const blocks = days.get(date) ?? [];
  const untimed = activities.filter((a) => !a.schedule && !a.completed);
  const searchFocus = useRef(false);
  const [viewDirection, setViewDirection] = useState(1);
  const [previousView, setPreviousView] = useState(view);
  if (previousView !== view) {
    const from = sections.findIndex((section) => section.id === previousView);
    const to = sections.findIndex((section) => section.id === view);
    setPreviousView(view);
    setViewDirection(to >= from ? 1 : -1);
  }
  function select(d: string) {
    setSelected(d === today ? null : d);
  }
  function notify(
    text: string,
    failed = false,
    action?: { label: string; onClick: () => void },
  ) {
    setToast({ text, failed, action });
  }
  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      window.TimeCraftNative?.onAppReady?.();
    });
    return () => window.cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("install") === "1") {
      params.delete("install");
      const query = params.toString();
      window.history.replaceState(
        null,
        "",
        window.location.pathname +
          (query ? "?" + query : "") +
          window.location.hash,
      );
    }
  }, []);
  useEffect(() => {
    if (!toast) return;
    const durationMs = toast.failed ? 6000 : toast.action ? 5200 : 3000;
    const timer = setTimeout(() => setToast(null), durationMs);
    return () => clearTimeout(timer);
  }, [toast]);
  function openSearch() {
    if (document.querySelector("dialog[open]")) return;
    if (currentView() === "kegiatan")
      document.getElementById("activity-search")?.focus();
    else {
      setFilter(0);
      setSearch("");
      searchFocus.current = true;
      location.hash = "kegiatan";
    }
  }
  useEffect(() => {
    function shortcut(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        openSearch();
      }
    }
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, []);
  const navigationKey = useRef(view);
  useEffect(() => {
    if (navigationKey.current !== view) {
      navigationKey.current = view;
      window.scrollTo(0, 0);
    }
    if (view === "kegiatan" && searchFocus.current) {
      document.getElementById("activity-search")?.focus();
      searchFocus.current = false;
    }
  }, [view]);

  function defaultSlot(d: string, start?: number, length = 60) {
    const from = d === today ? now.getHours() * 60 + now.getMinutes() : 480;
    const time = start ?? nextStart(days.get(d) ?? [], from, length);
    return { date: d, start: time, end: time + length };
  }
  const actions: Actions = {
    busy,
    onAdd: (start, length, untimed) =>
      setEditor({ slot: defaultSlot(date, start, length), untimed }),
    onEdit: (activity, scheduleNow = false) =>
      setEditor({
        activity,
        slot: activity.schedule ?? defaultSlot(date),
        untimed: !activity.schedule && !scheduleNow,
      }),
    onToggle: async (activity) => {
      try {
        await store.toggle(activity);
        notify(
          activity.completed
            ? "Kegiatan dibuka lagi."
            : "Kegiatan ditandai selesai.",
        );
      } catch (error) {
        notify(
          error instanceof Error ? error.message : "Status belum tersimpan.",
          true,
        );
      }
    },
  };
  function copyActivity(input: ActivityInput) {
    const next = input.schedule && shiftDay(input.schedule.date, 1);
    const slot =
      input.schedule && next && validDay(next)
        ? { ...input.schedule, date: next }
        : defaultSlot(date);
    setEditor({
      slot,
      title: input.title,
      note: input.note,
      untimed: !input.schedule,
    });
  }
  async function save(input: ActivityInput, id?: string) {
    await store.save(input, id);
    setEditor(null);
    setSearch("");
    if (input.schedule) {
      select(input.schedule.date);
      setFilter(0);
      if (view === "luang") location.hash = "beranda";
    } else if (view !== "luang") {
      setFilter(editor?.activity?.completed ? 3 : 2);
      location.hash = "kegiatan";
    }
    notify(id ? "Perubahan tersimpan." : "Kegiatan ditambahkan.");
  }
  async function saveSeries(
    entries: { input: ActivityInput; id?: string }[],
    notice: string,
  ) {
    await store.saveMany(entries);
    setEditor(null);
    setSearch("");
    const firstDate = entries[0]?.input.schedule?.date;
    if (firstDate) {
      select(firstDate);
      setFilter(0);
      if (view === "luang") location.hash = "beranda";
    }
    notify(notice);
  }
  async function removeMany(ids: readonly string[], notice: string) {
    await store.removeMany(ids);
    setEditor(null);
    notify(notice);
  }
  async function schedulePicked(selection: AutoFillSelection) {
    await store.save(
      {
        title: selection.title,
        note: selection.note,
        schedule: selection.schedule,
      },
      selection.existingId,
      true,
    );
    select(selection.schedule.date);
    notify(
      `“${selection.title}” masuk jadwal ${timeLabel(selection.schedule.start)}–${timeLabel(selection.schedule.end)}.`,
      false,
      {
        label: "Lihat Beranda",
        onClick: () => {
          select(selection.schedule.date);
          location.hash = "beranda";
          setToast(null);
        },
      },
    );
  }
  async function applyAutoPlan(entries: AutoFillSelection[]) {
    if (!entries.length) return;
    await store.saveMany(
      entries.map((entry) => ({
        id: entry.existingId,
        input: {
          title: entry.title,
          note: entry.note,
          schedule: entry.schedule,
        },
        markPicked: true,
      })),
    );
    const targetDate = entries[0].schedule.date;
    select(targetDate);
    notify(
      `${entries.length} kegiatan masuk jadwal ${dateLabel(targetDate, "brief")}.`,
      false,
      {
        label: "Lihat Beranda",
        onClick: () => {
          select(targetDate);
          location.hash = "beranda";
          setToast(null);
        },
      },
    );
  }
  function editPicked(selection: AutoFillSelection) {
    const existing = selection.existingId
      ? activities.find((item) => item.id === selection.existingId)
      : undefined;
    setEditor({
      activity: existing,
      title: existing ? undefined : selection.title,
      note: existing ? undefined : selection.note,
      slot: selection.schedule,
      untimed: false,
    });
  }
  async function handleInstall() {
    const result = await install.promptInstall();
    if (result === "accepted") {
      notify("TimeCraft berhasil dipasang di perangkat.");
      setPanel(null);
    }
  }
  async function signOut() {
    setLeaving(true);
    try {
      const { error } = await createClient().auth.signOut({ scope: "local" });
      if (error) throw error;
      window.location.replace("/login");
    } catch {
      setPanel(null);
      notify("Belum bisa keluar. Coba lagi sebentar.", true);
      setLeaving(false);
    }
  }
  const agenda = { date, now, blocks, days, actions, onSelect: select };
  const calendar = { date, today, days, onSelect: select };
  return (
    <div className="app">
      <a
        href="#konten"
        className="skip"
        onClick={(e) => {
          e.preventDefault();
          document.getElementById("konten")?.focus();
        }}
      >
        Langsung ke konten
      </a>
      <header className="topbar">
        <a href="#beranda" onClick={() => select(today)}>
          <Brand />
        </a>
        <div className="top-tools">
          <button
            className="search-open"
            title="Cari kegiatan"
            aria-label="Cari kegiatan"
            onClick={openSearch}
          >
            <Search size={19} />
            <span>Cari kegiatan</span>
            <kbd>Ctrl K</kbd>
          </button>
          <ThemeButton />
          <button
            className="profile"
            aria-label="Buka akun"
            onClick={() => setPanel("account")}
          >
            <span className="avatar">{avatar}</span>
            <span>
              {guest ? "Mode tamu" : userEmail.split("@")[0] || "Akun saya"}
            </span>
            <ChevronDown size={16} />
          </button>
        </div>
      </header>
      <nav aria-label="Menu utama" className="rail">
        {sections.map(({ id, label, Icon }) => (
          <a
            href={"#" + id}
            key={id}
            aria-current={view === id ? "page" : undefined}
            onClick={() => {
              if (id === "beranda") select(today);
              if (id === "kegiatan") {
                setFilter(0);
                setSearch("");
              }
            }}
          >
            <span>
              <Icon size={22} />
            </span>
            {label}
          </a>
        ))}
        <button className="rail-help" onClick={() => setPanel("help")}>
          <span>
            <CircleHelp size={21} />
          </span>
          Bantuan
        </button>
      </nav>
      <main
        className="sheet"
        data-view={view}
        id="konten"
        tabIndex={-1}
        aria-label={sections.find((section) => section.id === view)?.label}
      >
        <div key={view} className="view-transition" data-direction={viewDirection}>
        {store.syncError && (
          <div className="warning sync-error" role="alert">
            {store.syncError}{" "}
            <button className="text-action" onClick={store.refresh}>
              Coba lagi
            </button>
          </div>
        )}
        {view === "beranda" && (
          <>
            <Overview
              date={date}
              now={now}
              blocks={blocks}
              actions={actions}
              onFind={() => {
                location.hash = "luang";
              }}
            />
            <div className="overview-bottom">
              <div className="day-column">
                <Agenda {...agenda} />
                {untimed.length > 0 && (
                  <div className="unscheduled-bar">
                    <a
                      className="unscheduled-link"
                      href="#kegiatan"
                      onClick={() => {
                        setFilter(2);
                        setSearch("");
                      }}
                    >
                      <CalendarPlus size={19} />
                      <span>{untimed.length} belum dijadwalkan</span>
                      <ArrowRight size={18} />
                    </a>
                    <a className="btn light unscheduled-autofill" href="#luang">
                      <Dices size={17} />
                      Isi waktu luang
                    </a>
                  </div>
                )}
              </div>
              <MiniMonth {...calendar} />
            </div>
          </>
        )}
        {view === "kalender" && (
          <>
            <PlannerCalendar {...calendar} onAdd={() => actions.onAdd()} />
            <Agenda {...agenda} compact />
          </>
        )}
        {view === "kegiatan" && (
          <Collection
            actions={actions}
            activities={activities}
            filter={filter}
            setFilter={setFilter}
            search={search}
            setSearch={setSearch}
          />
        )}
        {view === "luang" && (
          <FreeTime
            date={date}
            now={now}
            blocks={blocks}
            untimed={untimed}
            lastPickedById={store.lastPickedById}
            busy={busy}
            onSelect={select}
            onAdd={actions.onAdd}
            onSchedulePicked={schedulePicked}
            onApplyPlan={applyAutoPlan}
            onEditPicked={editPicked}
          />
        )}
        </div>
      </main>

      {editor && (
        <Editor
          key={editor.activity?.id ?? "new"}
          draft={editor}
          activities={activities}
          days={days}
          busy={busy}
          onClose={() => setEditor(null)}
          onCopy={copyActivity}
          onSave={save}
          onSaveSeries={saveSeries}
          onRemove={async (a) => {
            await store.remove(a.id);
            setEditor(null);
            notify("Kegiatan dihapus.");
          }}
          onRemoveMany={removeMany}
        />
      )}
      {panel === "account" && (
        <Dialog
          title="Akun saya"
          className="account-panel"
          onClose={() => setPanel(null)}
          busy={leaving}
        >
          <div className="account-info">
            <span className="avatar" aria-hidden="true">{avatar}</span>
            <div>
              <strong>{guest ? "Mode tamu" : userEmail}</strong>
              <p>
                {guest
                  ? "Jadwal tamu cuma tersimpan di perangkat ini dan terpisah dari jadwal akun."
                  : "Pakai akun yang sama untuk menyinkronkan jadwal di perangkat lain."}
              </p>
            </div>
          </div>
          <div className="account-menu">
            <div>
              <Clock3 size={19} />
              Zona waktu
              <span>{localZone(now)}</span>
            </div>
            {install.canOffer && (
              <button onClick={() => setPanel("install")} disabled={leaving}>
                <Smartphone size={19} />
                Pasang atau unduh aplikasi
                <ChevronRight size={18} />
              </button>
            )}
            <button onClick={() => setPanel("help")} disabled={leaving}>
              <CircleHelp size={19} />
              Bantuan
              <ChevronRight size={18} />
            </button>
            {!guest && (
              <button className="destructive" onClick={signOut} disabled={leaving}>
                <LogOut size={19} />
                {leaving ? "Sedang keluar…" : "Keluar"}
              </button>
            )}
          </div>
          {guest && (
            <Link href="/login" className="btn primary">
              <LogIn size={18} />
              Masuk atau daftar
            </Link>
          )}
        </Dialog>
      )}
      {panel === "install" && install.canOffer && (
        <Dialog title="Pasang TimeCraft" onClose={() => setPanel(null)}>
          <p className="muted">
            {install.canPrompt
              ? "Pasang TimeCraft supaya bisa dibuka langsung dari layar utama atau desktop."
              : install.isIos
                ? "Di Safari, ketuk Bagikan lalu pilih Tambahkan ke Layar Utama."
                : "Di Chrome atau Edge, buka menu lalu pilih Instal aplikasi atau Tambahkan ke layar utama."}
          </p>
          <div className="form-actions">
            <DownloadLink />
            {install.canPrompt && (
              <button
                type="button"
                className="btn primary"
                data-focus
                onClick={handleInstall}
              >
                <Download size={17} />
                Pasang sekarang
              </button>
            )}
          </div>
        </Dialog>
      )}
      {panel === "help" && (
        <Dialog title="Cara mengatur jadwal" onClose={() => setPanel(null)}>
          <div className="help-list">
            <h3>1. Tambahkan kegiatan</h3>
            <p>
              Pilih tanggal di kalender, tekan Tambah kegiatan, lalu isi jam
              mulai dan selesai. Kalau jam selesai lebih awal, kegiatan berakhir
              besok.
            </p>
            <h3>2. Cari waktu yang cocok</h3>
            <p>
              Buka Waktu luang untuk mencari jeda yang cukup. Kalau belum yakin,
              matikan Jadwalkan kegiatan. Catatannya bisa kamu temukan lagi di
              Kegiatan.
            </p>
            <h3>3. Perbarui jadwal</h3>
            <p>
              Ketuk judul untuk mengubah jam, menyalin ke hari lain, atau
              menghapus kegiatan. Centang sendiri setelah selesai.
            </p>
            <p>
              {guest
                ? "Jadwal tamu cuma disimpan di perangkat ini, terpisah dari jadwal akun."
                : "Jadwal akun tersinkron antarperangkat dan memakai jam lokal."}
            </p>
          </div>
        </Dialog>
      )}
      {toast && (
        <div className="toast" role="status">
          {!toast.failed && <Check size={20} />}
          <span>{toast.text}</span>
          {toast.action && (
            <button
              type="button"
              className="toast-action"
              onClick={toast.action.onClick}
            >
              {toast.action.label}
            </button>
          )}
          <button
            className="icon-button"
            aria-label="Tutup notifikasi"
            onClick={() => setToast(null)}
          >
            <X size={17} />
          </button>
        </div>
      )}
    </div>
  );
}
