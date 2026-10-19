import React from "react";

export default function StockPill({ inStock }: { inStock: boolean }) {
  return (
    <div
      className={[
        "flex items-center gap-1.5 px-3 py-1 rounded-full backdrop-blur-lg text-[11px] font-medium border border-slate-100",
        inStock
          ? "bg-product/30 text-slate-100"
          : "bg-neutral-900/70 text-neutral-400",
      ].join(" ")}
    >
      <div
        className={[
          "w-1.5 h-1.5 rounded-full animate-pulse",
          inStock ? "bg-product-400" : "bg-neutral-500",
        ].join(" ")}
      />
      {inStock ? "En stock" : "Agotado"}
    </div>
  );
}
