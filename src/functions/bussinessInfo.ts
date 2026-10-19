import type { AppState, Turno } from "@/types/InitialStatus";

export type BusinessInfoKind = "address" | "hours" | "services";

export interface BusinessInfoItem {
  kind: BusinessInfoKind;
  title: string;
  value: string;
  href?: string;
}

/** Solo los campos del store que usa el formateador */
export type BusinessInfoSource = Pick<
  AppState,
  | "direccion"
  | "municipio"
  | "region"
  | "sitioweb"
  | "horario"
  | "domicilio"
  | "reservas"
  | "local"
>;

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
  store: BusinessInfoSource,
  now: Date = new Date(),
): BusinessInfoItem[] {
  const items: BusinessInfoItem[] = [];

  const place = [store.municipio, store.region?.name]
    .filter(Boolean)
    .join(", ");
  const address = store.direccion
    ? place
      ? `${store.direccion}, ${place}`
      : store.direccion
    : place;

  if (address) {
    items.push({
      kind: "address",
      title: "La dirección",
      value: address,
      href: `/t/${store.sitioweb}/about#ubicacion`,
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
    store.domicilio && "Domicilio",
    store.reservas && "Reservas",
    store.local && "En el local",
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
