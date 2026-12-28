import React from "react";

/**
 * Boundary de carga del segmento público de tienda.
 *
 * El layout conserva identidad, cabecera y navegación. Este fallback ocupa
 * únicamente el contenido de la ruta mientras se resuelve su primera página.
 */
export default function Loading() {
  return (
    <main
      aria-busy="true"
      aria-label="Cargando contenido de la tienda"
      className="mx-auto w-full space-y-6 px-4 py-5 sm:px-6"
    >
      <span className="sr-only" role="status" aria-live="polite">
        Cargando contenido de la tienda…
      </span>

      <div className="space-y-3">
        <div className="h-7 w-2/5 max-w-64 animate-pulse rounded-lg bg-muted" />
        <div className="h-4 w-3/4 max-w-md animate-pulse rounded bg-muted" />
      </div>

      <div className="flex gap-3 overflow-hidden pb-1" aria-hidden="true">
        {Array.from({ length: 5 }, (_, index) => (
          <div
            key={index}
            className="h-9 w-24 shrink-0 animate-pulse rounded-full bg-muted"
          />
        ))}
      </div>

      <section
        aria-hidden="true"
        className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4"
      >
        {Array.from({ length: 8 }, (_, index) => (
          <article
            key={index}
            className="min-w-0 overflow-hidden rounded-xl border border-border bg-card"
          >
            <div className="aspect-square w-full animate-pulse bg-muted" />
            <div className="space-y-3 p-3">
              <div className="h-4 w-4/5 animate-pulse rounded bg-muted" />
              <div className="h-3 w-2/3 animate-pulse rounded bg-muted" />
              <div className="flex items-center justify-between gap-3 pt-1">
                <div className="h-5 w-1/3 animate-pulse rounded bg-muted" />
                <div className="size-8 animate-pulse rounded-full bg-muted" />
              </div>
            </div>
          </article>
        ))}
      </section>
    </main>
  );
}
