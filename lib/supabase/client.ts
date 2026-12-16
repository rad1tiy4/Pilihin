import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "@/types/database";
import { getSupabaseConfig, SUPABASE_ENV_ERROR_MESSAGE } from "./env";

/**
 * Membuat Supabase client untuk komponen browser ('use client').
 */
export function createClient() {
  const { url, anonKey, isConfigured } = getSupabaseConfig();

  if (!isConfigured) {
    throw new Error(SUPABASE_ENV_ERROR_MESSAGE);
  }

  return createBrowserClient<Database>(url, anonKey);
}
