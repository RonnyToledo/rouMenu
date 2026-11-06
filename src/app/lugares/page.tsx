import PlacesExplorer, {
  type PlaceBusiness,
  type PlaceMunicipio,
  type PlaceProduct,
} from "@/components/home_UI/Lugares/PlacesExplorer";
import { createClient } from "@/lib/core/supabase";
import type { MapPoint } from "@/types/HomeContentInterface";
import { createPageMetadata } from "@/lib/seo/siteMeta";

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
export default async function LugaresPage() {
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
  ] = await Promise.all([
    supabase
      .from("Sitios")
      .select("municipio")
      .eq("active", true)
      .or(`plan_vence.is.null,plan_vence.gt.${now}`)
      .not("municipio", "is", null)
      .limit(1000),

    supabase
      .from("Sitios")
      .select(
        "UUID, name, sitioweb, tipo, municipio, urlPoster, banner, visitas, verified",
      )
      .eq("active", true)
      .or(`plan_vence.is.null,plan_vence.gt.${now}`)
      .order("visitas", { ascending: false })
      .limit(9),

    supabase
      .from("Sitios")
      .select("tipo")
      .eq("active", true)
      .or(`plan_vence.is.null,plan_vence.gt.${now}`)
      .not("tipo", "is", null),

    supabase
      .from("Products")
      .select(
        "productId, title, storeId, caja, publish_at, Sitios(name, sitioweb, municipio, verified, active, plan_vence), monedas!Products_default_moneda_fkey(nombre), categorias!products_caja_fkey(active, premium), product_variants(price, image, default_variant)",
      )
      .eq("visible", true)
      .or(`publish_at.is.null,publish_at.lte.${now}`)
      .limit(100),

    supabase
      .from("regions")
      .select(
        "region_code,name,image,description,capital,Sitios(name,visitas,municipio,tipo,urlPoster)",
      )
      .eq("active", true),

    supabase
      .from("Sitios")
      .select("*", { count: "exact", head: true })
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

  const businesses: PlaceBusiness[] = (businessesRes.data ?? []).map((s) => ({
    UUID: s.UUID,
    name: s.name,
    sitioweb: s.sitioweb,
    tipo: s.tipo ?? null,
    municipio: s.municipio ?? null,
    verified: s.verified ?? false,
    image: s.banner || s.urlPoster || null,
  }));

  const categories = Array.from(
    new Set((tiposRes.data ?? []).map((r) => r.tipo).filter(Boolean)),
  ) as string[];

  const eligibleProducts = (productsRes.data ?? []).filter((p) => {
    const store = Array.isArray(p.Sitios) ? p.Sitios[0] : p.Sitios;
    const category = Array.isArray(p.categorias)
      ? p.categorias[0]
      : p.categorias;
    const storeIsPublic =
      store?.active &&
      (!store.plan_vence || new Date(store.plan_vence).getTime() > nowMs);
    const categoryIsPublic =
      !p.caja ||
      Boolean(category?.active === true && category.premium !== true);
    const publishAtIsPublic =
      !p.publish_at || new Date(p.publish_at).getTime() <= nowMs;
    return storeIsPublic && categoryIsPublic && publishAtIsPublic;
  });

  const products: PlaceProduct[] = eligibleProducts.slice(0, 8).map((p) => {
    const variants = p.product_variants ?? [];
    const variant = variants.find((v) => v.default_variant) ?? variants[0];
    const store = Array.isArray(p.Sitios) ? p.Sitios[0] : p.Sitios;
    const currency = Array.isArray(p.monedas) ? p.monedas[0] : p.monedas;
    return {
      productId: p.productId,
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
    datos: (s.Sitios ?? []).map((sitio) => ({
      name: sitio.name ?? "",
      visitas: sitio.visitas ?? 0,
      municipio: sitio.municipio ?? "",
      tipo: sitio.tipo ?? "",
      urlPoster: sitio.urlPoster ?? "",
    })),
  }));

  return (
    <PlacesExplorer
      municipios={municipios}
      businesses={businesses}
      categories={categories}
      products={products}
      mapPoints={mapPoints}
      totalBusinesses={totalRes.count ?? 0}
    />
  );
}
