// reducerGeneral.ts
import {
  StarDistribution,
  AppState,
  Product,
  ProductVariant,
  ForcePriceMap,
} from "@/types/InitialStatus";
import { smartRound } from "@/lib/pricing/rounding";
import { toast } from "sonner";
import {
  convertQuantityDiscount,
  repriceVariantForQuantity,
} from "@/lib/cart/discountUtils";
import { canIncreaseProductQuantity } from "@/lib/cart/availability";
import { resolveForcedPrice, roundToNearestFive } from "@/lib/pricing/currency";

import { saveCartToIDB, clearCartFromIDB } from "@/lib/cart/indexedDBCart";

// ─── Force price (precio por moneda) ──────────────────────────────────────────
// Contrato definido en el admin (VariantsManager → product_variants.force_price)
// y tipado en @/types/InitialStatus junto a ProductVariant:
//   { [monedaId: string]: { mode: "default" | "fixed" | "disabled", value?: number } }
// - "default"  → usa la tasa general de la moneda (monedas.valor)
// - "fixed"    → ignora la tasa general y usa "value" como precio final directo
// - "disabled" → la variante no se vende en esa moneda

/**
 * Resuelve la conversión efectiva de una moneda para una variante puntual,
 * respetando el override de force_price si existe. Si el modo es "disabled",
 * la tasa general se devuelve igual (para no romper el cálculo de precio de
 * referencia) pero marcada con disabled:true para que la UI la trate como
 * no comprable en esa moneda.
 */
function resolveVariantRate(
  forcePrice: ForcePriceMap | undefined,
  monedaId: number,
  fallbackValor: number,
  valorOrigen: number,
): { valor: number; disabled: boolean; direct: boolean } {
  const cfg = forcePrice?.[String(monedaId)];
  if (!cfg || cfg.mode === "default") {
    return {
      valor: valorOrigen / fallbackValor,
      disabled: false,
      direct: false,
    };
  }
  if (cfg.mode === "disabled") {
    return {
      valor: valorOrigen / fallbackValor,
      disabled: true,
      direct: false,
    };
  }
  if (cfg.mode === "fixed" && Number(cfg.value) > 0) {
    return { valor: Number(cfg.value), disabled: false, direct: true };
  }
  return { valor: valorOrigen / fallbackValor, disabled: false, direct: false };
}

/**
 * true si la variante quedó marcada como no disponible en la moneda
 * actualmente seleccionada por el store. Útil en componentes de UI para
 * ocultar/deshabilitar botones de agregar al carrito.
 */
export function isCurrencyDisabled(
  variant: { currencyDisabled?: boolean } | null | undefined,
): boolean {
  return !!variant?.currencyDisabled;
}

// ─── Acciones tipadas ────────────────────────────────────────────────────────

export type AppAction =
  | { type: "Add"; payload: Partial<AppState> }
  | { type: "ChangeCurrent"; payload: number }
  | { type: "Clean" }
  | { type: "AddCart"; payload: string }
  | { type: "SetAfiliate"; payload: string }
  | { type: "AddComparar"; payload: string }
  | { type: "Loader"; payload: number }
  | { type: "Search"; payload: string }
  | { type: "animateCart"; payload: boolean }
  | { type: "balanceMode"; payload: boolean }
  | { type: "SetPurchaseUuid"; payload: string }
  | { type: "AddComent"; payload: { star: number } }
  | {
      type: "AddComentProduct";
      payload: { specific: string; data: { star: number } };
    }
  | { type: "HydrateCart"; payload: Product[] };

// ─── cartKey ────────────────────────────────────────────────────────────────
/**
 * Genera una clave única para identificar un item del carrito.
 * Si el producto tiene una variante NO-default seleccionada, la clave incluye
 * el id de la variante, permitiendo que el mismo producto con distintas
 * variantes coexista en el carrito como entradas separadas.
 *
 * Formato:
 *   - sin variante extra:           "product_id"
 *   - con variante no-default:      "product_id:variantId"
 */
/**
 * Determina si una variante es la "default" del producto.
 * Cubre todos los campos que el backend puede usar para indicarlo:
 *   - selected_variant.default === true
 *   - selected_variant.default_variant === true
 *   - selected_variant.attributes.es_default === true
 *   - selected_variant.attributes.tipo === "default"
 */
