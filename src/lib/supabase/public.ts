import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { monitoringFetch } from "@/lib/monitoring/capture";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!url || !anonKey) {
  throw new Error("Faltan las variables públicas de Supabase.");
}

export const db: SupabaseClient = createClient(url, anonKey, {
  global: { fetch: monitoringFetch() },
  auth: { persistSession: false, autoRefreshToken: false },
});
