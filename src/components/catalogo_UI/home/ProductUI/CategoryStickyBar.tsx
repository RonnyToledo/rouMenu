"use client";

import React, { useEffect, useRef, useState } from "react";
import { Categoria } from "@/types/InitialStatus";
import { Button } from "@/components/ui/button";
import { MdNavigateNext, MdNavigateBefore } from "react-icons/md";
import { ScrollTo } from "@/functions/ScrollTo";
import { cn } from "@/lib/utils";

const SCROLL_STEP_PX = 260;
const HEADER_HEIGHT_PX = 56; // altura real del header (h-12 + py-1)

export function CategoryStickyBar({
  categories,
  activeId,
  category_hidden,
}: {
  categories: Categoria[];
  activeId: string;
  category_hidden: boolean;
}) {
  const listRef = useRef<HTMLDivElement>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const chipRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [isStuck, setIsStuck] = useState(false);

  // Solo medimos scroll en el modo "aparece al llegar arriba" (category_hidden=true).
  // En modo sticky simple no hace falta: el navegador ya lo resuelve.
  useEffect(() => {
    if (!category_hidden) return;

    const sentinel = sentinelRef.current;
    if (!sentinel) return;

    let ticking = false;

    const checkPosition = () => {
      ticking = false;
      const top = sentinel.getBoundingClientRect().top;
      setIsStuck(top <= HEADER_HEIGHT_PX);
    };

    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(checkPosition);
    };

    checkPosition(); // estado correcto si la página ya carga scrolleada
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [category_hidden]);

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

  const visible = category_hidden ? isStuck : true;
  const translateY = visible ? 0 : -8;

  return (
    <>
      {/* Sentinela: solo existe (y cumple función) en modo category_hidden.
          Es lo único que "ocupa" flujo mientras el bar está fixed y oculto. */}
      {category_hidden && (
        <div ref={sentinelRef} className="h-px w-full" aria-hidden="true" />
      )}

      <div
        className={cn(
          "z-10 w-full  mb-8  max-w-md bg-background/80 backdrop-blur-md border-b border-border transition-all duration-300",
          category_hidden
            ? cn(
                "fixed inset-x-0 mx-auto top-(--header-offset,3.5rem)",
                visible ? "opacity-100" : "opacity-0 pointer-events-none",
              )
            : "sticky top-(--header-offset,3.5rem)",
        )}
        style={
          category_hidden
            ? { transform: `translateY(${translateY}px)` }
            : undefined
        }
      >
        <div className="relative flex items-center gap-2 px-1">
          <div
            className={cn(
              "pointer-events-none absolute left-0 top-0 h-full w-12 z-10 bg-linear-to-r from-background to-transparent transition-opacity duration-300",
              visible ? "opacity-100 " : "opacity-0",
            )}
          />

          <Button
            variant="ghost"
            size="icon"
            onClick={() => scroll("left")}
            className={cn(
              "absolute left-0 z-20 rounded-full h-7 md:h-9 transition-opacity duration-300",
              visible ? "opacity-100" : "opacity-0 pointer-events-none",
            )}
          >
            <MdNavigateBefore />
          </Button>

          <div
            ref={listRef}
            className={cn(
              "flex gap-5 overflow-x-auto no-scrollbar flex-1 h-12 transition-[padding] duration-300",
              visible ? "px-12 " : "px-2",
            )}
          >
            {categories.map((cat) => {
              const active = cat.id === activeId;
              return (
                <Button
                  key={cat.id}
                  ref={(el) => {
                    chipRefs.current[cat.id] = el;
                  }}
                  onClick={() => ScrollTo(cat.id, 90)}
                  variant="ghost"
                  className={cn(
                    "px-1 rounded-none border-0 border-b-2 bg-transparent text-[11px] uppercase tracking-wider transition-colors hover:bg-transparent",
                    "shrink-0 whitespace-nowrap h-full",
                    "max-w-[60vw] md:max-w-55  font-normal font-serif leading-none tracking-tighter",
                    active
                      ? "border-primary text-foreground font-bold"
                      : "border-transparent text-muted-foreground hover:text-foreground",
                  )}
                >
                  {cat.name}
                </Button>
              );
            })}
          </div>

          <div
            className={cn(
              "pointer-events-none absolute right-0 top-0 h-full w-12 z-10 bg-linear-to-l from-background to-transparent transition-opacity duration-300",
              visible ? "opacity-100" : "opacity-0",
            )}
          />

          <Button
            variant="ghost"
            size="icon"
            onClick={() => scroll("right")}
            className={cn(
              "absolute right-0 z-20 rounded-full h-7 md:h-9 transition-opacity duration-300",
              visible ? "opacity-100" : "opacity-0 pointer-events-none",
            )}
          >
            <MdNavigateNext />
          </Button>
        </div>
      </div>
    </>
  );
}
