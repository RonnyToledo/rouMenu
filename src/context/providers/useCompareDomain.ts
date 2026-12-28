"use client";

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { toast } from "sonner";
import type { Product } from "@/types/domains/catalog";
import { normalizeCompareIds, setCompareSlotId, swapCompareIds, toggleCompareId } from "@/lib/compare/domainCompare";
import type { CompareValue } from "@/context/domains";

const EMPTY_IDS: string[] = [];
const comparisonCache = new Map<string, string[]>();
const comparisonListeners = new Set<() => void>();

function comparisonKey(slug: string) {
  return "compare_" + slug;
}
function readComparison(slug: string): string[] {
  if (!slug || typeof window === "undefined") return EMPTY_IDS;
  const cached = comparisonCache.get(slug);
  if (cached) return cached;
  try {
    const raw: unknown = JSON.parse(window.localStorage.getItem(comparisonKey(slug)) ?? "[]");
    const ids = Array.isArray(raw)
      ? normalizeCompareIds(raw)
      : EMPTY_IDS;
    comparisonCache.set(slug, ids);
    return ids;
  } catch {
    comparisonCache.set(slug, EMPTY_IDS);
    return EMPTY_IDS;
  }
}
function writeComparison(slug: string, ids: string[]) {
  if (!slug || typeof window === "undefined") return;
  const normalized = normalizeCompareIds(ids);
  comparisonCache.set(slug, normalized);
  try {
    window.localStorage.setItem(comparisonKey(slug), JSON.stringify(normalized));
  } catch {
    // Sigue funcionando en memoria si el navegador bloquea el storage.
  }
  comparisonListeners.forEach((listener) => listener());
}
function subscribeComparison(listener: () => void) {
  comparisonListeners.add(listener);
  return () => comparisonListeners.delete(listener);
}

export function useCompareDomain(slug: string): CompareValue {
  const storedCompareIds = useSyncExternalStore(
    subscribeComparison,
    () => readComparison(slug),
    () => EMPTY_IDS,
  );
  const compareIdsKey = storedCompareIds.join("|");
  const compareProductsKey = slug + "::" + compareIdsKey;
  const [comparedProductsState, setComparedProductsState] = useState<{
    key: string;
    products: Product[];
  }>({ key: "", products: [] });
  const comparedProducts = useMemo(
    () =>
      !compareIdsKey || comparedProductsState.key !== compareProductsKey
        ? []
        : comparedProductsState.products,
    [compareIdsKey, comparedProductsState, compareProductsKey],
  );

  useEffect(() => {
    if (!slug || storedCompareIds.length === 0) return;
    let cancelled = false;
    void fetch(
      "/api/tienda/" + encodeURIComponent(slug) + "/products",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productIds: storedCompareIds }),
        cache: "no-store",
      },
    )
      .then(async (response) => {
        if (!response.ok) throw new Error("No se pudieron recuperar los productos comparados.");
        return (await response.json()) as { products?: Product[] };
      })
      .then((payload) => {
        if (!cancelled) {
          setComparedProductsState({
            key: compareProductsKey,
            products: Array.isArray(payload.products) ? payload.products : [],
          });
        }
      })
      .catch((error) => {
        console.error("Comparison product lookup failed:", error);
        if (!cancelled) {
          setComparedProductsState({ key: compareProductsKey, products: [] });
        }
      });
    return () => { cancelled = true; };
  }, [slug, storedCompareIds, compareProductsKey]);

  const toggle = useCallback(
    (productId: string) => {
      if (!productId || !slug) return;
      const current = readComparison(slug);
      const next = toggleCompareId(current, productId);
      writeComparison(slug, next);
      if (!current.includes(productId) && current.length >= 2) {
        toast.success("Comparación actualizada");
      }
    },
    [slug],
  );
  const setSlot = useCallback(
    (index: 0 | 1, productId: string | null) => {
      writeComparison(
        slug,
        setCompareSlotId(storedCompareIds, index, productId),
      );
    },
    [slug, storedCompareIds],
  );
  const swap = useCallback(() => {
    writeComparison(slug, swapCompareIds(storedCompareIds));
  }, [slug, storedCompareIds]);
  const clearComparison = useCallback(() => writeComparison(slug, []), [slug]);
  return useMemo<CompareValue>(
    () => ({ ids: storedCompareIds, products: comparedProducts, toggle, setSlot, swap, clear: clearComparison }),
    [storedCompareIds, comparedProducts, toggle, setSlot, swap, clearComparison],
  );


}
