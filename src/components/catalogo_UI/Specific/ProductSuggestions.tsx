"use client";
import React, { useContext } from "react";
import AppImage from "@/components/ui/AppImage";
import Link from "next/link";
import { Current, Product } from "@/types/InitialStatus";
import { getVariantBasePrice } from "@/lib/cart/discountUtils";

import { smartRound } from "@/lib/pricing/rounding";
import { BannerApp, logoApp } from "@/lib/core/image";

import { MyContext } from "@/context/MyContext";

interface Props {
  products: Product[];
  sitioweb: string;
  currentCurrency: Current[];
  title?: string;
}
export default function ProductSuggestions({
  products,
  sitioweb,
  currentCurrency,
  title = "Queda bien con...",
}: Props) {
  if (!products.length) return null;

  return (
    <section className="pt-5 border-t border-border">
      <h3 className="text-[11px] font-semibold text-foreground/60 uppercase tracking-widest mb-3 px-0">
        {title}
      </h3>

      {/* Scroll horizontal — sin padding-right para q las cartas "sangran" */}
      <div className="flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto pb-3 -mx-4 px-4 scrollbar-none">
        {products.map((p) => (
          <SuggestionCard
            key={p.product_id}
            product={p}
            sitioweb={sitioweb}
            currentCurrency={
              currentCurrency.find((c) => c.id == p.default_currency_id)
                ?.nombre || ""
            }
          />
        ))}
      </div>
    </section>
  );
}

function SuggestionCard({
  product,
  sitioweb,
  currentCurrency,
}: {
  product: Product;
  sitioweb: string;
  currentCurrency: string;
}) {
  const { store } = useContext(MyContext);

  const variant = product.selected_variant;
  const price = getVariantBasePrice(variant);
  const old_price = variant?.old_price ?? 0;
  const inStock = (variant?.stock ?? 0) > 0;
  const image = variant?.image || "";
  const pct =
    old_price > price
      ? Math.round(((old_price - price) / old_price) * 100)
      : null;

  return (
    <Link
      href={`/t/${sitioweb}/producto/${product.product_id}`}
      prefetch={false}
      className="relative block w-36 flex-none snap-start overflow-hidden rounded-2xl sm:w-40"
      style={{ aspectRatio: "3/4" }}
    >
      {/* Imagen de fondo */}
      <AppImage
        src={[image, store.poster_url || "", BannerApp, logoApp]}
        alt={product.title || ""}
        fill
        sizes="140px"
        className={[
          "object-cover transition-transform duration-300",
          !inStock ? "grayscale opacity-70" : "",
        ].join(" ")}
      />

      {/* Gradiente oscuro bottom-up */}
      <div className="absolute inset-0 bg-linear-to-t from-black/75 via-black/20 to-transparent" />

      {/* Badge descuento */}
      {pct && (
        <span className="absolute top-2 left-2 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-rose-500/85 text-white backdrop-blur-lg">
          -{pct}%
        </span>
      )}

      {/* Badge agotado */}
      {!inStock && (
        <span className="absolute top-2 right-2 text-[11px] font-medium px-2 py-0.5 rounded-full bg-black/55 text-white/80 backdrop-blur-lg">
          Agotado
        </span>
      )}

      {/* Título + precio sobre la sombra */}
      <div className="absolute bottom-0 left-0 right-0 p-2.5">
        <p className="mb-1 text-xs font-medium leading-snug text-white line-clamp-2 drop-shadow">
          {product.title}
        </p>
        <div className="flex items-baseline gap-1.5">
          {product.for_sale ? (
            <>
              <span className="text-sm font-semibold text-white drop-shadow">
                ${smartRound(price)}
              </span>
              <span className="text-[11px] text-white/70">
                {currentCurrency}
              </span>
              {old_price > price && (
                <span className="text-[11px] text-white/70 line-through">
                  ${smartRound(old_price)}
                </span>
              )}
            </>
          ) : (
            <span className="text-[11px] text-white/80">
              No disponible para compra
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}
