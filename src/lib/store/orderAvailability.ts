import { isOpenNow } from "@/functions/time";
import type { AppState } from "@/types/InitialStatus";

export function isAcceptingOrdersNow(
  store: AppState,
  now: Date = new Date(),
): boolean {
  return (
    store.accept_orders_when_closed !== false ||
    isOpenNow(store.horario ?? [], now)
  );
}

export function requiresDeliveryAddress(
  store: AppState,
  selectedPlace: string,
): boolean {
  const normalizedPlace = selectedPlace.trim().toLocaleLowerCase("es");
  return (store.envios ?? []).some(
    (option) =>
      option.lugar.trim().toLocaleLowerCase("es") === normalizedPlace,
  );
}
