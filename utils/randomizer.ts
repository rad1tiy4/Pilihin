import type { Budget, FilterOptions, Item, Weather } from "@/types/database";

export const TWENTY_FOUR_HOURS_MS = 24 * 60 * 60 * 1000;
export const DEFAULT_PICK_WEIGHT = 1.0;
export const RECENT_PICK_WEIGHT = 0.2;

export interface RandomizerOptions {
  excludeId?: string | null;
  now?: Date;
  randomFn?: () => number;
}

export interface RandomizerResult {
  item: Item | null;
  candidates: Item[];
  pool: Item[];
  excludedPrevious: boolean;
  avoidedRecent: boolean;
}

/**
 * Aturan pencocokan budget:
 * - gratis -> hanya item 'gratis'
 * - hemat  -> item 'gratis' dan 'hemat'
 * - bebas / semua -> semua budget lolos
 */
export function matchesBudget(
  itemBudget: Budget,
  filterBudget: Budget | "semua"
): boolean {
  if (filterBudget === "semua" || filterBudget === "bebas") {
    return true;
  }
  if (filterBudget === "hemat") {
    return itemBudget === "gratis" || itemBudget === "hemat";
  }
  return itemBudget === "gratis";
}

/**
 * Aturan pencocokan cuaca:
 * - cerah / hujan -> cocok dengan tag tersebut ATAU 'bebas'
 * - semua / bebas -> semua cuaca lolos
 */
export function matchesWeather(
  itemWeather: Weather,
  filterWeather: Weather | "semua"
): boolean {
  if (filterWeather === "semua" || filterWeather === "bebas") {
    return true;
  }
  return itemWeather === filterWeather || itemWeather === "bebas";
}

/**
 * Menyaring item yang belum selesai (is_completed === false) sesuai kategori & konteks aktif.
 */
export function filterCandidateItems(
  items: readonly Item[],
  filters: FilterOptions
): Item[] {
  return items.filter((item) => {
    if (item.category !== filters.category || item.is_completed) {
      return false;
    }
    if (!matchesBudget(item.budget, filters.budget)) {
      return false;
    }
    if (!matchesWeather(item.weather, filters.weather)) {
      return false;
    }
    if (filters.duration !== "semua" && item.duration !== filters.duration) {
      return false;
    }
    if (filters.energy !== "semua" && item.energy !== filters.energy) {
      return false;
    }
    return true;
  });
}

/**
 * Mengecek apakah item dipilih dalam 24 jam terakhir.
 */
export function isRecentlyPicked(
  item: Pick<Item, "last_picked_at">,
  now: Date = new Date()
): boolean {
  if (!item.last_picked_at) {
    return false;
  }
  const pickedTime = Date.parse(item.last_picked_at);
  if (Number.isNaN(pickedTime)) {
    return false;
  }
  const elapsedMs = now.getTime() - pickedTime;
  return elapsedMs < TWENTY_FOUR_HOURS_MS;
}

/**
 * Menghitung bobot peluang item (anti-bosen 24 jam: 0.2, lainnya: 1.0).
 */
export function getItemWeight(
  item: Pick<Item, "last_picked_at">,
  now: Date = new Date()
): number {
  return isRecentlyPicked(item, now) ? RECENT_PICK_WEIGHT : DEFAULT_PICK_WEIGHT;
}

/**
 * Memilih satu item secara acak berbobot dari daftar kandidat yang sudah disiapkan.
 */
export function selectWeightedItem(
  candidates: readonly Item[],
  now: Date = new Date(),
  randomFn: () => number = Math.random
): Item | null {
  if (candidates.length === 0) {
    return null;
  }
  if (candidates.length === 1) {
    return candidates[0];
  }

  const weights = candidates.map((item) => getItemWeight(item, now));
  const totalWeight = weights.reduce((sum, weight) => sum + weight, 0);

  if (totalWeight <= 0) {
    return candidates[0];
  }

  const roll = Math.min(Math.max(randomFn(), 0), 0.999999999999) * totalWeight;
  let cumulative = 0;

  for (let i = 0; i < candidates.length; i += 1) {
    cumulative += weights[i];
    if (roll < cumulative) {
      return candidates[i];
    }
  }

  return candidates[candidates.length - 1];
}

/**
 * Mesin pengacak utama:
 * 1. Filter item valid (belum selesai + cocok konteks).
 * 2. Kecualikan item yang baru ditolak saat Reroll jika kandidat lain masih tersedia.
 * 3. Jika avoidRecent aktif, lewati item 24 jam terakhir bila masih ada opsi lain.
 * 4. Pilih 1 hasil dengan weighted random selection.
 */
export function pickRandomItem(
  items: readonly Item[],
  filters: FilterOptions,
  options: RandomizerOptions = {}
): RandomizerResult {
  const now = options.now ?? new Date();
  const randomFn = options.randomFn ?? Math.random;
  const excludeId = options.excludeId ?? null;

  const candidates = filterCandidateItems(items, filters);

  if (candidates.length === 0) {
    return {
      item: null,
      candidates: [],
      pool: [],
      excludedPrevious: false,
      avoidedRecent: false,
    };
  }

  let pool = candidates;
  let excludedPrevious = false;

  if (excludeId && pool.length > 1) {
    const withoutRejected = pool.filter((item) => item.id !== excludeId);
    if (withoutRejected.length > 0 && withoutRejected.length < pool.length) {
      pool = withoutRejected;
      excludedPrevious = true;
    }
  }

  let avoidedRecent = false;
  if (filters.avoidRecent) {
    const nonRecentPool = pool.filter((item) => !isRecentlyPicked(item, now));
    if (nonRecentPool.length > 0) {
      pool = nonRecentPool;
      avoidedRecent = true;
    }
  }

  const picked = selectWeightedItem(pool, now, randomFn);

  return {
    item: picked,
    candidates,
    pool,
    excludedPrevious,
    avoidedRecent,
  };
}
