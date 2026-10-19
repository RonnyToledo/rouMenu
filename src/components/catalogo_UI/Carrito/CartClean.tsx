"use client";

import { LoaderCircle, ShoppingBag } from "lucide-react";

export function CartAddLoading({
  label = "Agregando al carrito",
  description = "Estamos preparando tu producto.",
}: {
  label?: string;
  description?: string;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex w-full items-center gap-4 rounded-2xl border border-slate-200 bg-white/95 p-4 text-slate-900 shadow-xl shadow-slate-950/10 backdrop-blur-sm"
    >
      <div className="relative grid size-11 shrink-0 place-items-center rounded-xl bg-slate-950 text-white">
        <ShoppingBag className="size-5" aria-hidden="true" />
        <span className="absolute -right-1 -top-1 grid size-4 place-items-center rounded-full bg-slate-500 text-white">
          <LoaderCircle className="size-3 animate-spin" aria-hidden="true" />
        </span>
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-slate-900">{label}</p>
        <p className="mt-0.5 text-xs text-slate-500">{description}</p>
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-100">
          <div className="h-full w-2/5 animate-pulse rounded-full bg-slate-700" />
        </div>
      </div>
      <span className="sr-only">Cargando</span>
    </div>
  );
}

export function CartAddLoadingOverlay() {
  return (
    <div className="fixed inset-x-4 bottom-1/2 right-1/2  sm:bottom-4 z-50 mx-auto w-full sm:inset-x-auto sm:right-6 sm:w-96">
      <CartAddLoading />
    </div>
  );
}
