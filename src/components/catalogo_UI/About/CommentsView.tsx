"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import {
  ChevronLeft,
  ChevronRight,
  MessageCircle,
  RefreshCw,
  Star,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import type { Review, ReviewFilter } from "@/lib/catalog/reviews";
import type { ReviewStats } from "@/hooks/useReviewsFeed";

const FILTERS: { value: ReviewFilter; label: string }[] = [
  { value: "all", label: "Todos" },
  { value: "positive", label: "Positivos" },
  { value: "negative", label: "Negativos" },
];

interface CommentsViewProps {
  title: string;
  description?: string;
  backHref?: string;
  backLabel?: string;
  /** Opcional: logo/imagen del contexto (p. ej. store.poster_url). */
  imageUrl?: string | null;
  reviews: Review[];
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  filter: ReviewFilter;
  onFilterChange: (filter: ReviewFilter) => void;
  page: number;
  totalPages: number;
  filteredCount: number;
  stats: ReviewStats;
  onPrev: () => void;
  onNext: () => void;
  /** Cada página decide cómo pintar su ReviewCard (props y tabla distintas) */
  renderReview: (review: Review) => ReactNode;
}

const STAR_ON =
  "fill-amber-600 text-amber-600 dark:fill-amber-400 dark:text-amber-400";

