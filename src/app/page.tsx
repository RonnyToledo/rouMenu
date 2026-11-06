import React from "react";
import Home, {
  type HomeCatalogPreview,
  type HomePlan,
} from "@/components/home_UI/Home/Home";
import { createClient } from "@/lib/core/supabase";
import type { MapPoint } from "@/types/HomeContentInterface";
import { getHomeProductHighlights } from "@/services/home-products";
import { HomeProducts } from "@/components/home_UI/Home/HomeProducts";

// Antes: toda esta data venía de un único RPC (get_home_content) en
// layout.tsx y quedaba disponible globalmente vía AppContext. Ahora
// el Home pide exactamente lo que va a pintar, en este mismo Server
// Component, y se lo pasa a <Home /> como props.
export default async function CatalogExplorer() {
  const supabase = createClient();
  const now = new Date().toISOString();

  const [catalogsRes, mapRes, plansRes, countRes, typesRes] = await Promise.all(
    [
      // Negocios reales para la sección "Catálogos"
      supabase
        .from("Sitios")
        .select(
          "UUID, name, sitioweb, tipo, municipio, urlPoster, banner, verified",
        )
        .eq("active", true)
        .or(`plan_vence.is.null,plan_vence.gt.${now}`)
        .order("visitas", { ascending: false })
        .limit(4),

      // Negocios reales para el mapa de Cuba (CubaMap)
      supabase
        .from("regions")
        .select(
          "region_code,name,image,description,capital,Sitios(name,visitas,municipio,tipo,urlPoster,active,plan_vence)",
        )
        .eq("active", true),

      // Planes reales, no precios "próximamente"
      supabase
        .from("plan_config")
        .select("*")
        .order("precio_mensual", { ascending: true }),

      // Total de catálogos activos, para el eyebrow del hero
      supabase
        .from("Sitios")
        .select("*", { count: "exact", head: true })
        .eq("active", true)
        .or(`plan_vence.is.null,plan_vence.gt.${now}`),
      //Total de tipos de negocios activos, para el eyebrow del hero
      supabase
        .from("Sitios")
        .select("tipo")
        .eq("active", true)
        .or(`plan_vence.is.null,plan_vence.gt.${now}`),
    ],
  );

  if (catalogsRes.error)
    console.error("Home catalogs error", catalogsRes.error);
  if (mapRes.error) console.error("Home map_points error", mapRes.error);
  if (plansRes.error) console.error("Home plans error", plansRes.error);
  if (countRes.error) console.error("Home count error", countRes.error);
  if (typesRes.error) console.error("Home count error", typesRes.error);

  const catalogs: HomeCatalogPreview[] = catalogsRes.data ?? [];
  const plans: HomePlan[] = plansRes.data ?? [];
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
    datos: (s.Sitios ?? [])
      .filter(
        (sitio) =>
          sitio.active &&
          (!sitio.plan_vence || new Date(sitio.plan_vence) > new Date()),
      )
      .map((sitio) => ({
        name: sitio.name ?? "",
        visitas: sitio.visitas ?? 0,
        municipio: sitio.municipio ?? "",
        tipo: sitio.tipo ?? "",
        urlPoster: sitio.urlPoster ?? "",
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
      productsSlot={<HomeProducts highlights={highlights} />}
    />
  );
}
