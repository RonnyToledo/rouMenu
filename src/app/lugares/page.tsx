import { Suspense } from "react";
import PlacesExplorer, {
  type PlaceBusiness,
  type PlaceMunicipio,
  type PlaceProduct,
} from "@/components/home_UI/Lugares/PlacesExplorer";
import { createPublicSupabaseClient } from "@/lib/core/supabase-server";
import type { MapPoint } from "@/types/HomeContentInterface";
import { createPageMetadata } from "@/lib/seo/siteMeta";
import { uniqueStoreIds } from "@/lib/store/public-data";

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

  const supabase = createPublicSupabaseClient();
  const now = new Date().toISOString();
  const nowMs = Date.parse(now);

  // Filtro común de visibilidad pública.
  // Se utilizan exclusivamente columnas del esquema stores actual.
  type PublicStoreQuery = {
    eq: (column: string, value: boolean) => PublicStoreQuery;
    or: (filters: string) => PublicStoreQuery;
  };
  const publicStoreFilter = <T extends PublicStoreQuery>(query: T): T =>
    query.eq("active", true).or(
      `plan_expires_at.is.null,plan_expires_at.gt.${now}`,
    ) as T;

  const [
    municipiosRes,
    businessesRes,
    tiposRes,
    productsRes,
    mapRes,
    totalRes,
    mapStoresRes,
  ] = await Promise.all([
    // 1. Municipios disponibles.
    publicStoreFilter(
      supabase
        .from("stores")
        .select("municipality")
        .not("municipality", "is", null)
        .limit(1000),
    ),

    // 2. Negocios públicos.
    (() => {
      let query = publicStoreFilter(
        supabase
          .from("stores")
          .select(
            "id_uuid, name, slug, category_type, municipality, poster_url, banner_url, verified",
            { count: "exact" },
          )
          .order("name")
          .limit(limit),
      );

      if (tipoParam) {
        query = query.eq("category_type", tipoParam);
      }

      return query;
    })(),

    // 3. Tipos de negocio.
    publicStoreFilter(
      supabase
        .from("stores")
        .select("category_type")
        .not("category_type", "is", null),
    ),

    // 4. Productos públicos.
    supabase
      .from("products")
      .select(
        `
          product_id,
          title,
          store_id,
          category_id,
          publish_at,
          monedas(nombre),
          categories(active, premium),
          product_variants(price, image, default_variant)
        `,
      )
      .eq("visible", true)
      .or(`publish_at.is.null,publish_at.lte.${now}`)
      .limit(100),

    // 5. Regiones del mapa.
    supabase
      .from("regions")
      .select("region_code, name, image, description, capital")
      .eq("active", true),

    // 6. Total de negocios públicos.
    publicStoreFilter(
      supabase.from("stores").select("id_uuid", { count: "exact", head: true }),
    ),

    // 7. Información de tiendas para el mapa.
    publicStoreFilter(
      supabase
        .from("stores")
        .select("region_code, name, municipality, category_type, poster_url"),
    ),
  ]);

  // Registro de errores individuales.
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

  // 8. Recuperar las tiendas relacionadas con los productos.
  // products.store_id -> stores.id_uuid.
  const productStoreIds = uniqueStoreIds(
    (productsRes.data ?? []).map((product) => product.store_id),
  );

  const { data: productStores, error: productStoresError } =
    productStoreIds.length
      ? await supabase
          .from("stores")
          .select(
            "id_uuid, name, slug, municipality, verified, active, plan_expires_at",
          )
          .in("id_uuid", productStoreIds)
      : { data: [], error: null };

  if (productStoresError) {
    console.error("Lugares product stores error", productStoresError);
  }

  const productStoresById = new Map(
    (productStores ?? []).map((store) => [store.id_uuid, store]),
  );

  // 9. Conteo de negocios por municipio.
  const municipioCounts = new Map<string, number>();

  for (const row of municipiosRes.data ?? []) {
    const municipality = row.municipality;

    if (!municipality?.trim()) continue;

    municipioCounts.set(
      municipality,
      (municipioCounts.get(municipality) ?? 0) + 1,
    );
  }

  const municipios: PlaceMunicipio[] = Array.from(municipioCounts.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 12);

  // 10. Adaptar stores al contrato que utiliza PlacesExplorer.
  // No se consultan columnas antiguas: solo se transforman
  // los nombres de salida para mantener compatibilidad visual.
  const businesses: PlaceBusiness[] = (businessesRes.data ?? []).map(
    (store: {
      id_uuid: string;
      name: string;
      slug: string;
      category_type: string;
      municipality: string;
      poster_url: string;
      banner_url: string;
      verified: boolean;
    }) => ({
      UUID: store.id_uuid,
      name: store.name ?? "Negocio",
      sitioweb: store.slug,
      tipo: store.category_type,
      municipio: store.municipality,
      verified: store.verified,
      image: store.banner_url || store.poster_url || null,
    }),
  );

  // 11. Categorías de negocios.
  const categories: string[] = Array.from(
    new Set(
      (tiposRes.data ?? [])
        .map((row: { category_type: string }) => row.category_type)
        .filter((value: string): value is string => Boolean(value)),
    ),
  );

  // 12. Filtrar productos según su tienda y categoría.
  const eligibleProducts = (productsRes.data ?? []).filter((p) => {
    const store = productStoresById.get(p.store_id);

    const category = Array.isArray(p.categories)
      ? p.categories[0]
      : p.categories;

    const storeIsPublic =
      store?.active === true &&
      (!store.plan_expires_at ||
        new Date(store.plan_expires_at).getTime() > nowMs);

    const categoryIsPublic =
      !p.category_id ||
      Boolean(category?.active === true && category.premium !== true);

    const publishAtIsPublic =
      !p.publish_at || new Date(p.publish_at).getTime() <= nowMs;

    return storeIsPublic && categoryIsPublic && publishAtIsPublic;
  });

  // 13. Adaptar productos al componente.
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
      sitioweb: store?.slug ?? "",
      municipio: store?.municipality ?? null,
      image: variant?.image ?? null,
      price: currency?.nombre ? (variant?.price ?? null) : null,
      currency: currency?.nombre ?? null,
    };
  });

  // 14. Construcción del mapa por región.
  const mapStores = mapStoresRes.data ?? [];

  const mapPoints: MapPoint[] = (mapRes.data ?? []).map((region) => ({
    id: region.region_code ?? "",
    provincia: region.name ?? "",
    capital: region.capital ?? "",
    titulo: region.name ?? "",
    foto: region.image ?? "",
    descripcion: region.description ?? "",

    datos: mapStores
      .filter(
        (store: { region_code: string }) =>
          store.region_code === region.region_code,
      )
      .map(
        (store: {
          name: string;
          municipality: string;
          category_type: string;
          poster_url: string;
        }) => ({
          name: store.name ?? "",
          municipio: store.municipality ?? "",
          tipo: store.category_type ?? "",
          urlPoster: store.poster_url ?? "",
        }),
      ),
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
