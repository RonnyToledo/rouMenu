import { unstable_cache } from "next/cache";
import {
  createClient as createSupabaseClient,
  type SupabaseClient,
} from "@supabase/supabase-js";
// ⚠️ Ajusta al helper SSR de tu proyecto (el que usa cookies de sesión).
import { createClient as createServerClient } from "@/lib/core/supabase";
import { COMPARE_CURRENCY, slugToQuery } from "./format-fuse";
import type {
  OfferSort,
  Params,
  ProductOffer,
  RawParams,
  SavedLocation,
  SearchFilters,
  StoreLocation,
} from "@/types/fuse-product";

/**
 * Cliente anónimo: no lee cookies, así que sirve para páginas estáticas/ISR
 * y nunca mezcla contenido premium en cachés compartidos.
 */
function anonClient(): SupabaseClient {
  return createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
}

async function client(asUser: boolean): Promise<SupabaseClient> {
  return asUser
    ? ((await createServerClient()) as SupabaseClient)
    : anonClient();
}

function rpcArgs(f: SearchFilters) {
  return {
    p_q: f.q?.trim() || null,
    p_country: f.country ?? null,
    p_region: f.region ?? null,
    p_municipio: f.municipio ?? null,
    p_near_region: f.nearRegion ?? null,
    p_near_municipio: f.nearMunicipio ?? null,
    p_domicilio: f.domicilio ? true : null,
    p_only_available: !f.includeSoldOut,
    p_currency: f.currency ?? COMPARE_CURRENCY,
    p_min_sim: f.minSim ?? 0.3,
  };
}

type Opts = { limit?: number; offset?: number; asUser?: boolean };

/** Una fila por producto equivalente (escaparate / resultados de búsqueda). */
export async function getProductGroups(
  filters: SearchFilters,
  { limit = 12, offset = 0, asUser = false }: Opts = {},
): Promise<ProductOffer[]> {
  const supabase = await client(asUser);
  const { data, error } = await supabase.rpc("search_product_groups", {
    ...rpcArgs(filters),
    p_limit: limit,
    p_offset: offset,
  });
  if (error) {
    console.error("[productos] search_product_groups:", error.message);
    return [];
  }
  return (data ?? []) as ProductOffer[];
}

/** Una fila por oferta (comparación de un producto entre negocios). */
export async function getProductOffers(
  filters: SearchFilters,
  {
    sort = "relevancia",
    limit = 60,
    offset = 0,
    asUser = false,
  }: Opts & {
    sort?: OfferSort;
  } = {},
): Promise<ProductOffer[]> {
  const supabase = await client(asUser);
  const { data, error } = await supabase.rpc("search_product_offers", {
    ...rpcArgs(filters),
    p_sort: sort,
    p_limit: limit,
    p_offset: offset,
  });
  if (error) {
    console.error("[productos] search_product_offers:", error.message);
    return [];
  }
  return (data ?? []) as ProductOffer[];
}

/** Provincias y municipios con negocios activos (caché de 1 hora). */
export const getStoreLocations = unstable_cache(
  async (): Promise<StoreLocation[]> => {
    const { data, error } = await anonClient()
      .from("store_locations")
      .select("*")
      .order("region_name")
      .order("municipio");
    if (error) {
      console.error("[productos] store_locations:", error.message);
      return [];
    }
    return (data ?? []) as StoreLocation[];
  },
  ["store-locations"],
  { revalidate: 3600 },
);

/* ------------------------------------------------------------------ */
/* Parámetros de URL → filtros                                         */
/* ------------------------------------------------------------------ */

export function flatParams(sp: RawParams): Params {
  const out: Params = {};
  for (const [k, v] of Object.entries(sp)) out[k] = Array.isArray(v) ? v[0] : v;
  return out;
}

export function filtersFromParams(
  slug: string | undefined,
  sp: Params,
  saved: SavedLocation,
): SearchFilters {
  const region = sp.region || undefined;
  return {
    q: slug ? slugToQuery(slug) : sp.q,
    region,
    municipio: region ? sp.municipio || undefined : undefined,
    domicilio: sp.domicilio === "1",
    // En la comparación se muestran agotados (al final) salvo ?agotados=0.
    includeSoldOut: slug ? sp.agotados !== "0" : sp.agotados === "1",
    nearRegion: saved.region,
    nearMunicipio: saved.municipio,
    minSim: slug ? 0.45 : 0.3,
  };
}

export function sortFromParams(
  slug: string | undefined,
  sp: Params,
): OfferSort {
  const allowed: OfferSort[] = ["relevancia", "precio", "cercania"];
  const s = sp.orden as OfferSort | undefined;
  if (s && allowed.includes(s)) return s;
  return slug ? "precio" : "relevancia";
}
