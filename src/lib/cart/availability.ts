export function canIncreaseProductQuantity(
  forSale: boolean | null | undefined,
  requestedQuantity: number,
  currentQuantity: number,
): boolean {
  return forSale !== false || requestedQuantity <= currentQuantity;
}
