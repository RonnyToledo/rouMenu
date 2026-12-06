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

export default function CommentsView({
  title,
  description,
  backHref,
  backLabel = "Volver",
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

  return (
    <div className="min-h-screen bg-background transition-colors duration-300">
      <div className="mx-auto max-w-3xl space-y-6 px-4 py-6 sm:px-6">
        {/* Encabezado */}
        <header
          aria-labelledby="comments-title"
          className="rounded-3xl border border-border bg-card p-5 shadow-sm sm:p-7"
        >
          <div className="flex min-w-0 items-start gap-3">
            <IconCircle>
              <MessageCircle />
            </IconCircle>
            <div className="min-w-0">
              <h1
                id="comments-title"
                className="wrap-break-word font-serif text-2xl font-semibold leading-tight tracking-tight text-foreground sm:text-3xl"
              >
                {title}
              </h1>
              {description && (
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {description}
                </p>
              )}
            </div>
          </div>

          {backHref && (
            <Link
              href={backHref}
              prefetch={false}
              className="mt-5 inline-flex min-h-11 w-fit items-center gap-2 rounded-full bg-primary px-4 text-sm font-medium text-primary-foreground transition hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              {backLabel}
              <ChevronRight aria-hidden="true" className="size-4" />
            </Link>
          )}
        </header>

        {/* Resumen de valoraciones */}
        <section
          aria-label="Resumen de valoraciones"
          className="rounded-3xl border border-border bg-card p-4 sm:p-5"
        >
          {stats.total === 0 ? (
            <p className="text-sm text-muted-foreground">
              {firstLoad ? "Cargando valoraciones…" : "Aún sin reseñas"}
            </p>
          ) : (
            <div className="grid items-center gap-5 sm:grid-cols-[auto_1fr] sm:gap-8">
              <div className="flex flex-col items-center gap-1.5 sm:px-4">
                <span className="text-5xl font-bold leading-none text-foreground">
                  {stats.average.toFixed(1)}
                </span>
                <div className="flex gap-0.5" aria-hidden="true">
                  {[1, 2, 3, 4, 5].map((i) => (
                    <Star
                      key={i}
                      className={cn(
                        "size-4",
                        i <= Math.round(stats.average)
                          ? "fill-amber-400 text-amber-400"
                          : "text-muted-foreground/30",
                      )}
                    />
                  ))}
                </div>
                <p className="text-xs text-muted-foreground">
                  {stats.total} {stats.total === 1 ? "reseña" : "reseñas"}
                </p>
                <p className="text-xs font-medium text-foreground">
                  {stats.positivePercent}% positivas
                </p>
              </div>

              <div className="space-y-1.5">
                {[5, 4, 3, 2, 1].map((n) => {
                  const count = stats.distribution[n] ?? 0;
                  const pct = stats.total > 0 ? (count * 100) / stats.total : 0;
                  return (
                    <div
                      key={n}
                      className="flex items-center gap-2 text-xs text-muted-foreground"
                    >
                      <span className="flex w-6 shrink-0 items-center gap-0.5 text-foreground">
                        {n}
                        <Star
                          aria-hidden="true"
                          className="size-3 fill-amber-400 text-amber-400"
                        />
                      </span>
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full border border-border bg-secondary">
                        <div
                          className="h-full rounded-full bg-amber-400 transition-[width] duration-300"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="w-7 shrink-0 text-right tabular-nums">
                        {count}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>

        {/* Filtros */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div
            role="tablist"
            aria-label="Filtrar comentarios"
            className="flex flex-wrap gap-2"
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
                    "inline-flex min-h-11 items-center gap-1.5 rounded-full border px-4 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    active
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-card text-muted-foreground hover:bg-secondary hover:text-foreground",
                  )}
                >
                  {value === "positive" && (
                    <Star
                      aria-hidden="true"
                      className={cn(
                        "size-3.5",
                        active
                          ? "fill-primary-foreground text-primary-foreground"
                          : "fill-amber-400 text-amber-400",
                      )}
                    />
                  )}
                  {label}
                </button>
              );
            })}
          </div>
          <span className="text-xs text-muted-foreground">
            {filteredCount} {filteredCount === 1 ? "comentario" : "comentarios"}
          </span>
        </div>

        {/* Contenido */}
        {error ? (
          <div
            role="alert"
            className="flex flex-col items-center rounded-3xl border border-border bg-card px-5 py-10 text-center"
          >
            <h2 className="text-lg font-semibold text-foreground">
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
          <div aria-busy="true" className="space-y-3">
            {[0, 1, 2].map((i) => (
              <ReviewSkeleton key={i} />
            ))}
          </div>
        ) : reviews.length > 0 ? (
          <div
            aria-busy={loading}
            className={cn(
              "space-y-3 transition-opacity",
              loading && "opacity-60",
            )}
          >
            {reviews.map((review) => renderReview(review))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center rounded-3xl border border-border bg-card px-5 py-12 text-center">
            <IconCircle>
              <MessageCircle />
            </IconCircle>
            <h2 className="mt-4 text-lg font-semibold text-foreground">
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
            className="flex items-center justify-center gap-4 pt-2"
          >
            <button
              type="button"
              onClick={onPrev}
              disabled={page === 1 || loading}
              aria-label="Página anterior"
              className="grid size-11 place-items-center rounded-full border border-border bg-card text-foreground transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-30"
            >
              <ChevronLeft className="size-4" />
            </button>
            <span className="text-sm text-muted-foreground">
              {page} / {totalPages}
            </span>
            <button
              type="button"
              onClick={onNext}
              disabled={page === totalPages || loading}
              aria-label="Página siguiente"
              className="grid size-11 place-items-center rounded-full border border-border bg-card text-foreground transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-30"
            >
              <ChevronRight className="size-4" />
            </button>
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
    <div className="animate-pulse rounded-2xl border border-border bg-card p-4 shadow-sm">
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
