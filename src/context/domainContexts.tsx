"use client";

import React, {
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
  type Dispatch,
  type SetStateAction,
} from "react";
import { usePathname, useSearchParams } from "next/navigation";
import type { AppState } from "@/types/domains/appState";
import type { Product } from "@/types/domains/catalog";
import type { AppAction } from "@/reducer/reducerGeneral";
import { useCompareDomain } from "./providers/useCompareDomain";
import { useCartDomain } from "./providers/useCartDomain";

import {
  StoreIdentityContext,
  CatalogContext,
  CurrencyContext,
  CartContext,
  CompareContext,
  StoreUiContext,
  type StoreIdentityValue,
  type CatalogValue,
} from "./domains";
export * from "./domains";

export function DomainContextsProvider({
  children, store, dispatchStore, cartOpen, setCartOpen,
}: {
  children: ReactNode;
  store: AppState;
  dispatchStore: Dispatch<AppAction>;
  cartOpen: boolean;
  setCartOpen: Dispatch<SetStateAction<boolean>>;
}) {
  const searchParams = useSearchParams();
  const sharedCartParam = searchParams.get("cart");

  const identity = useMemo<StoreIdentityValue>(() => ({
    storeId: store.store_id, slug: store.slug, name: store.name,
    active: store.active, verified: store.verified,
  }), [store.store_id, store.slug, store.name, store.active, store.verified]);

  const pathname = usePathname();
  const productRouteId = useMemo(() => {
    const match = pathname?.match(/\/producto\/([^/?#]+)/);
    return match?.[1] ? decodeURIComponent(match[1]) : null;
  }, [pathname]);
  const currentRouteProduct = productRouteId
    ? (store.products ?? []).find((product) => product.product_id === productRouteId) ?? null
    : null;
  const [resolvedRoute, setResolvedRoute] = useState<{
    key: string;
    products: Product[];
  } | null>(null);
  const routeKey = productRouteId ? store.slug + ":" + productRouteId : "";
  const routeProducts = useMemo(
    () =>
      !productRouteId
        ? (store.products ?? [])
        : currentRouteProduct
          ? [currentRouteProduct]
          : resolvedRoute?.key === routeKey
            ? resolvedRoute.products
            : [],
    [productRouteId, store.products, currentRouteProduct, resolvedRoute, routeKey],
  );

  useEffect(() => {
    if (!productRouteId || currentRouteProduct) return;
    let cancelled = false;
    void fetch(
      "/api/tienda/" + encodeURIComponent(store.slug) + "/products",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productIds: [productRouteId] }),
        cache: "no-store",
      },
    )
      .then(async (response) => {
        if (!response.ok) throw new Error("No se pudo resolver el producto actual.");
        return (await response.json()) as { products?: Product[] };
      })
      .then((payload) => {
        if (!cancelled) {
          setResolvedRoute({
            key: routeKey,
            products: Array.isArray(payload.products) ? payload.products : [],
          });
        }
      })
      .catch((error) => {
        console.error("Header product lookup failed:", error);
      });
    return () => {
      cancelled = true;
    };
  }, [store.slug, store.products, productRouteId, currentRouteProduct, routeKey]);

  const catalog = useMemo<CatalogValue>(
    () => ({
      products: routeProducts,
      sourceProducts: routeProducts,
      categories: store.categories,
      totalCount: routeProducts.length,
      hasMore: false,
      loadingMore: false,
      loadMore: async () => undefined,
      searchCatalog: async () => undefined,
    }),
    [routeProducts, store.categories],
  );

  const { cart, currency } = useCartDomain(store, dispatchStore, sharedCartParam);

  const compare = useCompareDomain(store.slug);

  const ui = useMemo(() => ({ cartOpen, setCartOpen }), [cartOpen, setCartOpen]);

  return (
    <StoreIdentityContext.Provider value={identity}>
      <CatalogContext.Provider value={catalog}>
        <CurrencyContext.Provider value={currency}>
          <CartContext.Provider value={cart}>
            <CompareContext.Provider value={compare}>
              <StoreUiContext.Provider value={ui}>{children}</StoreUiContext.Provider>
            </CompareContext.Provider>
          </CartContext.Provider>
        </CurrencyContext.Provider>
      </CatalogContext.Provider>
    </StoreIdentityContext.Provider>
  );
}

export { RouteCatalogProvider } from "./providers/RouteCatalogProvider";

export function useCatalog() { return useContext(CatalogContext); }
export function useCurrency() { return useContext(CurrencyContext); }
export function useCart() { return useContext(CartContext); }
export function useStoreIdentity() { return useContext(StoreIdentityContext); }
