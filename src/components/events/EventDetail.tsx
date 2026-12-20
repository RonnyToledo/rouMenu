import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowUpRight,
  CalendarDays,
  Clock3,
  MapPin,
} from "lucide-react";
import { logoApp } from "@/lib/core/image";
import type { StoreEvent } from "@/types/event";
import { getEventTemporalState } from "@/types/event";
import {
  eventStateMeta,
  formatEventLongDate,
  stripHtml,
} from "@/lib/events/event-format";
import { JsonLd } from "@/components/seo/JsonLd";
import { SITE_URL } from "@/lib/seo/siteMeta";

export function EventDetail({
  event,
  basePath,
  now,
  storeTimeZone,
}: {
  event: StoreEvent;
  basePath: string;
  now: number;
  storeTimeZone?: string | null;
}) {
  const state = getEventTemporalState(event, now);
  const meta = eventStateMeta(state);
  const storeName = event.Sitios?.name ?? "";
  const description = stripHtml(event.description);
  const canonical = new URL(
    `${basePath}/${encodeURIComponent(event.slug)}`,
    SITE_URL,
  ).toString();

  return (
    <div className="min-h-screen bg-white">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Event",
          name: event.title,
          description,
          image: [event.cover_image || logoApp],
          startDate: event.starts_at,
          ...(event.ends_at ? { endDate: event.ends_at } : {}),
          eventStatus: "https://schema.org/EventScheduled",
          eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
          ...(event.location
            ? {
                location: {
                  "@type": "Place",
                  name: event.location,
                  address: event.location,
                },
              }
            : {}),
          organizer: {
            "@type": "Organization",
            name: storeName || "RouMenu",
            url: SITE_URL,
          },
          url: canonical,
          mainEntityOfPage: {
            "@type": "WebPage",
            "@id": canonical,
          },
        }}
      />

      <div className="h-16" />

      <article className="mx-auto px-5 py-10 lg:px-8">
        <div className="mx-auto mb-10 max-w-4xl">
          <div className="relative aspect-video w-full overflow-hidden rounded-3xl border border-slate-200 bg-slate-100">
            <Image
              src={event.cover_image || logoApp}
              alt={event.title}
              fill
              sizes="(min-width:1024px) 896px, 100vw"
              className="object-cover"
              priority
            />
            <span
              className={`absolute left-5 top-5 rounded-md border px-3 py-1.5 text-xs font-semibold ${meta.className}`}
            >
              {meta.label}
            </span>
          </div>
        </div>

        <header className="mx-auto mb-10 max-w-3xl text-center">
          <p className="text-xs font-bold uppercase tracking-[.2em] text-slate-500">
            Evento
          </p>
          <h1 className="mt-4 text-balance text-4xl font-semibold tracking-[-.045em] text-slate-950 sm:text-5xl">
            {event.title}
          </h1>

          <div className="mt-7 grid gap-3 text-left sm:grid-cols-2">
            <div className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-white text-slate-600 shadow-sm">
                <CalendarDays className="size-4" />
              </span>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[.16em] text-slate-400">
                  Fecha y hora
                </p>
                <p className="mt-1 text-sm font-medium capitalize text-slate-900">
                  {formatEventLongDate(event, storeTimeZone)}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-white text-slate-600 shadow-sm">
                {event.location ? (
                  <MapPin className="size-4" />
                ) : (
                  <Clock3 className="size-4" />
                )}
              </span>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[.16em] text-slate-400">
                  Lugar
                </p>
                <p className="mt-1 text-sm font-medium text-slate-900">
                  {event.location || "Por confirmar"}
                </p>
              </div>
            </div>
          </div>

          {event.event_url && (
            <a
              href={event.event_url}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-slate-950 px-6 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
            >
              Más información e inscripción
              <ArrowUpRight className="size-4" />
            </a>
          )}
        </header>

        <div className="mx-auto max-w-3xl">
          {event.description ? (
            <div
              className="prose prose-slate max-w-none prose-headings:tracking-tight prose-headings:text-slate-950 prose-p:leading-8 prose-p:text-slate-700 prose-a:text-slate-950 prose-img:rounded-2xl"
              dangerouslySetInnerHTML={{ __html: event.description }}
            />
          ) : (
            <p className="text-center text-sm text-slate-500">
              La tienda todavía no ha añadido una descripción para este evento.
            </p>
          )}
        </div>

        <footer className="mx-auto mt-16 max-w-3xl border-t border-slate-200 pt-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link
              href={basePath}
              className="inline-flex items-center gap-2 rounded-full border border-slate-300 px-5 py-3 text-sm font-semibold text-slate-700 transition hover:border-slate-500 hover:text-slate-950"
            >
              <ArrowLeft className="size-4" />
              Ver todos los eventos
            </Link>
            {event.Sitios?.sitioweb && (
              <Link
                href={`/t/${encodeURIComponent(event.Sitios.sitioweb)}`}
                className="text-sm font-semibold text-slate-600 underline-offset-4 hover:text-slate-950 hover:underline"
              >
                Visitar {storeName || "la tienda"}
              </Link>
            )}
          </div>
        </footer>
      </article>
    </div>
  );
}
