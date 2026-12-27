export type CartVariantLike = {
  id?: string | null;
  default_variant?: boolean | null;
  attributes?: Record<string, unknown> | null;
  Cant?: unknown;
};

export type CartLineLike = {
  product_id: string;
  selected_variant?: CartVariantLike | null;
};

export function isDefaultVariant(
  variant: CartVariantLike | null | undefined,
): boolean {
  if (!variant?.id || variant.default_variant === true) return true;
  return (
    variant.attributes?.es_default === true ||
    variant.attributes?.tipo === "default"
  );
}

export function getCartLineKey(
  productId: string,
  variant: CartVariantLike | null | undefined,
): string {
  return isDefaultVariant(variant)
    ? productId
    : productId + ":" + String(variant?.id ?? "");
}

export function getSafeQuantity(value: unknown): number {
  const parsed = Number(value ?? 0);
  return Number.isFinite(parsed) ? Math.max(0, Math.floor(parsed)) : 0;
}

/** Replace a single product/variant line, or remove it when quantity is zero. */
export function mergeCartLine<T extends CartLineLike>(
  lines: T[],
  nextLine: T,
): T[] {
  const key = getCartLineKey(
    nextLine.product_id,
    nextLine.selected_variant,
  );
  const filtered = lines.filter(
    (line) => getCartLineKey(line.product_id, line.selected_variant) !== key,
  );
  return getSafeQuantity(nextLine.selected_variant?.Cant) <= 0
    ? filtered
    : [...filtered, nextLine];
}
