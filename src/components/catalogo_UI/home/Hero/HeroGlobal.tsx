"use client";

import React, { useContext } from "react";
import Link from "next/link";
import { BannerApp, logoApp } from "@/lib/core/image";
import ExpandableText from "../../Specific/truncateText";
import { MyContext } from "@/context/MyContext";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Star,
} from "lucide-react";
import AppImage from "@/components/ui/AppImage";
import { RiVerifiedBadgeFill } from "react-icons/ri";
import { StoreEvent } from "@/types/InitialStatus";
import HeroCarousel, {
  CarouselControls,
  formatEventDate,
} from "./HeroCarousel";

/* ─── Slide: banner de la tienda con info superpuesta ───────── */

function StoreSlide({ image }: { image: string }) {
  const { store } = useContext(MyContext);
  const total = store.comentarios?.total ?? 0;
  const promedio = store.comentarios?.promedio ?? 0;
  const location = [store.municipality, store.region?.region_name]
    .filter(Boolean)
    .join(", ");

  return (
    // Móvil: h-64 (256px) para que descripción y CTA se vean sin scrollear
    <div className="relative aspect-square sm:aspect-auto w-full overflow-hidden sm:h-96">
      <AppImage
        width={1200}
        height={600}
        src={image}
        alt={`Banner de ${store.name}`}
        className="h-full w-full object-cover aspect-3/4"
        priority
      />
      <div className="absolute inset-0 bg-linear-to-t from-black/65 via-black/5 to-transparent" />

      <div className="absolute inset-x-0 bottom-0 flex items-end gap-2.5 p-3 sm:gap-3 sm:p-4">
        <div className="size-10 shrink-0 overflow-hidden rounded-full border-2 border-white/90 bg-white/10 sm:size-12">
          <AppImage
            src={store.poster_url || logoApp}
            alt={`Logo de ${store.name}`}
            width={96}
            height={96}
            className="h-full w-full object-cover"
          />
        </div>

        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <h1 className="truncate text-base font-medium leading-tight text-white sm:text-lg">
              {store.name}
            </h1>
            {store.verified ? (
              <RiVerifiedBadgeFill className="size-4 shrink-0 text-white" />
            ) : null}
          </div>
          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-white/85">
            <span className="inline-flex items-center gap-1">
              <Star className="size-3 fill-amber-400/80 text-amber-400/80" />
              {total > 0
                ? `${promedio.toFixed(1)} · ${total} reseñas`
                : "Sin reseñas"}
            </span>
            {location && (
              <span className="inline-flex items-center gap-1">
                <MapPin className="size-3" />
                {location}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ─── Slide: evento, con la misma anatomía que la tienda ─────── */

const descriptionClass =
  "text-[13px] leading-relaxed text-muted-foreground sm:text-sm";

function EventSlide({ event }: { event: StoreEvent }) {
  const { store } = useContext(MyContext);
  const href = `/t/${store.slug}/eventos/${event.slug}`;

  return (
    <>
      <Link
        href={href}
        className="relative block aspect-square w-full overflow-hidden rounded-3xl sm:aspect-auto sm:h-96"
      >
        <AppImage
          width={1200}
          height={600}
          src={event.cover_image || store.banner_url || BannerApp}
          alt=""
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-linear-to-t from-black/75 via-black/15 to-transparent" />

        <div className="absolute inset-x-0 bottom-0 flex items-end gap-2.5 p-3 sm:gap-3 sm:p-4">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-full border-2 border-white/90 bg-white/10 text-white sm:size-12">
            <CalendarDays aria-hidden="true" className="size-5" />
          </div>
          <div className="min-w-0 text-white">
            <h2 className="truncate text-base font-medium leading-tight sm:text-lg">
              {event.title}
            </h2>
            <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-white/85">
              <span>{formatEventDate(event.starts_at, store.timezone_name || "America/Havana")}</span>
              {event.location && (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="size-3" />
                  {event.location}
                </span>
              )}
            </div>
          </div>
        </div>
      </Link>

      <div className="px-3 pt-3">
        {event.description && (
          <p className={`line-clamp-2 ${descriptionClass}`}>
            {event.description}
          </p>
        )}
        <div className="flex gap-4 text-[13px] font-medium sm:text-sm">
          <Link href={href} className="py-1 text-primary">
            Ver evento
          </Link>
          <Link
            href={`/t/${store.slug}/eventos`}
            className="py-1 text-muted-foreground"
          >
            Todos los eventos
          </Link>
        </div>
      </div>
    </>
  );
}

function Controls({ index, count, goTo }: CarouselControls) {
  const arrow =
    "absolute top-48 z-20 hidden size-11 -translate-y-1/2 items-center justify-center rounded-full bg-background/70 text-foreground backdrop-blur transition-colors hover:bg-background sm:flex";

  return (
    <>
      <button
        type="button"
        onClick={() => goTo(index - 1)}
        aria-label="Anterior"
        className={`${arrow} left-2`}
      >
        <ChevronLeft className="size-5" />
      </button>
      <button
        type="button"
        onClick={() => goTo(index + 1)}
        aria-label="Siguiente"
        className={`${arrow} right-2`}
      >
        <ChevronRight className="size-5" />
      </button>

      <div className="absolute z-20 flex gap-1.5 right-4 top-4">
        {Array.from({ length: count }, (_, i) => (
          <button
            key={i}
            type="button"
            onClick={() => goTo(i)}
            aria-label={`Ir a la diapositiva ${i + 1}`}
            aria-current={i === index}
            className={`h-1.5 rounded-full transition-all ${
              i === index ? "w-5 bg-white" : "w-1.5 bg-white/40"
            }`}
          />
        ))}
      </div>
    </>
  );
}

/* ─── Componente principal ───────────────────────────────────── */

export default function HeroGlobal() {
  const { store } = useContext(MyContext);

  return (
    <section className="p-2" aria-label="Información de la tienda">
      <HeroCarousel
        renderEvent={(event) => <EventSlide event={event} />}
        renderControls={(controls) => <Controls {...controls} />}
      >
        <div className="overflow-hidden rounded-3xl">
          <StoreSlide image={store.banner_url || BannerApp} />
        </div>
        {store.description && (
          <div className="px-3 pt-3">
            <ExpandableText
              text={store.description.replace(/\s*\n+\s*/g, " ")}
              lines={2}
              className={descriptionClass}
            />
          </div>
        )}
      </HeroCarousel>
    </section>
  );
}
