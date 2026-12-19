import type { EventTemporalState, StoreEvent } from "@/types/event";

const DATE_FORMAT = new Intl.DateTimeFormat("es-ES", {
  day: "2-digit",
  month: "short",
  year: "numeric",
});

const LONG_DATE_FORMAT = new Intl.DateTimeFormat("es-ES", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
});

const TIME_FORMAT = new Intl.DateTimeFormat("es-ES", {
  hour: "2-digit",
  minute: "2-digit",
});

export function formatEventDateRange(
  event: Pick<StoreEvent, "starts_at" | "ends_at" | "status">,
): string {
  const start = new Date(event.starts_at);
  if (Number.isNaN(start.getTime())) return "Fecha por confirmar";

  const startLabel = `${DATE_FORMAT.format(start)} · ${TIME_FORMAT.format(start)}`;
  if (!event.ends_at) return startLabel;

  const end = new Date(event.ends_at);
  if (Number.isNaN(end.getTime())) return startLabel;

  const sameDay = start.toDateString() === end.toDateString();
  return sameDay
    ? `${startLabel} – ${TIME_FORMAT.format(end)}`
    : `${startLabel} – ${DATE_FORMAT.format(end)} · ${TIME_FORMAT.format(end)}`;
}

export function formatEventLongDate(
  event: Pick<StoreEvent, "starts_at" | "ends_at">,
): string {
  const start = new Date(event.starts_at);
  if (Number.isNaN(start.getTime())) return "Fecha por confirmar";

  if (!event.ends_at) {
    return `${LONG_DATE_FORMAT.format(start)} · ${TIME_FORMAT.format(start)}`;
  }

  const end = new Date(event.ends_at);
  if (Number.isNaN(end.getTime())) {
    return `${LONG_DATE_FORMAT.format(start)} · ${TIME_FORMAT.format(start)}`;
  }

  const sameDay = start.toDateString() === end.toDateString();
  return sameDay
    ? `${LONG_DATE_FORMAT.format(start)} · ${TIME_FORMAT.format(start)} – ${TIME_FORMAT.format(end)}`
    : `${LONG_DATE_FORMAT.format(start)} · ${TIME_FORMAT.format(start)} – ${LONG_DATE_FORMAT.format(end)} · ${TIME_FORMAT.format(end)}`;
}

export function formatEventDay(event: Pick<StoreEvent, "starts_at">) {
  const start = new Date(event.starts_at);
  if (Number.isNaN(start.getTime())) {
    return { day: "--", month: "---" };
  }
  return {
    day: new Intl.DateTimeFormat("es-ES", { day: "2-digit" }).format(start),
    month: new Intl.DateTimeFormat("es-ES", { month: "short" })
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
