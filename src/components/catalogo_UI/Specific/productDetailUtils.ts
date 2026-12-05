import { ProductVariant } from "@/types/InitialStatus";
import {
  getVisibleAttributes,
  normalizeAttrValue,
} from "@/lib/cart/variantUtils";

export function isColorLight(hexColor: string): boolean {
  if (!hexColor || hexColor === "#171717") return false;
  const hex = hexColor.replace("#", "");
  const rgb = parseInt(hex, 16);
  const r = ((rgb >> 16) & 255) / 255;
  const g = ((rgb >> 8) & 255) / 255;
  const b = (rgb & 255) / 255;
  const toLinear = (c: number) =>
    c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  const luminance =
    0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
  return luminance > 0.45;
}

interface ProductInfoSectionLike {
  label?: string;
  content?: string;
}

/**
 * Arma el "cuerpo" del texto de marketing del producto: precio, descripción
 * e info sections. El título/nombre del producto se maneja aparte (se pasa
 * como `title` a SectionCopyButton) para no duplicarlo dentro del cuerpo.
 * Siempre refleja la variante activa porque `price`/`oldPrice` deben venir
 * calculados desde esa variante en el componente que llama a esta función.
 */
export function buildProductInfoText({
  price,
  oldPrice,
  currency,
  descripcion,
  sections,
}: {
  price?: number;
  oldPrice?: number;
  currency?: string;
  descripcion?: string;
  sections?: ProductInfoSectionLike[];
}): string {
  const priceLine =
    price != null && price > 0
      ? `Precio: $${price.toFixed(2)}${
          oldPrice && oldPrice > price ? ` (antes $${oldPrice.toFixed(2)})` : ""
        }${currency ? ` ${currency}` : ""}`
      : "";

  const sectionsText = (sections || [])
    .filter((s) => s.label || s.content)
    .map((s) => [s.label, s.content].filter(Boolean).join("\n"))
    .join("\n\n");

  return [priceLine, descripcion, sectionsText].filter(Boolean).join("\n\n");
}

export function isSelectionValid(
  variants: ProductVariant[],
  selection: Record<string, unknown>,
): boolean {
  return variants.some((v) => {
    if ((v.stock ?? 0) <= 0) return false;
    const attrs = getVisibleAttributes(v);
    return Object.entries(selection).every(
      ([k, val]) =>
        k in attrs && normalizeAttrValue(attrs[k]) === normalizeAttrValue(val),
    );
  });
}

/**
 * Repara texto UTF-8 que fue leído como Latin-1 ("hidrataciÃ³n" → "hidratación").
 * Es un parche del lado del cliente: lo correcto es corregir el dato en el
 * origen (DB / import). Si el texto no tiene ese patrón o no se puede
 * decodificar, lo devuelve sin tocar.
 */
export function fixMojibake(text?: string | null): string {
  if (!text) return "";
  if (!/[\u00C3\u00C2][\u0080-\u00BF]/.test(text)) return text;
  const codes = Array.from(text, (c) => c.charCodeAt(0));
  if (codes.some((c) => c > 255)) return text;
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(
      Uint8Array.from(codes),
    );
  } catch {
    return text;
  }
}
