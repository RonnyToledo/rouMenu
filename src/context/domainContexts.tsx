"use client";

import React, {
  createContext,
  useCallback,
  useMemo,
  useSyncExternalStore,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from "react";
import { toast } from "sonner";
import type { AppState, Product } from "@/types/InitialStatus";
import type { AppAction } from "@/reducer/reducerGeneral";

export interface StoreIdentityValue {
  storeId: string;
  slug: string;
  name: string | null;
  active: boolean;
  verified: boolean;
}

export interface CatalogValue {
  products: AppState["products"];
  categories: AppState["categories"];
}

export interface CurrencyValue {
  currencies: AppState["monedas"];
  selectedCurrencyId: number | null;
  selectedCurrency: AppState["monedas"][number] | null;
  selectCurrency: (id: number) => void;
}

export interface CartValue {
  lines: Product[];
  totalItems: number;
  hydrated: boolean;
  hydrationError: string | null;
  purchaseUuid: string;
  add: (product: Product) => void;
  clear: () => void;
  setPurchaseUuid: (uuid: string) => void;
}

export interface CompareValue {
  ids: string[];
  toggle: (productId: string) => void;
  setSlot: (index: 0 | 1, productId: string | null) => void;
  swap: () => void;
  clear: () => void;
}

export interface StoreUiValue {
  cartOpen: boolean;
  setCartOpen: Dispatch<SetStateAction<boolean>>;
}

export const StoreIdentityContext = createContext<StoreIdentityValue>({
  storeId: "",
  slug: "",
  name: "",
  active: false,
  verified: false,
});

export const CatalogContext = createContext<CatalogValue>({
  products: [],
  categories: [],
});

export const CurrencyContext = createContext<CurrencyValue>({
  currencies: [],
  selectedCurrencyId: null,
  selectedCurrency: null,
  selectCurrency: () => undefined,
});

export const CartContext = createContext<CartValue>({
  lines: [],
  totalItems: 0,
  hydrated: false,
  hydrationError: null,
  purchaseUuid: "",
  add: () => undefined,
  clear: () => undefined,
  setPurchaseUuid: () => undefined,
});

export const CompareContext = createContext<CompareValue>({
  ids: [],
  toggle: () => undefined,
  setSlot: () => undefined,
  swap: () => undefined,
  clear: () => undefined,
});

export const StoreUiContext = createContext<StoreUiValue>({
  cartOpen: false,
  setCartOpen: () => undefined,
});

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
    const raw: unknown = JSON.parse(
      window.localStorage.getItem(comparisonKey(slug)) ?? "[]",
    );
    const ids = Array.isArray(raw)
      ? raw.filter((id): id is string => typeof id === "string").slice(0, 2)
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
  const normalized = ids.filter(Boolean).slice(0, 2);
  comparisonCache.set(slug, normalized);
  try {
    window.localStorage.setItem(comparisonKey(slug), JSON.stringify(normalized));
  } catch {
    // La selección conserva validez durante la sesión aunque storage falle.
  }
  comparisonListeners.forEach((listener) => listener());
}

function subscribeComparison(listener: () => void) {
  comparisonListeners.add(listener);
  return () => comparisonListeners.delete(listener);
}

