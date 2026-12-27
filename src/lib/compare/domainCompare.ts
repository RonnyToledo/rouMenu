export function normalizeCompareIds(ids: readonly unknown[]): string[] {
  const seen = new Set<string>();
  const normalized: string[] = [];
  for (const id of ids) {
    if (typeof id !== "string" || !id.trim() || seen.has(id)) continue;
    seen.add(id);
    normalized.push(id);
    if (normalized.length === 2) break;
  }
  return normalized;
}

export function toggleCompareId(
  current: readonly string[],
  productId: string,
): string[] {
  if (!productId) return normalizeCompareIds(current);
  const normalized = normalizeCompareIds(current);
  if (normalized.includes(productId)) {
    return normalized.filter((id) => id !== productId);
  }
  return normalized.length < 2
    ? [...normalized, productId]
    : [normalized[0], productId];
}

export function setCompareSlotId(
  current: readonly string[],
  index: 0 | 1,
  productId: string | null,
): string[] {
  const next: (string | null)[] = [
    normalizeCompareIds(current)[0] ?? null,
    normalizeCompareIds(current)[1] ?? null,
  ];
  next[index] = productId;
  return normalizeCompareIds(next);
}

export function swapCompareIds(current: readonly string[]): string[] {
  const normalized = normalizeCompareIds(current);
  return normalized.length === 2
    ? [normalized[1], normalized[0]]
    : normalized;
}
