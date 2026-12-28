"use client";

import React, { useMemo } from "react";
import dynamic from "next/dynamic";
import { Plus, X } from "lucide-react";
import AppImage from "@/components/ui/AppImage";
import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerTitle,
} from "@/components/ui/drawer";
import { useCompare } from "@/hooks/useCompare";
import { logoApp } from "@/lib/core/image";
import { cn } from "@/lib/utils";
import { uniqueProducts } from "./compareUtils";

const CompareView = dynamic(() => import("./CompareView"), {
  ssr: false,
  loading: () => (
    <div role="status" aria-live="polite" className="px-6 py-10 text-center text-sm text-muted-foreground">
      Preparando comparación…
    </div>
  ),
});

/** Productos elegidos, pegados encima de la píldora del dock */
export function CompareStrip({
  onOpen,
  className,
}: {
  onOpen: () => void;
  /** superficie del dock, para que ambos se vean iguales */
  className?: string;
}) {
  const { ids, toggle, clear, products } = useCompare();
  const catalog = useMemo(
    () => uniqueProducts(products),
    [products],
  );

  if (ids.length === 0) return null;

  return (
    <div
      className={cn(
        "flex items-center gap-2 rounded-full border p-1.5",
        className,
      )}
    >
      {[0, 1].map((i) => {
        const p = catalog.find((x) => x.product_id === ids[i]);
        return p ? (
          <button
            key={p.product_id}
            type="button"
            onClick={() => toggle(p.product_id)}
            aria-label={`Quitar ${p.title} de la comparación`}
            className="relative size-9 shrink-0 rounded-full"
          >
            <AppImage
              src={[p.selected_variant?.image || "", logoApp]}
              alt={p.title || ""}
              width={36}
              height={36}
              className="size-9 rounded-full object-cover"
            />
            <X className="absolute -right-0.5 -top-0.5 size-4 rounded-full bg-foreground p-0.5 text-background" />
          </button>
        ) : (
          <button
            key={`empty-${i}`}
            type="button"
            onClick={onOpen}
            aria-label="Elegir otro producto"
            className="flex size-9 shrink-0 items-center justify-center rounded-full border border-dashed border-border text-muted-foreground"
          >
            <Plus className="size-4" />
          </button>
        );
      })}
      <Button size="sm" className="rounded-full" onClick={onOpen}>
        {ids.length === 2 ? "Comparar" : "Elegir otro"}
      </Button>
      <Button
        size="icon"
        variant="ghost"
        className="size-8 rounded-full text-foreground"
        aria-label="Vaciar comparación"
        onClick={clear}
      >
        <X className="size-4" />
      </Button>
    </div>
  );
}

export function CompareDrawer({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent className="max-h-[92dvh]">
        <DrawerTitle className="py-2 text-center text-sm font-semibold">
          Comparar productos
        </DrawerTitle>
        <DrawerDescription className="sr-only">
          Comparación lado a lado de dos productos
        </DrawerDescription>
        <div className="min-h-0 flex-1 overflow-y-auto">
          <CompareView onNavigate={() => onOpenChange(false)} />
        </div>
      </DrawerContent>
    </Drawer>
  );
}
