import { createHash } from "node:crypto";
import type { AppState } from "@/types/InitialStatus";

export type SalesAgentTier = "basic" | "standard" | "high" | "superior";

type QuotaBucket = {
  count: number;
  resetAt: number;
};

const quotaBuckets = new Map<string, QuotaBucket>();
const QUOTA_WINDOW_MS = 60_000;

export function getSalesAgentTier(
  plan: unknown,
  planExpiresAt: unknown,
  now = Date.now(),
): SalesAgentTier | null {
  if (typeof plan !== "string") return null;

  const normalizedPlan = plan.trim().toLocaleLowerCase("es");
  const tiers: Record<string, SalesAgentTier> = {
    starter: "basic",
    growth: "standard",
    pro: "high",
    business: "superior",
  };
  const tier = tiers[normalizedPlan];
  if (!tier) return null;

  if (typeof planExpiresAt === "string" && planExpiresAt.trim() !== "") {
    const expiresAt = Date.parse(planExpiresAt);
    if (!Number.isFinite(expiresAt) || expiresAt <= now) return null;
  } else if (
    planExpiresAt !== null &&
    planExpiresAt !== undefined &&
    planExpiresAt !== ""
  ) {
    return null;
  }

  return tier;
}

export function consumeSalesAgentQuota(
  shop: string,
  visitorAddress: string,
  now = Date.now(),
): { allowed: true } | { allowed: false; retryAfter: number } {
  if (quotaBuckets.size > 5_000) {
    for (const [key, bucket] of quotaBuckets) {
      if (bucket.resetAt <= now) quotaBuckets.delete(key);
    }
  }

  const visitorHash = createHash("sha256")
    .update(visitorAddress || "unknown")
    .digest("hex");
  const keys = [
    { key: `visitor:${shop}:${visitorHash}`, limit: 8 },
    { key: `shop:${shop}`, limit: 120 },
  ];

  const buckets = keys.map(({ key, limit }) => {
    let bucket = quotaBuckets.get(key);
    if (!bucket || bucket.resetAt <= now) {
      bucket = { count: 0, resetAt: now + QUOTA_WINDOW_MS };
      quotaBuckets.set(key, bucket);
    }
    return { bucket, limit };
  });

  const blocked = buckets.find(({ bucket, limit }) => bucket.count >= limit);
  if (blocked) {
    return {
      allowed: false,
      retryAfter: Math.max(1, Math.ceil((blocked.bucket.resetAt - now) / 1000)),
    };
  }

  buckets.forEach(({ bucket }) => {
    bucket.count += 1;
  });

  return { allowed: true };
}

export type SalesAgentProduct = {
  productId: string;
  title: string;
  description: string;
  category: string;
  isFavorite: boolean;
  currency: string;
  variants: Array<{
    label: string;
    price: number;
    oldPrice: number;
    stock: number | null;
  }>;
  href: string;
};

export function getPublicSalesProducts(
  store: AppState,
  isPremiumMember: boolean,
): SalesAgentProduct[] {
  const categories = new Map(
    (store.categories ?? []).map((category) => [category.id, category]),
  );

  return (store.products ?? [])
    .filter((product) => {
      if (!product.visible) return false;
      if (!product.category_id) return true;

      const category = categories.get(product.category_id);
      if (!category || !category.active) return false;
      return !category.premium || isPremiumMember;
    })
    .map((product) => {
      const category = product.category_id
        ? (categories.get(product.category_id)?.name ?? "")
        : "";
      const currency =
        store.monedas?.find((item) => item.id === product.default_currency_id)
          ?.nombre ?? "";
      const variants = (
        product.variants?.length ? product.variants : [product.selected_variant]
      )
        .filter((variant) => variant)
        .slice(0, 8)
        .map((variant) => ({
          label: String(variant.label ?? ""),
          price: Number.isFinite(Number(variant.price))
            ? Number(variant.price)
            : 0,
          oldPrice: Number.isFinite(Number(variant.old_price))
            ? Number(variant.old_price)
            : 0,
          stock:
            store.stock_enabled && typeof variant.stock === "number"
              ? variant.stock
              : null,
        }));
      const productDetails = [
        product.description,
        ...(product.info_sections ?? []).flatMap((section) => [
          section.label,
          section.content,
        ]),
        ...(product.characteristics ?? []),
        ...(product.combos ?? []).map((combo) => combo.title),
        ...(product.variants ?? []).flatMap((variant) => [
          variant.label,
          ...Object.entries(variant.attributes ?? {}).map(
            ([name, value]) => `${name}: ${value}`,
          ),
        ]),
      ]
        .filter((value): value is string => typeof value === "string")
        .map((value) => value.trim())
        .filter(Boolean);

      return {
        productId: product.product_id,
        title: product.title.slice(0, 120),
        description: [...new Set(productDetails)].join(". ").slice(0, 2_000),
        category: (category ?? "").slice(0, 100),
        isFavorite: product.favorite === true,
        currency: currency.slice(0, 30),
        variants,
        href: `/t/${encodeURIComponent(store.slug ?? "")}/producto/${encodeURIComponent(product.product_id)}`,
      };
    })
    .filter((product) => product.productId.length > 0);
}
