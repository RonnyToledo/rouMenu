import React from "react";

export default function EclipseTag({ children }: { children: string }) {
  const colorMap: Record<string, string> = {
    Agotado: "bg-neutral-200 text-neutral-500",
    Top: "bg-amber-100 text-amber-700",
    Nuevo: "bg-rose-100 text-rose-600",
  };
  const cls = colorMap[children] ?? "bg-product/20";
  return (
    <span className={`text-[10px] font-medium px-3 py-0.5 rounded-full ${cls}`}>
      {children}
    </span>
  );
}
