import React from "react";
import Home, {
  type HomeCatalogPreview,
  type HomePlan,
} from "@/components/home_UI/Home/Home";
import { createClient } from "@/lib/core/supabase";
import type { MapPoint } from "@/types/HomeContentInterface";
import { getHomeProductHighlights } from "@/services/home-products";
import { HomeProducts } from "@/components/home_UI/Home/HomeProducts";
import { normalizePublicStoreListItem } from "@/lib/store/public-stores";
import { fetchPublicPlanCatalog } from "@/lib/subscriptions/public-plan-catalog";

// Antes: toda esta data venía de un único RPC (get_home_content) en
// layout.tsx y quedaba disponible globalmente vía AppContext. Ahora
// el Home pide exactamente lo que va a pintar, en este mismo Server
// Component, y se lo pasa a <Home /> como props.
export const revalidate = 60;

export default async function CatalogExplorer() {
  const supabase = createClient();
  const now = new Date().toISOString();

  const [catalogsRes, mapRes, mapStoresRes, plansRes, countRes, typesRes] =
    await Promise.all([
      // Negocios reales para la sección "Catálogos"
      supabase
        .from("public_stores")
        .select(
          "UUID, name, sitioweb, tipo, municipio, urlPoster, banner, verified",
        )
        .eq("active", true)
        .or(`plan_vence.is.null,plan_vence.gt.${now}`)
        .order("name")
        .limit(4),

      // Negocios reales para el mapa de Cuba (CubaMap)
      supabase
        .from("regions")
        .select("region_code,name,image,description,capital")
        .eq("active", true),

      supabase
        .from("public_stores")
        .select("region,name,municipio,tipo,urlPoster,active,plan_vence"),

      // Planes reales, no precios "próximamente"
      fetchPublicPlanCatalog(supabase),

      // Total de catálogos activos, para el eyebrow del hero
      supabase
        .from("public_stores")
        .select("id", { count: "exact", head: true })
        .eq("active", true)
        .or(`plan_vence.is.null,plan_vence.gt.${now}`),
      //Total de tipos de negocios activos, para el eyebrow del hero
      supabase
        .from("public_stores")
        .select("tipo")
        .eq("active", true)
        .or(`plan_vence.is.null,plan_vence.gt.${now}`),
    ]);

  if (catalogsRes.error)
    console.error("Home catalogs error", catalogsRes.error);
  if (mapRes.error) console.error("Home map_points error", mapRes.error);
  if (mapStoresRes.error)
    console.error("Home map stores error", mapStoresRes.error);
  if (plansRes.error) console.error("Home plans error", plansRes.error);
  if (countRes.error) console.error("Home count error", countRes.error);
  if (typesRes.error) console.error("Home count error", typesRes.error);

  const catalogs: HomeCatalogPreview[] = (catalogsRes.data ?? [])
    .map((s) => normalizePublicStoreListItem(s as Record<string, unknown>))
    .filter((s): s is NonNullable<typeof s> => s !== null)
    .map((s) => ({ ...s, name: s.name ?? "Negocio" }));
  const plans: HomePlan[] = plansRes.data?.plans ?? [];
  const totalCatalogs = countRes.count ?? 0;
  const totalTypes = [
    ...new Set(typesRes.data?.map((d) => d.tipo).filter(Boolean)),
  ] as string[];
  const mapPoints: MapPoint[] = (mapRes.data ?? []).map((s) => ({
    id: s.region_code ?? "",
    provincia: s.name ?? "",
    capital: s.capital ?? "",
    titulo: s.name ?? "",
    foto: s.image ?? "",
    descripcion: s.description ?? "",
    datos: (mapStoresRes.data ?? [])
      .filter(
        (store) =>
          store.region === s.region_code &&
          store.active &&
          (!store.plan_vence || new Date(store.plan_vence) > new Date()),
      )
      .map((store) => ({
        name: store.name ?? "",
        municipio: store.municipio ?? "",
        tipo: store.tipo ?? "",
        urlPoster: store.urlPoster ?? "",
      })),
  }));
  const highlights = await getHomeProductHighlights();
  return (
    <Home
      catalogs={catalogs}
      plans={plans}
      totalCatalogs={totalCatalogs}
      mapPoints={mapPoints}
      totalTypes={totalTypes}
      usdToCupRate={plansRes.data?.usdToCupRate ?? null}
      highlights={highlights}
      productsSlot={<HomeProducts highlights={highlights} />}
    />
  );
}