export function isDefaultVariant(
  sv: Product["selected_variant"] | undefined | null,
): boolean {
  if (!sv?.id) return true; // sin variante → default
  if (sv.default_variant === true) return true;

  type VariantAttributes = {
    attributes?: {
      es_default?: boolean;
      tipo?: string;
    };
  };

  const attrs = (sv as VariantAttributes).attributes;
  if (attrs?.es_default === true) return true;
  if (attrs?.tipo === "default") return true;
  return false;
}

export function cartKey(product: Product): string {
  if (isDefaultVariant(product.selected_variant)) return product.product_id;
  return `${product.product_id}:${product.selected_variant!.id}`;
}

function getSafeCartQuantity(
  rawQty: number | string | undefined,
  fallback = 0,
): number {
  const value = Number(rawQty ?? fallback);
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.floor(value));
}

function normalizeStoredVariant(
  product: Product,
  variant: ProductVariant | undefined,
  requestedQty?: number,
  stockControlled = true,
): ProductVariant | undefined {
  if (!variant) return undefined;

  const catalogVariant =
    product.variants?.find((candidate) => candidate.id === variant.id) ??
    product.selected_variant;

  const availableStock = Math.max(
    0,
    Number(catalogVariant?.stock ?? variant.stock ?? 0) || 0,
  );
  const safeQty = getSafeCartQuantity(requestedQty ?? variant.Cant ?? 0, 0);
  const clampedQty =
    availableStock > 0
      ? stockControlled
        ? Math.min(safeQty, availableStock)
        : safeQty
      : 0;

  if (clampedQty <= 0) return undefined;

  const normalizedVariant = {
    ...catalogVariant,
    ...variant,
    stock: availableStock,
    Cant: clampedQty,
    price: variant.price ?? catalogVariant?.price ?? 0,
    old_price: variant.old_price ?? catalogVariant?.old_price ?? 0,
    image: variant.image ?? catalogVariant?.image ?? "",
  };

  return (
    repriceVariantForQuantity(normalizedVariant, clampedQty) ??
    normalizedVariant
  );
}

function sanitizeHydratedProduct(
  savedProduct: Partial<Product> | undefined,
  catalogProducts: Product[],
  stockControlled = true,
): Product | null {
  if (!savedProduct || !savedProduct.product_id) return null;

  const catalog = catalogProducts.find(
    (item) => item.product_id === savedProduct.product_id,
  );
  if (!catalog) return null;

  const variant = savedProduct.selected_variant;
  const normalizedVariant = normalizeStoredVariant(
    catalog,
    variant,
    getSafeCartQuantity(variant?.Cant ?? savedProduct?.Cant, 0),
    stockControlled,
  );

  if (!normalizedVariant) return null;

  return {
    ...catalog,
    ...savedProduct,
    selected_variant: normalizedVariant,
  };
}

// ─── mergeCartDataWithProducts ───────────────────────────────────────────────
/**
 * Fusiona el carrito guardado (IDB) con el catálogo actual de productos.
 * Soporta variantes: si en el carrito hay un item con variantId, intenta
 * restaurar ese producto con esa variante seleccionada.
 */
function mergeCartDataWithProducts(
  products: Product[],
  savedCart: Product[],
  stockControlled = true,
): Product[] {
  if (!savedCart || !Array.isArray(savedCart) || savedCart.length === 0)
    return products;

  const sanitized = savedCart
    .map((saved) => sanitizeHydratedProduct(saved, products, stockControlled))
    .filter((item): item is Product => !!item);

  const deduped = new Map<string, Product>();
  for (const product of sanitized) {
    deduped.set(cartKey(product), product);
  }

  const stockSafeProducts = products.map(
    (product) => deduped.get(cartKey(product)) ?? product,
  );

  const mergedKeys = new Set(
    stockSafeProducts.map((product) => cartKey(product)),
  );

  for (const product of sanitized) {
    const key = cartKey(product);
    if (!mergedKeys.has(key)) {
      stockSafeProducts.push(product);
      mergedKeys.add(key);
    }
  }

  return stockSafeProducts;
}

// ─── persistCartIDB ──────────────────────────────────────────────────────────
/**
 * Persiste el carrito completo (incluyendo variantes) en IndexedDB.
 * Fire-and-forget: no debe usarse con await en el reducer.
 */
