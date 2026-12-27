import React from "react";
import { smartRound } from "@/lib/pricing/rounding";
import { cn } from "@/lib/utils";

type ProductPriceProps = {
  price: number;
  old_price?: number | null;
  currency: string;
  size?: "sm" | "lg";
  /** Para el hero destacado, sobre fondo oscuro */
  onDark?: boolean;
  /** true cuando la variante no está disponible en la moneda actual (force_price: disabled) */
  unavailable?: boolean;
};

export function ProductPrice({
  price,
  old_price,
  currency,
  size = "sm",
  onDark = false,
  unavailable = false,
}: ProductPriceProps) {
  const hasDiscount = !unavailable && !!old_price && old_price > price;

  if (unavailable) {
    return (
      <span
        className={cn(
          "font-medium",
          size === "lg" ? "text-sm" : "text-[11px]",
          onDark ? "text-white/55" : "text-muted-foreground",
        )}
      >
        No disponible en {currency}
      </span>
    );
  }
  return (
    <div
      className={cn("flex items-baseline", size === "lg" ? "gap-2" : "gap-1.5")}
    >
      <span
        className={cn(
          "font-serif font-bold",
          size === "lg" ? "text-2xl" : "text-base",
          onDark ? "text-white" : "text-foreground",
        )}
      >
        ${smartRound(price)}
        {size === "lg" && (
          <span
            className={cn(
              "text-sm font-normal",
              onDark ? "text-white/60" : "text-muted-foreground",
            )}
          >
            {" "}
            {currency}
          </span>
        )}
      </span>
      {size !== "lg" && (
        <span className="text-[10px] text-muted-foreground font-medium">
          {currency}
        </span>
      )}
      {hasDiscount && (
        <span
          className={cn(
            "line-through",
            size === "lg" ? "text-sm" : "text-[10px]",
            onDark ? "text-rose-400" : "text-rose-500",
          )}
        >
          ${smartRound(old_price!)}
        </span>
      )}
    </div>
  );
}
