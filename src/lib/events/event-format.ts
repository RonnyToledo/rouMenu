import type { EventTemporalState, StoreEvent } from "@/types/event";

const DEFAULT_TIME_ZONE = "America/Havana";

function formatters(timeZone: string) {
  const zone = timeZone || DEFAULT_TIME_ZONE;
  return {
    date: new Intl.DateTimeFormat("es-ES", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      timeZone: zone,
    }),
    longDate: new Intl.DateTimeFormat("es-ES", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
      timeZone: zone,
    }),
    time: new Intl.DateTimeFormat("es-ES", {
      hour: "2-digit",
      minute: "2-digit",
      timeZone: zone,
    }),
    dateKey: new Intl.DateTimeFormat("en-CA", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      timeZone: zone,
    }),
  };
}

export function formatEventDateRange(
  event: Pick<StoreEvent, "starts_at" | "ends_at" | "status">,
  timeZone = DEFAULT_TIME_ZONE,
): string {
  const start = new Date(event.starts_at);
  if (Number.isNaN(start.getTime())) return "Fecha por confirmar";

  const f = formatters(timeZone);
  const startLabel = `${f.date.format(start)} · ${f.time.format(start)}`;
  if (!event.ends_at) return startLabel;

  const end = new Date(event.ends_at);
  if (Number.isNaN(end.getTime())) return startLabel;

  const sameDay = f.dateKey.format(start) === f.dateKey.format(end);
  return sameDay
    ? `${startLabel} – ${f.time.format(end)}`
    : `${startLabel} – ${f.date.format(end)} · ${f.time.format(end)}`;
}

export function formatEventLongDate(
  event: Pick<StoreEvent, "starts_at" | "ends_at">,
  timeZone = DEFAULT_TIME_ZONE,
): string {
  const start = new Date(event.starts_at);
  if (Number.isNaN(start.getTime())) return "Fecha por confirmar";

  const f = formatters(timeZone);
  if (!event.ends_at) {
    return `${f.longDate.format(start)} · ${f.time.format(start)}`;
  }

  const end = new Date(event.ends_at);
  if (Number.isNaN(end.getTime())) {
    return `${f.longDate.format(start)} · ${f.time.format(start)}`;
  }

  const sameDay = f.dateKey.format(start) === f.dateKey.format(end);
  return sameDay
    ? `${f.longDate.format(start)} · ${f.time.format(start)} – ${f.time.format(end)}`
    : `${f.longDate.format(start)} · ${f.time.format(start)} – ${f.longDate.format(end)} · ${f.time.format(end)}`;
}

export function formatEventDay(
  event: Pick<StoreEvent, "starts_at">,
  timeZone = DEFAULT_TIME_ZONE,
) {
  const start = new Date(event.starts_at);
  if (Number.isNaN(start.getTime())) {
    return { day: "--", month: "---" };
  }
  return {
    day: new Intl.DateTimeFormat("es-ES", { day: "2-digit", timeZone }).format(start),
    month: new Intl.DateTimeFormat("es-ES", { month: "short", timeZone })
      .format(start)
      .replace(".", ""),
  };
}

export function stripHtml(value: string | null | undefined): string {
  return String(value ?? "")
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function eventStateMeta(
  state: EventTemporalState,
): { label: string; className: string } {
  if (state === "ongoing") {
    return {
      label: "En curso",
      className: "border-amber-300 bg-amber-50 text-amber-700",
    };
  }
  if (state === "finished") {
    return {
      label: "Finalizado",
      className: "border-slate-200 bg-slate-100 text-slate-600",
    };
  }
  return {
    label: "Próximo",
    className: "border-emerald-300 bg-emerald-50 text-emerald-700",
  };
}
