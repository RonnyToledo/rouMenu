import type { ProductOffer, StoreLocation } from "@/types/fuse-product";

export const productExamples = [
  "Nevera 12 pies",
  "Café",
  "Pizza",
  "iPhone 15",
  "Ventilador",
];

export function formatPrice(
  value: number | null | undefined,
  currency?: string | null,
) {
  if (value == null) return "Consultar precio";
  const n = new Intl.NumberFormat("es", { maximumFractionDigits: 2 }).format(
    value,
  );
  return currency ? `${n} ${currency}` : n;
}

export function hasSinglePriceCurrency(
  offers: ReadonlyArray<Pick<ProductOffer, "price" | "currency">>,
) {
  const pricedOffers = offers.filter((offer) => offer.price != null);
  const currency = pricedOffers[0]?.currency?.trim().toUpperCase();

  return (
    !!currency &&
    pricedOffers.every(
      (offer) => offer.currency?.trim().toUpperCase() === currency,
    )
  );
}

export function slugify(text: string) {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function slugToQuery(slug: string) {
  return slug.replace(/-/g, " ").trim();
}

export function titleFromSlug(slug: string) {
  const q = slugToQuery(slug);
  return q.charAt(0).toUpperCase() + q.slice(1);
}

export function proximityLabel(p: number | null | undefined) {
  switch (p) {
    case 0:
      return "En tu municipio";
    case 1:
      return "En tu provincia";
    case 2:
      return "En otra provincia";
    case 3:
      return "Fuera de tu país";
    default:
      return null;
  }
}

/** Lista única de provincias presentes en los negocios. */
export function uniqueRegions(locations: StoreLocation[]) {
  const seen = new Map<string, string>();
  for (const l of locations) seen.set(l.region_code, l.region_name);
  return Array.from(seen, ([code, name]) => ({ code, name })).sort((a, b) =>
    a.name.localeCompare(b.name, "es"),
  );
}

export function municipiosOf(locations: StoreLocation[], region?: string) {
  if (!region) return [];
  return Array.from(
    new Set(
      locations.filter((l) => l.region_code === region).map((l) => l.municipio),
    ),
  ).sort((a, b) => a.localeCompare(b, "es"));
}

/** Enlace a la comparación de un producto, conservando filtros útiles. */
export function compareHref(
  groupKey: string,
  params: Record<string, string | undefined> = {},
) {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v) qs.set(k, v);
  const s = qs.toString();
  return `/productos/${slugify(groupKey)}${s ? `?${s}` : ""}`;
}

export type EnvioZona = { lugar: string; precio: number | null };

/**
 * `Sitios.envios` es un texto con JSON: [{"lugar":"Santa Clara","precio":250}, ...].
 * Devuelve las zonas ya limpias; [] si está vacío o no es ese formato.
 */
export function parseEnvios(raw: string | null | undefined): EnvioZona[] {
  if (!raw) return [];
  try {
    const data: unknown = JSON.parse(raw);
    if (!Array.isArray(data)) return [];
    return data
      .filter(
        (z): z is { lugar: string; precio?: unknown } =>
          !!z && typeof z.lugar === "string" && z.lugar.trim() !== "",
      )
      .map((z) => {
        const n =
          z.precio === null || z.precio === "" || z.precio === undefined
            ? NaN
            : Number(z.precio);
        return {
          lugar: z.lugar.trim(),
          precio: Number.isFinite(n) ? n : null,
        };
      });
  } catch {
    return [];
  }
}

/** Enlace a la ficha del producto dentro del negocio.
 * ⚠️ Ajusta esta ruta a la real de tu ProductDetailsPage.
 */
export function offerHref(o: ProductOffer) {
  return `/t/${o.store_url ?? o.store_id}/producto/${o.product_id}`;
}