export function DomainContextsProvider({
  children,
  store,
  dispatchStore,
  cartHydrated,
  cartHydrationError,
  cartOpen,
  setCartOpen,
}: {
  children: ReactNode;
  store: AppState;
  dispatchStore: Dispatch<AppAction>;
  cartHydrated: boolean;
  cartHydrationError: string | null;
  cartOpen: boolean;
  setCartOpen: Dispatch<SetStateAction<boolean>>;
}) {
  const identity = useMemo<StoreIdentityValue>(
    () => ({
      storeId: store.store_id,
      slug: store.slug,
      name: store.name,
      active: store.active,
      verified: store.verified,
    }),
    [store.store_id, store.slug, store.name, store.active, store.verified],
  );

  const catalog = useMemo<CatalogValue>(
    () => ({ products: store.products, categories: store.categories }),
    [store.products, store.categories],
  );

  const selectedCurrency = useMemo(
    () => store.monedas.find((currency) => currency.defecto) ?? null,
    [store.monedas],
  );
  const selectCurrency = useCallback(
    (id: number) => dispatchStore({ type: "ChangeCurrent", payload: id }),
    [dispatchStore],
  );
  const currency = useMemo<CurrencyValue>(
    () => ({
      currencies: store.monedas,
      selectedCurrencyId: selectedCurrency?.id ?? null,
      selectedCurrency,
      selectCurrency,
    }),
    [store.monedas, selectedCurrency, selectCurrency],
  );

  const lines = useMemo(
    () =>
      (store.products ?? []).filter(
        (product) => Number(product.selected_variant?.Cant ?? 0) > 0,
      ),
    [store.products],
  );
  const totalItems = useMemo(
    () =>
      lines.reduce(
        (total, product) => total + Math.max(0, Number(product.selected_variant?.Cant ?? 0)),
        0,
      ),
    [lines],
  );
  const add = useCallback(
    (product: Product) =>
      dispatchStore({ type: "AddCart", payload: JSON.stringify(product) }),
    [dispatchStore],
  );
  const clear = useCallback(
    () => dispatchStore({ type: "Clean" }),
    [dispatchStore],
  );
  const setPurchaseUuid = useCallback(
    (uuid: string) => dispatchStore({ type: "SetPurchaseUuid", payload: uuid }),
    [dispatchStore],
  );
  const cart = useMemo<CartValue>(
    () => ({
      lines,
      totalItems,
      hydrated: cartHydrated,
      hydrationError: cartHydrationError,
      purchaseUuid: store.compraUUID ?? "",
      add,
      clear,
      setPurchaseUuid,
    }),
    [lines, totalItems, cartHydrated, cartHydrationError, store.compraUUID, add, clear, setPurchaseUuid],
  );

  const storedCompareIds = useSyncExternalStore(
    subscribeComparison,
    () => readComparison(store.slug),
    () => EMPTY_IDS,
  );
  const toggle = useCallback(
    (productId: string) => {
      if (!productId || !store.slug) return;
      const current = readComparison(store.slug);
      if (current.includes(productId)) {
        writeComparison(store.slug, current.filter((id) => id !== productId));
      } else if (current.length < 2) {
        writeComparison(store.slug, [...current, productId]);
      } else {
        writeComparison(store.slug, [current[0], productId]);
        toast.success("Comparación actualizada");
      }
    },
    [store.slug],
  );
  const setSlot = useCallback(
    (index: 0 | 1, productId: string | null) => {
      const next: (string | undefined)[] = [storedCompareIds[0], storedCompareIds[1]];
      next[index] = productId ?? undefined;
      writeComparison(store.slug, next.filter((id): id is string => Boolean(id)));
    },
    [store.slug, storedCompareIds],
  );
  const swap = useCallback(() => {
    if (storedCompareIds.length === 2) {
      writeComparison(store.slug, [storedCompareIds[1], storedCompareIds[0]]);
    }
  }, [store.slug, storedCompareIds]);
  const clearComparison = useCallback(
    () => writeComparison(store.slug, []),
    [store.slug],
  );
  const compare = useMemo<CompareValue>(
    () => ({
      ids: storedCompareIds,
      toggle,
      setSlot,
      swap,
      clear: clearComparison,
    }),
    [storedCompareIds, toggle, setSlot, swap, clearComparison],
  );

  const ui = useMemo(() => ({ cartOpen, setCartOpen }), [cartOpen, setCartOpen]);

  return (
    <StoreIdentityContext.Provider value={identity}>
      <CatalogContext.Provider value={catalog}>
        <CurrencyContext.Provider value={currency}>
          <CartContext.Provider value={cart}>
            <CompareContext.Provider value={compare}>
              <StoreUiContext.Provider value={ui}>
                {children}
              </StoreUiContext.Provider>
            </CompareContext.Provider>
          </CartContext.Provider>
        </CurrencyContext.Provider>
      </CatalogContext.Provider>
    </StoreIdentityContext.Provider>
  );
}
