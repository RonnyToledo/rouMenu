import { Product } from "@/types/InitialStatus";

/**
 * Construye una lista de hasta `max` productos sugeridos para mostrar.
 * Orden: combos configurados → misma categoría → cualquier otro.
 */
export function buildSuggestions(
  product: Product,
  allProducts: Product[],
  max = 4,
): Product[] {
  const currentId = product.product_id;

  // 1. Combos configurados (en el orden que vienen)
  const fromCombos = (product.combos ?? [])
    .map((c: { product_id: string }) =>
      allProducts.find((p) => p.product_id === c.product_id),
    )
    .filter(
      (p): p is Product =>
        !!p && p.product_id !== currentId && p.visible !== false,
    );

  if (fromCombos.length >= max) return fromCombos.slice(0, max);

  const used = new Set([currentId, ...fromCombos.map((p) => p.product_id)]);

  // 2. Misma categoría
  const fromCategory = allProducts.filter(
    (p) =>
      p.category_id === product.category_id &&
      !used.has(p.product_id) &&
      p.visible &&
      p.for_sale,
  );
  for (const p of fromCategory) {
    if (fromCombos.length + (fromCategory.indexOf(p) + 1) > max) break;
    used.add(p.product_id);
  }

  const combined = [
    ...fromCombos,
    ...fromCategory.slice(0, max - fromCombos.length),
  ];
  if (combined.length >= max) return combined.slice(0, max);

  // 3. Cualquier otro visible
  const rest = allProducts.filter(
    (p) => !used.has(p.product_id) && p.visible && p.for_sale,
  );

  return [...combined, ...rest.slice(0, max - combined.length)].slice(0, max);
}
