import type { ProductVariant } from "@/types/domains/catalog";
import { getVisibleAttributes, normalizeAttrValue } from "@/lib/cart/variantUtils";

/**
 * Selects the initial variant without coupling the rule to React state.
 * Available stock wins; a default variant is the preferred fallback.
 */
export function pickInitialVariant<T extends Pick<ProductVariant, "id" | "default_variant" | "stock">>(
  variants: T[],
): T | undefined {
  if (variants.length === 0) return undefined;
  if (variants.length === 1) return variants[0];

  return (
    variants.find((variant) => variant.default_variant && (variant.stock ?? 0) > 0) ??
    variants.find((variant) => (variant.stock ?? 0) > 0) ??
    variants.find((variant) => variant.default_variant) ??
    variants[0]
  );
}

/** Returns true only when the selected attribute combination has stock. */
export function isProductVariantSelectionValid(
  variants: ProductVariant[],
  selection: Record<string, unknown>,
): boolean {
  return variants.some((variant) => {
    if ((variant.stock ?? 0) <= 0) return false;
    const attributes = getVisibleAttributes(variant);
    return Object.entries(selection).every(
      ([key, value]) =>
        key in attributes &&
        normalizeAttrValue(attributes[key]) === normalizeAttrValue(value),
    );
  });
}
