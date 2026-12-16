import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { Database } from "@/types/database";
import { getSupabaseConfig, SUPABASE_ENV_ERROR_MESSAGE } from "./env";

/**
 * Membuat Supabase client untuk Server Components, Server Actions, dan Route Handlers.
 * Selalu dipanggil per-request agar cookie session terisolasi antar pengguna.
 */
export async function createClient() {
  const { url, anonKey, isConfigured } = getSupabaseConfig();

  if (!isConfigured) {
    throw new Error(SUPABASE_ENV_ERROR_MESSAGE);
  }

  const cookieStore = await cookies();

  return createServerClient<Database>(url, anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          );
        } catch {
          // Server Component tidak dapat menulis cookie secara langsung.
          // Aman diabaikan karena middleware.ts menangani refresh token.
        }
      },
    },
  });
}
