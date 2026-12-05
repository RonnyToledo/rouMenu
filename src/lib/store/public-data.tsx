// lib/public-data.ts
import "server-only";
import { createClient } from "@supabase/supabase-js";
import { isPublicStoreActive } from "@/lib/store/public-stores";

const db = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  { auth: { persistSession: false } },
);

const head = { count: "exact", head: true } as const;
const STORE_ID_PATTERN = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export function uniqueStoreIds(
  ids: Array<string | null | undefined>,
): string[] {
  return [
    ...new Set(
      ids.filter(
        (id): id is string =>
          typeof id === "string" && STORE_ID_PATTERN.test(id),
      ),
    ),
  ];
}

function isPublicStore(
  store:
    | { active?: boolean | null; plan_vence?: string | null }
    | null
    | undefined,
  now = Date.now(),
) {
  return isPublicStoreActive(store, now);
}

function throwOnSupabaseError(
  operation: string,
  error: { message: string } | null,
) {
  if (!error) return;
  console.error(`[public-data] ${operation}: ${error.message}`);
  throw new Error(`No se pudo completar ${operation}: ${error.message}`);
}

function isPublicCategory(
  category:
    | { active?: boolean | null; premium?: boolean | null }
    | null
    | undefined,
  categoryId?: string | null,
) {
  if (!categoryId) return true;
  return Boolean(category?.active === true && category.premium !== true);
}

function isPublishedAt(publishAt: string | null | undefined, now = Date.now()) {
  return !publishAt || new Date(publishAt).getTime() <= now;
}

export async function getPlatformStats() {
  const now = new Date().toISOString();
  const [s, p, r] = await Promise.all([
    db
      .from("public_stores")
      .select("id", head)
      .eq("active", true)
      .or(`plan_vence.is.null,plan_vence.gt.${now}`),
    db
      .from("products")
      .select("id", head)
      .eq("visible", true)
      .or(`publish_at.is.null,publish_at.lte.${now}`),
    db.from("regions").select("id", head).eq("active", true),
  ]);
  throwOnSupabaseError("contar tiendas", s.error);
  throwOnSupabaseError("contar productos", p.error);
  throwOnSupabaseError("contar regiones", r.error);
  return {
    stores: s.count ?? 0,
    products: p.count ?? 0,
    regions: r.count ?? 0,
  };
}

export type SampleProduct = {
  id: string;
  title: string;
  store: string;
  verified: boolean;
  municipio: string | null;
  price: string | null;
  available: boolean;
};

export async function getSampleProducts(n = 3): Promise<SampleProduct[]> {
  const now = new Date().toISOString();
  const { data, error } = await db
    .from("products")
    .select(
      `product_id,title,publish_at,category_id,store_id,
       monedas(nombre),
       categories(active,premium),
       product_variants(price,stock,default_variant)`,
    )
    .eq("visible", true)
    .or(`publish_at.is.null,publish_at.lte.${now}`)
    .order("visitas", { ascending: false })
    .limit(100);
  throwOnSupabaseError("cargar productos de muestra", error);

  const storeIds = uniqueStoreIds(
    (data ?? []).map((product) => product.store_id),
  );
  const { data: stores, error: storesError } = storeIds.length
    ? await db
        .from("public_stores")
        .select("UUID,name,municipio,active,plan_vence,verified")
        .in("UUID", storeIds)
    : { data: [], error: null };
  throwOnSupabaseError("cargar tiendas de productos de muestra", storesError);
  const storesById = new Map(
    (stores ?? []).map((store) => [store.UUID, store]),
  );

  type ProductRow = {
    productId: string;
    product_id: string;
    store_id: string;
    title: string;
    publish_at: string | null;
    caja: string | null;
    category_id: string | null;
    storeId: string;
    monedas: { nombre: string | null } | null;
    categorias: { active: boolean | null; premium: boolean | null } | null;
    product_variants:
      | {
          price: number | string | null;
          stock: number | null;
          default_variant: boolean | null;
        }[]
      | null;
  };

  return ((data ?? []) as unknown as ProductRow[])
    .filter(
      (p) =>
        isPublishedAt(p.publish_at) &&
        isPublicStore(storesById.get(p.store_id)) &&
        isPublicCategory(p.categorias, p.category_id),
    )
    .slice(0, n)
    .map((p) => {
      const vs = p.product_variants ?? [];
      const v = vs.find((x) => x.default_variant) ?? vs[0];
      return {
        id: p.product_id,
        title: p.title,
        store: storesById.get(p.store_id)?.name || "",
        verified: storesById.get(p.store_id)?.verified ?? false,
        municipio: storesById.get(p.store_id)?.municipio || "",
        price:
          v?.price != null && p.monedas?.nombre
            ? `${v.price} ${p.monedas.nombre}`
            : null,
        available: vs.some((x) => (x?.stock || 0) > 0),
      };
    });
}
export type SearchSuggestions = {
  productos: string[];
  categorias: string[];
  tiendas: string[];
};

const uniq = (xs: (string | null | undefined)[], n: number) => {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const x of xs) {
    const t = x?.trim();
    if (!t || t.length > 40 || seen.has(t.toLowerCase())) continue;
    seen.add(t.toLowerCase());
    out.push(t);
    if (out.length === n) break;
  }
  return out;
};

