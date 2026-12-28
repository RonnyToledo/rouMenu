"use client";

import React, { useCallback, useContext, useMemo, useRef, useState, type ReactNode } from "react";
import { CatalogContext, CurrencyContext, type CatalogPageData, type CatalogValue } from "@/context/domains";
import type { Product } from "@/types/domains/catalog";

export function RouteCatalogProvider({
  children,
  products = [],
  initialPage,
  shop,
  categoryId,
}: {
  children: ReactNode;
  products?: Product[];
  initialPage?: CatalogPageData;
  shop?: string;
  categoryId?: string;
}) {
  const parent = useContext(CatalogContext);
  const currency = useContext(CurrencyContext);
  const initialProducts = initialPage?.products ?? products;
  const searchRequestRef = useRef(0);
  const [routeState, setRouteState] = useState(() => ({
    products: initialProducts,
    page: initialPage?.page ?? 1,
    pageSize: initialPage?.pageSize ?? Math.max(initialProducts.length, 1),
    totalCount: initialPage?.totalCount ?? initialProducts.length,
    hasMore: initialPage?.hasMore ?? false,
    loadingMore: false,
    query: "",
    filterCategoryId: categoryId ?? "",
    onlyAvailable: false,
  }));

  const searchCatalog = useCallback(async (
    searchTerm: string,
    selectedCategoryId: string | null,
    onlyAvailable: boolean,
  ) => {
    if (!shop) return;
    const requestId = ++searchRequestRef.current;
    const normalizedQuery = searchTerm.trim();
    const effectiveCategoryId = selectedCategoryId || categoryId || "";
    setRouteState((current) => ({
      ...current,
      query: normalizedQuery,
      filterCategoryId: effectiveCategoryId,
      onlyAvailable,
      loadingMore: true,
    }));
    try {
      const params = new URLSearchParams({
        page: "1",
        pageSize: String(routeState.pageSize),
      });
      if (normalizedQuery) params.set("query", normalizedQuery);
      if (effectiveCategoryId) params.set("categoryId", effectiveCategoryId);
      if (onlyAvailable) params.set("onlyAvailable", "true");
      const response = await fetch(
        "/api/tienda/" + encodeURIComponent(shop) + "/products?" + params.toString(),
        { cache: "no-store" },
      );
      if (!response.ok) throw new Error("No se pudieron actualizar los resultados del catálogo.");
      const payload = (await response.json()) as CatalogPageData;
      if (requestId !== searchRequestRef.current) return;
      setRouteState((current) => ({
        ...current,
        products: payload.products ?? [],
        page: payload.page ?? 1,
        totalCount: payload.totalCount ?? 0,
        hasMore: payload.hasMore === true,
        loadingMore: false,
      }));
    } catch (error) {
      if (requestId !== searchRequestRef.current) return;
      console.error("Route catalog search failed:", error);
      setRouteState((current) => ({
        ...current,
        products: [],
        totalCount: 0,
        hasMore: false,
        loadingMore: false,
      }));
    }
  }, [shop, categoryId, routeState.pageSize]);

  const loadMore = useCallback(async () => {
    if (!shop || !routeState.hasMore || routeState.loadingMore) return;
    const nextPage = routeState.page + 1;
    const requestId = searchRequestRef.current;
    setRouteState((current) => ({ ...current, loadingMore: true }));
    try {
      const params = new URLSearchParams({
        page: String(nextPage),
        pageSize: String(routeState.pageSize),
      });
      if (routeState.query) params.set("query", routeState.query);
      if (routeState.filterCategoryId) params.set("categoryId", routeState.filterCategoryId);
      if (routeState.onlyAvailable) params.set("onlyAvailable", "true");
      const response = await fetch(
        "/api/tienda/" + encodeURIComponent(shop) + "/products?" + params.toString(),
        { cache: "no-store" },
      );
      if (!response.ok) throw new Error("No se pudieron cargar más productos.");
      const payload = (await response.json()) as CatalogPageData;
      if (requestId !== searchRequestRef.current) return;
      setRouteState((current) => {
        const merged = new Map(
          current.products.map((product) => [product.product_id, product]),
        );
        for (const product of payload.products ?? []) {
          merged.set(product.product_id, product);
        }
        return {
          ...current,
          products: [...merged.values()],
          page: payload.page ?? nextPage,
          totalCount: payload.totalCount ?? current.totalCount,
          hasMore: payload.hasMore === true,
          loadingMore: false,
        };
      });
    } catch (error) {
      if (requestId !== searchRequestRef.current) return;
      console.error("Route catalog pagination failed:", error);
      setRouteState((current) => ({ ...current, loadingMore: false }));
    }
  }, [shop, routeState.hasMore, routeState.loadingMore, routeState.page, routeState.pageSize, routeState.query, routeState.filterCategoryId, routeState.onlyAvailable]);

  const value = useMemo<CatalogValue>(
    () => ({
      categories: parent.categories,
      sourceProducts: routeState.products,
      products: routeState.products.map(currency.convertProduct),
      totalCount: routeState.totalCount,
      hasMore: routeState.hasMore,
      loadingMore: routeState.loadingMore,
      loadMore,
      searchCatalog,
    }),
    [parent.categories, routeState, currency.convertProduct, loadMore, searchCatalog],
  );
  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>;
}

