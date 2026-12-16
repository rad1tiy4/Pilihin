"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";
import { CategoryTabs } from "@/components/CategoryTabs";
import { FilterBar } from "@/components/FilterBar";
import { ItemFormModal } from "@/components/ItemFormModal";
import { ItemList } from "@/components/ItemList";
import { Navbar } from "@/components/Navbar";
import { RandomizerModal } from "@/components/RandomizerModal";
import { createDefaultFilters } from "@/lib/constants";
import {
  createItem,
  deleteItem,
  fetchItems,
  markItemPicked,
  toggleItemCompletion,
  updateItem,
} from "@/lib/items";
import { createClient } from "@/lib/supabase/client";
import type {
  Category,
  FilterOptions,
  Item,
  ItemStatusFilter,
  NewItemInput,
} from "@/types/database";
import {
  filterCandidateItems,
  matchesBudget,
  matchesWeather,
  pickRandomItem,
} from "@/utils/randomizer";

interface PilihinDashboardProps {
  initialItems: Item[];
  userId: string;
  userEmail: string;
}

interface ToastState {
  id: number;
  message: string;
  tone: "success" | "error" | "info";
}

function itemMatchesContext(item: Item, filters: FilterOptions): boolean {
  if (!matchesBudget(item.budget, filters.budget)) return false;
  if (!matchesWeather(item.weather, filters.weather)) return false;
  if (filters.duration !== "semua" && item.duration !== filters.duration) {
    return false;
  }
  if (filters.energy !== "semua" && item.energy !== filters.energy) {
    return false;
  }
  return true;
}