export default function CommentsView({
  title,
  description,
  backHref,
  backLabel = "Volver",
  imageUrl,
  reviews,
  loading,
  error,
  onRetry,
  filter,
  onFilterChange,
  page,
  totalPages,
  filteredCount,
  stats,
  onPrev,
  onNext,
  renderReview,
}: CommentsViewProps) {
  const firstLoad = loading && reviews.length === 0;
  const hasStats = stats.total > 0;

  return (
    <div className="min-h-screen bg-background transition-colors duration-300">
      <div className="mx-auto flex max-w-6xl flex-col gap-5 px-4 py-6 sm:gap-6 sm:px-6 sm:py-10">
        {/* Contexto + resumen de valoraciones */}
        <header
          aria-labelledby="comments-title"
          className="grid items-center gap-5 rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-6 lg:grid-cols-12 lg:gap-6"
        >
          <div
            className={cn(
              "flex min-w-0 items-start gap-3 sm:gap-4",
              hasStats ? "lg:col-span-6" : "lg:col-span-12",
            )}
          >
            {imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={imageUrl}
                alt={title}
                loading="lazy"
                className="size-16 shrink-0 rounded-lg border border-border object-cover sm:size-20"
              />
            ) : (
              <IconCircle>
                <MessageCircle />
              </IconCircle>
            )}
            <div className="min-w-0">
              <h1
                id="comments-title"
                className="wrap-break-word font-serif text-xl font-semibold leading-tight tracking-tight text-foreground sm:text-2xl"
              >
                {title}
              </h1>
              {description && (
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                  {description}
                </p>
              )}
              {!hasStats && (
                <p className="mt-2 font-mono text-xs text-muted-foreground">
                  {firstLoad ? "Cargando valoraciones…" : "Aún sin reseñas"}
                </p>
              )}
              {backHref && (
                <Link
                  href={backHref}
                  prefetch={false}
                  className="mt-4 inline-flex min-h-11 w-fit items-center gap-2 rounded-full bg-primary px-5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                >
                  {backLabel}
                  <ChevronRight aria-hidden="true" className="size-4" />
                </Link>
              )}
            </div>
          </div>

          {hasStats && (
            <>
              <section
                aria-label="Resumen de valoraciones"
                className="flex items-center justify-between gap-4 border-t border-border pt-4 lg:col-span-3 lg:flex-col lg:items-start lg:justify-center lg:gap-1.5 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0"
              >
                <div className="flex items-baseline gap-2">
                  <span className="font-serif text-4xl font-bold leading-none tabular-nums text-foreground lg:text-5xl">
                    {stats.average.toFixed(1)}
                  </span>
                  <span className="text-sm tabular-nums text-muted-foreground">
                    de 5.0
                  </span>
                </div>
                <div className="flex flex-col items-end gap-1.5 lg:items-start">
                  <div
                    className="flex gap-0.5"
                    role="img"
                    aria-label={`${stats.average.toFixed(1)} de 5 estrellas`}
                  >
                    {[1, 2, 3, 4, 5].map((i) => (
                      <Star
                        key={i}
                        aria-hidden="true"
                        className={cn(
                          "size-4 lg:size-5",
                          i <= Math.round(stats.average)
                            ? STAR_ON
                            : "text-muted-foreground/30",
                        )}
                      />
                    ))}
                  </div>
                  <p className="font-mono text-xs tabular-nums text-muted-foreground">
                    {stats.total} {stats.total === 1 ? "reseña" : "reseñas"}
                  </p>
                  <span className="inline-flex w-fit items-center rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-medium text-green-900 dark:bg-green-950 dark:text-green-200">
                    {stats.positivePercent}% positivas
                  </span>
                </div>
              </section>

              <div className="space-y-1.5 lg:col-span-3">
                {[5, 4, 3, 2, 1].map((n) => {
                  const count = stats.distribution[n] ?? 0;
                  const pct = stats.total > 0 ? (count * 100) / stats.total : 0;
                  return (
                    <div
                      key={n}
                      title={`${count} ${count === 1 ? "reseña" : "reseñas"} de ${n} estrellas`}
                      className="grid grid-cols-[2rem_1fr_2.5rem] items-center gap-2 font-mono text-xs tabular-nums text-muted-foreground"
                    >
                      <span className="flex items-center gap-0.5 text-foreground">
                        {n}
                        <Star
                          aria-hidden="true"
                          className={cn("size-3", STAR_ON)}
                        />
                      </span>
                      <div className="h-2 overflow-hidden rounded-full bg-secondary">
                        <div
                          className="h-full rounded-full bg-amber-600 transition-[width] duration-300 dark:bg-amber-400"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="text-right">{Math.round(pct)}%</span>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </header>

        {/* Filtros */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div
            role="tablist"
            aria-label="Filtrar comentarios"
            className="-mx-4 flex max-w-[calc(100%+2rem)] items-center gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:max-w-full sm:px-0"
          >
            {FILTERS.map(({ value, label }) => {
              const active = filter === value;
              return (
                <button
                  key={value}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onFilterChange(value)}
                  className={cn(
                    "inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full border px-4 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    active
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-card text-foreground hover:bg-secondary",
                  )}
                >
                  {value === "positive" && (
                    <Star
                      aria-hidden="true"
                      className={cn(
                        "size-3.5",
                        active
                          ? "fill-primary-foreground text-primary-foreground"
                          : STAR_ON,
                      )}
                    />
                  )}
                  {label}
                </button>
              );
            })}
          </div>
          <span className="font-mono text-xs tabular-nums text-muted-foreground">
            {filteredCount} {filteredCount === 1 ? "comentario" : "comentarios"}
          </span>
        </div>

        {/* Contenido */}
        {error ? (
          <div
            role="alert"
            className="flex flex-col items-center rounded-2xl border border-border bg-card px-5 py-10 text-center"
          >
            <h2 className="font-serif text-lg font-semibold text-foreground">
              No se pudieron cargar los comentarios
            </h2>
            <p className="mt-1 max-w-md wrap-break-word text-sm text-muted-foreground">
              {error}
            </p>
            <Button
              type="button"
              onClick={onRetry}
              className="mt-5 min-h-11 rounded-full px-5"
            >
              <RefreshCw aria-hidden="true" className="size-4" />
              Reintentar
            </Button>
          </div>
        ) : firstLoad ? (
          <div aria-busy="true" className="space-y-3 sm:space-y-4">
            {[0, 1, 2].map((i) => (
              <ReviewSkeleton key={i} />
            ))}
          </div>
        ) : reviews.length > 0 ? (
          <div
            aria-live="polite"
            aria-busy={loading}
            className={cn(
              "space-y-3 transition-opacity sm:space-y-4",
              loading && "opacity-60",
            )}
          >
            {reviews.map((review) => renderReview(review))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card px-5 py-12 text-center">
            <IconCircle>
              <MessageCircle />
            </IconCircle>
            <h2 className="mt-4 font-serif text-lg font-semibold text-foreground">
              No hay comentarios
            </h2>
            <p className="mt-1 max-w-xs text-sm text-muted-foreground">
              {filter === "all"
                ? "Todavía nadie ha dejado una reseña."
                : "No se encontraron comentarios con el filtro seleccionado."}
            </p>
          </div>
        )}

        {/* Paginación */}
        {totalPages > 1 && !error && (
          <nav
            aria-label="Paginación de comentarios"
            className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card px-4 py-3 sm:px-5"
          >
            <span className="font-mono text-xs tabular-nums text-muted-foreground">
              Página {page} de {totalPages} · {filteredCount}{" "}
              {filteredCount === 1 ? "comentario" : "comentarios"}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onPrev}
                disabled={page === 1 || loading}
                aria-label="Página anterior"
                className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-border bg-card px-3 text-sm font-medium text-foreground transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-40 sm:px-4"
              >
                <ChevronLeft aria-hidden="true" className="size-4" />
                <span className="hidden sm:inline">Anterior</span>
              </button>
              <button
                type="button"
                onClick={onNext}
                disabled={page === totalPages || loading}
                aria-label="Página siguiente"
                className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-border bg-card px-3 text-sm font-medium text-foreground transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-40 sm:px-4"
              >
                <span className="hidden sm:inline">Siguiente</span>
                <ChevronRight aria-hidden="true" className="size-4" />
              </button>
            </div>
          </nav>
        )}
      </div>
    </div>
  );
}

function IconCircle({ children }: { children: ReactNode }) {
  return (
    <span className="grid size-9 shrink-0 place-items-center rounded-full border border-border bg-background text-muted-foreground [&_svg]:m-0 [&_svg]:size-4">
      {children}
    </span>
  );
}

function ReviewSkeleton() {
  return (
    <div className="animate-pulse rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-6">
      <div className="flex items-center gap-3">
        <div className="size-10 rounded-full bg-secondary" />
        <div className="space-y-2">
          <div className="h-3 w-28 rounded-full bg-secondary" />
          <div className="h-2.5 w-16 rounded-full bg-secondary" />
        </div>
      </div>
      <div className="mt-4 space-y-2">
        <div className="h-3 w-full rounded-full bg-secondary" />
        <div className="h-3 w-3/5 rounded-full bg-secondary" />
      </div>
    </div>
  );
}
