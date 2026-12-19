import { isOpenNow } from "@/functions/time";
import { DEFAULT_STORE_TIME_ZONE } from "@/lib/time";
import type { AppState, ScheduleEntry } from "@/types/InitialStatus";

export function isAcceptingOrdersNow(
  store: AppState,
  now?: Date,
): boolean {
  if (store.accept_orders_when_closed !== false) return true;

  const tz = store.timezone_name || DEFAULT_STORE_TIME_ZONE;
  const serverInstant = store.server_now ? new Date(store.server_now) : null;
  const referenceInstant =
    now ??
    (serverInstant && !Number.isNaN(serverInstant.getTime())
      ? serverInstant
      : new Date());

  return isOpenNow((store.horario ?? []) as ScheduleEntry[], referenceInstant, tz);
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
