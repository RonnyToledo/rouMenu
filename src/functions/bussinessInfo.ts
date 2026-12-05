import type { AppState, Turno } from "@/types/InitialStatus";

export type BusinessInfoKind = "address" | "hours" | "services";

export interface BusinessInfoItem {
  kind: BusinessInfoKind;
  title: string;
  value: string;
  href?: string;
}

const hhmm = (t: string) => t?.slice(0, 5);

export function formatTodayHours(turnos: Turno[] = []): string {
  const abiertos = turnos.filter((t) => t.open);
  if (abiertos.length === 0) return "Cerrado hoy";
  if (abiertos.some((t) => t.es_24h)) return "Abierto las 24 horas";
  return abiertos
    .map((t) => `${hhmm(t.apertura)} — ${hhmm(t.cierre)}`)
    .join(" · ");
}

/**
 * Convierte el store en las filas de "Encuéntranos".
 * Solo devuelve las filas que tienen dato.
 */
export function formatBusinessInfo(
  store: AppState,
  now: Date = new Date(),
): BusinessInfoItem[] {
  const items: BusinessInfoItem[] = [];

  const place = [store.municipality, store.region?.region_name]
    .filter(Boolean)
    .join(", ");
  const address = store.address
    ? place
      ? `${store.address}, ${place}`
      : store.address
    : place;

  if (address) {
    items.push({
      kind: "address",
      title: "La dirección",
      value: address,
      href: `/t/${store.slug}/about#ubicacion`,
    });
  }

  const hoy = store.horario?.find((h) => h.dia === now.getDay());
  if (hoy) {
    items.push({
      kind: "hours",
      title: "Horario de hoy",
      value: formatTodayHours(hoy.turnos),
    });
  }

  const services = [
    store.delivery_enabled && "Domicilio",
    store.reservas && "Reservas",
    store.local_enabled && "En el local",
  ]
    .filter(Boolean)
    .join(" · ");

  if (services) {
    items.push({
      kind: "services",
      title: "También puedes",
      value: services,
    });
  }

  return items;
}
