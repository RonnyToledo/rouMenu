"use client";

import React, {
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { BannerApp, logoApp } from "@/lib/core/image";
import ExpandableText from "../../Specific/truncateText";
import { MyContext } from "@/context/MyContext";
import { ChevronLeft, ChevronRight, MapPin, Star } from "lucide-react";
import AppImage from "@/components/ui/AppImage";
import { RiVerifiedBadgeFill } from "react-icons/ri";

const AUTOPLAY_MS = 4500;

/* ─── Tipos ──────────────────────────────────────────────────── */

interface HeroSlide {
  id: string;
  type: "store" | "event" | "promo"; // extensible a futuro
  image: string;
  title: string;
  subtitle?: string;
  tag?: string;
}

/* ─── Hook de carrusel ───────────────────────────────────────── */

function useCarousel(count: number) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchX = useRef<number | null>(null);

  const goTo = useCallback(
    (i: number) => setIndex((i + count) % count),
    [count],
  );
  const next = useCallback(() => setIndex((i) => (i + 1) % count), [count]);
  const prev = useCallback(
    () => setIndex((i) => (i - 1 + count) % count),
    [count],
  );

  useEffect(() => {
    if (paused || count <= 1) return;
    const id = setInterval(next, AUTOPLAY_MS);
    return () => clearInterval(id);
  }, [paused, next, count]);

  function onTouchStart(e: React.TouchEvent) {
    touchX.current = e.touches[0].clientX;
    setPaused(true);
  }
  function onTouchEnd(e: React.TouchEvent) {
    if (touchX.current === null) return;
    const delta = e.changedTouches[0].clientX - touchX.current;
    if (delta > 40) prev();
    else if (delta < -40) next();
    touchX.current = null;
    setPaused(false);
  }

  return { index, goTo, next, prev, setPaused, onTouchStart, onTouchEnd };
}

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

/* ─── Componente principal ───────────────────────────────────── */

export default function HeroGlobal() {
  const { store } = useContext(MyContext);

  // Por ahora solo el slide de la tienda.
  // En el futuro: [...storeSlide, ...eventos, ...promos]
  const slides: HeroSlide[] = [
    {
      id: "store",
      type: "store",
      image: store.banner_url || BannerApp,
      title: "",
    },
  ];

  const count = slides.length;
  const { index, goTo, next, prev, setPaused, onTouchStart, onTouchEnd } =
    useCarousel(count);

  const description = store.description ? (
    <ExpandableText
      text={store.description.replace(/\s*\n+\s*/g, " ")}
      lines={2}
      className="text-[13px] leading-relaxed text-muted-foreground sm:text-sm"
    />
  ) : null;

  // Con un solo slide no hace falta carrusel (ni autoplay, ni gestos, ni ARIA de carrusel).

  return (
    <section
      className="p-2"
      aria-roledescription="carrusel"
      aria-label="Información de la tienda"
    >
      <div
        className="relative overflow-hidden rounded-3xl"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
      >
        <div
          className="flex transition-transform duration-500 ease-out motion-reduce:transition-none"
          style={{ transform: `translateX(-${index * 100}%)` }}
        >
          {slides.map((slide, i) => (
            <div
              key={slide.id}
              role="group"
              aria-roledescription="diapositiva"
              aria-label={`${i + 1} de ${count}: ${slide.title}`}
              aria-hidden={i !== index}
              className="w-full shrink-0"
            >
              {slide.type === "store" && <StoreSlide image={slide.image} />}
              {/* slide.type === "event" → <EventSlide ... /> */}
              {/* slide.type === "promo" → <PromoSlide ... /> */}
            </div>
          ))}
        </div>

        {/* Controles: solo visibles con más de 1 slide */}
        {count > 1 && (
          <>
            <button
              type="button"
              onClick={prev}
              aria-label="Anterior"
              className="absolute left-2 top-1/2 hidden min-h-11 min-w-11 -translate-y-1/2 items-center justify-center rounded-full bg-background/70 p-2 text-foreground backdrop-blur transition-colors hover:bg-background sm:flex"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={next}
              aria-label="Siguiente"
              className="absolute right-2 top-1/2 hidden min-h-11 min-w-11 -translate-y-1/2 items-center justify-center rounded-full bg-background/70 p-2 text-foreground backdrop-blur transition-colors hover:bg-background sm:flex"
            >
              <ChevronRight className="h-5 w-5" />
            </button>

            {/* Dots arriba a la derecha para no chocar con el texto */}
            <div className="absolute right-4 top-4 flex gap-1.5">
              {slides.map((slide, i) => (
                <button
                  key={slide.id}
                  type="button"
                  onClick={() => goTo(i)}
                  aria-label={`Ir a la diapositiva ${i + 1}`}
                  aria-current={i === index}
                  className={`h-1.5 rounded-full transition ${
                    i === index ? "w-5 bg-white" : "w-1.5 bg-white/40"
                  }`}
                />
              ))}
            </div>
          </>
        )}
      </div>

      {description && <div className="px-3 pt-3">{description}</div>}
    </section>
  );
}
