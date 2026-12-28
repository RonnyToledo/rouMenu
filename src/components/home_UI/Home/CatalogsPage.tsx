"use client";

import { useState } from "react";
import { useApp } from "@/context/AppContext";
import CatalogsGridSection from "./CatalogsGridSection";
import { CatalogsHighlights, type CategoryChip } from "./CatalogsHighlights";
import type {
  HomeContentData,
  AllCatalogItem,
  ProductItem,
  SpotlightItem,
  TopPostItem,
  TopMunicipioItem,
  TopSalesCatalogItem,
  TrendingCatalogItem,
} from "@/types/HomeContentInterface";

export default function CatalogsPage() {
  const { generalData } = useApp();
  const pageData = generalData as HomeContentData | null;
  const [search, setSearch] = useState("");

  const spotlight = (pageData?.spotlight ?? []) as SpotlightItem[];
  const allCatalogs = (pageData?.all_catalogs ?? []) as AllCatalogItem[];
  const types = pageData?.catalog_types ?? [];
  const total = pageData?.catalog_total_count ?? 0;
  const trending = (pageData?.trending_catalogs ?? []) as TrendingCatalogItem[];
  const topSales = (pageData?.top_sales_catalogs ??
    []) as TopSalesCatalogItem[];
  const municipio = (pageData?.top_municipios ?? []) as TopMunicipioItem[];
  const featuredCategories = (pageData?.featured_catalogs ??
    []) as CategoryChip[];
  const popularCategories = (pageData?.popularCatalogs ?? []) as CategoryChip[];
  const suggestedCategories = (pageData?.catalogsYouMightLike ??
    []) as CategoryChip[];
  const topPosts = (pageData?.top_posts ?? []) as TopPostItem[];
  const products = (pageData?.products ?? []) as ProductItem[];
  const randomTitle = pageData?.random_title as string | undefined;

  return (
    <>
      <div className="noise-overlay" aria-hidden="true" />

      <main className="min-h-screen bg-white">
        <CatalogsHighlights
          total={total}
          randomTitle={randomTitle}
          search={search}
          onSearch={setSearch}
          spotlight={spotlight}
          trending={trending}
          topSales={topSales}
          municipio={municipio}
          featuredCategories={featuredCategories}
          popularCategories={popularCategories}
          suggestedCategories={suggestedCategories}
          topPosts={topPosts}
          products={products}
        />

        <CatalogsGridSection
          catalogs={allCatalogs}
          types={types}
          total={total}
          search={search}
        />
      </main>
    </>
  );
}
