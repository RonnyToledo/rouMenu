"use client";

import React, { useEffect, useRef, useState } from "react";
import { Category } from "@/types/InitialStatus";
import { Button } from "@/components/ui/button";
import { MdNavigateNext, MdNavigateBefore } from "react-icons/md";
import { ScrollTo } from "@/lib/navigation/scroll";
import { cn } from "@/lib/utils";

const SCROLL_STEP_PX = 320;
const SECTION_GAP_PX = 8; // aire entre la barra y la sección al navegar

/** Alto real del header, publicado por useHeaderMetrics. Estable aunque se oculte. */
function getHeaderHeight() {
  const value = getComputedStyle(document.documentElement).getPropertyValue(
    "--header-h",
  );
  return Number.parseFloat(value) || 0;
}

export function CategoryStickyBar({
  categories,
  activeId,
  category_hidden,
}: {
  categories: Category[];
  activeId: string;
  category_hidden: boolean;
}) {
  const barRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const chipRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [isStuck, setIsStuck] = useState(false);

  // Se mide en ambos modos: solo una barra ya "pegada" debe seguir al header.
  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel) return;

    let ticking = false;

    const checkPosition = () => {
      ticking = false;
      const top = sentinel.getBoundingClientRect().top;
      setIsStuck(top <= getHeaderHeight());
    };

    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(checkPosition);
    };

    checkPosition(); // estado correcto si la página ya carga scrolleada
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const activeChip = chipRefs.current[activeId];
    const list = listRef.current;
    if (!activeChip || !list) return;

    const listRect = list.getBoundingClientRect();
    const chipRect = activeChip.getBoundingClientRect();
    const targetLeft =
      list.scrollLeft +
      chipRect.left -
      listRect.left -
      (list.clientWidth - chipRect.width) / 2;

    list.scrollTo({ left: targetLeft, behavior: "smooth" });
  }, [activeId]);

  const scroll = (dir: "left" | "right") => {
    listRef.current?.scrollBy({
      left: dir === "left" ? -SCROLL_STEP_PX : SCROLL_STEP_PX,
      behavior: "smooth",
    });
  };

  // Espacio que tapan header + barra: se mide al pulsar, sin valores fijos
  const goToCategory = (id: string) => {
    const barHeight = barRef.current?.offsetHeight ?? 0;
    ScrollTo(id, getHeaderHeight() + barHeight + SECTION_GAP_PX);
  };

  const visible = category_hidden ? isStuck : true;

  return (
    <>
      {/* Sentinela: marca el punto donde la barra llega al header */}
      <div
        ref={sentinelRef}
        className={cn("h-px w-full", !category_hidden && "-mb-px")}
        aria-hidden="true"
      />

      {/* Capa externa: posición. Sigue al header con la misma duración */}
      <div
        ref={barRef}
        // Oculta: fuera del orden de tabulación y de lectores de pantalla
        inert={!visible}
        // top fijo; el seguimiento al header se anima solo con transform
        style={{
          transform: isStuck
            ? "translateY(calc(max(var(--header-offset), env(safe-area-inset-top)) - max(var(--header-h), env(safe-area-inset-top))))"
            : "translateY(0)",
        }}
        className={cn(
          "nav-motion pointer-events-none z-30 mx-auto mb-8 w-full max-w-7xl px-2 pb-1 transition-[transform,translate,opacity] duration-300 ease-snap motion-reduce:transition-none",
          "top-[max(var(--header-h),env(safe-area-inset-top))]",
          category_hidden ? "fixed inset-x-0" : "sticky",
          visible ? "translate-y-0 opacity-100" : "-translate-y-2 opacity-0",
        )}
      >
        {/* Cápsula: mismo material que el header */}
        <div
          className={cn(
            "relative flex items-center overflow-hidden rounded-full border border-border/70 bg-card/85 shadow-[0_6px_24px_-12px_rgb(0_0_0/0.3)] backdrop-blur-xl backdrop-saturate-150",
            visible ? "pointer-events-auto" : "pointer-events-none",
          )}
        >
          <div className="pointer-events-none absolute left-0 top-0 z-10 hidden h-full w-14 bg-linear-to-r from-card to-transparent md:block" />

          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => scroll("left")}
            aria-label="Desplazar categorías a la izquierda"
            className={cn(
              "absolute left-1 z-20 hidden size-9 rounded-full md:inline-flex",
            )}
          >
            <MdNavigateBefore />
          </Button>

          <div
            ref={listRef}
            className="no-scrollbar flex h-11 flex-1 items-center gap-1 overflow-x-auto px-1.5 md:h-12 md:px-12"
          >
            {categories.map((cat) => {
              const active = cat.id === activeId;
              return (
                <Button
                  key={cat.id}
                  type="button"
                  ref={(el) => {
                    chipRefs.current[cat.id] = el;
                  }}
                  onClick={() => goToCategory(cat.id)}
                  aria-current={active ? "true" : undefined}
                  variant="ghost"
                  className={cn(
                    "min-h-11 shrink-0 rounded-full px-3 text-xs uppercase tracking-wide transition-[background-color,color,transform] active:scale-95 md:px-4 md:text-sm",
                    "max-w-[60vw] whitespace-nowrap font-serif leading-none",
                    active
                      ? "bg-primary font-bold text-primary-foreground hover:bg-primary hover:text-primary-foreground"
                      : "font-normal text-muted-foreground hover:bg-accent hover:text-foreground",
                  )}
                >
                  <span className="truncate">{cat.name}</span>
                </Button>
              );
            })}
          </div>

          <div className="pointer-events-none absolute right-0 top-0 z-10 h-full w-4 bg-linear-to-l from-card to-transparent md:w-14" />

          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => scroll("right")}
            aria-label="Desplazar categorías a la derecha"
            className={cn(
              "absolute right-1 z-20 hidden size-9 rounded-full md:inline-flex",
            )}
          >
            <MdNavigateNext />
          </Button>
        </div>
      </div>
    </>
  );
}
