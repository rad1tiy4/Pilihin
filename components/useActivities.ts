"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import * as cloud from "@/lib/items";
import { localItems, localKey, readLocal } from "@/lib/local-items";
import {
  toActivity,
  toFields,
  type Activity,
  type ActivityInput,
} from "@/lib/planner";
import type { Item } from "@/types/database";

export function useActivities(initialItems: Item[], userId: string | null) {
  const [items, setItems] = useState<Item[]>(() => {
    if (userId) return initialItems;
    if (typeof window !== "undefined") {
      try {
        return readLocal();
      } catch {
        return initialItems;
      }
    }
    return initialItems;
  });
  const [loading, setLoading] = useState(false);
  const [syncError, setSyncError] = useState("");
  const [busy, setBusy] = useState(false);
  const revision = useRef(0);
  const writing = useRef(false);
  const refreshPending = useRef(false);
  const storage = userId ? cloud : localItems;

  const refresh = useCallback(async () => {
    if (writing.current) {
      refreshPending.current = true;
      return;
    }
    const current = ++revision.current;
    try {
      const rows = userId ? await cloud.fetchItems() : readLocal();
      if (current !== revision.current) return;
      setItems(rows);
      setSyncError("");
    } catch {
      if (current === revision.current)
        setSyncError(
          userId
            ? "Jadwal belum tersinkron. Cek koneksi kamu."
            : "Penyimpanan lokal nggak bisa dibaca. Cek izin browser.",
        );
    } finally {
      if (current === revision.current) setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    const onFocus = () => {
      if (document.visibilityState === "visible") void refresh();
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key === localKey || !event.key) void refresh();
    };
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onFocus);
    let cleanup: () => void;
    if (userId) {
      const client = createClient();
      const channel = client
        .channel("planner-" + userId)
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "items",
            filter: "user_id=eq." + userId,
          },
          () => {
            void refresh();
          },
        )
        .subscribe((status) => {
          if (status === "SUBSCRIBED") void refresh();
        });
      const {
        data: { subscription },
      } = client.auth.onAuthStateChange((event, session) => {
        if (event === "SIGNED_OUT") window.location.replace("/login");
        else if (session && session.user.id !== userId)
          window.location.replace("/");
      });
      cleanup = () => {
        subscription.unsubscribe();
        void client.removeChannel(channel);
      };
    } else {
      window.addEventListener("storage", onStorage);
      cleanup = () => {
        window.removeEventListener("storage", onStorage);
      };
    }
    return () => {
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onFocus);
      cleanup();
    };
  }, [refresh, userId]);

  // Do not allow a slower refetch to overwrite the result of a newer edit.
  async function write(action: () => Promise<Item | string>) {
    if (writing.current)
      throw new Error("Tunggu sebentar, perubahan masih disimpan.");
    writing.current = true;
    revision.current++;
    setBusy(true);
    try {
      const row = await action();
      setItems((previous) => {
        if (typeof row === "string")
          return previous.filter((item) => item.id !== row);
        if (previous.some((item) => item.id === row.id))
          return previous.map((item) => (item.id === row.id ? row : item));
        return [row, ...previous];
      });
    } catch (error) {
      if (error instanceof Error && !/fetch|network/i.test(error.message))
        throw error;
      throw new Error("Perubahan belum tersimpan. Cek koneksi dan coba lagi.");
    } finally {
      writing.current = false;
      setBusy(false);
      if (refreshPending.current) {
        refreshPending.current = false;
        void refresh();
      }
    }
  }

  const activities = useMemo(() => items.map(toActivity), [items]);
  const lastPickedById = useMemo(
    () => new Map(items.map((item) => [item.id, item.last_picked_at])),
    [items],
  );

  function mergeRows(previous: Item[], rows: readonly Item[]) {
    const byId = new Map(rows.map((row) => [row.id, row]));
    const next = previous.map((item) => byId.get(item.id) ?? item);
    for (const row of rows) {
      if (!previous.some((item) => item.id === row.id)) next.unshift(row);
    }
    return next;
  }

  async function saveMany(
    entries: readonly {
      input: ActivityInput;
      id?: string;
      markPicked?: boolean;
    }[],
  ) {
    if (!entries.length) return;
    if (writing.current)
      throw new Error("Tunggu sebentar, perubahan masih disimpan.");
    const prepared = entries.map((entry) => ({
      ...entry,
      fields: toFields(entry.input),
    }));
    writing.current = true;
    revision.current++;
    setBusy(true);
    const updatedRows: Item[] = [];
    try {
      const nowIso = new Date().toISOString();
      for (const entry of prepared) {
        const fields = entry.markPicked
          ? { ...entry.fields, last_picked_at: nowIso }
          : entry.fields;
        const row = entry.id
          ? await storage.updateItem(entry.id, fields)
          : await storage.createItem({ ...fields, category: "tugas" });
        updatedRows.push(row);
      }
      setItems((previous) => mergeRows(previous, updatedRows));
    } catch (error) {
      if (updatedRows.length > 0) {
        setItems((previous) => mergeRows(previous, updatedRows));
        refreshPending.current = true;
      }
      if (error instanceof Error && !/fetch|network/i.test(error.message))
        throw error;
      throw new Error("Perubahan belum tersimpan. Cek koneksi dan coba lagi.");
    } finally {
      writing.current = false;
      setBusy(false);
      if (refreshPending.current) {
        refreshPending.current = false;
        void refresh();
      }
    }
  }

  async function removeMany(ids: readonly string[]) {
    if (!ids.length) return;
    if (writing.current)
      throw new Error("Tunggu sebentar, perubahan masih disimpan.");
    writing.current = true;
    revision.current++;
    setBusy(true);
    const removed = new Set<string>();
    try {
      for (const id of ids) {
        await storage.deleteItem(id);
        removed.add(id);
      }
      setItems((previous) => previous.filter((item) => !removed.has(item.id)));
    } catch (error) {
      if (removed.size > 0) {
        setItems((previous) =>
          previous.filter((item) => !removed.has(item.id)),
        );
        refreshPending.current = true;
      }
      if (error instanceof Error && !/fetch|network/i.test(error.message))
        throw error;
      throw new Error("Sebagian jadwal belum terhapus. Cek koneksi dan coba lagi.");
    } finally {
      writing.current = false;
      setBusy(false);
      if (refreshPending.current) {
        refreshPending.current = false;
        void refresh();
      }
    }
  }

  return {
    activities,
    lastPickedById,
    busy,
    loading,
    syncError,
    refresh,
    save: (input: ActivityInput, id?: string, markPicked = false) =>
      write(async () => {
        const fields = toFields(input);
        const payload = markPicked
          ? { ...fields, last_picked_at: new Date().toISOString() }
          : fields;
        return id
          ? storage.updateItem(id, payload)
          : storage.createItem({ ...payload, category: "tugas" });
      }),
    saveMany,
    removeMany,
    toggle: (activity: Activity) =>
      write(async () =>
        storage.toggleItemCompletion(activity.id, !activity.completed),
      ),
    remove: (id: string) =>
      write(async () => {
        await storage.deleteItem(id);
        return id;
      }),
  };
}
