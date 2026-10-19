"use client";

import { useMemo, type ReactNode } from "react";
import {
  ChevronLeft,
  ChevronRight,
  MessageCircle,
  Star,
  TrendingUp,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { Review, ReviewFilter } from "@/lib/catalog/reviews";

const FILTERS: { value: ReviewFilter; label: string }[] = [
  { value: "all", label: "Todos" },
  { value: "positive", label: "Positivos" },
  { value: "negative", label: "Negativos" },
];

interface CommentsViewProps {
  reviews: Review[];
  loading: boolean;
  filter: ReviewFilter;
  onFilterChange: (filter: ReviewFilter) => void;
  page: number;
  totalPages: number;
  totalCount: number;
  onPrev: () => void;
  onNext: () => void;
  /** Cada página decide cómo pintar su ReviewCard (props y tabla distintas) */
  renderReview: (review: Review) => ReactNode;
}

export default function CommentsView({
  reviews,
  loading,
  filter,
  onFilterChange,
  page,
  totalPages,
  totalCount,
  onPrev,
  onNext,
  renderReview,
}: CommentsViewProps) {
  const avgRating = useMemo(() => {
    if (reviews.length === 0) return 0;
    return reviews.reduce((sum, r) => sum + r.star, 0) / reviews.length;
  }, [reviews]);

  const positivePercent = useMemo(() => {
    if (reviews.length === 0) return 0;
    return Math.round(
      (reviews.filter((r) => r.star >= 4).length / reviews.length) * 100,
    );
  }, [reviews]);

  const stats = [
    { icon: MessageCircle, value: String(totalCount), label: "Total" },
    {
      icon: Star,
      value: avgRating.toFixed(1),
      label: "Promedio",
      filled: true,
    },
    { icon: TrendingUp, value: `${positivePercent}%`, label: "Positivos" },
  ];

  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-4xl space-y-6 px-4 py-6">
        {/* Encabezado */}
        <header>
          <span className="text-[9px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
            Opiniones
          </span>
          <h1 className="mt-3 font-serif text-3xl font-normal leading-none tracking-tighter text-foreground">
            Comentarios{" "}
            <em className="italic text-muted-foreground">y reseñas.</em>
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Lee lo que nuestros clientes tienen que decir
          </p>
        </header>

        {/* Stats: una sola tarjeta con divisores */}
        <section
          aria-label="Resumen de valoraciones"
          className="grid grid-cols-3 divide-x divide-border rounded-xl border border-border bg-card"
        >
          {stats.map(({ icon: Icon, value, label, filled }) => (
            <div
              key={label}
              className="flex flex-col items-center gap-2 px-2 py-4"
            >
              <Icon
                strokeWidth={1.7}
                className={cn(
                  "size-4",
                  filled
                    ? "fill-amber-400 text-amber-400"
                    : "text-muted-foreground",
                )}
              />
              <p className="font-serif text-2xl font-normal leading-none text-foreground">
                {value}
              </p>
              <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
                {label}
              </p>
            </div>
          ))}
        </section>

        {/* Filtros: tabs con subrayado, igual que la barra de categorías */}
        <div className="flex items-stretch justify-between border-b border-border">
          <div
            role="tablist"
            aria-label="Filtrar comentarios"
            className="flex gap-5"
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
                    "-mb-px flex h-11 items-center gap-1 border-b-2 text-[11px] uppercase tracking-wider transition-colors",
                    active
                      ? "border-primary font-bold text-foreground"
                      : "border-transparent text-muted-foreground hover:text-foreground",
                  )}
                >
                  {value === "positive" && (
                    <Star className="size-3 fill-amber-400 text-amber-400" />
                  )}
                  {label}
                </button>
              );
            })}
          </div>
          <span className="self-center text-[10px] text-muted-foreground">
            {totalCount} {totalCount === 1 ? "comentario" : "comentarios"}
          </span>
        </div>

        {/* Lista */}
        {reviews.length > 0 ? (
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
          !loading && (
            <div className="flex flex-col items-center justify-center px-4 py-16 text-center">
              <div className="mb-4 grid size-12 place-items-center rounded-full border border-border bg-secondary">
                <MessageCircle
                  className="size-5 text-muted-foreground"
                  strokeWidth={1.7}
                />
              </div>
              <h3 className="font-serif text-lg font-normal tracking-tight text-foreground">
                No hay comentarios
              </h3>
              <p className="mt-1 max-w-xs text-sm text-muted-foreground">
                No se encontraron comentarios con los filtros seleccionados
              </p>
            </div>
          )
        )}

        {/* Paginación */}
        {totalPages > 1 && (
          <nav
            aria-label="Paginación de comentarios"
            className="flex items-center justify-center gap-4 pt-2"
          >
            <button
              type="button"
              onClick={onPrev}
              disabled={page === 1 || loading}
              aria-label="Página anterior"
              className="grid size-9 place-items-center rounded-full border border-border bg-card text-foreground transition-colors hover:bg-secondary disabled:cursor-not-allowed disabled:opacity-30"
            >
              <ChevronLeft className="size-4" />
            </button>
            <span className="font-serif text-sm text-muted-foreground">
              {page} / {totalPages}
            </span>
            <button
              type="button"
              onClick={onNext}
              disabled={page === totalPages || loading}
              aria-label="Página siguiente"
              className="grid size-9 place-items-center rounded-full border border-border bg-card text-foreground transition-colors hover:bg-secondary disabled:cursor-not-allowed disabled:opacity-30"
            >
              <ChevronRight className="size-4" />
            </button>
          </nav>
        )}
      </div>
    </div>
  );
}
