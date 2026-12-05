"use client";

import { useEffect, useRef, useState } from "react";

/** Devuelve true cuando el usuario baja y false cuando sube (o está arriba del todo). */
export function useScrollHide(threshold = 5) {
  const [hidden, setHidden] = useState(false);
  const last = useRef(0);

  useEffect(() => {
    // Parte de la posición real: la página puede montar ya desplazada
    last.current = window.scrollY;

    const onScroll = () => {
      const cur = window.scrollY;

      // Arriba del todo siempre visible, aunque el movimiento sea mínimo
      if (cur <= 0) {
        setHidden(false);
        last.current = 0;
        return;
      }

      const delta = cur - last.current;

      // ignorar micro-movimientos (evita jitter)
      if (Math.abs(delta) < threshold) return;

      setHidden(delta > 0);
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
  const previousPath = useRef(pathname);

  useEffect(() => {
    // Compara la ruta: no se dispara en el primer montaje, tampoco en StrictMode
    if (previousPath.current === pathname) return;
    previousPath.current = pathname;

    const timers = [
      [15, 0],
      [120, 55],
      [320, 85],
      [550, 100],
      [800, 0],
    ].map(([delay, value]) => setTimeout(() => setProgress(value), delay));

    // Se cancelan todos: ninguno pisa la animación de la ruta siguiente
    return () => timers.forEach(clearTimeout);
  }, [pathname]);

  return progress;
}
