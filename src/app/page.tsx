import React from "react";
import Home, {
  type HomeCatalogPreview,
  type HomePlan,
} from "@/components/home_UI/Home/Home";
import { createPublicSupabaseClient } from "@/lib/core/supabase-server";
import type { MapPoint } from "@/types/HomeContentInterface";
import { getHomeProductHighlights } from "@/services/home-products";
import {
  MoreProducts,
  WhereToFind,
  PopularProducts,
} from "@/components/home_UI/Home/HomeProducts";
import { normalizePublicStoreListItem } from "@/lib/store/public-stores";
import { fetchPublicPlanCatalog } from "@/lib/subscriptions/public-plan-catalog";
import type { PlatformReview } from "@/components/home_UI/Home/PlatformReviewsSection";

// Antes: toda esta data venía de un único RPC (get_home_content) en
// layout.tsx y quedaba disponible globalmente vía AppContext. Ahora
// el Home pide exactamente lo que va a pintar, en este mismo Server
// Component, y se lo pasa a <Home /> como props.
export const revalidate = 60;

export default async function CatalogExplorer() {
  const supabase = createPublicSupabaseClient();
  const now = new Date().toISOString();

  const [
    catalogsRes,
    mapRes,
    mapStoresRes,
    plansRes,
    countRes,
    typesRes,
    platformReviewsRes,
  ] = await Promise.all([
    // Negocios reales para la sección "Catálogos"
    supabase
      .from("stores")
      .select(
        "id_uuid, name, slug, category_type, municipality, poster_url, banner_url, verified",
      )
      .eq("active", true)
      .or(`plan_expires_at.is.null,plan_expires_at.gt.${now}`)
      .order("name")
      .limit(4),

    // Negocios reales para el mapa de Cuba (CubaMap)
    supabase
      .from("regions")
      .select("region_code,name,image,description,capital")
      .eq("active", true),

    supabase
      .from("stores")
      .select(
        "region_code,name,municipality,category_type,poster_url,active,plan_expires_at",
      ),

    // Planes reales, con su catálogo de funciones
    fetchPublicPlanCatalog(supabase),

    // Total de catálogos activos, para el eyebrow del hero
    supabase
      .from("stores")
      .select("id", { count: "exact", head: true })
      .eq("active", true)
      .or(`plan_expires_at.is.null,plan_expires_at.gt.${now}`),
    //Total de tipos de negocios activos, para el eyebrow del hero
    supabase
      .from("stores")
      .select("category_type")
      .eq("active", true)
      .or(`plan_expires_at.is.null,plan_expires_at.gt.${now}`),
    supabase
      .from("platform_reviews")
      .select(
        "id, author_name_snapshot, rating, would_recommend, headline, review_text, is_featured, created_at",
      )
      .eq("status", "published")
      .order("is_featured", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(6),
  ]);

  if (catalogsRes.error)
    console.error("Home catalogs error", catalogsRes.error);
  if (mapRes.error) console.error("Home map_points error", mapRes.error);
  if (mapStoresRes.error)
    console.error("Home map stores error", mapStoresRes.error);
  if (plansRes.error) console.error("Home plans error", plansRes.error);
  if (countRes.error) console.error("Home count error", countRes.error);
  if (typesRes.error) console.error("Home count error", typesRes.error);
  if (platformReviewsRes.error) {
    console.error("Home platform reviews error", platformReviewsRes.error);
  }

  const catalogs: HomeCatalogPreview[] = (catalogsRes.data ?? [])
    .map((s) => normalizePublicStoreListItem(s as Record<string, unknown>))
    .filter((s): s is NonNullable<typeof s> => s !== null)
    .map((s) => ({ ...s, name: s.name ?? "Negocio" }));
  const plans: HomePlan[] = plansRes.data?.plans ?? [];
  const featureCatalog = plansRes.data?.featureCatalog ?? [];
  const totalCatalogs = countRes.count ?? 0;
  const totalTypes = [
    ...new Set(
      (typesRes.data ?? [])
        .map((d) => (d as { category_type?: string | null }).category_type)
        .filter(Boolean),
    ),
  ] as string[];
  const platformReviews: PlatformReview[] = (platformReviewsRes.data ?? []).map(
    (review) => ({
      id: String((review as { id?: string }).id ?? ""),
      author_name:
        (review as { author_name_snapshot?: string | null }).author_name_snapshot ??
        "Usuario de RouMenu",
      rating: Number((review as { rating?: number }).rating ?? 0),
      would_recommend: Boolean(
        (review as { would_recommend?: boolean }).would_recommend,
      ),
      headline: ((review as { headline?: string | null }).headline ?? null) as
        | string
        | null,
      review_text: String((review as { review_text?: string | null }).review_text ?? ""),
      is_featured: Boolean((review as { is_featured?: boolean }).is_featured),
      created_at: String((review as { created_at?: string | null }).created_at ?? ""),
    }),
  );
  const mapPoints: MapPoint[] = (mapRes.data ?? []).map((s) => ({
    id: s.region_code ?? "",
    provincia: s.name ?? "",
    capital: s.capital ?? "",
    titulo: s.name ?? "",
    foto: s.image ?? "",
    descripcion: s.description ?? "",
    datos: (mapStoresRes.data ?? [])
      .filter((store) => {
        const row = store as {
          region_code?: string | null;
          active?: boolean | null;
          plan_expires_at?: string | null;
        };
        return (
          row.region_code === s.region_code &&
          row.active === true &&
          (!row.plan_expires_at || new Date(row.plan_expires_at) > new Date())
        );
      })
      .map((store) => {
        const row = store as {
          name?: string | null;
          municipality?: string | null;
          category_type?: string | null;
          poster_url?: string | null;
        };
        return {
          name: row.name ?? "",
          municipio: row.municipality ?? "",
          tipo: row.category_type ?? "",
          urlPoster: row.poster_url ?? "",
        };
      }),
  }));
  const highlights = await getHomeProductHighlights();
  return (
    <Home
      catalogs={catalogs}
      plans={plans}
      featureCatalog={featureCatalog}
      totalCatalogs={totalCatalogs}
      mapPoints={mapPoints}
      totalTypes={totalTypes}
      usdToCupRate={plansRes.data?.usdToCupRate ?? null}
      highlights={highlights}
      MoreProducts={<MoreProducts more={highlights.more} />}
      WhereToFind={<WhereToFind whereToFind={highlights.whereToFind} />}
      PopularProducts={<PopularProducts popular={highlights.popular} />}
      platformReviews={platformReviews}
      platformReviewsError={Boolean(platformReviewsRes.error)}
    />
  );
}
