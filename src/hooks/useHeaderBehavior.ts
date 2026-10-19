"use client";

import { useEffect, useRef, useState } from "react";

/** Devuelve true cuando el usuario baja y false cuando sube (o está arriba del todo). */
export function useScrollHide(threshold = 5) {
  const [hidden, setHidden] = useState(false);
  const last = useRef(0);

  useEffect(() => {
    const onScroll = () => {
      const cur = window.pageYOffset;
      const delta = cur - last.current;

      // ignorar micro-movimientos (evita jitter)
      if (Math.abs(delta) < threshold) return;

      setHidden(cur > 0 && delta > 0);
      last.current = cur;
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [threshold]);

  return hidden;
}

// Simula la barra de carga del navegador, pero rellenando la burbuja del
// header. No mide la carga real: al cambiar de ruta anima hasta 100% y se
// desvanece.
export function useRouteLoadingProgress(pathname: string) {
  const [progress, setProgress] = useState(0);
  const isFirstRender = useRef(true);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    const t0 = setTimeout(() => setProgress(0), 15);
    const t1 = setTimeout(() => setProgress(55), 120);
    const t2 = setTimeout(() => setProgress(85), 320);
    const t3 = setTimeout(() => {
      setProgress(100);
      setTimeout(() => setProgress(0), 250);
    }, 550);
    return () => {
      clearTimeout(t0);
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [pathname]);

  return progress;
}
