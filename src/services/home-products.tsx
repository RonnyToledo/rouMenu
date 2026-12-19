import { unstable_cache } from "next/cache";
import { createPublicSupabaseClient } from "@/lib/core/supabase-server";
import { getProductGroups, getProductOffers } from "@/services/querys";
import { slugToQuery, slugify } from "@/services/format-fuse";
import type { ProductOffer } from "@/types/fuse-product";

const supabase = createPublicSupabaseClient();

export type HomeProductHighlights = {
  /** Los más reconocidos: opiniones + visitas + presencia en negocios. */
  popular: ProductOffer[];
  /** Productos disponibles en varios negocios, con los negocios concretos. */
  whereToFind: { group: ProductOffer; offers: ProductOffer[] }[];
  /** Más productos comparables, para mostrar como sugerencias. */
  more: ProductOffer[];
};

const EMPTY: HomeProductHighlights = { popular: [], whereToFind: [], more: [] };

// Media bayesiana: con pocas opiniones el promedio pesa poco (una sola reseña
// de 5 estrellas no dispara un producto). Escala de estrellas: 1–5.
const PRIOR_MEAN = 4;
const PRIOR_WEIGHT = 3;

type Signals = { maxReviews: number; maxVisits: number };

function reputation(g: ProductOffer, visits: number, s: Signals) {
  const n = g.rating_count ?? 0;
  const r = g.rating ?? 0;
  const bayes = (PRIOR_WEIGHT * PRIOR_MEAN + r * n) / (PRIOR_WEIGHT + n);
  const ratingPart = (bayes - 1) / 4;
  const reviewsPart = Math.log1p(n) / Math.log1p(Math.max(1, s.maxReviews));
  const visitsPart = Math.log1p(visits) / Math.log1p(Math.max(1, s.maxVisits));
  const storesPart = Math.min(g.store_count, 5) / 5;
  // Pesos ajustables según lo que quieras priorizar.
  return (
    0.35 * ratingPart + 0.15 * reviewsPart + 0.3 * visitsPart + 0.2 * storesPart
  );
}

async function compute(): Promise<HomeProductHighlights> {
  // Solo disponibles (includeSoldOut: false) y sin contenido premium (cliente anónimo).
  const groups = await getProductGroups(
    { includeSoldOut: false, minSim: 0.3 },
    { limit: 48 },
  );
  if (!groups.length) return EMPTY;

  // Visitas del producto representativo de cada grupo.
  const { data } = await supabase
    .from("products")
    .select("product_id,visitas")
    .in(
      "product_id",
      groups.map((g) => g.product_id),
    );
  const visits = new Map<string, number>(
    (data ?? []).map((r) => [r.product_id as string, Number(r.visitas ?? 0)]),
  );

  const signals: Signals = {
    maxReviews: Math.max(1, ...groups.map((g) => g.rating_count ?? 0)),
    maxVisits: Math.max(1, ...visits.values()),
  };

  const scored = groups
    .map((g) => ({
      g,
      score: reputation(g, visits.get(g.product_id) ?? 0, signals),
    }))
    .sort((a, b) => b.score - a.score || b.g.rank_score - a.g.rank_score);

  const popular = scored.slice(0, 6).map((x) => x.g);

  const multi = scored.filter((x) => x.g.store_count >= 2).map((x) => x.g);

  // Negocios concretos de los productos más recomendables para comparar.
  const top = multi.slice(0, 4);
  const offerLists = await Promise.all(
    top.map((g) =>
      getProductOffers(
        {
          q: slugToQuery(slugify(g.group_key)), // igual que /productos/[producto]
          includeSoldOut: false,
          minSim: 0.45,
        },
        { sort: "precio", limit: 12 },
      ),
    ),
  );

  const whereToFind = top
    .map((group, i) => {
      const seen = new Set<string>();
      const offers = offerLists[i]
        .filter(
          (o) => o.available && !seen.has(o.store_id) && seen.add(o.store_id),
        )
        .slice(0, 3);
      return { group, offers };
    })
    .filter((x) => x.offers.length >= 2); // "varios lugares": al menos dos negocios

  return { popular, whereToFind, more: multi.slice(4, 12) };
}

// Se recalcula cada 30 min: evita lanzar ~5 RPC por cada visita a la Home.
export const getHomeProductHighlights = unstable_cache(
  compute,
  ["home-product-highlights"],
  { revalidate: 1800 },
);