export function persistCartIDB(
  shopName: string,
  products: Product[],
  purchaseUuid?: string,
) {
  try {
    const productsToSave = products
      .filter((product) => {
        const hasProductQuantity =
          product.selected_variant?.Cant && product.selected_variant.Cant > 0;

        return hasProductQuantity;
      })
      .map((product) => {
        const productToSave: {
          productId: string;
          Cant?: number;
          variantId?: string;
          selected_variant?: Product["selected_variant"];
        } = {
          productId: product.product_id,
        };

        if (
          product.selected_variant?.Cant &&
          product.selected_variant.Cant > 0
        ) {
          productToSave.Cant = product.selected_variant.Cant;
          // ✅ Siempre guardar selected_variant completo para poder restaurar Cant
          productToSave.selected_variant = product.selected_variant;
        }

        if (
          product.selected_variant?.id &&
          !isDefaultVariant(product.selected_variant)
        ) {
          productToSave.variantId = product.selected_variant.id;
          // selected_variant ya fue asignado arriba
        }

        return productToSave;
      });

    if (productsToSave.length > 0) {
      saveCartToIDB(shopName, productsToSave, purchaseUuid).catch((err) =>
        console.error("Error persisting cart to IDB:", err),
      );
    } else {
      clearCartFromIDB(shopName).catch((err) =>
        console.error("Error clearing cart from IDB:", err),
      );
    }
  } catch (error) {
    console.error("Error preparing persistCartIDB:", error);
  }
}

// ─── reducerStore ────────────────────────────────────────────────────────────

