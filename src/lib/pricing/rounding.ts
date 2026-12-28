import Decimal from "decimal.js";

/** Redondeo monetario decimal, evitando errores de precisión binaria. */
export function smartRound(value: number): number {
  return new Decimal(value).toDecimalPlaces(2, Decimal.ROUND_HALF_UP).toNumber();
}
