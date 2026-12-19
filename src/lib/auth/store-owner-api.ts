import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";
import type { AppState } from "@/types/InitialStatus";
import { getStoreShell } from "@/lib/store/storeData";

type StoreOwnerResult =
  | { ok: true; store: AppState; client: SupabaseClient }
  | { ok: false; response: NextResponse };

function privateError(message: string, status: number): NextResponse {
  return NextResponse.json(
    { error: message },
    { status, headers: { "Cache-Control": "private, no-store" } },
  );
}

export async function authenticateStoreOwner(
  request: NextRequest,
  shop: string,
): Promise<StoreOwnerResult> {
  const authorization = request.headers.get("authorization")?.trim() ?? "";
  const match = /^Bearer\s+(\S+)$/i.exec(authorization);
  if (!match) {
    return {
      ok: false,
      response: privateError("Bearer access token required", 401),
    };
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) {
    return {
      ok: false,
      response: privateError("Authentication is not configured", 500),
    };
  }

  const client = createClient(url, anonKey, {
    global: { headers: { Authorization: `Bearer ${match[1]}` } },
    auth: {
      autoRefreshToken: false,
      detectSessionInUrl: false,
      persistSession: false,
    },
  });
  const {
    data: { user },
    error,
  } = await client.auth.getUser(match[1]);

  if (error || !user) {
    return {
      ok: false,
      response: privateError("Invalid access token", 401),
    };
  }

  const store = await getStoreShell(shop);
  if (!store) {
    return { ok: false, response: privateError("Store not found", 404) };
  }

  const editorId = store.Editor || (store as unknown as { editor_id?: string }).editor_id;
  if (editorId !== user.id) {
    return { ok: false, response: privateError("Forbidden", 403) };
  }

  return { ok: true, store, client };
}