export function reducerStore(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case "Add":
      return { ...state, ...action.payload };

    case "SetAfiliate":
      return { ...state, afiliate: action.payload };

    case "AddCart": {
      let newProduct: Product;
      try {
        newProduct = JSON.parse(action.payload);
      } catch {
        return state;
      }

      const catalogProduct = state.products.find(
        (p) => p.product_id === newProduct.product_id,
      );

      if (!catalogProduct || !newProduct.product_id) {
        return state;
      }

      // Primero la variante pedida: si no, una variante no-default heredaría
      // el stock de la default.
      const variantFromCatalog =
        catalogProduct.variants?.find(
          (variant) => variant.id === newProduct.selected_variant?.id,
        ) ?? catalogProduct.selected_variant;

      const availableStock = Math.max(
        0,
        Number(
          variantFromCatalog?.stock ?? newProduct.selected_variant?.stock ?? 0,
        ) || 0,
      );
      const requestedQty = getSafeCartQuantity(
        newProduct.selected_variant?.Cant,
        0,
      );

      const incomingKey = cartKey({
        ...catalogProduct,
        ...newProduct,
        selected_variant: {
          ...(variantFromCatalog ?? newProduct.selected_variant),
          ...newProduct.selected_variant,
        },
      } as Product);
      const currentCartQuantity = getSafeCartQuantity(
        state.products.find((product) => cartKey(product) === incomingKey)
          ?.selected_variant?.Cant,
        0,
      );

      // Cant=0 es la operación de quitar la línea; no debe depender del stock.
      if (requestedQty <= 0) {
        const updatedProducts = state.products.map((product) =>
          cartKey(product) === incomingKey
            ? {
                ...product,
                selected_variant: product.selected_variant
                  ? { ...product.selected_variant, Cant: 0 }
                  : product.selected_variant,
              }
            : product,
        );
        persistCartIDB(state.slug || "", updatedProducts);
        return {
          ...state,
          products: updatedProducts,
          cartActivityVersion: (state.cartActivityVersion ?? 0) + 1,
        };
      }

      if (
        !canIncreaseProductQuantity(
          catalogProduct.for_sale,
          requestedQty,
          currentCartQuantity,
        )
      ) {
        toast.error("No disponible para compra", {
          description: `${catalogProduct.title || "Este producto"} ya no está disponible para compra.`,
        });
        return state;
      }

      if (availableStock <= 0) {
        toast.error("Producto agotado", {
          description: `${newProduct.title || "Este producto"} no tiene stock disponible en este momento.`,
        });
        return state;
      }

      const safeQty = state.stock_enabled
        ? Math.min(requestedQty, availableStock)
        : requestedQty;
      const safeProduct = {
        ...catalogProduct,
        ...newProduct,
        selected_variant: {
          ...(variantFromCatalog ?? newProduct.selected_variant),
          ...newProduct.selected_variant,
          stock: availableStock,
          Cant: safeQty,
        },
      } as Product;

      if (
        isCurrencyDisabled(
          safeProduct.selected_variant as ProductVariant | undefined,
        ) &&
        (safeProduct.selected_variant?.Cant ?? 0) > 0
      ) {
        toast.error("No disponible", {
          description: `${safeProduct.title || "Este producto"} no está disponible en la moneda seleccionada.`,
        });
        return state;
      }

      const existingIndex = state.products.findIndex(
        (p) => cartKey(p) === incomingKey,
      );

      let updatedProducts: Product[];

      if (existingIndex >= 0) {
        updatedProducts = state.products.map((p) =>
          cartKey(p) === incomingKey ? safeProduct : p,
        );
      } else {
        const baseIndex = state.products.findIndex(
          (p) =>
            p.product_id === safeProduct.product_id &&
            p.selected_variant?.default_variant,
        );
        if (baseIndex >= 0) {
          updatedProducts = [
            ...state.products.slice(0, baseIndex + 1),
            safeProduct,
            ...state.products.slice(baseIndex + 1),
          ];
        } else {
          updatedProducts = [...state.products, safeProduct];
        }
      }

      const uniqueProducts = new Map<string, Product>();
      for (const item of updatedProducts) {
        uniqueProducts.set(cartKey(item), item);
      }

      const cleanedProducts = Array.from(uniqueProducts.values());
      persistCartIDB(state.slug || "", cleanedProducts);

      return {
        ...state,
        products: cleanedProducts,
        cartActivityVersion: (state.cartActivityVersion ?? 0) + 1,
      };
    }

    case "AddComparar": {
      const newComprar = JSON.parse(action.payload);
      const newProductComparar = state.products.map((p) =>
        p.product_id === newComprar.product_id
          ? { ...newComprar, comparar: !newComprar.comparar }
          : p,
      );
      if (
        newProductComparar.reduce(
          (sum, item) => sum + (item.comparar ? 1 : 0),
          0,
        ) > 2
      ) {
        toast.error("Error", {
          description: "Solo se permiten dos productos",
        });
        return state;
      }
      return { ...state, products: newProductComparar };
    }

    case "AddComent": {
      const total = state.comentarios.total + 1;
      return {
        ...state,
        comentarios: {
          ...state.comentarios,
          total,
        },
      };
    }

    case "SetPurchaseUuid":
      return { ...state, compraUUID: action.payload };

    case "AddComentProduct":
      return {
        ...state,
        products: state.products.map((p) => {
          if (p.product_id === action.payload.specific) {
            const key = String(
              action.payload.data.star,
            ) as keyof StarDistribution;
            const value = p.coment?.porEstrellas[key] + 1 || 0;
            return {
              ...p,
              coment: {
                ...p.coment,
                porEstrellas: { ...p.coment?.porEstrellas, [key]: value },
              },
            };
          }
          return p;
        }),
      };

    case "ChangeCurrent": {
      const id = action.payload as number;
      const newDefault = state.monedas.find((m) => m.id === id);
      if (!newDefault) return state;

      const oldDefault = state.monedas.find((m) => m.defecto) ?? { valor: 1 };
      const valorNew = Number(newDefault.valor ?? 1) || 1;
      const valorOld = Number(oldDefault.valor ?? 1) || 1;

      const monedaMap = (state.monedas || []).reduce<
        Record<number, (typeof state.monedas)[0]>
      >((acc, m) => {
        acc[m.id] = m;
        return acc;
      }, {});

      const envFactor = valorOld / valorNew;

      // Se acumulan aquí los títulos de productos que quedaron fuera del
      // carrito por no estar disponibles en la nueva moneda (force_price:
      // disabled), para avisar al usuario con un solo toast al final.
      const removedFromCart: string[] = [];

      const nextProducts = (state.products || []).map((p) => {
        const monedaOrigen =
          monedaMap[p.default_currency_id || 0] ?? oldDefault;
        const valorOrigen = Number(monedaOrigen?.valor ?? 1) || 1;

        const convertVariant = (
          variant: ProductVariant | undefined,
        ): ProductVariant | undefined => {
          if (!variant) return variant;

          // Factor de conversión REAL — siempre la tasa entre monedas,
          // nunca el valor de un force_price "fixed"
          const factor = valorOrigen / valorNew;

          // Solo nos interesa "disabled" de acá; el "valor" de fixed
          // ya no se usa para escalar nada, solo lo maneja resolveForcedPrice
          const { disabled } = resolveVariantRate(
            variant.force_price,
            newDefault.id,
            valorNew,
            valorOrigen,
          );

          const convertPrice = (value: number) =>
            value == null
              ? undefined
              : resolveForcedPrice(
                  value,
                  valorOrigen,
                  valorNew,
                  variant.force_price,
                  newDefault.id,
                );

          // Si la variante queda deshabilitada en la nueva moneda y estaba
          // en el carrito (Cant > 0), se saca del carrito.
          const wasInCart = (variant.Cant ?? 0) > 0;
          const mustDropFromCart = disabled && wasInCart;

          return {
            ...variant,
            currencyDisabled: disabled,
            ...(mustDropFromCart ? { Cant: 0 } : {}),
            ...(variant.basePrice != null
              ? { basePrice: convertPrice(variant.basePrice) ?? 0 }
              : {}),
            price: convertPrice(variant.price || 0) ?? 0,
            old_price: convertPrice(variant.old_price || 0) ?? 0,
            purchase_price:
              variant.purchase_price != null
                ? smartRound(
                    roundToNearestFive((variant.purchase_price ?? 0) * factor),
                  )
                : 0,
            packaging:
              variant.packaging != null
                ? smartRound(
                    roundToNearestFive((variant.packaging ?? 0) * factor),
                  )
                : 0,
            quantity_discounts:
              variant.quantity_discounts?.map((rule) =>
                convertQuantityDiscount(rule, factor),
              ) ?? [],
          };
        };

        const updatedVariant = convertVariant(
          p.selected_variant as ProductVariant | undefined,
        );

        if (
          (p.selected_variant?.Cant ?? 0) > 0 &&
          updatedVariant?.currencyDisabled &&
          (updatedVariant.Cant ?? 0) === 0
        ) {
          removedFromCart.push(p.title || "Producto");
        }

        return {
          ...p,
          default_moneda: newDefault.id,
          default_currency_id: newDefault.id,
          variants: (p.variants || []).map(
            (variant) =>
              convertVariant(
                variant as ProductVariant,
              )! as Product["variants"][number],
          ),
          selected_variant: updatedVariant as Product["selected_variant"],
        };
      });

      if (removedFromCart.length > 0) {
        persistCartIDB(state.slug || "", nextProducts);
        toast.error("Productos fuera del carrito", {
          description:
            removedFromCart.length === 1
              ? `${removedFromCart[0]} no está disponible en ${newDefault.nombre} y se quitó del carrito.`
              : `${removedFromCart.length} productos no están disponibles en ${newDefault.nombre} y se quitaron del carrito.`,
        });
      }

      return {
        ...state,
        ...(removedFromCart.length > 0
          ? {
              cartActivityVersion: (state.cartActivityVersion ?? 0) + 1,
            }
          : {}),
        envios: (state.envios ?? []).map((env) => ({
          ...env,
          precio: smartRound(roundToNearestFive((env.precio ?? 0) * envFactor)),
        })),
        monedas: (state.monedas || []).map((obj) => ({
          ...obj,
          defecto: obj.id === id,
        })),
        products: nextProducts,
      };
    }

    case "Clean": {
      try {
        clearCartFromIDB(state.slug || "").catch((err) =>
          console.error("Error clearing cart in IDB:", err),
        );

        // Eliminar entradas de variantes no-default; restablecer Cant en todas
        const updatedProducts = state.products
          .filter((p) => isDefaultVariant(p.selected_variant))
          .map((p) => ({
            ...p,
            selected_variant: p.selected_variant
              ? { ...p.selected_variant, Cant: 0 }
              : p.selected_variant,
            Cant: 0,
          }));

        return {
          ...state,
          products: updatedProducts,
          cartActivityVersion: (state.cartActivityVersion ?? 0) + 1,
        };
      } catch (error) {
        console.error("Error clearing cart:", error);
        return state;
      }
    }

    case "HydrateCart": {
      const savedCart = action.payload;
      const mergedProducts = mergeCartDataWithProducts(
        state.products,
        savedCart,
        state.stock_enabled,
      );
      const hasCartItems = mergedProducts.some(
        (product) => (product.selected_variant?.Cant ?? 0) > 0,
      );
      return {
        ...state,
        products: mergedProducts,
        ...(hasCartItems
          ? {
              cartActivityVersion: (state.cartActivityVersion ?? 0) + 1,
            }
          : {}),
      };
    }

    default:
      return state;
  }
}

export const redondearAMultiploDe5 = roundToNearestFive;
