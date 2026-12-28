"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

interface DeferredViewportProps {
  children: ReactNode;
  fallback?: ReactNode;
  rootMargin?: string;
}

/**
 * Monta contenido secundario cuando se aproxima al viewport.
 * El fallback se mantiene en SSR y durante la espera para evitar saltos bruscos.
 */
export default function DeferredViewport({
  children,
  fallback = null,
  rootMargin = "500px 0px",
}: DeferredViewportProps) {
  const targetRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const target = targetRef.current;
    if (!target || visible) return;

    if (typeof IntersectionObserver === "undefined") {
      const fallbackTimer = window.setTimeout(() => setVisible(true), 0);
      return () => window.clearTimeout(fallbackTimer);
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setVisible(true);
        observer.disconnect();
      },
      { rootMargin },
    );

    observer.observe(target);
    return () => observer.disconnect();
  }, [rootMargin, visible]);

  return <div ref={targetRef}>{visible ? children : fallback}</div>;
}
