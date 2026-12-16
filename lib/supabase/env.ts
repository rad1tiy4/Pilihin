/**
 * Membaca dan memvalidasi konfigurasi environment Supabase dari .env.local.
 * Dipakai bersama oleh client, server, dan middleware agar tidak terjadi duplikasi logika.
 */
export function getSupabaseConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ?? "";
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ?? "";

  const isValidHttpUrl =
    url.startsWith("https://") || url.startsWith("http://");
  const isConfigured =
    isValidHttpUrl &&
    !url.includes("your_supabase_project_url") &&
    anonKey.length > 0 &&
    !anonKey.includes("your_supabase_anon_key");

  return {
    url,
    anonKey,
    isConfigured,
  };
}

export const SUPABASE_ENV_ERROR_MESSAGE =
  "Kredensial Supabase di .env.local belum diisi. Isi NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_ANON_KEY dari Dashboard Supabase terlebih dahulu.";
