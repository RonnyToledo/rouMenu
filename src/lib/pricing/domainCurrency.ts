export type CurrencyForcePrice = Record<
  string,
  { mode?: "default" | "fixed" | "disabled"; value?: number } | undefined
>;

export function getCurrencyConversionFactor(
  sourceRate: number | null | undefined,
  targetRate: number | null | undefined,
): number {
  const source = Number(sourceRate ?? 1) || 1;
  const target = Number(targetRate ?? 1) || 1;
  return source / target;
}

export function isCurrencyDisabled(
  forcePrice: CurrencyForcePrice | null | undefined,
  currencyId: number | null | undefined,
): boolean {
  if (currencyId == null) return false;
  return forcePrice?.[String(currencyId)]?.mode === "disabled";
}
