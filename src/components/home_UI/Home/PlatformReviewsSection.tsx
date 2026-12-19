"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  Sparkles,
  Star,
} from "lucide-react";

export type PlatformReview = {
  id: string;
  author_name: string;
  rating: number;
  would_recommend: boolean;
  headline: string | null;
  review_text: string;
  is_featured: boolean;
  created_at: string;
};

type PlatformReviewsSectionProps = {
  reviews: PlatformReview[];
  hasError?: boolean;
};

const AUTOPLAY_MS = 5000;

function formatReviewDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;

  return new Intl.DateTimeFormat("es", {
    dateStyle: "medium",
    timeZone: "UTC",
  }).format(date);
}

export default function PlatformReviewsSection({
  reviews,
  hasError = false,
}: PlatformReviewsSectionProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [perView, setPerView] = useState(1);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isHovered, setIsHovered] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  const total = reviews.length;
  const maxIndex = Math.max(0, total - perView);
  const pageCount = maxIndex + 1;
  const canSlide = maxIndex > 0;

  // Respeta prefers-reduced-motion: sin autoplay ni scroll animado.
  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  // Calcula cuántas tarjetas caben según el ancho actual (1 / 2 / 3).
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    const measure = () => {
      const first = track.firstElementChild as HTMLElement | null;
      if (!first || first.offsetWidth === 0) return;
      setPerView(
        Math.max(1, Math.round(track.clientWidth / first.offsetWidth)),
      );
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(track);
    return () => observer.disconnect();
  }, [total]);

  const scrollToIndex = useCallback(
    (index: number) => {
      const track = trackRef.current;
      if (!track) return;

      const clamped = Math.min(Math.max(index, 0), maxIndex);
      const target = track.children[clamped] as HTMLElement | undefined;
      if (!target) return;

      track.scrollTo({
        left: target.offsetLeft,
        behavior: reducedMotion ? "auto" : "smooth",
      });
      setActiveIndex(clamped);
    },
    [maxIndex, reducedMotion],
  );

  // Sincroniza el índice activo cuando el usuario desliza con el dedo/trackpad.
  const handleScroll = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;

    let closest = 0;
    let minDistance = Infinity;
    Array.from(track.children).forEach((child, index) => {
      const distance = Math.abs(
        (child as HTMLElement).offsetLeft - track.scrollLeft,
      );
      if (distance < minDistance) {
        minDistance = distance;
        closest = index;
      }
    });

    setActiveIndex(Math.min(closest, maxIndex));
  }, [maxIndex]);

  const goNext = useCallback(() => {
    scrollToIndex(activeIndex >= maxIndex ? 0 : activeIndex + 1);
  }, [activeIndex, maxIndex, scrollToIndex]);

  const goPrev = useCallback(() => {
    scrollToIndex(activeIndex <= 0 ? maxIndex : activeIndex - 1);
  }, [activeIndex, maxIndex, scrollToIndex]);

  const autoplayActive =
    isPlaying && !isHovered && !isFocused && !reducedMotion && canSlide;

  // Autoplay: el timeout se reinicia tras cualquier cambio de índice (manual o automático).
  useEffect(() => {
    if (!autoplayActive) return;
    const timeout = window.setTimeout(goNext, AUTOPLAY_MS);
    return () => window.clearTimeout(timeout);
  }, [autoplayActive, goNext]);

  // Pausa si la pestaña no está visible.
  useEffect(() => {
    if (!autoplayActive) return;
    const onVisibility = () => {
      if (document.hidden) setIsHovered(true);
      else setIsHovered(false);
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [autoplayActive]);

  if (!hasError && total === 0) return null;

  return (
    <section
      id="opiniones"
      aria-labelledby="platform-reviews-title"
      className="border-y border-slate-100 bg-slate-50 px-4 py-16"
    >
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <h2
              id="platform-reviews-title"
              className="font-serif text-3xl text-slate-900 sm:text-4xl"
            >
              Opiniones sobre RouMenu
            </h2>
            {hasError && (
              <p
                role="status"
                className="mt-3 text-sm leading-6 text-slate-600"
              >
                No pudimos cargar las opiniones en este momento. Inténtalo más
                tarde.
              </p>
            )}
          </div>

          {canSlide && (
            <div className="flex items-center gap-2">
              {!reducedMotion && (
                <button
                  type="button"
                  onClick={() => setIsPlaying((value) => !value)}
                  aria-label={
                    isPlaying
                      ? "Pausar reproducción automática"
                      : "Reanudar reproducción automática"
                  }
                  className="inline-flex size-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
                >
                  {isPlaying ? (
                    <Pause aria-hidden="true" className="size-4" />
                  ) : (
                    <Play aria-hidden="true" className="size-4" />
                  )}
                </button>
              )}
              <button
                type="button"
                onClick={goPrev}
                aria-label="Opinión anterior"
                className="inline-flex size-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
              >
                <ChevronLeft aria-hidden="true" className="size-5" />
              </button>
              <button
                type="button"
                onClick={goNext}
                aria-label="Opinión siguiente"
                className="inline-flex size-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
              >
                <ChevronRight aria-hidden="true" className="size-5" />
              </button>
            </div>
          )}
        </div>

        {total > 0 && (
          <div
            className="mt-8"
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
            onFocus={() => setIsFocused(true)}
            onBlur={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget)) {
                setIsFocused(false);
              }
            }}
          >
            <div
              ref={trackRef}
              onScroll={handleScroll}
              role="group"
              aria-roledescription="carrusel"
              aria-label="Opiniones sobre RouMenu"
              aria-live={autoplayActive ? "off" : "polite"}
              tabIndex={0}
              onKeyDown={(event) => {
                if (event.key === "ArrowRight") {
                  event.preventDefault();
                  goNext();
                } else if (event.key === "ArrowLeft") {
                  event.preventDefault();
                  goPrev();
                }
              }}
              className="relative flex snap-x snap-mandatory items-stretch gap-4 overflow-x-auto scroll-smooth pb-2 outline-none [scrollbar-width:none] focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2 motion-reduce:scroll-auto [&::-webkit-scrollbar]:hidden"
            >
              {reviews.map((review, index) => {
                const reviewDate = formatReviewDate(review.created_at);

                return (
                  <div
                    key={review.id}
                    role="group"
                    aria-roledescription="diapositiva"
                    aria-label={`${index + 1} de ${total}`}
                    className="min-w-0 shrink-0 basis-full snap-start sm:basis-[calc((100%-1rem)/2)] lg:basis-[calc((100%-2rem)/3)]"
                  >
                    <article className="flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
                      <div className="flex items-start justify-between gap-4">
                        <div
                          className="flex items-center gap-1 text-amber-600"
                          role="img"
                          aria-label={`${review.rating} de 5 estrellas`}
                        >
                          {Array.from({ length: 5 }, (_, starIndex) => (
                            <Star
                              key={starIndex}
                              aria-hidden="true"
                              className={`size-4 ${
                                starIndex < review.rating
                                  ? "fill-current"
                                  : "text-slate-300"
                              }`}
                            />
                          ))}
                        </div>
                        {review.is_featured && (
                          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-900">
                            <Sparkles aria-hidden="true" className="size-3.5" />
                            Destacada
                          </span>
                        )}
                      </div>

                      {review.headline && (
                        <h3 className="mt-5 font-serif text-xl text-slate-900">
                          {review.headline}
                        </h3>
                      )}
                      <blockquote className="mt-3 flex-1 whitespace-pre-wrap text-sm leading-6 text-slate-700 line-clamp-8">
                        {review.review_text}
                      </blockquote>

                      <footer className="mt-6 border-t border-slate-100 pt-4">
                        <p className="truncate text-sm font-semibold text-slate-900">
                          {review.author_name || "Usuario de RouMenu"}
                        </p>
                        {reviewDate && (
                          <time
                            dateTime={review.created_at}
                            className="mt-1 block text-xs text-slate-500"
                          >
                            {reviewDate}
                          </time>
                        )}
                        {review.would_recommend && (
                          <p className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-emerald-800">
                            <Check aria-hidden="true" className="size-4" />
                            Recomienda RouMenu
                          </p>
                        )}
                      </footer>
                    </article>
                  </div>
                );
              })}
            </div>

            {canSlide && (
              <div
                className="mt-6 flex items-center justify-center gap-2"
                role="group"
                aria-label="Seleccionar opinión"
              >
                {Array.from({ length: pageCount }, (_, index) => (
                  <button
                    key={index}
                    type="button"
                    onClick={() => scrollToIndex(index)}
                    aria-label={`Ir a la opinión ${index + 1}`}
                    aria-current={index === activeIndex ? "true" : undefined}
                    className="group flex size-6 items-center justify-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
                  >
                    <span
                      className={`block h-2 rounded-full transition-all ${
                        index === activeIndex
                          ? "w-6 bg-slate-900"
                          : "w-2 bg-slate-300 group-hover:bg-slate-400"
                      }`}
                    />
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
