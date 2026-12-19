"use client";

import React, {
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { MyContext } from "@/context/MyContext";
import { StoreEvent } from "@/types/InitialStatus";

const AUTOPLAY_MS = 4500;
const DAY_MS = 24 * 60 * 60 * 1000;
const SLIDE_MS = 500;
const SWIPE_PX = 40; // arrastre mínimo para cambiar de diapositiva

/** Vigente: no ha terminado. Sin `ends_at` se muestra hasta 24 h después de empezar. */
function isCurrent(event: StoreEvent, now: number) {
  const end = event.ends_at
    ? Date.parse(event.ends_at)
    : Date.parse(event.starts_at) + DAY_MS;
  return end >= now;
}

// Zona fija para que servidor y cliente pinten la misma fecha (evita errores de hidratación).
const dateFormat = new Intl.DateTimeFormat("es-CU", {
  day: "numeric",
  month: "short",
  hour: "numeric",
  minute: "2-digit",
  timeZone: "America/Havana",
});

export const formatEventDate = (iso: string) =>
  dateFormat.format(new Date(iso));

export interface CarouselControls {
  index: number;
  count: number;
  goTo: (i: number) => void;
}

interface HeroCarouselProps {
  /** Vista de la tienda: primera diapositiva. */
  children: React.ReactNode;
  /** Cómo se ve un evento en este Hero. */
  renderEvent: (event: StoreEvent) => React.ReactNode;
  /** Flechas e indicadores con el estilo de este Hero. */
  renderControls: (controls: CarouselControls) => React.ReactNode;
  /** Forma del contenedor (bordes, fondo, sombra). */
  className?: string;
}

const prefersReducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Posición a `side` anchos del centro (-1, 0, 1) más un desplazamiento en px.
const at = (side: number, px = 0) =>
  `translateX(calc(${side * 100}% + ${px}px))`;

export default function HeroCarousel({
  children,
  renderEvent,
  renderControls,
  className = "",
}: HeroCarouselProps) {
  const { store } = useContext(MyContext);
  const [slide, setSlide] = useState({ index: 0, from: 0, dir: 1, px: 0 });
  const [paused, setPaused] = useState(false);
  const [now] = useState(() => Date.now());

  const slideRefs = useRef<(HTMLDivElement | null)[]>([]);
  const animations = useRef<Animation[]>([]);
  const drag = useRef({ x: 0, y: 0, dx: 0, active: false, locked: false });
  const index = slide.index;
  const events = (store.events ?? []).filter((e) => isCurrent(e, now));
  const count = events.length + 1;
  const wrap = useCallback(
    (i: number) => ((i % count) + count) % count,
    [count],
  );

  const clearStyles = () => {
    animations.current.forEach((a) => a.cancel());
    animations.current = [];
    slideRefs.current.forEach((el) => {
      if (!el) return;
      el.style.transform = "";
      el.style.visibility = "";
    });
  };

  const animate = (i: number, from: string, to: string) => {
    const el = slideRefs.current[i];
    if (!el || prefersReducedMotion()) return;
    animations.current.push(
      el.animate(
        [
          { transform: from, visibility: "visible" },
          { transform: to, visibility: "visible" },
        ],
        { duration: SLIDE_MS, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
      ),
    );
  };

  // `i` puede salirse del rango: -1 es la última y `count` la primera.
  // El signo respecto a la actual decide hacia qué lado se mueve.
  const goTo = useCallback(
    (i: number, px = 0) => {
      const target = wrap(i);
      if (target === index) return;
      setSlide({ index: target, from: index, dir: i < index ? -1 : 1, px });
    },
    [index, wrap],
  );

  useLayoutEffect(() => {
    const { from, dir, px } = slide;
    if (from === slide.index) return; // estado inicial, sin animación
    clearStyles();
    animate(from, at(0, px), at(-dir));
    animate(slide.index, at(dir, px), at(0));
  }, [slide]);

  // El temporizador se reinicia cada vez que cambia la diapositiva.
  useEffect(() => {
    if (paused || count <= 1 || prefersReducedMotion()) return;
    const id = setInterval(() => {
      if (!document.hidden) goTo(index + 1);
    }, AUTOPLAY_MS);
    return () => clearInterval(id);
  }, [index, paused, count, goTo]);

  /* ── Gesto táctil ── */

  const onPointerDown = (e: React.PointerEvent) => {
    drag.current = {
      x: e.clientX,
      y: e.clientY,
      dx: 0,
      active: e.pointerType !== "mouse" && e.isPrimary,
      locked: false,
    };
    if (drag.current.active) setPaused(true);
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d.active) return;
    const dx = e.clientX - d.x;

    if (!d.locked) {
      // Solo se toma el gesto si es claramente horizontal.
      if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(e.clientY - d.y)) return;
      d.locked = true;
      e.currentTarget.setPointerCapture(e.pointerId);
    }

    d.dx = dx;
    clearStyles();
    const side = dx < 0 ? 1 : -1;
    const current = slideRefs.current[index];
    const neighbor = slideRefs.current[wrap(index + side)];
    if (current) current.style.transform = at(0, dx);
    if (neighbor) {
      neighbor.style.transform = at(side, dx);
      neighbor.style.visibility = "visible";
    }
  };

  const onPointerEnd = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d.active) return;
    d.active = false;
    setPaused(false);
    if (!d.locked) return;

    const side = d.dx < 0 ? 1 : -1;
    if (e.type === "pointerup" && Math.abs(d.dx) > SWIPE_PX) {
      goTo(index + side, d.dx);
      return;
    }
    // Arrastre corto o cancelado: vuelve a su sitio.
    clearStyles();
    animate(index, at(0, d.dx), at(0));
    animate(wrap(index + side), at(side, d.dx), at(side));
  };

  // Sin eventos no hay carrusel: solo la vista de la tienda.
  if (events.length === 0) {
    return <div className={`overflow-hidden ${className}`}>{children}</div>;
  }

  // Todas ocupan la misma celda: la altura es la de la más alta.
  const slideProps = (i: number) => ({
    ref: (el: HTMLDivElement | null) => {
      slideRefs.current[i] = el;
    },
    className: `col-start-1 row-start-1 min-w-0 ${i === index ? "" : "invisible"}`,
    inert: i !== index,
  });

  return (
    <div
      role="group"
      aria-roledescription="carrusel"
      aria-label="Tienda y eventos"
      className={`relative grid touch-pan-y overflow-hidden ${className}`}
      onPointerEnter={(e) => e.pointerType === "mouse" && setPaused(true)}
      onPointerLeave={(e) => e.pointerType === "mouse" && setPaused(false)}
      onFocus={(e) => e.target.matches(":focus-visible") && setPaused(true)}
      onBlur={() => setPaused(false)}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerEnd}
      onPointerCancel={onPointerEnd}
      onClickCapture={(e) => {
        // Un deslizamiento no debe abrir el enlace que quedó bajo el dedo.
        if (drag.current.locked) {
          e.preventDefault();
          e.stopPropagation();
          drag.current.locked = false;
        }
      }}
    >
      <div {...slideProps(0)}>{children}</div>

      {events.map((event, i) => (
        <div
          key={event.id}
          role="group"
          aria-roledescription="diapositiva"
          aria-label={`${i + 2} de ${count}: ${event.title}`}
          {...slideProps(i + 1)}
        >
          {renderEvent(event)}
        </div>
      ))}

      {renderControls({ index, count, goTo })}
    </div>
  );
}
