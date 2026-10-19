import { smartRound } from "@/functions/precios";
import type { ForcePriceMap } from "@/types/InitialStatus";

export function formatAmount(value: number): string {
  return new Intl.NumberFormat("en-US", {
    minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(value);
}

export function roundToNearestFive(value: number): number {
  if (value < 5) {
    return parseFloat(value.toFixed(6));
  }

  return Math.round(value / 5) * 5;
}

export function convertAndRoundCurrency(
  amount: number,
  sourceRate: number,
  targetRate: number,
): number {
  const normalizedAmount = Number(amount ?? 0);
  if (!isFinite(normalizedAmount)) return 0;

  const safeSourceRate = Number(sourceRate ?? 1) || 1;
  const safeTargetRate = Number(targetRate ?? 1) || 1;

  if (safeTargetRate === 0) {
    return smartRound(roundToNearestFive(normalizedAmount * safeSourceRate));
  }

  return smartRound(
    roundToNearestFive((normalizedAmount * safeSourceRate) / safeTargetRate),
  );
}

export function resolveForcedPrice(
  amount: number,
  sourceRate: number,
  targetRate: number,
  forcePrice: ForcePriceMap | undefined,
  targetCurrencyId: number,
): number {
  const config = forcePrice?.[String(targetCurrencyId)];
  if (config?.mode === "fixed" && Number(config.value) > 0) {
    return smartRound(roundToNearestFive(Number(config.value)));
  }

  return convertAndRoundCurrency(amount, sourceRate, targetRate);
}
