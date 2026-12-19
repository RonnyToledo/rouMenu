"use client";

import React, { useEffect, useState } from "react";
import { useReducedMotion } from "framer-motion";

const AUTOPLAY_MS = 4000;

/**
 * Galería de imágenes de una variante (imagen principal + hasta 3
 * adicionales) que se muestra superpuesta sobre la imagen principal del
 * producto, sin scroll: solo crossfade entre imágenes.
 */
export default function VariantImageCarousel({
  images,
  alt,
  className = "",
}: {
  images: string[];
  alt: string;
  className?: string;
}) {
  const reducedMotion = useReducedMotion();
  const count = images.length;
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  // Si cambia la cantidad de imágenes, el índice guardado puede quedar fuera
  // de rango: se normaliza en render en vez de con un efecto.
  const activeIndex = count > 0 ? index % count : 0;

  // Autoplay: avanza cada AUTOPLAY_MS; se pausa al pasar el cursor.
  useEffect(() => {
    if (reducedMotion || paused || count <= 1) return undefined;
    const id = window.setInterval(
      () => setIndex((i) => (i + 1) % count),
      AUTOPLAY_MS,
    );
    return () => window.clearInterval(id);
  }, [count, reducedMotion, paused]);

  if (count <= 1) return null;

  return (
    <div
      className={`absolute inset-0 overflow-hidden ${className}`}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {images.map((src, i) => (
        <div
          key={`${src}-${i}`}
          className="absolute inset-0 transition-opacity duration-700"
          style={{ opacity: i === activeIndex ? 1 : 0 }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src} alt={alt} className="h-full w-full object-cover" />
        </div>
      ))}
    </div>
  );
}
