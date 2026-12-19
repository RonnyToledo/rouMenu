// src/lib/supabase.ts
import { createClient as createSupabaseJsClient, SupabaseClient } from "@supabase/supabase-js";
import { createBrowserClient } from "@supabase/ssr";
import { monitoringFetch } from "@/lib/monitoring/capture";


const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  console.warn(
    "Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY"
  );
}

/**
 * Augment globalThis for TypeScript
 */
declare global {
  var __supabase_singleton__: SupabaseClient | undefined;
}

const isBrowser = typeof window !== "undefined";

/**
 * Única instancia de Auth en el navegador.
 * Nunca crear un segundo GoTrueClient por cada componente: todos comparten
 * cookies/storage y un refresh token rotativo.
 */
function createBrowserClientInstance(): SupabaseClient {
  return createBrowserClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    global: { fetch: monitoringFetch() },
  });
}

/**
 * En browser devuelve siempre el singleton. En servidor devuelve un cliente
 * público sin persistencia ni auto-refresh; las rutas autenticadas deben usar
 * createServerSupabaseClient() para leer cookies de la petición.
 */
function createClient(): SupabaseClient {
  if (!isBrowser) {
    return createSupabaseJsClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      global: { fetch: monitoringFetch() },
      auth: {
        autoRefreshToken: false,
        detectSessionInUrl: false,
        persistSession: false,
      },
    });
  }

  if (!globalThis.__supabase_singleton__) {
    globalThis.__supabase_singleton__ = createBrowserClientInstance();
  }

  return globalThis.__supabase_singleton__;
}

export const supabase: SupabaseClient = createClient();

/**
 * Función para crear un nuevo cliente (útil en algunos casos)
 */
export { createClient };
