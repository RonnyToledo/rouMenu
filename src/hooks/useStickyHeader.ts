"use client";

import { useEffect, useState } from "react";

/**
 * isStuck = el sentinel ya pasó por ARRIBA de la línea del header.
 * Un sentinel que todavía está debajo de la pantalla no cuenta.
 *
 * Sin argumento usa el alto real del header (--header-h).
 * `sentinelRef` es un callback ref: sirve en <div ref={sentinelRef} /> y el
 * efecto se reactiva si el sentinel se monta más tarde.
 */
export function useStickyHeader(offsetPx?: number) {
  const [sentinel, sentinelRef] = useState<HTMLDivElement | null>(null);
  const [isStuck, setIsStuck] = useState(false);

  useEffect(() => {
    if (!sentinel) return;

    let frame = 0;
    const check = () => {
      frame = 0;
      const offset =
        offsetPx ??
        (Number.parseFloat(
          getComputedStyle(document.documentElement).getPropertyValue(
            "--header-h",
          ),
        ) ||
          0);
      setIsStuck(sentinel.getBoundingClientRect().top <= offset);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(check);
    };

    schedule(); // correcto aunque la página cargue ya desplazada
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [sentinel, offsetPx]);

  // Sin sentinel montado no hay nada pegado
  return { sentinelRef, isStuck: sentinel !== null && isStuck };
}
