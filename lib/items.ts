import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient as createBrowserSupabaseClient } from "@/lib/supabase/client";
import type {
  Database,
  Item,
  NewItemInput,
  UpdateItemInput,
} from "@/types/database";

export type AppSupabaseClient = SupabaseClient<Database>;

const MAX_TITLE_LENGTH = 150;

function resolveClient(client?: AppSupabaseClient): AppSupabaseClient {
  return client ?? createBrowserSupabaseClient();
}

function normalizeTitle(rawTitle: string): string {
  const trimmed = rawTitle.trim();
  if (!trimmed) {
    throw new Error("Nama kegiatan nggak boleh kosong ya.");
  }
  if (trimmed.length > MAX_TITLE_LENGTH) {
    throw new Error(`Nama kegiatan maksimal ${MAX_TITLE_LENGTH} karakter ya.`);
  }
  return trimmed;
}

function normalizeNotes(rawNotes: string | null | undefined): string | null {
  if (rawNotes == null) {
    return null;
  }
  const trimmed = rawNotes.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function assertItemId(id: string): string {
  const trimmed = id.trim();
  if (!trimmed) {
    throw new Error("ID item tidak valid.");
  }
  return trimmed;
}

function throwFormattedItemError(
  error: { code?: string; message?: string },
  fallbackMessage: string,
): never {
  const code = error.code ?? "";
  const message = (error.message ?? "").toLowerCase();

  if (code === "42501" || message.includes("row-level security")) {
    throw new Error("Kamu nggak punya akses untuk mengubah data ini.");
  }
  if (code === "23514") {
    throw new Error("Format data kegiatan belum sesuai aturan.");
  }
  if (message.includes("jwt") || message.includes("not authenticated")) {
    throw new Error("Sesi login kamu sudah habis. Yuk masuk ulang dulu.");
  }

  throw new Error(fallbackMessage);
}

/**
 * Mengambil seluruh item milik pengguna yang sedang login, urut dari terbaru.
 */
export async function fetchItems(client?: AppSupabaseClient): Promise<Item[]> {
  const supabase = resolveClient(client);

  const rows: Item[] = [];
  const batchSize = 500;
  for (;;) {
    const { data, error } = await supabase
      .from("items")
      .select("*")
      .order("created_at", { ascending: false })
      .order("id")
      .range(rows.length, rows.length + batchSize - 1);
    if (error) throwFormattedItemError(error, "Jadwal belum bisa dimuat.");
    rows.push(...data);
    if (data.length < batchSize) return rows;
  }
}

/**
 * Menambahkan item baru dengan user_id otomatis dari sesi Supabase aktif.
 */
export async function createItem(
  input: NewItemInput,
  client?: AppSupabaseClient,
): Promise<Item> {
  const supabase = resolveClient(client);
  const title = normalizeTitle(input.title);
  const notes = normalizeNotes(input.notes);

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    throw new Error("Sesi login kamu sudah habis. Yuk masuk ulang dulu.");
  }

  const { data, error } = await supabase
    .from("items")
    .insert({
      user_id: user.id,
      title,
      notes,
      category: input.category,
      budget: input.budget ?? "bebas",
      duration: input.duration ?? "sedang",
      energy: input.energy ?? "normal",
      weather: input.weather ?? "bebas",
      ...(input.last_picked_at !== undefined
        ? { last_picked_at: input.last_picked_at }
        : {}),
    })
    .select("*")
    .single();

  if (error || !data) {
    throwFormattedItemError(error ?? {}, "Gagal menyimpan kegiatan baru.");
  }

  return data;
}

/**
 * Mengedit detail item (title, notes, category, budget, duration, energy, weather).
 */
export async function updateItem(
  id: string,
  input: UpdateItemInput,
  client?: AppSupabaseClient,
): Promise<Item> {
  const supabase = resolveClient(client);
  const itemId = assertItemId(id);

  const updates: Database["public"]["Tables"]["items"]["Update"] = {};

  if (input.title !== undefined) {
    updates.title = normalizeTitle(input.title);
  }
  if (input.notes !== undefined) {
    updates.notes = normalizeNotes(input.notes);
  }
  if (input.category !== undefined) {
    updates.category = input.category;
  }
  if (input.budget !== undefined) {
    updates.budget = input.budget;
  }
  if (input.duration !== undefined) {
    updates.duration = input.duration;
  }
  if (input.energy !== undefined) {
    updates.energy = input.energy;
  }
  if (input.weather !== undefined) {
    updates.weather = input.weather;
  }
  if (input.last_picked_at !== undefined) {
    updates.last_picked_at = input.last_picked_at;
  }

  if (Object.keys(updates).length === 0) {
    throw new Error("Nggak ada perubahan yang disimpan.");
  }

  const { data, error } = await supabase
    .from("items")
    .update(updates)
    .eq("id", itemId)
    .select("*")
    .single();

  if (error || !data) {
    throwFormattedItemError(error ?? {}, "Gagal memperbarui kegiatan.");
  }

  return data;
}

/**
 * Mengubah status selesai (is_completed) secara manual oleh pengguna.
 */
export async function toggleItemCompletion(
  id: string,
  isCompleted: boolean,
  client?: AppSupabaseClient,
): Promise<Item> {
  const supabase = resolveClient(client);
  const itemId = assertItemId(id);

  const { data, error } = await supabase
    .from("items")
    .update({ is_completed: isCompleted })
    .eq("id", itemId)
    .select("*")
    .single();

  if (error || !data) {
    throwFormattedItemError(error ?? {}, "Gagal mengubah status selesai.");
  }

  return data;
}

/**
 * Menghapus item berdasarkan id.
 */
export async function deleteItem(
  id: string,
  client?: AppSupabaseClient,
): Promise<void> {
  const supabase = resolveClient(client);
  const itemId = assertItemId(id);

  const { error } = await supabase
    .from("items")
    .delete()
    .eq("id", itemId)
    .select("id")
    .single();

  if (error) {
    throwFormattedItemError(error, "Gagal menghapus kegiatan.");
  }
}
