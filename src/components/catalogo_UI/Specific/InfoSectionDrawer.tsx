"use client";

import React, { useRef, useState } from "react";
import { ChevronRight, Info } from "lucide-react";
import { InfoSections } from "@/types/InitialStatus";
import { DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import {
  ResponsiveDrawer,
  ResponsiveDrawerContent,
} from "@/components/ui/responsive-drawer";
import SectionIcon from "./SectionIcon";
import SectionCopyButton from "./SectionCopyButton";
import { cn } from "@/lib/utils";

export default function InfoSectionsDrawer({
  sections,
}: {
  sections: InfoSections[];
}) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const scrollRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<(HTMLElement | null)[]>([]);

  if (!sections?.length) return null;

  // Resalta el chip de la sección que va quedando arriba al hacer scroll.
  const handleScroll = () => {
    const box = scrollRef.current;
    if (!box) return;
    let idx = 0;
    itemRefs.current.forEach((el, i) => {
      if (el && el.offsetTop - 24 <= box.scrollTop) idx = i;
    });
    if (box.scrollTop + box.clientHeight >= box.scrollHeight - 2) {
      idx = sections.length - 1;
    }
    setActive(idx);
  };

  const goTo = (i: number) => {
    setActive(i);
    const el = itemRefs.current[i];
    scrollRef.current?.scrollTo({
      top: el ? el.offsetTop - 8 : 0,
      behavior: "smooth",
    });
  };

  if (!sections?.length) return null;
  const current = sections[active] ?? sections[0];

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setActive(0);
          setOpen(true);
        }}
        className="group flex w-full items-center justify-between rounded-2xl border border-border px-4 py-3 text-left transition-colors hover:bg-secondary/40 active:bg-secondary/70"
      >
        <span className="flex items-center gap-2.5 text-[14px] font-medium text-foreground">
          <Info className="size-4 text-muted-foreground" />
          Más información
        </span>
        <span className="flex items-center gap-1 text-xs text-muted-foreground">
          <ChevronRight className="size-4 transition-transform group-hover:translate-x-0.5" />
        </span>
      </button>

      <ResponsiveDrawer open={open} onOpenChange={setOpen}>
        <ResponsiveDrawerContent
          desktopHeight="content"
          className="border-border bg-background p-0"
        >
          <div className="mx-auto flex h-[60dvh] w-full max-w-lg flex-col pb-[env(safe-area-inset-bottom)]">
            <DrawerHeader className="flex flex-row! justify-between items-center px-5 pb-2 pt-4">
              <DrawerTitle className="text-lg font-semibold text-foreground">
                Información
              </DrawerTitle>
              <SectionCopyButton
                title={current.label ?? ""}
                content={current.content ?? ""}
              />
            </DrawerHeader>

            {/* Chips: atajos para saltar a cada sección */}
            {sections.length > 1 && (
              <div className="flex shrink-0 gap-2 overflow-x-auto px-5 pb-3 scrollbar-none">
                {sections.map((s, i) => (
                  <button
                    key={s.id ?? i}
                    type="button"
                    onClick={() => goTo(i)}
                    aria-current={i === active}
                    className={cn(
                      "flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[13px] font-medium transition-colors",
                      i === active
                        ? "border-foreground bg-foreground text-background"
                        : "border-border text-foreground/70 hover:bg-secondary/60",
                    )}
                  >
                    {s.icon && <SectionIcon name={s.icon} size={13} />}
                    {s.label}
                  </button>
                ))}
              </div>
            )}

            {/* Todas las secciones, una debajo de otra */}
            <div
              ref={scrollRef}
              onScroll={handleScroll}
              className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain  px-5"
            >
              {sections.map((s, i) => (
                <section
                  key={s.id ?? i}
                  ref={(el) => {
                    itemRefs.current[i] = el;
                  }}
                  className={cn("py-4", i > 0 && "")}
                >
                  <div className="flex items-center gap-2.5">
                    {s.icon && (
                      <div className="flex size-7 shrink-0 items-center justify-center rounded-full bg-secondary text-foreground">
                        <SectionIcon name={s.icon} size={14} />
                      </div>
                    )}
                    <h3 className="flex-1 text-[15px] font-semibold text-foreground">
                      {s.label}
                    </h3>
                  </div>
                  <p className="mt-2.5 whitespace-pre-line text-[14px] leading-relaxed text-foreground/80">
                    {s.content || (
                      <span className="italic text-muted-foreground">
                        Sin contenido disponible.
                      </span>
                    )}
                  </p>
                </section>
              ))}
            </div>
          </div>
        </ResponsiveDrawerContent>
      </ResponsiveDrawer>
    </>
  );
}