export function PilihinDashboard({
  initialItems,
  userId,
  userEmail,
}: PilihinDashboardProps) {
  const [items, setItems] = useState<Item[]>(initialItems);
  const [filters, setFilters] = useState<FilterOptions>(() =>
    createDefaultFilters("makanan")
  );
  const [statusFilter, setStatusFilter] = useState<ItemStatusFilter>("belum");

  // Modal & loading states
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<Item | null>(null);
  const [isFormSubmitting, setIsFormSubmitting] = useState(false);
  const [busyItemId, setBusyItemId] = useState<string | null>(null);

  // Randomizer modal state
  const [isRandomizerOpen, setIsRandomizerOpen] = useState(false);
  const [pickedItem, setPickedItem] = useState<Item | null>(null);
  const [spinRunId, setSpinRunId] = useState(0);
  const [isConfirmingPick, setIsConfirmingPick] = useState(false);

  // Toast state
  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback(
    (message: string, tone: ToastState["tone"] = "success") => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
      setToast({ id: Date.now(), message, tone });
      toastTimerRef.current = setTimeout(() => {
        setToast(null);
      }, 3400);
    },
    []
  );

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  // Multi-device real-time sync (Supabase Realtime + focus/visibility refetch)
  useEffect(() => {
    let isMounted = true;
    const supabase = createClient();

    async function refreshFromCloud() {
      try {
        const latest = await fetchItems(supabase);
        if (isMounted) {
          setItems(latest);
        }
      } catch {
        // Biarkan data lokal tampil bila koneksi sedang putus sementara
      }
    }

    const channel = supabase
      .channel(`items-sync-${userId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "items",
          filter: `user_id=eq.${userId}`,
        },
        () => {
          void refreshFromCloud();
        }
      )
      .subscribe();

    function handleVisibilityOrFocus() {
      if (document.visibilityState === "visible") {
        void refreshFromCloud();
      }
    }

    window.addEventListener("focus", handleVisibilityOrFocus);
    document.addEventListener("visibilitychange", handleVisibilityOrFocus);

    return () => {
      isMounted = false;
      window.removeEventListener("focus", handleVisibilityOrFocus);
      document.removeEventListener("visibilitychange", handleVisibilityOrFocus);
      void supabase.removeChannel(channel);
    };
  }, [userId]);

  const pendingCounts = useMemo<Record<Category, number>>(() => {
    const counts: Record<Category, number> = {
      makanan: 0,
      tontonan: 0,
      tugas: 0,
      game: 0,
    };
    for (const item of items) {
      if (!item.is_completed) {
        counts[item.category] += 1;
      }
    }
    return counts;
  }, [items]);

  const categoryItems = useMemo(
    () => items.filter((item) => item.category === filters.category),
    [items, filters.category]
  );

  const contextMatchedItems = useMemo(
    () =>
      categoryItems.filter((item) => itemMatchesContext(item, filters)),
    [categoryItems, filters]
  );

  const statusCounts = useMemo<Record<ItemStatusFilter, number>>(() => {
    let belum = 0;
    let selesai = 0;
    for (const item of contextMatchedItems) {
      if (item.is_completed) {
        selesai += 1;
      } else {
        belum += 1;
      }
    }
    return {
      belum,
      selesai,
      semua: contextMatchedItems.length,
    };
  }, [contextMatchedItems]);

  const visibleItems = useMemo(() => {
    if (statusFilter === "belum") {
      return contextMatchedItems.filter((item) => !item.is_completed);
    }
    if (statusFilter === "selesai") {
      return contextMatchedItems.filter((item) => item.is_completed);
    }
    return contextMatchedItems;
  }, [contextMatchedItems, statusFilter]);

  const randomizerCandidates = useMemo(
    () => filterCandidateItems(items, filters),
    [items, filters]
  );

  const hasActiveFilters =
    filters.budget !== "semua" ||
    filters.duration !== "semua" ||
    filters.energy !== "semua" ||
    filters.weather !== "semua" ||
    Boolean(filters.avoidRecent);

  function handleSelectCategory(category: Category) {
    setFilters((prev) => ({ ...prev, category }));
  }

  function handleChangeFilter<K extends keyof FilterOptions>(
    key: K,
    value: FilterOptions[K]
  ) {
    setFilters((prev) => ({ ...prev, [key]: value }));
  }

  function handleResetFilters() {
    setFilters((prev) => createDefaultFilters(prev.category));
    setStatusFilter("belum");
  }

  function handleStartShuffle() {
    const result = pickRandomItem(items, filters);
    if (!result.item) {
      showToast(
        "Belum ada pilihan yang cocok dengan filter sekarang.",
        "info"
      );
      return;
    }
    setPickedItem(result.item);
    setSpinRunId((prev) => prev + 1);
    setIsRandomizerOpen(true);
  }

  function handleReroll() {
    const result = pickRandomItem(items, filters, {
      excludeId: pickedItem?.id ?? null,
    });
    if (!result.item) {
      setIsRandomizerOpen(false);
      showToast("Nggak ada kandidat lain yang tersisa.", "info");
      return;
    }
    setPickedItem(result.item);
    setSpinRunId((prev) => prev + 1);
  }

  async function handleConfirmPick(item: Item) {
    setIsConfirmingPick(true);
    try {
      const updated = await markItemPicked(item.id);
      setItems((prev) =>
        prev.map((row) => (row.id === updated.id ? updated : row))
      );
      setIsRandomizerOpen(false);
      setPickedItem(null);
      showToast(`Sip, gas "${updated.title}"! Waktu pilih dicatat.`);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Gagal mencatat pilihan.",
        "error"
      );
    } finally {
      setIsConfirmingPick(false);
    }
  }

  async function handleFormSubmit(
    payload: NewItemInput,
    editId: string | null
  ) {
    setIsFormSubmitting(true);
    try {
      if (editId) {
        const updated = await updateItem(editId, payload);
        setItems((prev) =>
          prev.map((row) => (row.id === updated.id ? updated : row))
        );
        setIsFormOpen(false);
        setEditingItem(null);
        setFilters((prev) => ({ ...prev, category: updated.category }));
        showToast("Perubahan pilihan disimpan.");
      } else {
        const created = await createItem(payload);
        setItems((prev) => [created, ...prev]);
        setIsFormOpen(false);
        setEditingItem(null);
        setFilters((prev) => ({ ...prev, category: created.category }));

        const matchesCurrent = itemMatchesContext(created, filters);
        if (matchesCurrent) {
          showToast("Sip! Pilihan baru berhasil disimpan.");
        } else {
          showToast(
            "Pilihan disimpan! (Lagi nggak muncul karena kena filter aktif.)",
            "info"
          );
        }
      }
    } finally {
      setIsFormSubmitting(false);
    }
  }

  async function handleToggleComplete(item: Item) {
    setBusyItemId(item.id);
    try {
      const updated = await toggleItemCompletion(item.id, !item.is_completed);
      setItems((prev) =>
        prev.map((row) => (row.id === updated.id ? updated : row))
      );
      showToast(
        updated.is_completed
          ? "Mantap, ditandai selesai!"
          : "Oke, balik ke daftar belum selesai."
      );
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Gagal mengubah status.",
        "error"
      );
    } finally {
      setBusyItemId(null);
    }
  }

  async function handleDeleteItem(item: Item) {
    setBusyItemId(item.id);
    try {
      await deleteItem(item.id);
      setItems((prev) => prev.filter((row) => row.id !== item.id));
      showToast("Pilihan dihapus dari daftar.");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Gagal menghapus pilihan.",
        "error"
      );
    } finally {
      setBusyItemId(null);
    }
  }

  return (
    <div className="flex min-h-screen flex-1 flex-col">
      <Navbar
        userEmail={userEmail}
        onAddClick={() => {
          setEditingItem(null);
          setIsFormOpen(true);
        }}
      />

      {/* Responsive Layout: 1 column mobile, 2 columns desktop */}
      <main className="mx-auto grid w-full max-w-5xl flex-1 grid-cols-1 items-start gap-6 px-4 py-6 md:grid-cols-12">
        {/* Left Column: Category Tabs + Filter + Shuffle CTA (sticky on desktop) */}
        <div className="space-y-4 md:sticky md:top-20 md:col-span-5">
          <CategoryTabs
            activeCategory={filters.category}
            pendingCounts={pendingCounts}
            onSelectCategory={handleSelectCategory}
          />
          <FilterBar
            filters={filters}
            matchingCount={randomizerCandidates.length}
            hasActiveFilters={hasActiveFilters}
            onChangeFilter={handleChangeFilter}
            onResetFilters={handleResetFilters}
            onShuffle={handleStartShuffle}
          />
        </div>

        {/* Right Column: Card-Based Item List */}
        <div className="md:col-span-7">
          <ItemList
            activeCategory={filters.category}
            items={visibleItems}
            totalCategoryItems={categoryItems.length}
            statusFilter={statusFilter}
            statusCounts={statusCounts}
            hasActiveContextFilters={hasActiveFilters}
            busyItemId={busyItemId}
            onStatusFilterChange={setStatusFilter}
            onToggleComplete={handleToggleComplete}
            onEditItem={(item) => {
              setEditingItem(item);
              setIsFormOpen(true);
            }}
            onDeleteItem={handleDeleteItem}
            onAddNewClick={() => {
              setEditingItem(null);
              setIsFormOpen(true);
            }}
            onResetFilters={handleResetFilters}
          />
        </div>
      </main>

      {/* Modals */}
      <RandomizerModal
        isOpen={isRandomizerOpen}
        resultItem={pickedItem}
        candidates={randomizerCandidates}
        spinRunId={spinRunId}
        isConfirming={isConfirmingPick}
        onConfirmPick={handleConfirmPick}
        onReroll={handleReroll}
        onClose={() => {
          if (!isConfirmingPick) {
            setIsRandomizerOpen(false);
          }
        }}
      />

      <ItemFormModal
        isOpen={isFormOpen}
        initialItem={editingItem}
        defaultCategory={filters.category}
        isSubmitting={isFormSubmitting}
        onSubmit={handleFormSubmit}
        onClose={() => {
          if (!isFormSubmitting) {
            setIsFormOpen(false);
            setEditingItem(null);
          }
        }}
      />

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 left-1/2 z-50 flex w-[calc(100%-2rem)] max-w-md -translate-x-1/2 items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-white px-4 py-3 text-sm font-medium text-zinc-900 shadow-xl dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
        >
          <div className="flex min-w-0 items-center gap-2.5">
            {toast.tone === "error" ? (
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-500 dark:text-rose-400" />
            ) : toast.tone === "info" ? (
              <Info className="h-4 w-4 shrink-0 text-amber-500 dark:text-amber-300" />
            ) : (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500 dark:text-emerald-400" />
            )}
            <span className="break-words text-xs sm:text-sm">
              {toast.message}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Tutup notifikasi"
            className="inline-flex h-[44px] w-[44px] -my-1.5 -mr-2 shrink-0 items-center justify-center rounded-xl text-zinc-400 hover:bg-stone-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}
