function parseArray(value: unknown): unknown[] {
  if (Array.isArray(value)) return value;
  if (typeof value !== "string") return [];

  try {
    const parsed: unknown = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function parseCharacteristics(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.filter(
      (item): item is string =>
        typeof item === "string" && item.trim().length > 0,
    ).map((item) => item.trim());
  }

  if (typeof value !== "string" || value.trim() === "") return [];

  try {
    const parsed: unknown = JSON.parse(value);
    if (Array.isArray(parsed)) return parseCharacteristics(parsed);
    if (typeof parsed === "string" && parsed !== value) {
      return parseCharacteristics(parsed);
    }
  } catch {
    // PostgreSQL array text can be returned without JSON quoting rules.
  }

  return value
    .replace(/[{}"]/g, "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function parseBoolean(value: unknown, fallback: boolean): boolean {
  if (typeof value === "boolean") return value;
  if (value === 1 || value === "1" || value === "true") return true;
  if (value === 0 || value === "0" || value === "false") return false;
  return fallback;
}

function parseText(...values: unknown[]): string {
  const value = values.find(
    (candidate) => typeof candidate === "string" && candidate.trim() !== "",
  );
  return typeof value === "string" ? value : "";
}

type NormalizedCombo = { product_id: string; [key: string]: unknown };

function parseCombos(value: unknown): NormalizedCombo[] {
  return parseArray(value)
    .map((entry) => {
      if (typeof entry === "string" && entry.trim()) {
        return { product_id: entry.trim() };
      }
      if (!entry || typeof entry !== "object") return null;

      const combo = entry as Record<string, unknown>;
      const relatedProduct =
        combo.related_product ?? combo.product ?? combo.products;
      const related =
        relatedProduct && typeof relatedProduct === "object"
          ? (relatedProduct as Record<string, unknown>)
          : {};
      const productId =
        combo.related_id ??
        combo.product_id ??
        related.product_id ??
        related.productId;

      if (
        (typeof productId !== "string" && typeof productId !== "number") ||
        String(productId).trim() === ""
      ) {
        return null;
      }

      return { ...combo, product_id: String(productId) };
    })
    .filter((combo): combo is NormalizedCombo => combo !== null);
}

function parseCurrencyId(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export function normalizeProductCatalogFields(
  item: Record<string, unknown>,
): Record<string, unknown> {
  const englishCharacteristics = parseCharacteristics(item.characteristics);
  const spanishCharacteristics = parseCharacteristics(item.caracteristicas);
  const characteristics =
    englishCharacteristics.length > 0
      ? englishCharacteristics
      : spanishCharacteristics;
  const forSale = parseBoolean(item.for_sale ?? item.venta, true);
  const favorite = parseBoolean(item.favorite ?? item.favorito, false);
  const currencyId = parseCurrencyId(
    item.default_currency_id ?? item.default_moneda,
  );
  const categoryId = parseText(item.category_id, item.caja) || null;
  const productId = parseText(item.product_id, item.productId, item.uid);
  const description = parseText(item.description, item.descripcion);
  const title = parseText(item.title, item.name, item.nombre);
  const publishAt =
    typeof item.publish_at === "string" && item.publish_at.trim()
      ? item.publish_at
      : null;
  const createdAt = parseText(item.created_at, item.creado, publishAt);
  const sortOrder = Number(item.sort_order ?? item.order ?? 0);

  return {
    product_id: productId,
    productId,
    title,
    description,
    descripcion: description,
    category_id: categoryId,
    caja: categoryId ?? "",
    visible: parseBoolean(item.visible, true),
    for_sale: forSale,
    venta: forSale,
    favorite,
    favorito: favorite,
    characteristics,
    caracteristicas: characteristics,
    default_currency_id: currencyId,
    default_moneda: currencyId ?? 0,
    sort_order: Number.isFinite(sortOrder) ? sortOrder : 0,
    order: Number.isFinite(sortOrder) ? sortOrder : 0,
    publish_at: publishAt,
    created_at: createdAt,
    creado: createdAt,
    info_sections: parseArray(item.info_sections),
    combos: parseCombos(item.combos ?? item.product_combos),
  };
}

export function isPublicCatalogProduct(
  product: { visible?: unknown; publish_at?: unknown },
  now = Date.now(),
): boolean {
  if (product.visible === false) return false;
  if (typeof product.publish_at !== "string" || !product.publish_at.trim()) {
    return true;
  }

  const publishTime = Date.parse(product.publish_at);
  return Number.isFinite(publishTime) && publishTime <= now;
}
