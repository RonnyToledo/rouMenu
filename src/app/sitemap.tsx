import type { MetadataRoute } from "next";
import { createPublicSupabaseClient } from "@/lib/core/supabase-server";
import { SITE_URL } from "@/lib/seo/siteMeta";
import { isPublicStoreActive } from "@/lib/store/public-stores";

const supabase = createPublicSupabaseClient();

type SitemapEntry = MetadataRoute.Sitemap[number];
type StoreRow = {
  id_uuid: string;
  slug: string | null;
  plan_expires_at: string | null;
};
type CategoryRow = {
  id: string;
  store_id: string | null;
  active: boolean | null;
  premium: boolean | null;
};
type ProductRow = {
  product_id: string | null;
  store_id: string | null;
  category_id: string | null;
  publish_at: string | null;
};
type ArticleRow = { slug: string | null; ui_store: string | null };

function sitemapEntry(
  path: string,
  priority: number,
  changeFrequency: SitemapEntry["changeFrequency"],
  lastModified?: string | null,
): SitemapEntry {
  const parsedDate = lastModified ? new Date(lastModified) : null;

  return {
    url: new URL(path, SITE_URL).toString(),
    priority,
    changeFrequency,
    ...(parsedDate && !Number.isNaN(parsedDate.getTime())
      ? { lastModified: parsedDate }
      : {}),
  };
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date().toISOString();
  const [
    storesResult,
    municipalitiesResult,
    categoriesResult,
    productsResult,
    articlesResult,
  ] = await Promise.all([
    supabase
      .from("stores")
      .select("id_uuid,slug,plan_expires_at")
      .eq("active", true)
      .or(`plan_expires_at.is.null,plan_expires_at.gt.${now}`)
      .not("slug", "is", null)
      .limit(5000),
    supabase
      .from("stores")
      .select("municipality")
      .eq("active", true)
      .or(`plan_expires_at.is.null,plan_expires_at.gt.${now}`)
      .not("municipality", "is", null)
      .limit(5000),
    supabase
      .from("categories")
      .select("id,store_id,active,premium")
      .eq("active", true)
      .eq("premium", false)
      .limit(10000),
    supabase
      .from("products")
      .select("product_id,store_id,category_id,publish_at")
      .eq("visible", true)
      .or(`publish_at.is.null,publish_at.lte.${now}`)
      .limit(10000),
    supabase
      .from("blogs")
      .select("slug,ui_store,publish_at")
      .eq("published", true)
      .not("slug", "is", null)
      .or(`publish_at.is.null,publish_at.lte.${now}`)
      .limit(10000),
  ]);

  for (const [source, error] of [
    ["stores", storesResult.error],
    ["municipalities", municipalitiesResult.error],
    ["categories", categoriesResult.error],
    ["products", productsResult.error],
    ["articles", articlesResult.error],
  ] as const) {
    if (error) console.error(`Sitemap ${source} query failed:`, error.message);
  }

  const stores = (storesResult.data ?? []) as StoreRow[];
  const storesById = new Map(
    stores
      .filter(
        (store): store is StoreRow & { slug: string } =>
          Boolean(store.slug) &&
          Boolean(store.id_uuid) &&
          isPublicStoreActive({
            active: true,
            plan_expires_at: store.plan_expires_at,
          }),
      )
      .map((store) => [store.id_uuid, store]),
  );

  const entries: MetadataRoute.Sitemap = [
    sitemapEntry("/", 1, "daily"),
    sitemapEntry("/lugares", 0.9, "daily"),
    sitemapEntry("/productos", 0.9, "daily"),
    sitemapEntry("/planes", 0.8, "monthly"),
    sitemapEntry("/funcionalidades", 0.8, "monthly"),
    sitemapEntry("/como-funciona", 0.8, "monthly"),
    sitemapEntry("/registrar-negocio", 0.8, "monthly"),
    sitemapEntry("/blog", 0.8, "daily"),
    sitemapEntry("/ayuda", 0.5, "monthly"),
    sitemapEntry("/contacto", 0.4, "monthly"),
  ];

  const municipalities = new Set(
    (municipalitiesResult.data ?? [])
      .map((row) => row.municipality?.trim())
      .filter((municipality): municipality is string => Boolean(municipality)),
  );
  for (const municipality of municipalities) {
    entries.push(
      sitemapEntry(
        `/lugares/${encodeURIComponent(municipality)}`,
        0.7,
        "weekly",
      ),
    );
  }

  const sitePathById = new Map(
    [...storesById].map(([id, store]) => [id, store.slug]),
  );
  const categoriesById = new Map(
    ((categoriesResult.data ?? []) as CategoryRow[])
      .filter(
        (category) => category.store_id && storesById.has(category.store_id),
      )
      .map((category) => [category.id, category]),
  );
  const sites = [...storesById.values()];
  for (const store of sites) {
    const basePath = `/t/${encodeURIComponent(store.slug)}`;
    entries.push(
      sitemapEntry(basePath, 0.8, "weekly"),
      sitemapEntry(`${basePath}/about`, 0.5, "monthly"),
      sitemapEntry(`${basePath}/about/ratings`, 0.5, "weekly"),
      sitemapEntry(`${basePath}/blog`, 0.6, "weekly"),
      sitemapEntry(`${basePath}/category`, 0.6, "weekly"),
    );
  }

  for (const category of categoriesById.values()) {
    const shop = category.store_id ? sitePathById.get(category.store_id) : null;
    if (shop && category.id) {
      entries.push(
        sitemapEntry(
          `/t/${encodeURIComponent(shop)}/category/${encodeURIComponent(category.id)}`,
          0.6,
          "weekly",
        ),
      );
    }
  }

  for (const product of (productsResult.data ?? []) as ProductRow[]) {
    const shop = product.store_id ? sitePathById.get(product.store_id) : null;
    const category = product.category_id
      ? categoriesById.get(product.category_id)
      : null;
    const categoryIsPublic =
      !product.category_id || category?.store_id === product.store_id;
    if (shop && product.product_id && categoryIsPublic) {
      entries.push(
        sitemapEntry(
          `/t/${encodeURIComponent(shop)}/producto/${encodeURIComponent(product.product_id)}`,
          0.7,
          "weekly",
        ),
      );
    }
  }

  for (const article of (articlesResult.data ?? []) as ArticleRow[]) {
    if (article.slug && article.ui_store && storesById.has(article.ui_store)) {
      entries.push(
        sitemapEntry(
          `/blog/${encodeURIComponent(article.slug)}`,
          0.6,
          "monthly",
        ),
      );
    }
  }

  return entries;
}
