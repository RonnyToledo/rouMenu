"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, CalendarDays, Clock3, MapPin } from "lucide-react";
import { logoApp } from "@/lib/core/image";
import type { StoreEvent } from "@/types/event";
import { getEventTemporalState } from "@/types/event";
import {
  eventStateMeta,
  formatEventDateRange,
  formatEventDay,
  stripHtml,
} from "@/lib/events/event-format";

type FilterId = "upcoming" | "finished" | "all";

const FILTERS: { id: FilterId; label: string }[] = [
  { id: "upcoming", label: "Próximos" },
  { id: "finished", label: "Finalizados" },
  { id: "all", label: "Todos" },
];

function sortEvents(events: StoreEvent[], now: number) {
  return [...events].sort((first, second) => {
    const firstState = getEventTemporalState(first, now);
    const secondState = getEventTemporalState(second, now);
    const firstFinished = firstState === "finished";
    const secondFinished = secondState === "finished";
    if (firstFinished !== secondFinished) return firstFinished ? 1 : -1;

    const firstStart = new Date(first.starts_at).getTime();
    const secondStart = new Date(second.starts_at).getTime();
    return firstFinished ? secondStart - firstStart : firstStart - secondStart;
  });
}

export function EventsExplorer({
  events,
  storeName,
  basePath,
  now,
  timeZone = "America/Havana",
}: {
  events: StoreEvent[];
  storeName: string;
  basePath: string;
  now: number;
  timeZone?: string;
}) {
  const [filter, setFilter] = useState<FilterId>("upcoming");

  const sorted = useMemo(() => sortEvents(events, now), [events, now]);

  const counts = useMemo(() => {
    return sorted.reduce(
      (acc, event) => {
        const state = getEventTemporalState(event, now);
        acc.all += 1;
        if (state === "finished") acc.finished += 1;
        else acc.upcoming += 1;
        return acc;
      },
      { all: 0, upcoming: 0, finished: 0 },
    );
  }, [sorted, now]);

  const visible = sorted.filter((event) => {
    if (filter === "all") return true;
    const state = getEventTemporalState(event, now);
    return filter === "finished"
      ? state === "finished"
      : state !== "finished";
  });

  return (
    <section className="mx-auto max-w-7xl px-5 py-14">
      <div className="flex flex-col gap-6 border-b border-slate-200 pb-8 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-[.2em] text-slate-500">
            Agenda
          </p>
          <h1 className="mt-4 text-4xl font-semibold tracking-[-.045em] text-slate-950 sm:text-5xl">
            Eventos en {storeName}
          </h1>
          <p className="mt-4 text-base leading-7 text-slate-600">
            Descubre las actividades, encuentros y novedades que este negocio
            tiene preparadas para ti.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {FILTERS.map((option) => {
            const active = filter === option.id;
            return (
              <button
                key={option.id}
                type="button"
                onClick={() => setFilter(option.id)}
                className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition ${
                  active
                    ? "border-slate-950 bg-slate-950 text-white"
                    : "border-slate-300 bg-white text-slate-600 hover:border-slate-500 hover:text-slate-950"
                }`}
              >
                {option.label}
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                    active ? "bg-white/20" : "bg-slate-100 text-slate-500"
                  }`}
                >
                  {counts[option.id]}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {visible.length > 0 ? (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((event) => {
            const state = getEventTemporalState(event, now);
            const meta = eventStateMeta(state);
            const day = formatEventDay(event, timeZone);
            const excerpt = stripHtml(event.description);

            return (
              <Link
                key={event.id}
                href={`${basePath}/${encodeURIComponent(event.slug)}`}
                className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white transition duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-slate-900/8"
              >
                <div className="relative h-48 bg-slate-100">
                  <Image
                    src={event.cover_image || logoApp}
                    alt={event.title}
                    fill
                    sizes="(min-width:1024px) 33vw, (min-width:640px) 50vw, 100vw"
                    className="object-cover transition duration-500 group-hover:scale-105"
                  />
                  <span
                    className={`absolute left-4 top-4 rounded-md border px-2 py-1 text-[11px] font-semibold ${meta.className}`}
                  >
                    {meta.label}
                  </span>
                  <div className="absolute bottom-4 left-4 flex h-16 w-16 flex-col items-center justify-center rounded-2xl bg-white/95 text-slate-950 shadow-lg backdrop-blur">
                    <span className="text-xl font-semibold leading-none">
                      {day.day}
                    </span>
                    <span className="mt-1 text-[10px] font-bold uppercase tracking-[.12em] text-slate-500">
                      {day.month}
                    </span>
                  </div>
                </div>

                <div className="flex flex-1 flex-col p-6">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1.5">
                      <CalendarDays className="size-3.5" />
                      {formatEventDateRange(event, timeZone)}
                    </span>
                  </div>

                  <h2 className="mt-3 line-clamp-2 text-xl font-semibold tracking-tight text-slate-950">
                    {event.title}
                  </h2>

                  {excerpt && (
                    <p className="mt-2 line-clamp-2 text-sm leading-6 text-slate-600">
                      {excerpt}
                    </p>
                  )}

                  <div className="mt-auto flex items-center justify-between gap-3 pt-5">
                    {event.location ? (
                      <span className="inline-flex min-w-0 items-center gap-1.5 text-xs text-slate-500">
                        <MapPin className="size-3.5 shrink-0" />
                        <span className="truncate">{event.location}</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-xs text-slate-400">
                        <Clock3 className="size-3.5" /> Evento de la tienda
                      </span>
                    )}
                    <span className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-slate-950">
                      Ver
                      <ArrowRight className="size-4 transition group-hover:translate-x-1" />
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      ) : (
        <div className="mt-10 rounded-3xl border border-dashed border-slate-300 bg-slate-50 px-6 py-20 text-center">
          <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-white text-slate-400 shadow-sm">
            <CalendarDays className="size-6" />
          </div>
          <p className="mt-5 text-base font-semibold text-slate-800">
            {filter === "finished"
              ? "Todavía no hay eventos finalizados."
              : "No hay eventos próximos por ahora."}
          </p>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-600">
            {filter === "finished"
              ? "Cuando la tienda archive una actividad, aparecerá aquí."
              : "Vuelve pronto o explora el catálogo y el blog mientras tanto."}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href={`${basePath.replace(/\/eventos$/, "")}/blog`}
              className="rounded-full border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-slate-500 hover:text-slate-950"
            >
              Leer el blog
            </Link>
            <Link
              href={basePath.replace(/\/eventos$/, "")}
              className="rounded-full bg-slate-950 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
            >
              Ir al catálogo
            </Link>
          </div>
        </div>
      )}
    </section>
  );
}
