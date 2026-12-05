"use client";

import { useEffect, useState } from "react";

const root = () => document.documentElement.style;

/** Publica --header-h y --header-offset. Devuelve el ref del <header>. */
export function useHeaderMetrics(hidden: boolean) {
  const [el, setEl] = useState<HTMLElement | null>(null);

  useEffect(() => {
    if (!el) return;
    const apply = () => {
      root().setProperty("--header-h", `${el.offsetHeight}px`);
      root().setProperty(
        "--header-offset",
        hidden ? "0px" : `${el.offsetHeight}px`,
      );
    };
    apply();
    const observer = new ResizeObserver(apply);
    observer.observe(el);
    return () => {
      observer.disconnect();
      root().removeProperty("--header-h");
      root().removeProperty("--header-offset");
    };
  }, [el, hidden]);

  return setEl;
}

/**
 * Publica --dock-h (alto real, estable aunque se oculte), --dock-offset (alto
 * VISIBLE: 0 cuando se oculta) y --kb-inset.
 */
export function useDockMetrics(hidden: boolean) {
  const [el, setEl] = useState<HTMLElement | null>(null);

  useEffect(() => {
    if (!el) return;
    const apply = () => {
      root().setProperty("--dock-h", `${el.offsetHeight}px`);
      root().setProperty(
        "--dock-offset",
        hidden ? "0px" : `${el.offsetHeight}px`,
      );
    };
    apply();
    const observer = new ResizeObserver(apply);
    observer.observe(el);
    return () => {
      observer.disconnect();
      root().removeProperty("--dock-h");
      root().removeProperty("--dock-offset");
    };
  }, [el, hidden]);

  // Teclado virtual: en iOS el layout viewport no se encoge, solo el visual.
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const apply = () => {
      const covered = window.innerHeight - vv.height - vv.offsetTop;
      // Ignora pinch-zoom y los cambios pequeños de la barra del navegador
      const open = Math.abs(vv.scale - 1) < 0.01 && covered > 80;
      root().setProperty("--kb-inset", open ? `${Math.round(covered)}px` : "0px");
    };
    apply();
    vv.addEventListener("resize", apply);
    vv.addEventListener("scroll", apply);
    return () => {
      vv.removeEventListener("resize", apply);
      vv.removeEventListener("scroll", apply);
      root().removeProperty("--kb-inset");
    };
  }, []);

  return setEl;
}
