import { Suspense } from "react";
import PlacesExplorer, {
  type PlaceBusiness,
  type PlaceMunicipio,
  type PlaceProduct,
} from "@/components/home_UI/Lugares/PlacesExplorer";
import { createClient } from "@/lib/core/supabase";
import type { MapPoint } from "@/types/HomeContentInterface";
import { createPageMetadata } from "@/lib/seo/siteMeta";
import { uniqueStoreIds } from "@/lib/store/public-data";
import { normalizePublicStoreListItem } from "@/lib/store/public-stores";

export const metadata = createPageMetadata({
  title: "Explora lugares y negocios locales",
  description:
    "Descubre negocios, tiendas, productos y servicios por municipio y región. Explora lugares de Cuba en RouMenu y encuentra comercios cerca de ti.",
  path: "/lugares",
  keywords: [
    "lugares en Cuba",
    "negocios por ubicación",
    "tiendas por municipio",
  ],
});

// /lugares es un explorador aparte del Home, pero sigue el mismo patrón:
// esta página pide exactamente los datos que va a pintar, directo por
// Supabase, sin RPC y sin pasar por AppContext.
//
// Nota sobre "ubicación": el municipio es la granularidad real que ya
// usa /lugares/[location] (filtra Sitios.municipio), así que la lista
// de "explora por ubicación" aquí se arma por municipio (con conteos
// calculados en JS) en vez de por provincia — así el link de cada
// tarjeta apunta a una página que de verdad tiene negocios que mostrar.
// El mapa de Cuba sigue trabajando a nivel de provincia (columna
// `region`), igual que en app/page.tsx.
type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function LugaresPage({ searchParams }: PageProps) {
  const sp = await searchParams;
  const tipoParam = typeof sp.tipo === "string" ? sp.tipo : undefined;
  const rawLimit = typeof sp.limit === "string" ? Number(sp.limit) : 24;
  const limit = Number.isFinite(rawLimit)
    ? Math.min(120, Math.max(24, Math.floor(rawLimit)))
    : 24;
  const supabase = createClient();
  const now = new Date().toISOString();
  const nowMs = new Date(now).getTime();

  const [
    municipiosRes,
    businessesRes,
    tiposRes,
    productsRes,
    mapRes,
    totalRes,
    mapStoresRes,
  ] = await Promise.all([
    supabase
      .from("public_stores")
      .select("municipio")
      .eq("active", true)
      .or(`plan_vence.is.null,plan_vence.gt.${now}`)
      .not("municipio", "is", null)
      .limit(1000),

    (() => {
      let q = supabase
        .from("public_stores")
        .select(
          "UUID, name, sitioweb, tipo, municipio, urlPoster, banner, verified",
          { count: "exact" },
        )
        .eq("active", true)
        .or(`plan_vence.is.null,plan_vence.gt.${now}`)
        .order("name")
        .limit(limit);
      if (tipoParam) q = q.eq("tipo", tipoParam);
      return q;
    })(),

    supabase
      .from("public_stores")
      .select("tipo")
      .eq("active", true)
      .or(`plan_vence.is.null,plan_vence.gt.${now}`)
      .not("tipo", "is", null),

    supabase
      .from("products")
      .select(
        "product_id, title, store_id, category_id, publish_at, monedas(nombre), categories(active,premium), product_variants(price, image, default_variant)",
      )
      .eq("visible", true)
      .or(`publish_at.is.null,publish_at.lte.${now}`)
      .limit(100),

    supabase
      .from("regions")
      .select("region_code,name,image,description,capital")
      .eq("active", true),

    supabase
      .from("public_stores")
      .select("id", { count: "exact", head: true })
      .eq("active", true)
      .or(`plan_vence.is.null,plan_vence.gt.${now}`),

    supabase
      .from("public_stores")
      .select("region,name,municipio,tipo,urlPoster,active,plan_vence")
      .eq("active", true)
      .or(`plan_vence.is.null,plan_vence.gt.${now}`),
  ]);

  if (municipiosRes.error)
    console.error("Lugares municipios error", municipiosRes.error);
  if (businessesRes.error)
    console.error("Lugares businesses error", businessesRes.error);
  if (tiposRes.error) console.error("Lugares tipos error", tiposRes.error);
  if (productsRes.error)
    console.error("Lugares products error", productsRes.error);
  if (mapRes.error) console.error("Lugares map error", mapRes.error);
  if (mapStoresRes.error)
    console.error("Lugares map stores error", mapStoresRes.error);
  const mapStores = (mapStoresRes.data ?? []) as unknown as Array<{
    region: string | null;
    name: string | null;
    municipio: string | null;
    tipo: string | null;
    urlPoster: string | null;
  }>;

  const productStoreIds = uniqueStoreIds(
    (productsRes.data ?? []).map((product) => product.store_id),
  );
  const { data: productStores, error: productStoresError } =
    productStoreIds.length
      ? await supabase
          .from("public_stores")
          .select("UUID,name,sitioweb,municipio,verified,active,plan_vence")
          .in("UUID", productStoreIds)
      : { data: [], error: null };
  if (productStoresError)
    console.error("Lugares product stores error", productStoresError);
  const productStoresById = new Map(
    (productStores ?? []).map((store) => [store.UUID, store]),
  );

  // Conteo por municipio calculado en JS (Supabase JS no hace GROUP BY sin
  // un RPC dedicado). Con esto evitamos depender de nombres exactos de
  // relaciones/FK que no puedo confirmar contra el schema real.
  const municipioCounts = new Map<string, number>();
  for (const row of municipiosRes.data ?? []) {
    const key = (row as { municipio: string }).municipio;
    municipioCounts.set(key, (municipioCounts.get(key) ?? 0) + 1);
  }
  const municipios: PlaceMunicipio[] = Array.from(municipioCounts.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 12);

  const businesses: PlaceBusiness[] = (businessesRes.data ?? [])
    .map((s) => normalizePublicStoreListItem(s as Record<string, unknown>))
    .filter((s): s is NonNullable<typeof s> => s !== null)
    .map((s) => ({
      UUID: s.UUID,
      name: s.name ?? "Negocio",
      sitioweb: s.sitioweb,
      tipo: s.tipo,
      municipio: s.municipio,
      verified: s.verified,
      image: s.banner || s.urlPoster || null,
    }));

  const categories = Array.from(
    new Set((tiposRes.data ?? []).map((r) => r.tipo).filter(Boolean)),
  ) as string[];

  const eligibleProducts = (productsRes.data ?? []).filter((p) => {
    const store = productStoresById.get(p.store_id);
    const category = Array.isArray(p.categories)
      ? p.categories[0]
      : p.categories;
    const storeIsPublic =
      store?.active &&
      (!store.plan_vence || new Date(store.plan_vence).getTime() > nowMs);
    const categoryIsPublic =
      !p.category_id ||
      Boolean(category?.active === true && category.premium !== true);
    const publishAtIsPublic =
      !p.publish_at || new Date(p.publish_at).getTime() <= nowMs;
    return storeIsPublic && categoryIsPublic && publishAtIsPublic;
  });

  const products: PlaceProduct[] = eligibleProducts.slice(0, 8).map((p) => {
    const variants = p.product_variants ?? [];
    const variant = variants.find((v) => v.default_variant) ?? variants[0];
    const store = productStoresById.get(p.store_id);
    const currency = Array.isArray(p.monedas) ? p.monedas[0] : p.monedas;
    return {
      productId: p.product_id,
      title: p.title,
      storeName: store?.name ?? "",
      verified: store?.verified ?? false,
      sitioweb: store?.sitioweb ?? "",
      municipio: store?.municipio ?? null,
      image: variant?.image ?? null,
      price: currency?.nombre ? (variant?.price ?? null) : null,
      currency: currency?.nombre ?? null,
    };
  });

  const mapPoints: MapPoint[] = (mapRes.data ?? []).map((s) => ({
    id: s.region_code ?? "",
    provincia: s.name ?? "",
    capital: s.capital ?? "",
    titulo: s.name ?? "",
    foto: s.image ?? "",
    descripcion: s.description ?? "",
    datos: mapStores
      .filter((store) => store.region === s.region_code)
      .map((store) => ({
        name: store.name ?? "",
        municipio: store.municipio ?? "",
        tipo: store.tipo ?? "",
        urlPoster: store.urlPoster ?? "",
      })),
  }));

  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-5xl px-4 py-16 text-sm text-slate-500">
          Cargando lugares…
        </div>
      }
    >
      <PlacesExplorer
        municipios={municipios}
        businesses={businesses}
        categories={categories}
        products={products}
        mapPoints={mapPoints}
        totalBusinesses={totalRes.count ?? 0}
        hasMore={(businessesRes.count ?? 0) > businesses.length}
      />
    </Suspense>
  );
}
