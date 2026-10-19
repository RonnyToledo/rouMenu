"use client";

import React, {
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { BannerApp } from "@/lib/core/image";
import ExpandableText from "../../Specific/truncateText";
import { MyContext } from "@/context/MyContext";
import { ChevronLeft, ChevronRight, MapPin } from "lucide-react";
import AppImage from "@/components/ui/AppImage";
import { FaStarHalf, FaStar, FaRegStar } from "react-icons/fa";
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

/* ─── Slide: info de la tienda (el único por ahora) ─────────── */

function StoreSlide({
  image,
  name,
  subtitle,
  expand,
  tag,
}: {
  image: string;
  name: string;
  subtitle?: string;
  expand: boolean;
  tag?: string;
}) {
  return (
    <div className="relative w-full shrink-0">
      {/* Imagen */}
      <div
        className={`w-full overflow-hidden ${expand ? "aspect-video" : "aspect-square"}`}
      >
        <AppImage
          width={300}
          height={400}
          src={image}
          alt={name}
          className="object-cover w-full h-full"
          priority
        />
        <div className="absolute inset-0 bg-linear-to-t from-black/70 via-black/10 to-transparent" />
      </div>

      {/* Badge del tipo de negocio */}
      {tag && (
        <span className="absolute left-3 top-3 rounded-sm bg-black/60 px-2 py-1 text-[9px] font-medium uppercase tracking-[0.12em] text-white backdrop-blur-sm">
          {tag}
        </span>
      )}

      {/* Contenido sobre la imagen */}
      <div className="absolute inset-0 flex flex-col justify-end gap-1 p-5">
        <h2
          className={`font-serif leading-tight tracking-tight text-white drop-shadow-sm ${
            expand ? "text-4xl" : "text-2xl"
          }`}
        >
          {name}
        </h2>
        {subtitle && (
          <ExpandableText
            text={subtitle}
            lines={expand ? 4 : 2}
            className="text-sm text-white/75 max-w-[85%]"
            buttonClassName="text-white hover:text-white/80"
          />
        )}
      </div>
    </div>
  );
}

/* ─── Componente principal ───────────────────────────────────── */

export default function HeroGlobal({ expand = false }: { expand?: boolean }) {
  const { store } = useContext(MyContext);
  // Construye el array de slides — por ahora solo el de la tienda.
  // En el futuro: [...storeSlide, ...eventos, ...promos]
  const slides: HeroSlide[] = [
    {
      id: "store",
      type: "store",
      image: store.banner || BannerApp,
      title: "",
      subtitle: "",
      tag: "",
    },
  ];

  const count = slides.length;
  const { index, goTo, next, prev, setPaused, onTouchStart, onTouchEnd } =
    useCarousel(count);
  return (
    <section
      className="p-2"
      aria-roledescription="carrusel"
      aria-label="Información de la tienda"
    >
      <div
        className="relative overflow-hidden rounded-xl border border-border"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
      >
        {/* Track */}
        <div
          className="flex transition-transform duration-500 ease-out"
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
              {slide.type === "store" && (
                <StoreSlide
                  image={slide.image}
                  name={slide.title}
                  subtitle={slide.subtitle}
                  expand={expand}
                  tag={slide.tag}
                />
              )}
              {/* slide.type === "event" → <EventSlide ... /> */}
              {/* slide.type === "promo" → <PromoSlide ... /> */}
            </div>
          ))}
        </div>

        {/* Controles de navegación — solo visibles con más de 1 slide */}
        {count > 1 && (
          <>
            <button
              type="button"
              onClick={prev}
              aria-label="Anterior"
              className="absolute left-2 top-1/2 hidden -translate-y-1/2 items-center justify-center rounded-full bg-background/70 p-1.5 text-foreground backdrop-blur transition-colors hover:bg-background sm:flex"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={next}
              aria-label="Siguiente"
              className="absolute right-2 top-1/2 hidden -translate-y-1/2 items-center justify-center rounded-full bg-background/70 p-1.5 text-foreground backdrop-blur transition-colors hover:bg-background sm:flex"
            >
              <ChevronRight className="h-5 w-5" />
            </button>

            {/* Dots */}
            <div className="absolute bottom-3 right-4 flex gap-1.5">
              {slides.map((slide, i) => (
                <button
                  key={slide.id}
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
        )}
      </div>
      {/* Info de la tienda */}
      <div className="mt-0 flex flex-col gap-2 rounded-xl p-4 px-3">
        <div className="flex flex-col gap-1">
          <div className="flex items-center justify-between gap-2">
            <div className="flex w-fit items-start gap-1  text-sm text-foreground">
              <div className="flex items-center gap-1">
                <RatingStars value={store.comentarios.promedio || 0} />
              </div>
              <span className="truncate text-xs text-foreground">
                ({store.comentarios.total || 0} reseñas)
              </span>
            </div>

            {(store.municipio || store.region.name) && (
              <div className="line-clamp-1 flex items-center gap-1.5 border rounded-md p-0.5 border-border text-xs text-muted-foreground">
                <MapPin className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate text-foreground text-xs">
                  {store.municipio}
                  {store.region.name && store.municipio ? ", " : ""}
                  {store.region.name}
                </span>
              </div>
            )}
          </div>
          <div className="flex items-center justify-start gap-2">
            <h1 className="font-serif text-2xl leading-[1.05] tracking-tighter  text-foreground">
              {store.name}
            </h1>
            {store.verified ? (
              <RiVerifiedBadgeFill className="text-primary" />
            ) : null}
          </div>
        </div>

        {store.parrrafo && (
          <ExpandableText
            text={store.parrrafo}
            lines={3}
            className="text-sm leading-relaxed text-muted-foreground"
          />
        )}
      </div>
    </section>
  );
}
function RatingStars({ value }: { value: number }) {
  return (
    <>
      {[1, 2, 3, 4, 5].map((n) =>
        n <= Math.floor(value) ? (
          <FaStar
            key={n}
            className="h-3.5 w-3.5 fill-slate-400 text-slate-400"
          />
        ) : n - value <= 0.5 ? (
          <FaStarHalf key={n} className="h-3.5 w-3.5 text-slate-400" />
        ) : (
          <FaRegStar key={n} className="h-3.5 w-3.5 text-slate-400" />
        ),
      )}
    </>
  );
}
