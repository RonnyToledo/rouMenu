"use client";

import React from "react";
import { Check, Scale } from "lucide-react";
import { cn } from "@/lib/utils";
import { useCompare } from "@/hooks/useCompare";

export default function CompareToggle({
  productId,
  title,
  variant = "overlay",
  className,
}: {
  productId: string;
  title?: string;
  /** overlay: sobre la imagen de la card · button: en la ficha del producto */
  variant?: "overlay" | "button";
  className?: string;
}) {
  const { ids, toggle } = useCompare();
  const active = ids.includes(productId);
  const Icon = active ? Check : Scale;

  return (
    <button
      type="button"
      aria-pressed={active}
      aria-label={`${active ? "Quitar de" : "Agregar a"} la comparación${title ? `: ${title}` : ""}`}
      title={active ? "Quitar de comparar" : "Comparar"}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        toggle(productId);
      }}
      className={cn(
        "flex size-9 shrink-0 items-center justify-center rounded-full transition active:scale-90",
        variant === "overlay"
          ? "bg-black/55 text-white backdrop-blur-lg"
          : "border border-border bg-secondary text-foreground",
        active && "bg-primary text-primary-foreground",
        className,
      )}
    >
      <Icon className="size-4" />
    </button>
  );
}
