import type { Item, NewItemInput } from "@/types/database";

export const localKey = "pilihin:guest:v1";
export function readLocal(): Item[] {
  try {
    const data = JSON.parse(localStorage.getItem(localKey) ?? "[]");
    if (
      Array.isArray(data) &&
      data.every(
        (row) =>
          row &&
          typeof row.id === "string" &&
          row.id &&
          typeof row.title === "string" &&
          (row.notes === null || typeof row.notes === "string") &&
          typeof row.is_completed === "boolean",
      )
    )
      return data;
  } catch {}
  throw new Error(
    "Daftar lokal nggak bisa dibaca. Pastikan penyimpanan browser aktif.",
  );
}
function save(items: Item[]) {
  try {
    localStorage.setItem(localKey, JSON.stringify(items));
  } catch {
    throw new Error("Gagal menyimpan. Cek ruang dan izin penyimpanan browser.");
  }
}
function edit(id: string, patch: Partial<Item>) {
  const items = readLocal();
  const index = items.findIndex((row) => row.id === id);
  if (index < 0) throw new Error("Kegiatan ini sudah dihapus.");
  const updated = { ...items[index], ...patch };
  items[index] = updated;
  save(items);
  return updated;
}

export const localItems = {
  createItem(input: NewItemInput) {
    const row: Item = {
      id: crypto.randomUUID(),
      user_id: "local",
      notes: null,
      budget: "bebas",
      energy: "normal",
      duration: "sedang",
      weather: "bebas",
      is_completed: false,
      last_picked_at: null,
      created_at: new Date().toISOString(),
      ...input,
    };
    save([row, ...readLocal()]);
    return row;
  },
  updateItem: edit,
  toggleItemCompletion: (id: string, done: boolean) =>
    edit(id, { is_completed: done }),
  deleteItem: (id: string) => save(readLocal().filter((row) => row.id !== id)),
};
