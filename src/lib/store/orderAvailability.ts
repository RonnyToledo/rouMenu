import { isOpenNow } from "@/lib/time/storeHours";
import { DEFAULT_STORE_TIME_ZONE } from "@/lib/time";
import type { AppState, ScheduleEntry } from "@/types/InitialStatus";

export function isAcceptingOrdersNow(
  store: AppState & { timezone_name?: string | null },
  now: Date = new Date(),
): boolean {
  const tz = (store as any)?.timezone_name || DEFAULT_STORE_TIME_ZONE;
  return (
    store.accept_orders_when_closed !== false ||
    isOpenNow((store.horario ?? []) as ScheduleEntry[], now, tz)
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
