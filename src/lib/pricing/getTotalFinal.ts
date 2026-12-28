import type { AppState } from "@/types/domains/appState";
import type { Product } from "@/types/domains/catalog";
import type { Current } from "@/types/domains/pricing";
import { smartRound } from "@/lib/pricing/rounding";
import {
  resolveForcedPrice,
  convertAndRoundCurrency,
} from "@/lib/pricing/currency";

/**
 * Devuelve el total final (number) convertido a la moneda defecto del store.
 */
export function getTotalFinal(store: AppState, products: Product[]) {
  const target = (store.monedas || []).find((m) => m.defecto) ||
    (store.monedas || [])[0] || { id: 0, valor: 1 };

  const valorTarget = Number(target.valor ?? 1) || 1;

  // mapa id -> moneda para resolver origen por producto
  const monedaMap = (store.monedas || []).reduce<Record<number, Current>>(
    (acc, m) => {
      acc[m.id] = m;
      return acc;
    },
    {},
  );

  let total = 0;

  for (const p of products || []) {
    const qty = Number(p.selected_variant?.Cant ?? 0);

    if (qty === 0) continue; // ignorar productos sin cantidad ni agregados

    const monedaOrigen = monedaMap[p.default_currency_id as number] ?? target;
    const valorOrigen = Number(monedaOrigen?.valor ?? 1) || 1;

    const priceConv = resolveForcedPrice(
      p.selected_variant?.price ?? 0,
      valorOrigen,
      valorTarget,
      p.selected_variant?.force_price,
      target.id,
    );
    const embalajeConv = convertAndRoundCurrency(
      p.selected_variant?.packaging ?? 0,
      valorOrigen,
      valorTarget,
    );

    // total por el producto (precio + embalaje) * cantidad
    total += (priceConv + embalajeConv) * qty;
  }

  return smartRound(total);
}
