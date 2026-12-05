import "server-only";
import { unstable_cache } from "next/cache";
import { db } from "@/lib/supabase/public";
import { getProductGroups, getProductOffers } from "@/services/querys";
import { slugToQuery, slugify } from "@/services/format-fuse";
import type { ProductOffer } from "@/types/fuse-product";

export type HomeProductHighlights = {
  popular: ProductOffer[];
  whereToFind: { group: ProductOffer; offers: ProductOffer[] }[];
  more: ProductOffer[];
};

const EMPTY: HomeProductHighlights = {
  popular: [],
  whereToFind: [],
  more: [],
};

const PRIOR_MEAN = 4;
const PRIOR_WEIGHT = 3;

type Signals = { maxReviews: number; maxVisits: number };

function reputation(g: ProductOffer, visits: number, signals: Signals) {
  const reviewCount = g.rating_count ?? 0;
  const rating = g.rating ?? 0;
  const bayes =
    (PRIOR_WEIGHT * PRIOR_MEAN + rating * reviewCount) /
    (PRIOR_WEIGHT + reviewCount);
  const ratingPart = (bayes - 1) / 4;
  const reviewsPart =
    Math.log1p(reviewCount) / Math.log1p(Math.max(1, signals.maxReviews));
  const visitsPart =
    Math.log1p(visits) / Math.log1p(Math.max(1, signals.maxVisits));
  const storesPart = Math.min(g.store_count, 5) / 5;

  return (
    0.35 * ratingPart + 0.15 * reviewsPart + 0.3 * visitsPart + 0.2 * storesPart
  );
}

async function compute(): Promise<HomeProductHighlights> {
  const groups = await getProductGroups(
    { includeSoldOut: false, minSim: 0.3 },
    { limit: 48 },
  );
  if (!groups.length) return EMPTY;

  const { data, error } = await db
    .from("products")
    .select("product_id,visitas")
    .in(
      "product_id",
      groups.map((group) => group.product_id),
    );

  if (error) {
    console.error("[home] No se pudieron cargar las visitas:", error.message);
  }

  const visits = new Map<string, number>(
    (data ?? []).map((row) => [
      row.product_id as string,
      Number(row.visitas ?? 0),
    ]),
  );
  const signals: Signals = {
    maxReviews: Math.max(1, ...groups.map((group) => group.rating_count ?? 0)),
    maxVisits: Math.max(1, ...visits.values()),
  };

  const scored = groups
    .map((group) => ({
      group,
      score: reputation(group, visits.get(group.product_id) ?? 0, signals),
    }))
    .sort(
      (a, b) => b.score - a.score || b.group.rank_score - a.group.rank_score,
    );

  const popular = scored.slice(0, 6).map(({ group }) => group);
  const multiStoreGroups = scored
    .filter(({ group }) => group.store_count >= 2)
    .map(({ group }) => group);
  const topGroups = multiStoreGroups.slice(0, 4);
  const offerLists = await Promise.all(
    topGroups.map((group) =>
      getProductOffers(
        {
          q: slugToQuery(slugify(group.group_key)),
          includeSoldOut: false,
          minSim: 0.45,
        },
        { sort: "precio", limit: 12 },
      ),
    ),
  );

  const whereToFind = topGroups
    .map((group, index) => {
      const seenStores = new Set<string>();
      const offers = offerLists[index]
        .filter((offer) => {
          if (!offer.available || seenStores.has(offer.store_id)) return false;
          seenStores.add(offer.store_id);
          return true;
        })
        .slice(0, 3);
      return { group, offers };
    })
    .filter(({ offers }) => offers.length >= 2);

  return {
    popular,
    whereToFind,
    more: multiStoreGroups.slice(4, 12),
  };
}

export const getHomeProductHighlights = unstable_cache(
  compute,
  ["home-product-highlights"],
  { revalidate: 1800 },
);
