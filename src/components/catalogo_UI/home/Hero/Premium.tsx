"use client";
import React, { useContext } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Star,
} from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";
import { RiVerifiedBadgeFill } from "react-icons/ri";
import { MyContext } from "@/context/MyContext";
import AppImage from "@/components/ui/AppImage";
import ExpandableText from "../../Specific/truncateText";
import { ScrollTo } from "@/functions/ScrollTo";
import { BannerApp, logoApp } from "@/lib/core/image";
import { StoreEvent } from "@/types/InitialStatus";
import HeroCarousel, {
  CarouselControls,
  formatEventDate,
} from "./HeroCarousel";

export default function HeroPremium() {
  const { store } = useContext(MyContext);
  const total = store?.comentarios?.total ?? 0;
  const promedio = store?.comentarios?.promedio ?? 0;

  const location = [store?.municipality, store?.region?.region_name]
    .filter(Boolean)
    .join(", ");

  const waHref = store?.phone
    ? `https://wa.me/${store.phone}?text=${encodeURIComponent(
        "Hola! Estoy interesado en conocer más sobre tus productos.",
      )}`
    : null;

  return (
    <section
      aria-label="Perfil de la tienda"
      className="px-2 py-2 sm:px-6 sm:py-4 lg:px-8"
    >
      <HeroCarousel
        className="mx-auto max-w-7xl rounded-2xl border border-border bg-card shadow-sm sm:rounded-3xl"
        renderEvent={(event) => <EventSlide event={event} />}
        renderControls={(controls) => <Controls {...controls} />}
      >
        <div className="grid lg:grid-cols-[1.15fr_0.85fr]">
          {/* Banner más bajo en móvil: los CTA entran en el primer pantallazo */}
          <div className="relative h-auto min-h-52  overflow-hidden sm:h-88 lg:h-104">
            <AppImage
              src={store?.banner_url || BannerApp}
              alt={store?.name ? `Banner de ${store.name}` : "Banner"}
              className="aspect-square sm:aspect-auto w-full animate-[hero-zoom_600ms_cubic-bezier(0.23,1,0.32,1)] object-cover motion-reduce:animate-none "
              priority
              width={1200}
              height={600}
            />
            {store?.category_type && (
              <span className="absolute left-3 top-3 rounded-full bg-background/90 px-2.5 py-1 text-[11px] font-medium text-foreground shadow-sm sm:left-4 sm:top-4 sm:px-3 sm:py-1.5 sm:text-xs">
                {store.category_type}
              </span>
            )}
          </div>

          <div className="flex min-w-0 flex-col justify-center border-t border-border p-4 sm:p-8 lg:border-l lg:border-t-0 lg:p-9 xl:p-10">
            <div className="flex min-w-0 items-center gap-3 sm:gap-4">
              <div className="size-12 shrink-0 overflow-hidden rounded-full border border-border bg-muted shadow-sm sm:size-16">
                <AppImage
                  src={store?.poster_url || logoApp}
                  alt={store?.name ? `Logo de ${store.name}` : "Logo"}
                  width={128}
                  height={128}
                  className="h-full w-full object-cover"
                />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <h1 className="wrap-break-word font-serif text-xl font-semibold leading-tight tracking-tight text-foreground sm:text-3xl">
                    {store?.name || "Tienda"}
                  </h1>
                  {store?.verified ? (
                    <RiVerifiedBadgeFill
                      aria-label="Tienda verificada"
                      className="size-4 shrink-0 text-primary"
                    />
                  ) : null}
                </div>

                <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-muted-foreground sm:mt-2">
                  <span className="inline-flex items-center gap-1">
                    <Star
                      aria-hidden="true"
                      className="size-3 fill-amber-500 text-amber-500"
                    />
                    {total > 0
                      ? `${promedio.toFixed(1)} · ${total} reseñas`
                      : "Sin reseñas"}
                  </span>
                  {location && (
                    <span className="inline-flex items-center gap-1">
                      <MapPin aria-hidden="true" className="size-3" />
                      {location}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {store?.description && (
              <ExpandableText
                text={store.description.replace(/\s*\n+\s*/g, " ")}
                lines={2}
                className="mt-3 max-w-[44ch] text-[13px] leading-relaxed text-muted-foreground sm:mt-5 sm:text-sm"
              />
            )}

            {/* Móvil: dos botones al 50%; desde sm: tamaño natural */}
            <div className="mt-4 grid grid-cols-2 gap-2 sm:mt-6 sm:flex sm:flex-wrap">
              <button
                type="button"
                onClick={() => ScrollTo("products")}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-primary px-4 text-sm font-medium text-primary-foreground transition hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 active:scale-[0.97]"
              >
                Ver productos
                <ArrowRight aria-hidden="true" className="size-4" />
              </button>
              {waHref ? (
                <a
                  href={waHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-border px-4 text-sm font-medium text-foreground transition hover:border-primary/50 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 active:scale-[0.97]"
                >
                  <FaWhatsapp aria-hidden="true" className="size-4" />
                  Contactar
                </a>
              ) : null}
            </div>
          </div>
        </div>
      </HeroCarousel>
    </section>
  );
}

/* ─── Slide: evento, misma tarjeta dividida ─────────────────── */

function EventSlide({ event }: { event: StoreEvent }) {
  const { store } = useContext(MyContext);
  const base = `/t/${store.slug}/eventos`;
  const href = `${base}/${event.slug}`;

  return (
    <div className="grid h-full grid-rows-[auto_1fr] lg:grid-cols-[1.15fr_0.85fr] lg:grid-rows-1">
      <Link
        href={href}
        aria-label={`Ver evento: ${event.title}`}
        className="relative block aspect-square overflow-hidden sm:aspect-auto sm:h-88 lg:h-full lg:min-h-104"
      >
        <AppImage
          src={event.cover_image || store.banner_url || BannerApp}
          alt=""
          className="absolute inset-0 h-full w-full object-cover"
          width={1200}
          height={600}
        />
        <span className="absolute left-3 top-3 rounded-full bg-background/90 px-2.5 py-1 text-[11px] font-medium text-foreground shadow-sm sm:left-4 sm:top-4 sm:px-3 sm:py-1.5 sm:text-xs">
          Evento
        </span>
      </Link>

      <div className="flex min-w-0 flex-col justify-center border-t border-border p-4 sm:p-8 lg:border-l lg:border-t-0 lg:p-9 xl:p-10">
        <h2 className="wrap-break-word line-clamp-2 font-serif text-xl font-semibold leading-tight tracking-tight text-foreground sm:text-3xl">
          {event.title}
        </h2>
        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-muted-foreground sm:mt-2">
          <span className="inline-flex items-center gap-1">
            <CalendarDays aria-hidden="true" className="size-3" />
            {formatEventDate(event.starts_at, store.timezone_name || "America/Havana")}
          </span>
          {event.location && (
            <span className="inline-flex items-center gap-1">
              <MapPin aria-hidden="true" className="size-3" />
              {event.location}
            </span>
          )}
        </div>

        {event.description && (
          <p className="mt-3 line-clamp-2 max-w-[44ch] text-[13px] leading-relaxed text-muted-foreground sm:mt-5 sm:text-sm">
            {event.description}
          </p>
        )}

        <div className="mt-4 grid grid-cols-2 gap-2 sm:mt-6 sm:flex sm:flex-wrap">
          <Link
            href={href}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
          >
            Ver evento
            <ArrowRight aria-hidden="true" className="size-4" />
          </Link>
          <Link
            href={base}
            className="inline-flex min-h-11 items-center justify-center rounded-full border border-border px-4 text-sm font-medium text-foreground hover:border-primary/50 hover:text-primary"
          >
            Todos los eventos
          </Link>
        </div>
      </div>
    </div>
  );
}

// Móvil: puntos sobre la imagen. Escritorio: barra en la esquina de la columna de texto.
function Controls({ index, count, goTo }: CarouselControls) {
  const arrow =
    "hidden size-9 items-center justify-center rounded-full text-foreground transition-colors hover:bg-muted sm:flex";

  return (
    <div className="absolute right-3 top-3 z-20 flex items-center gap-1 rounded-full border border-border bg-background/90 px-2.5 py-2 shadow-sm sm:p-1 lg:bottom-4 lg:right-4 lg:top-auto">
      <button
        type="button"
        onClick={() => goTo(index - 1)}
        aria-label="Anterior"
        className={arrow}
      >
        <ChevronLeft className="size-4" />
      </button>
      <div className="flex gap-1.5">
        {Array.from({ length: count }, (_, i) => (
          <button
            key={i}
            type="button"
            onClick={() => goTo(i)}
            aria-label={`Ir a la diapositiva ${i + 1}`}
            aria-current={i === index}
            className={`h-1.5 rounded-full transition-all ${
              i === index ? "w-5 bg-primary" : "w-1.5 bg-foreground/25"
            }`}
          />
        ))}
      </div>
      <button
        type="button"
        onClick={() => goTo(index + 1)}
        aria-label="Siguiente"
        className={arrow}
      >
        <ChevronRight className="size-4" />
      </button>
    </div>
  );
}
