import { Product, ProductVariant } from "@/types/InitialStatus";
import { cartKey, isDefaultVariant } from "@/reducer/reducerGeneral";
import { getVariantBasePrice } from "@/lib/cart/discountUtils";
import {
  getVisibleAttributes,
  normalizeAttrValue,
} from "@/lib/cart/variantUtils";

export type Side = 0 | 1 | null;

/** Una sola entrada por producto (store.products repite las líneas con variante) */
export function uniqueProducts(products: Product[]): Product[] {
  const map = new Map<string, Product>();
  for (const p of products) {
    if (!map.has(p.product_id) || isDefaultVariant(p.selected_variant)) {
      map.set(p.product_id, p);
    }
  }
  return Array.from(map.values());
}

export function variantOptions(product: Product): ProductVariant[] {
  return ((product.variants ?? []) as ProductVariant[]).filter(
    (v) => v.sold_out !== false,
  );
}

export function variantLabel(v: ProductVariant): string {
  if (v.label) return v.label;
  const attrs = Object.values(getVisibleAttributes(v)).map((x) =>
    String(normalizeAttrValue(x)),
  );
  return attrs.join(" / ") || "Estándar";
}

/** Datos ya resueltos de una columna, con la variante elegida */
export function buildColumn(
  product: Product,
  variantId: string | undefined,
  storeProducts: Product[],
) {
  const base = variantOptions(product).find((v) => v.id === variantId);
  const chosen = (base ?? product.selected_variant) as ProductVariant;
  const key = cartKey({
    ...product,
    selected_variant: chosen as Product["selected_variant"],
  });
  const line = storeProducts.find((p) => cartKey(p) === key);
  const qty = line?.selected_variant?.Cant ?? 0;
  const variant = { ...chosen, Cant: qty } as ProductVariant;

  const price = getVariantBasePrice(variant as Product["selected_variant"]);
  const oldPrice = variant.old_price ?? 0;
  const packaging = variant.packaging ?? 0;

  return {
    product,
    variant,
    qty,
    price,
    oldPrice,
    packaging,
    total: price + packaging,
    discount:
      oldPrice > price ? Math.round(((oldPrice - price) / oldPrice) * 100) : 0,
    stock: variant.stock ?? 0,
    rating: product.coment?.promedio ?? 0,
    reviews: product.coment?.total ?? 0,
    volume: (variant.quantity_discounts?.length ?? 0) > 0,
    currencyDisabled: !!variant.currencyDisabled,
    buyable: product.for_sale !== false && !variant.currencyDisabled,
  };
}

export type Column = ReturnType<typeof buildColumn>;

export function best(
  a: number,
  b: number,
  mode: "higher" | "lower" = "higher",
): Side {
  if (a === b) return null;
  return (mode === "higher" ? a > b : a < b) ? 0 : 1;
}

const norm = (s: string) => s.trim().toLowerCase();

export function splitCharacteristics(a: Product, b: Product) {
  const la = (a.characteristics ?? []).filter(Boolean);
  const lb = (b.characteristics ?? []).filter(Boolean);
  const sa = new Set(la.map(norm));
  const sb = new Set(lb.map(norm));
  return {
    shared: la.filter((x) => sb.has(norm(x))),
    onlyA: la.filter((x) => !sb.has(norm(x))),
    onlyB: lb.filter((x) => !sa.has(norm(x))),
  };
}

/** Une las info_sections de ambos por etiqueta para ponerlas frente a frente */
export function pairSections(a: Product, b: Product) {
  const rows = new Map<string, { label: string; values: [string, string] }>();
  [a, b].forEach((p, i) => {
    for (const s of p.info_sections ?? []) {
      if (!s.label || !s.content) continue;
      const key = norm(s.label);
      const row = rows.get(key) ?? {
        label: s.label,
        values: ["", ""] as [string, string],
      };
      row.values[i] = s.content;
      rows.set(key, row);
    }
  });
  return Array.from(rows.values());
}

export function cleanText(raw?: string | null): string {
  if (!raw) return "";
  const text = raw.trim();
  // Formato raro del backend: {"Yogurt Natural ", " Topin"}
  if (!text.startsWith("{")) return text;
  return text
    .replace(/[{}"]/g, "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .join(" · ");
}
