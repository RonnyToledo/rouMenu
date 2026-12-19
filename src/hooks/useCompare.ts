"use client";

import { useCallback, useContext, useSyncExternalStore } from "react";
import { toast } from "sonner";
import { MyContext } from "@/context/MyContext";

/**
 * Selección de comparación (máx. 2), guardada por tienda.
 * Vive fuera del reducer a propósito: no toca las líneas del carrito y no se
 * pierde cuando "Add" reemplaza store.products (realtime / SSR).
 */
const EMPTY: string[] = [];
const cache = new Map<string, string[]>();
const listeners = new Set<() => void>();
const storageKey = (slug: string) => `compare_${slug}`;

function read(slug: string): string[] {
  if (!slug || typeof window === "undefined") return EMPTY;
  const cached = cache.get(slug);
  if (cached) return cached;

  let ids = EMPTY;
  try {
    const raw: unknown = JSON.parse(
      window.localStorage.getItem(storageKey(slug)) ?? "[]",
    );
    if (Array.isArray(raw)) {
      ids = raw.filter((x): x is string => typeof x === "string").slice(0, 2);
    }
  } catch {
    // storage bloqueado o corrupto: se empieza vacío
  }
  cache.set(slug, ids);
  return ids;
}

function write(slug: string, ids: string[]) {
  if (!slug) return;
  cache.set(slug, ids);
  try {
    window.localStorage.setItem(storageKey(slug), JSON.stringify(ids));
  } catch {
    // sin persistencia, sigue funcionando en memoria
  }
  listeners.forEach((notify) => notify());
}

function subscribe(notify: () => void) {
  listeners.add(notify);
  return () => {
    listeners.delete(notify);
  };
}

export function useCompare() {
  const { store } = useContext(MyContext);
  const slug = store.slug || "";

  const stored = useSyncExternalStore(
    subscribe,
    () => read(slug),
    () => EMPTY,
  );

  // Ignora productos que ya no existen en el catálogo
  const ids = stored.filter((id) =>
    store.products.some((p) => p.product_id === id),
  );

  const toggle = useCallback(
    (id: string) => {
      const current = read(slug).filter((x) =>
        store.products.some((p) => p.product_id === x),
      );
      if (current.includes(id)) {
        write(slug, current.filter((x) => x !== id));
        return;
      }
      if (current.length < 2) {
        write(slug, [...current, id]);
        return;
      }
      // Ya hay 2: se reemplaza el segundo en vez de mostrar un error
      write(slug, [current[0], id]);
      toast.success("Comparación actualizada");
    },
    [slug, store.products],
  );

  /** Coloca (o quita, con null) un producto en una posición concreta */
  const setSlot = useCallback(
    (index: 0 | 1, id: string | null) => {
      const next: (string | undefined)[] = [ids[0], ids[1]];
      next[index] = id ?? undefined;
      write(slug, next.filter((x): x is string => !!x));
    },
    [slug, ids],
  );

  const swap = useCallback(() => {
    if (ids.length === 2) write(slug, [ids[1], ids[0]]);
  }, [slug, ids]);

  const clear = useCallback(() => write(slug, []), [slug]);

  return { ids, toggle, setSlot, swap, clear };
}
