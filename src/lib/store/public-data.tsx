// lib/public-data.ts
import "server-only";
import { createClient } from "@supabase/supabase-js";

const db = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  { auth: { persistSession: false } },
);

const head = { count: "exact", head: true } as const;

function isPublicStore(
  store: { active?: boolean | null; vence?: string | null } | null | undefined,
  now = Date.now(),
) {
  return Boolean(
    store?.active && (!store.vence || new Date(store.vence).getTime() > now),
  );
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
      .from("Sitios")
      .select("id", head)
      .eq("active", true)
      .or(`plan_vence.is.null,plan_vence.gt.${now}`),
    db
      .from("Products")
      .select("id", head)
      .eq("visible", true)
      .or(`publish_at.is.null,publish_at.lte.${now}`),
    db.from("regions").select("id", head).eq("active", true),
  ]);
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
  const { data } = await db
    .from("Products")
    .select(
      `productId,title,publish_at,caja,
       Sitios!Products_storeId_fkey(name,municipio,active,plan_vence,verified),
       monedas!Products_default_moneda_fkey(nombre),
       categorias!products_caja_fkey(active,premium),
       product_variants(price,stock,default_variant)`,
    )
    .eq("visible", true)
    .or(`publish_at.is.null,publish_at.lte.${now}`)
    .order("visitas", { ascending: false })
    .limit(100);

  type ProductRow = {
    productId: string;
    title: string;
    publish_at: string | null;
    caja: string | null;
    Sitios: {
      name: string;
      municipio: string | null;
      active: boolean;
      vence: string | null;
      verified: boolean;
    } | null;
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
        isPublicStore(p.Sitios) &&
        isPublicCategory(p.categorias, p.caja),
    )
    .slice(0, n)
    .map((p) => {
      const vs = p.product_variants ?? [];
      const v = vs.find((x) => x.default_variant) ?? vs[0];
      return {
        id: p.productId,
        title: p.title,
        store: p?.Sitios?.name || "",
        verified: p?.Sitios?.verified ?? false,
        municipio: p?.Sitios?.municipio || "",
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
      .from("Products")
      .select(
        "title,publish_at,caja,Sitios!Products_storeId_fkey(active,plan_vence),categorias!products_caja_fkey(active,premium)",
      )
      .eq("visible", true)
      .or(`publish_at.is.null,publish_at.lte.${now}`)
      .order("visitas", { ascending: false })
      .limit(100),
    db
      .from("categorias")
      .select("name,Sitios!categorias_storeId_fkey(active,plan_vence)")
      .eq("active", true)
      .eq("premium", false)
      .order("visitas", { ascending: false })
      .limit(100),
    db
      .from("Sitios")
      .select("name")
      .eq("active", true)
      .or(`plan_vence.is.null,plan_vence.gt.${now}`)
      .order("visitas", { ascending: false })
      .limit(8),
  ]);

  type ProductSuggestionRow = {
    title: string;
    publish_at: string | null;
    caja: string | null;
    Sitios: { active: boolean; vence: string | null } | null;
    categorias: { active: boolean | null; premium: boolean | null } | null;
  };

  type CategorySuggestionRow = {
    name: string | null;
    Sitios: { active: boolean; vence: string | null } | null;
  };

  return {
    productos: uniq(
      ((p.data ?? []) as unknown as ProductSuggestionRow[])
        .filter(
          (r) =>
            isPublishedAt(r.publish_at) &&
            isPublicStore(r.Sitios) &&
            isPublicCategory(r.categorias, r.caja),
        )
        .map((r) => r.title),
      6,
    ),
    categorias: uniq(
      ((c.data ?? []) as unknown as CategorySuggestionRow[])
        .filter((r) => isPublicStore(r.Sitios))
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
  const { data: store } = await db
    .from("Sitios")
    .select(
      "UUID,name,verified,tipo,municipio,regions!Sitios_region_fkey(name)",
    )
    .eq("active", true)
    .or(`plan_vence.is.null,plan_vence.gt.${now}`)
    .order("visitas", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (!store) return null;
  const { data: prods } = await db
    .from("Products")
    .select(
      "title,publish_at,caja,categorias!products_caja_fkey(active,premium)",
    )
    .eq("storeId", store.UUID)
    .eq("visible", true)
    .or(`publish_at.is.null,publish_at.lte.${now}`)
    .order("visitas", { ascending: false })
    .limit(100);
  const publicProducts = (prods ?? []).filter((product) => {
    const category = Array.isArray(product.categorias)
      ? product.categorias[0]
      : product.categorias;
    return (
      isPublishedAt(product.publish_at) &&
      isPublicCategory(category, product.caja)
    );
  });
  return {
    name: store.name as string,
    verified: store.verified ?? false,
    tipo: store.tipo as string | null,
    municipio: store.municipio as string | null,
    region: store.regions?.[0]?.name as string | null,
    products: publicProducts.slice(0, 3).map((p) => p.title as string),
  };
}

// Visitas de la plataforma: últimos 7 días vs. los 7 anteriores
export async function getWeeklyVisits() {
  const since = new Date(Date.now() - 14 * 864e5).toISOString().slice(0, 10);
  const { data } = await db
    .from("store_traffic_daily")
    .select("day,day_visits")
    .gte("day", since);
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
