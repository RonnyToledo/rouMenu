import type { EventTemporalState, StoreEvent } from "@/types/event";
import {
  DEFAULT_STORE_TIME_ZONE,
  getStoreDateKey,
  resolveStoreTimeZone,
} from "@/lib/time";

function createFormatters(value?: string | null) {
  const timeZone = resolveStoreTimeZone(value).timeZone;
  return {
    timeZone,
    date: new Intl.DateTimeFormat("es-ES", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      timeZone,
    }),
    longDate: new Intl.DateTimeFormat("es-ES", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
      timeZone,
    }),
    time: new Intl.DateTimeFormat("es-ES", {
      hour: "2-digit",
      minute: "2-digit",
      timeZone,
    }),
    day: new Intl.DateTimeFormat("es-ES", { day: "2-digit", timeZone }),
    month: new Intl.DateTimeFormat("es-ES", { month: "short", timeZone }),
  };
}

export function formatEventDateRange(
  event: Pick<StoreEvent, "starts_at" | "ends_at" | "status">,
  storeTimeZone: string | null = DEFAULT_STORE_TIME_ZONE,
): string {
  const { timeZone, date, time } = createFormatters(storeTimeZone);
  const start = new Date(event.starts_at);
  if (Number.isNaN(start.getTime())) return "Fecha por confirmar";

  const startLabel = `${date.format(start)} · ${time.format(start)}`;
  if (!event.ends_at) return startLabel;

  const end = new Date(event.ends_at);
  if (Number.isNaN(end.getTime())) return startLabel;

  const sameDay = getStoreDateKey(start, timeZone) === getStoreDateKey(end, timeZone);
  return sameDay
    ? `${startLabel} – ${time.format(end)}`
    : `${startLabel} – ${date.format(end)} · ${time.format(end)}`;
}

export function formatEventLongDate(
  event: Pick<StoreEvent, "starts_at" | "ends_at">,
  storeTimeZone: string | null = DEFAULT_STORE_TIME_ZONE,
): string {
  const { timeZone, longDate, time } = createFormatters(storeTimeZone);
  const start = new Date(event.starts_at);
  if (Number.isNaN(start.getTime())) return "Fecha por confirmar";

  if (!event.ends_at) {
    return `${longDate.format(start)} · ${time.format(start)}`;
  }

  const end = new Date(event.ends_at);
  if (Number.isNaN(end.getTime())) {
    return `${longDate.format(start)} · ${time.format(start)}`;
  }

  const sameDay = getStoreDateKey(start, timeZone) === getStoreDateKey(end, timeZone);
  return sameDay
    ? `${longDate.format(start)} · ${time.format(start)} – ${time.format(end)}`
    : `${longDate.format(start)} · ${time.format(start)} – ${longDate.format(end)} · ${time.format(end)}`;
}

export function formatEventDay(
  event: Pick<StoreEvent, "starts_at">,
  storeTimeZone: string | null = DEFAULT_STORE_TIME_ZONE,
) {
  const { day, month } = createFormatters(storeTimeZone);
  const start = new Date(event.starts_at);
  if (Number.isNaN(start.getTime())) {
    return { day: "--", month: "---" };
  }
  return {
    day: day.format(start),
    month: month.format(start).replace(".", ""),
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
