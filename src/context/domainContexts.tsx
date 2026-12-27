"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import type { AppState, Current, Product, ProductVariant } from "@/types/InitialStatus";
import type { AppAction } from "@/reducer/reducerGeneral";
import { loadCartFromIDB, saveCartToIDB } from "@/lib/cart/indexedDBCart";
import type { SavedProduct } from "@/lib/cart/indexedDBCart";
import { decodeShareCart } from "@/lib/cart/shareCart";
import { repriceVariantForQuantity, convertQuantityDiscount } from "@/lib/cart/discountUtils";
import { canIncreaseProductQuantity } from "@/lib/cart/availability";
import {
  convertAndRoundCurrency,
  resolveForcedPrice,
} from "@/lib/pricing/currency";
import {
  getCartLineKey,
  getSafeQuantity,
  isDefaultVariant,
  mergeCartLine as mergeLines,
} from "@/lib/cart/domainCart";
import {
  normalizeCompareIds,
  setCompareSlotId,
  swapCompareIds,
  toggleCompareId,
} from "@/lib/compare/domainCompare";
import {
  getCurrencyConversionFactor,
  isCurrencyDisabled,
} from "@/lib/pricing/domainCurrency";

export interface StoreIdentityValue {
  storeId: string;
  slug: string;
  name: string | null;
  active: boolean;
  verified: boolean;
}
export interface CatalogPageData {
  products: Product[];
  totalCount: number;
  page: number;
  pageSize: number;
  hasMore: boolean;
}
export interface CatalogValue {
  /** Productos normalizados en la moneda seleccionada, para renderizado. */
  products: Product[];
  /** Datos originales sin conversión, fuente para mutaciones del carrito. */
  sourceProducts: Product[];
  categories: AppState["categories"];
  totalCount: number;
  hasMore: boolean;
  loadingMore: boolean;
  loadMore: () => Promise<void>;
  searchCatalog: (query: string, categoryId: string | null, onlyAvailable: boolean) => Promise<void>;
}
export interface CurrencyValue {
  currencies: Current[];
  selectedCurrencyId: number | null;
  selectedCurrency: Current | null;
  selectCurrency: (id: number) => void;
  convertProduct: (product: Product) => Product;
  convertVariant: (variant: ProductVariant, sourceCurrencyId: number | null) => ProductVariant;
}
export interface CartValue {
  lines: Product[];
  sourceLines: Product[];
  totalItems: number;
  hydrated: boolean;
  hydrationError: string | null;
  purchaseUuid: string;
  add: (product: Product) => void;
  setQuantity: (productId: string, variantId: string | null, quantity: number, sourceProduct?: Product) => void;
  getQuantity: (productId: string, variantId?: string | null) => number;
  clear: () => void;
  setPurchaseUuid: (uuid: string) => void;
}
export interface CompareValue {
  ids: string[];
  products: Product[];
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
  storeId: "", slug: "", name: "", active: false, verified: false,
});
export const CatalogContext = createContext<CatalogValue>({
  products: [], sourceProducts: [], categories: [], totalCount: 0, hasMore: false,
  loadingMore: false, loadMore: async () => undefined,
  searchCatalog: async () => undefined,
});
export const CurrencyContext = createContext<CurrencyValue>({
  currencies: [], selectedCurrencyId: null, selectedCurrency: null,
  selectCurrency: () => undefined,
  convertProduct: (product) => product,
  convertVariant: (variant) => variant,
});
export const CartContext = createContext<CartValue>({
  lines: [], sourceLines: [], totalItems: 0, hydrated: false,
  hydrationError: null, purchaseUuid: "", add: () => undefined,
  setQuantity: () => undefined, getQuantity: () => 0,
  clear: () => undefined, setPurchaseUuid: () => undefined,
});
export const CompareContext = createContext<CompareValue>({
  ids: [], products: [], toggle: () => undefined, setSlot: () => undefined,
  swap: () => undefined, clear: () => undefined,
});
export const StoreUiContext = createContext<StoreUiValue>({
  cartOpen: false, setCartOpen: () => undefined,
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
function getVariantForProduct(product: Product, variantId: string | null): ProductVariant {
  if (variantId) {
    const found = product.variants?.find((variant) => variant.id === variantId);
    if (found) return found;
    if (product.selected_variant?.id === variantId) return product.selected_variant;
  }
  return (
    product.variants?.find((variant) => variant.default_variant) ??
    product.selected_variant ??
    product.variants?.[0] ?? {
      id: "", product_id: product.product_id, label: "",
      attributes: { es_default: true }, price: 0, old_price: 0,
      purchase_price: 0, basePrice: 0, stock: 0, image: null,
      color: null, default_variant: true, packaging: 0,
      created_at: "", updated_at: "", Cant: 0,
    }
  );
}
function toSavedProducts(lines: Product[]): SavedProduct[] {
  return lines
    .filter((line) => getSafeQuantity(line.selected_variant?.Cant) > 0)
    .map((line) => {
      const variant = line.selected_variant;
      const saved: SavedProduct = {
        productId: line.product_id,
        Cant: getSafeQuantity(variant?.Cant),
        selected_variant: variant,
      };
      if (variant?.id && !isDefaultVariant(variant)) saved.variantId = variant.id;
      return saved;
    });
}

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
  const [routeProducts, setRouteProducts] = useState<Product[]>(store.products ?? []);

  useEffect(() => {
    let cancelled = false;
    const current = productRouteId
      ? (store.products ?? []).find((product) => product.product_id === productRouteId)
      : null;

    if (!productRouteId) {
      setRouteProducts(store.products ?? []);
      return;
    }
    if (current) {
      setRouteProducts([current]);
      return;
    }

    setRouteProducts([]);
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
          setRouteProducts(Array.isArray(payload.products) ? payload.products : []);
        }
      })
      .catch((error) => {
        console.error("Header product lookup failed:", error);
        if (!cancelled) setRouteProducts([]);
      });

    return () => {
      cancelled = true;
    };
  }, [store.slug, store.products, productRouteId]);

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

  const [sourceLines, setSourceLines] = useState<Product[]>([]);
  const [cartHydrated, setCartHydrated] = useState(false);
  const [cartHydrationError, setCartHydrationError] = useState<string | null>(null);
  const handledShareRef = useRef<string | null>(null);

  useEffect(() => {
    if (!store.slug) {
      setSourceLines([]);
      setCartHydrated(false);
      setCartHydrationError(null);
      return;
    }
    let cancelled = false;
    setCartHydrated(false);
    setCartHydrationError(null);
    handledShareRef.current = null;

    void (async () => {
      try {
        const saved = await loadCartFromIDB(store.slug);
        if (cancelled) return;
        if (saved?.purchaseUuid) {
          dispatchStore({ type: "SetPurchaseUuid", payload: saved.purchaseUuid });
        }

        const entries = saved?.products ?? [];
        const productIds = entries
          .map((item) => item.productId)
          .filter((id): id is string => typeof id === "string" && id.length > 0);

        let restored: Product[] = [];
        if (productIds.length > 0) {
          const response = await fetch(
            "/api/tienda/" + encodeURIComponent(store.slug) + "/products",
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ productIds: [...new Set(productIds)] }),
              cache: "no-store",
            },
          );
          if (!response.ok) throw new Error("No se pudo recuperar el catálogo guardado.");
          const payload = (await response.json()) as { products?: Product[] };
          const currentProducts = Array.isArray(payload.products) ? payload.products : [];
          const byId = new Map(currentProducts.map((product) => [product.product_id, product]));

          restored = entries.flatMap((savedProduct) => {
            const product = byId.get(savedProduct.productId);
            if (!product) return [];
            const variantId = savedProduct.variantId ?? savedProduct.selected_variant?.id ?? null;
            const variant = getVariantForProduct(product, variantId);
            const requested = getSafeQuantity(savedProduct.Cant ?? savedProduct.selected_variant?.Cant);
            const stock = Math.max(0, Number(variant.stock ?? 0));
            const safeQuantity = requested <= 0 || stock <= 0
              ? 0
              : store.stock_enabled ? Math.min(requested, stock) : requested;
            if (safeQuantity <= 0) return [];
            const repriced = repriceVariantForQuantity(variant, safeQuantity) ?? variant;
            return [{
              ...product,
              selected_variant: { ...repriced, stock, Cant: safeQuantity },
            }];
          });
        }
        if (!cancelled) {
          const deduped = new Map<string, Product>();
          for (const line of restored) {
            deduped.set(getCartLineKey(line.product_id, line.selected_variant), line);
          }
          setSourceLines([...deduped.values()]);
          setCartHydrated(true);
        }
      } catch (error) {
        if (!cancelled) {
          console.error("Cart restoration failed:", error);
          setCartHydrationError(
            "No se pudo restaurar el carrito guardado. Vuelve a cargar la página para intentarlo de nuevo.",
          );
          setCartHydrated(true);
        }
      }
    })();
    return () => { cancelled = true; };
  }, [store.slug, store.stock_enabled, dispatchStore]);

  useEffect(() => {
    if (!store.slug || !cartHydrated || !sharedCartParam) return;
    if (handledShareRef.current === sharedCartParam) return;
    const sharedItems = decodeShareCart(sharedCartParam);
    handledShareRef.current = sharedCartParam;
    const url = new URL(window.location.href);
    url.searchParams.delete("cart");
    window.history.replaceState({}, "", url.toString());
    if (!sharedItems?.length) return;

    let cancelled = false;
    void (async () => {
      try {
        const productIds = [...new Set(sharedItems.map((item) => item.id))];
        const response = await fetch(
          "/api/tienda/" + encodeURIComponent(store.slug) + "/products",
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ productIds }),
            cache: "no-store",
          },
        );
        if (!response.ok) throw new Error("No se pudo resolver el carrito compartido.");
        const payload = (await response.json()) as { products?: Product[] };
        const byId = new Map((Array.isArray(payload.products) ? payload.products : []).map((item) => [item.product_id, item]));
        if (cancelled) return;
        setSourceLines((current) => {
          const next = new Map(current.map((line) => [
            getCartLineKey(line.product_id, line.selected_variant), line,
          ]));
          for (const shared of sharedItems) {
            const product = byId.get(shared.id);
            if (!product) continue;
            const variant = getVariantForProduct(product, shared.vid ?? null);
            const stock = Math.max(0, Number(variant.stock ?? 0));
            const qty = getSafeQuantity(store.stock_enabled ? Math.min(shared.qty, stock) : shared.qty);
            if (qty <= 0 || stock <= 0) continue;
            const repriced = repriceVariantForQuantity(variant, qty) ?? variant;
            const line: Product = {
              ...product,
              selected_variant: { ...repriced, stock, Cant: qty },
            };
            next.set(getCartLineKey(line.product_id, line.selected_variant), line);
          }
          return [...next.values()];
        });
      } catch (error) {
        if (!cancelled) {
          console.error("Shared cart could not be restored:", error);
          toast.error("No se pudo importar el carrito compartido.");
        }
      }
    })();
    return () => { cancelled = true; };
  }, [store.slug, store.stock_enabled, cartHydrated, sharedCartParam]);

  const selectedCurrency = useMemo(
    () => store.monedas.find((currency) => currency.defecto) ?? store.monedas[0] ?? null,
    [store.monedas],
  );

  const convertVariant = useCallback(
    (variant: ProductVariant, sourceCurrencyId: number | null): ProductVariant => {
      if (!selectedCurrency) return variant;
      const source = store.monedas.find((currency) => currency.id === sourceCurrencyId) ?? selectedCurrency;
      const sourceRate = Number(source.valor ?? 1) || 1;
      const targetRate = Number(selectedCurrency.valor ?? 1) || 1;
      const factor = getCurrencyConversionFactor(sourceRate, targetRate);
      const resolve = (value: number | null | undefined) =>
        resolveForcedPrice(
          Number(value ?? 0), sourceRate, targetRate,
          variant.force_price, selectedCurrency.id,
        );
      return {
        ...variant,
        price: resolve(variant.price),
        old_price: resolve(variant.old_price),
        basePrice: resolve(variant.basePrice ?? variant.price),
        purchase_price: convertAndRoundCurrency(variant.purchase_price ?? 0, sourceRate, targetRate),
        packaging: convertAndRoundCurrency(variant.packaging ?? 0, sourceRate, targetRate),
        quantity_discounts: variant.quantity_discounts?.map((rule) => convertQuantityDiscount(rule, factor)) ?? [],
        currencyDisabled: isCurrencyDisabled(variant.force_price, selectedCurrency.id),
      };
    },
    [selectedCurrency, store.monedas],
  );

  const convertProduct = useCallback(
    (product: Product): Product => {
      const variants = (product.variants ?? []).map((variant) =>
        convertVariant(variant, product.default_currency_id),
      );
      const selectedSource =
        product.variants?.find((variant) => variant.id === product.selected_variant?.id) ??
        product.selected_variant;
      const selected_variant = selectedSource
        ? convertVariant(selectedSource, product.default_currency_id)
        : product.selected_variant;
      return {
        ...product,
        default_currency_id: selectedCurrency?.id ?? product.default_currency_id,
        variants,
        selected_variant,
      };
    },
    [convertVariant, selectedCurrency],
  );

  const selectCurrency = useCallback(
    (id: number) => {
      if (!store.monedas.some((currency) => currency.id === id)) return;
      if (store.monedas.find((currency) => currency.defecto)?.id === id) return;
      dispatchStore({ type: "ChangeCurrent", payload: id });
      const removed = sourceLines.filter(
        (line) => line.selected_variant?.force_price?.[String(id)]?.mode === "disabled",
      );
      if (removed.length > 0) {
        setSourceLines((current) => current.filter(
          (line) => line.selected_variant?.force_price?.[String(id)]?.mode !== "disabled",
        ));
        toast.error(
          removed.length === 1
            ? "Un producto se quitó del carrito porque no se vende en esa moneda."
            : removed.length + " productos se quitaron del carrito porque no se venden en esa moneda.",
        );
      }
    },
    [store.monedas, dispatchStore, sourceLines],
  );

  const currency = useMemo<CurrencyValue>(
    () => ({
      currencies: store.monedas, selectedCurrencyId: selectedCurrency?.id ?? null,
      selectedCurrency, selectCurrency, convertProduct, convertVariant,
    }),
    [store.monedas, selectedCurrency, selectCurrency, convertProduct, convertVariant],
  );

  const add = useCallback(
    (product: Product) => {
      setSourceLines((current) => {
        const variant = getVariantForProduct(product, product.selected_variant?.id ?? null);
        const quantity = getSafeQuantity(product.selected_variant?.Cant);
        const key = getCartLineKey(product.product_id, variant);
        const existing = current.find((line) =>
          getCartLineKey(line.product_id, line.selected_variant) === key,
        );
        const currentQuantity = getSafeQuantity(existing?.selected_variant?.Cant);
        if (quantity <= 0) return current.filter(
          (line) => getCartLineKey(line.product_id, line.selected_variant) !== key,
        );
        if (!canIncreaseProductQuantity(product.for_sale, quantity, currentQuantity)) {
          toast.error("No disponible para compra", {
            description: (product.title || "Este producto") + " ya no está disponible para compra.",
          });
          return current;
        }
        const stock = Math.max(0, Number(variant.stock ?? 0));
        if (stock <= 0) {
          toast.error("Producto agotado");
          return current;
        }
        const selectedId = store.monedas.find((currencyItem) => currencyItem.defecto)?.id ?? null;
        if (selectedId !== null && variant.force_price?.[String(selectedId)]?.mode === "disabled") {
          toast.error("No disponible en la moneda seleccionada");
          return current;
        }
        const safeQuantity = store.stock_enabled ? Math.min(quantity, stock) : quantity;
        const repriced = repriceVariantForQuantity(variant, safeQuantity) ?? variant;
        return mergeLines(current, {
          ...product,
          selected_variant: { ...repriced, stock, Cant: safeQuantity },
        });
      });
    },
    [store.monedas, store.stock_enabled],
  );

  const setQuantity = useCallback(
    (productId: string, variantId: string | null, quantity: number, sourceProduct?: Product) => {
      setSourceLines((current) => {
        const existing = current.find((line) =>
          line.product_id === productId &&
          (variantId
            ? line.selected_variant?.id === variantId
            : isDefaultVariant(line.selected_variant)),
        );
        const product = existing ?? sourceProduct;
        if (!product) return current;
        const variant = getVariantForProduct(product, variantId);
        const key = getCartLineKey(productId, variant);
        const requested = getSafeQuantity(quantity);
        if (requested <= 0) return current.filter(
          (line) => getCartLineKey(line.product_id, line.selected_variant) !== key,
        );
        if (!canIncreaseProductQuantity(product.for_sale, requested, getSafeQuantity(existing?.selected_variant?.Cant))) {
          toast.error("No disponible para compra");
          return current;
        }
        const stock = Math.max(0, Number(variant.stock ?? 0));
        if (stock <= 0) {
          toast.error("Producto agotado");
          return current;
        }
        const selectedId = store.monedas.find((currencyItem) => currencyItem.defecto)?.id ?? null;
        if (selectedId !== null && variant.force_price?.[String(selectedId)]?.mode === "disabled") {
          toast.error("No disponible en la moneda seleccionada");
          return current;
        }
        const safeQuantity = store.stock_enabled ? Math.min(requested, stock) : requested;
        const repriced = repriceVariantForQuantity(variant, safeQuantity) ?? variant;
        return mergeLines(current, {
          ...product,
          selected_variant: { ...repriced, stock, Cant: safeQuantity },
        });
      });
    },
    [store.monedas, store.stock_enabled],
  );

  const getQuantity = useCallback(
    (productId: string, variantId?: string | null) => {
      const line = sourceLines.find((item) =>
        item.product_id === productId &&
        (variantId
          ? item.selected_variant?.id === variantId
          : isDefaultVariant(item.selected_variant)),
      );
      return getSafeQuantity(line?.selected_variant?.Cant);
    },
    [sourceLines],
  );

  const clear = useCallback(() => setSourceLines([]), []);
  const setPurchaseUuid = useCallback(
    (uuid: string) => dispatchStore({ type: "SetPurchaseUuid", payload: uuid }),
    [dispatchStore],
  );

  useEffect(() => {
    if (!cartHydrated || !store.slug) return;
    void saveCartToIDB(
      store.slug,
      toSavedProducts(sourceLines),
      store.compraUUID || undefined,
    ).catch((error) => console.error("Unable to persist cart:", error));
  }, [store.slug, store.compraUUID, cartHydrated, sourceLines]);

  const displayLines = useMemo(
    () => sourceLines.map(convertProduct),
    [sourceLines, convertProduct],
  );
  const totalItems = useMemo(
    () => sourceLines.reduce(
      (total, line) => total + getSafeQuantity(line.selected_variant?.Cant),
      0,
    ),
    [sourceLines],
  );

  const cart = useMemo<CartValue>(
    () => ({
      lines: displayLines, sourceLines, totalItems,
      hydrated: cartHydrated, hydrationError: cartHydrationError,
      purchaseUuid: store.compraUUID || "",
      add, setQuantity, getQuantity, clear, setPurchaseUuid,
    }),
    [
      displayLines, sourceLines, totalItems, cartHydrated, cartHydrationError,
      store.compraUUID, add, setQuantity, getQuantity, clear, setPurchaseUuid,
    ],
  );

  const storedCompareIds = useSyncExternalStore(
    subscribeComparison,
    () => readComparison(store.slug),
    () => EMPTY_IDS,
  );
  const compareIdsKey = storedCompareIds.join("|");
  const compareProductsKey = store.slug + "::" + compareIdsKey;
  const [comparedProductsState, setComparedProductsState] = useState<{
    key: string;
    products: Product[];
  }>({ key: "", products: [] });
  const comparedProducts =
    !compareIdsKey || comparedProductsState.key !== compareProductsKey
      ? []
      : comparedProductsState.products;

  useEffect(() => {
    if (!store.slug || storedCompareIds.length === 0) return;
    let cancelled = false;
    void fetch(
      "/api/tienda/" + encodeURIComponent(store.slug) + "/products",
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
  }, [store.slug, storedCompareIds, compareProductsKey]);

  const toggle = useCallback(
    (productId: string) => {
      if (!productId || !store.slug) return;
      const current = readComparison(store.slug);
      const next = toggleCompareId(current, productId);
      writeComparison(store.slug, next);
      if (!current.includes(productId) && current.length >= 2) {
        toast.success("Comparación actualizada");
      }
    },
    [store.slug],
  );
  const setSlot = useCallback(
    (index: 0 | 1, productId: string | null) => {
      writeComparison(
        store.slug,
        setCompareSlotId(storedCompareIds, index, productId),
      );
    },
    [store.slug, storedCompareIds],
  );
  const swap = useCallback(() => {
    writeComparison(store.slug, swapCompareIds(storedCompareIds));
  }, [store.slug, storedCompareIds]);
  const clearComparison = useCallback(() => writeComparison(store.slug, []), [store.slug]);
  const compare = useMemo<CompareValue>(
    () => ({ ids: storedCompareIds, products: comparedProducts, toggle, setSlot, swap, clear: clearComparison }),
    [storedCompareIds, comparedProducts, toggle, setSlot, swap, clearComparison],
  );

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

export function useCatalog() { return useContext(CatalogContext); }
export function useCurrency() { return useContext(CurrencyContext); }
export function useCart() { return useContext(CartContext); }
export function useStoreIdentity() { return useContext(StoreIdentityContext); }
