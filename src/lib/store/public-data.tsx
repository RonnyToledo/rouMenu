import "server-only";

import { createClient } from "@supabase/supabase-js";

const db = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  {
    auth: {
      persistSession: false,
    },
  },
);

const head = {
  count: "exact",
  head: true,
} as const;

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

// La visibilidad pública utiliza los campos del esquema canónico.
type PublicStore = {
  active?: boolean | null;
  plan_expires_at?: string | null;
};

function isPublicStore(
  store: PublicStore | null | undefined,
  now = Date.now(),
) {
  if (!store || store.active !== true) return false;

  return (
    !store.plan_expires_at || new Date(store.plan_expires_at).getTime() > now
  );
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

// ------------------------------------------------------
// Estadísticas públicas
// ------------------------------------------------------

export async function getPlatformStats() {
  const now = new Date().toISOString();

  const [s, p, r] = await Promise.all([
    db
      .from("stores")
      .select("id", head)
      .eq("active", true)
      .or(`plan_expires_at.is.null,plan_expires_at.gt.${now}`),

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

// ------------------------------------------------------
// Productos de muestra
// ------------------------------------------------------

export type SampleProduct = {
  id: string;
  title: string;
  store: string;
  verified: boolean;
  municipio: string | null;
  price: string | null;
  available: boolean;
};

type ProductVariantRow = {
  price: number | string | null;
  stock: number | null;
  default_variant: boolean | null;
};

type ProductSampleRow = {
  product_id: string;
  store_id: string;
  title: string;
  publish_at: string | null;
  category_id: string | null;

  monedas: { nombre: string | null } | { nombre: string | null }[] | null;

  categories:
    | { active: boolean | null; premium: boolean | null }
    | { active: boolean | null; premium: boolean | null }[]
    | null;

  product_variants: ProductVariantRow[] | null;
};

type StoreSampleRow = {
  id_uuid: string;
  name: string | null;
  municipality: string | null;
  active: boolean | null;
  plan_expires_at: string | null;
  verified: boolean | null;
};

function firstRelation<T>(relation: T | T[] | null | undefined): T | null {
  if (!relation) return null;

  return Array.isArray(relation) ? (relation[0] ?? null) : relation;
}

export async function getSampleProducts(n = 3): Promise<SampleProduct[]> {
  const now = new Date().toISOString();

  const { data, error } = await db
    .from("products")
    .select(
      `
        product_id,
        title,
        publish_at,
        category_id,
        store_id,
        monedas(nombre),
        categories(active,premium),
        product_variants(price,stock,default_variant)
      `,
    )
    .eq("visible", true)
    .or(`publish_at.is.null,publish_at.lte.${now}`)
    .order("visitas", { ascending: false })
    .limit(100);

  throwOnSupabaseError("cargar productos de muestra", error);

  const products = (data ?? []) as unknown as ProductSampleRow[];

  const storeIds = uniqueStoreIds(products.map((product) => product.store_id));

  const { data: stores, error: storesError } = storeIds.length
    ? await db
        .from("stores")
        .select("id_uuid,name,municipality,active,plan_expires_at,verified")
        .in("id_uuid", storeIds)
    : { data: [], error: null };

  throwOnSupabaseError("cargar tiendas de productos de muestra", storesError);

  const storesById = new Map(
    ((stores ?? []) as StoreSampleRow[]).map((store) => [store.id_uuid, store]),
  );

  return products
    .filter((product) => {
      const store = storesById.get(product.store_id);
      const category = firstRelation(product.categories);

      return (
        isPublishedAt(product.publish_at) &&
        isPublicStore(store) &&
        isPublicCategory(category, product.category_id)
      );
    })
    .slice(0, n)
    .map((product) => {
      const variants = product.product_variants ?? [];

      const variant =
        variants.find((item) => item.default_variant) ?? variants[0];

      const store = storesById.get(product.store_id);
      const currency = firstRelation(product.monedas);

      return {
        id: product.product_id,
        title: product.title,
        store: store?.name ?? "",
        verified: store?.verified ?? false,
        municipio: store?.municipality ?? null,

        price:
          variant?.price != null && currency?.nombre
            ? `${variant.price} ${currency.nombre}`
            : null,

        available: variants.some((item) => (item.stock ?? 0) > 0),
      };
    });
}

// ------------------------------------------------------
// Sugerencias del buscador
// ------------------------------------------------------

export type SearchSuggestions = {
  productos: string[];
  categorias: string[];
  tiendas: string[];
};

const uniq = (xs: (string | null | undefined)[], n: number) => {
  const seen = new Set<string>();
  const out: string[] = [];

  for (const x of xs) {
    const value = x?.trim();

    if (!value || value.length > 40 || seen.has(value.toLowerCase())) {
      continue;
    }

    seen.add(value.toLowerCase());
    out.push(value);

    if (out.length === n) break;
  }

  return out;
};

type ProductSuggestionRow = {
  title: string;
  publish_at: string | null;
  category_id: string | null;
  store_id: string;

  categories:
    | { active: boolean | null; premium: boolean | null }
    | { active: boolean | null; premium: boolean | null }[]
    | null;
};

type CategorySuggestionRow = {
  name: string | null;
  store_id: string;
  active: boolean | null;
  premium: boolean | null;
};

type StoreSuggestionRow = {
  name: string | null;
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
      .select("name,store_id,active,premium")
      .eq("active", true)
      .eq("premium", false)
      .order("visitas", { ascending: false })
      .limit(100),

    db
      .from("stores")
      .select("name")
      .eq("active", true)
      .or(`plan_expires_at.is.null,plan_expires_at.gt.${now}`)
      .order("name")
      .limit(8),
  ]);

  throwOnSupabaseError("cargar sugerencias de productos", p.error);

  throwOnSupabaseError("cargar sugerencias de categorías", c.error);

  throwOnSupabaseError("cargar sugerencias de tiendas", s.error);

  const productRows = (p.data ?? []) as unknown as ProductSuggestionRow[];
  const categoryRows = (c.data ?? []) as CategorySuggestionRow[];

  const storeIds = uniqueStoreIds([
    ...productRows.map((product) => product.store_id),
    ...categoryRows.map((category) => category.store_id),
  ]);

  const { data: stores, error: storesError } = storeIds.length
    ? await db
        .from("stores")
        .select("id_uuid,active,plan_expires_at")
        .in("id_uuid", storeIds)
    : { data: [], error: null };

  throwOnSupabaseError("cargar tiendas de sugerencias", storesError);

  const storesById = new Map(
    (stores ?? []).map((store) => [store.id_uuid, store]),
  );

  return {
    productos: uniq(
      productRows
        .filter((row) => {
          const category = firstRelation(row.categories);

          return (
            isPublishedAt(row.publish_at) &&
            isPublicStore(storesById.get(row.store_id)) &&
            isPublicCategory(category, row.category_id)
          );
        })
        .map((row) => row.title),
      6,
    ),

    categorias: uniq(
      categoryRows
        .filter(
          (row) =>
            row.active === true &&
            row.premium !== true &&
            isPublicStore(storesById.get(row.store_id)),
        )
        .map((row) => row.name),
      6,
    ),

    tiendas: uniq(
      ((s.data ?? []) as StoreSuggestionRow[]).map((row) => row.name),
      4,
    ),
  };
}

// ------------------------------------------------------
// Tienda destacada
// ------------------------------------------------------

export type FeaturedStore = {
  name: string;
  verified: boolean;
  tipo: string | null;
  municipio: string | null;
  region: string | null;
  products: string[];
};

export async function getFeaturedStore(): Promise<FeaturedStore | null> {
  const now = new Date().toISOString();

  const { data: store, error: storeError } = await db
    .from("stores")
    .select("id_uuid,name,verified,category_type,municipality,region_code")
    .eq("active", true)
    .or(`plan_expires_at.is.null,plan_expires_at.gt.${now}`)
    .order("name")
    .limit(1)
    .maybeSingle();

  throwOnSupabaseError("cargar tienda destacada", storeError);

  if (!store) return null;

  const { data: region, error: regionError } = store.region_code
    ? await db
        .from("regions")
        .select("name")
        .eq("region_code", store.region_code)
        .maybeSingle()
    : { data: null, error: null };

  throwOnSupabaseError("cargar región de tienda destacada", regionError);

  const { data: products, error: productsError } = await db
    .from("products")
    .select("title,publish_at,category_id,categories(active,premium)")
    .eq("store_id", store.id_uuid)
    .eq("visible", true)
    .or(`publish_at.is.null,publish_at.lte.${now}`)
    .order("visitas", { ascending: false })
    .limit(100);

  throwOnSupabaseError(
    "cargar productos de la tienda destacada",
    productsError,
  );

  const publicProducts = (products ?? []).filter((product) => {
    const category = firstRelation(product.categories);

    return (
      isPublishedAt(product.publish_at) &&
      isPublicCategory(category, product.category_id)
    );
  });

  return {
    name: store.name ?? "",
    verified: store.verified ?? false,

    // Compatibilidad con el contrato de la interfaz.
    tipo: store.category_type ?? null,
    municipio: store.municipality ?? null,

    region: region?.name ?? null,

    products: publicProducts.slice(0, 3).map((product) => product.title ?? ""),
  };
}

// ------------------------------------------------------
// Visitas de la plataforma: últimos 7 días vs. los 7 anteriores
// ------------------------------------------------------

export async function getWeeklyVisits() {
  const since = new Date(Date.now() - 14 * 864e5).toISOString().slice(0, 10);

  const { data, error } = await db
    .from("public_store_traffic_daily")
    .select("day,day_visits")
    .gte("day", since);

  throwOnSupabaseError("cargar visitas semanales", error);

  if (!data?.length) return null;

  const byDay = new Map<string, number>();

  data.forEach((row) =>
    byDay.set(row.day, (byDay.get(row.day) ?? 0) + Number(row.day_visits)),
  );

  const days = [...byDay.keys()].sort();

  const current = days.slice(-7).map((day) => byDay.get(day)!);

  const previous = days
    .slice(-14, -7)
    .reduce((total, day) => total + byDay.get(day)!, 0);

  const sum = current.reduce((total, value) => total + value, 0);

  return {
    bars: current,
    change: previous ? Math.round(((sum - previous) / previous) * 100) : null,
  };
}