export async function getSearchSuggestions(): Promise<SearchSuggestions> {
  const now = new Date().toISOString();
  const [p, c, s] = await Promise.all([
    db
      .from("products")
      .select(
        "title,publish_at,category_id,store_id,categories(active,premium)",
      )
      .eq("visible", true)
      .or(`publish_at.is.null,publish_at.lte.${now}`)
      .order("visitas", { ascending: false })
      .limit(100),
    db
      .from("categories")
      .select("name,store_id")
      .eq("active", true)
      .eq("premium", false)
      .order("visitas", { ascending: false })
      .limit(100),
    db
      .from("public_stores")
      .select("name")
      .eq("active", true)
      .or(`plan_vence.is.null,plan_vence.gt.${now}`)
      .order("name")
      .limit(8),
  ]);
  throwOnSupabaseError("cargar sugerencias de productos", p.error);
  throwOnSupabaseError("cargar sugerencias de categorías", c.error);
  throwOnSupabaseError("cargar sugerencias de tiendas", s.error);

  const storeIds = uniqueStoreIds([
    ...(p.data ?? []).map((product) => product.store_id),
    ...(c.data ?? []).map((category) => category.store_id),
  ]);
  const { data: stores, error: storesError } = storeIds.length
    ? await db
        .from("public_stores")
        .select("UUID,active,plan_vence")
        .in("UUID", storeIds)
    : { data: [], error: null };
  throwOnSupabaseError("cargar tiendas de sugerencias", storesError);
  const storesById = new Map(
    (stores ?? []).map((store) => [store.UUID, store]),
  );

  type ProductSuggestionRow = {
    title: string;
    publish_at: string | null;
    category_id: string | null;
    store_id: string;
    categorias: { active: boolean | null; premium: boolean | null } | null;
  };

  type CategorySuggestionRow = {
    name: string | null;
    storeId: string;
    store_id: string;
  };

  return {
    productos: uniq(
      ((p.data ?? []) as unknown as ProductSuggestionRow[])
        .filter(
          (r) =>
            isPublishedAt(r.publish_at) &&
            isPublicStore(storesById.get(r.store_id)) &&
            isPublicCategory(r.categorias, r.category_id),
        )
        .map((r) => r.title),
      6,
    ),
    categorias: uniq(
      ((c.data ?? []) as unknown as CategorySuggestionRow[])
        .filter((r) => isPublicStore(storesById.get(r.store_id)))
        .map((r) => r.name),
      6,
    ),
    tiendas: uniq(
      (s.data ?? []).map((r) => r.name),
      4,
    ),
  };
}
export type FeaturedStore = {
  name: string;
  verified: boolean;
  tipo: string | null;
  municipio: string | null;
  region: string | null;
  products: string[];
};
export async function getFeaturedStore() {
  const now = new Date().toISOString();
  const { data: store, error: storeError } = await db
    .from("public_stores")
    .select("UUID,name,verified,tipo,municipio,region")
    .eq("active", true)
    .or(`plan_vence.is.null,plan_vence.gt.${now}`)
    .order("name")
    .limit(1)
    .maybeSingle();
  throwOnSupabaseError("cargar tienda destacada", storeError);
  if (!store) return null;
  const { data: region, error: regionError } = store.region
    ? await db
        .from("regions")
        .select("name")
        .eq("region_code", store.region)
        .maybeSingle()
    : { data: null, error: null };
  throwOnSupabaseError("cargar región de tienda destacada", regionError);
  const { data: prods, error: productsError } = await db
    .from("products")
    .select("title,publish_at,category_id,categories(active,premium)")
    .eq("store_id", store.UUID)
    .eq("visible", true)
    .or(`publish_at.is.null,publish_at.lte.${now}`)
    .order("visitas", { ascending: false })
    .limit(100);
  throwOnSupabaseError(
    "cargar productos de la tienda destacada",
    productsError,
  );
  const publicProducts = (prods ?? []).filter((product) => {
    const category = Array.isArray(product.categories)
      ? product.categories[0]
      : product.categories;
    return (
      isPublishedAt(product.publish_at) &&
      isPublicCategory(category, product.category_id)
    );
  });
  return {
    name: store.name as string,
    verified: store.verified ?? false,
    tipo: store.tipo as string | null,
    municipio: store.municipio as string | null,
    region: region?.name ?? null,
    products: publicProducts.slice(0, 3).map((p) => p.title as string),
  };
}

// Visitas de la plataforma: últimos 7 días vs. los 7 anteriores
export async function getWeeklyVisits() {
  const since = new Date(Date.now() - 14 * 864e5).toISOString().slice(0, 10);
  const { data, error } = await db
    .from("public_store_traffic_daily")
    .select("day,day_visits")
    .gte("day", since);
  throwOnSupabaseError("cargar visitas semanales", error);
  if (!data?.length) return null;
  const byDay = new Map<string, number>();
  data.forEach((r) =>
    byDay.set(r.day, (byDay.get(r.day) ?? 0) + Number(r.day_visits)),
  );
  const days = [...byDay.keys()].sort();
  const cur = days.slice(-7).map((d) => byDay.get(d)!);
  const prev = days.slice(-14, -7).reduce((a, d) => a + byDay.get(d)!, 0);
  const sum = cur.reduce((a, b) => a + b, 0);
  return {
    bars: cur,
    change: prev ? Math.round(((sum - prev) / prev) * 100) : null,
  };
}
