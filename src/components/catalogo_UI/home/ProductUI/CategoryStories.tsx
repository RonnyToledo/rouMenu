"use client";

import React, { useContext, useMemo } from "react";
import { MyContext } from "@/context/MyContext";
import { logoApp, BannerApp } from "@/lib/core/image";
import { ScrollTo } from "@/functions/ScrollTo";
import { isNewProduct } from "./Product-Grid";
import { Product } from "@/types/InitialStatus";
import { getVariantBasePrice } from "@/lib/cart/discountUtils";
import { ProductPrice } from "./ProductPrice";
import AppImage from "@/components/ui/AppImage";

const MAX_STORIES = 5;

function getProductScore(product: Product) {
  let score = 0;

  if (isNewProduct(product.creado)) score += 2;
  if (product.favorito) score += 3;

  // opcional: pequeño extra si tiene stock, para no priorizar algo agotado
  if ((product.selected_variant?.stock ?? 0) > 0) score += 1;

  return score;
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function CategoryStories() {
  const { store } = useContext(MyContext);

  const rankedProducts = useMemo(() => {
    const candidates = store.products
      .map((p) => ({ product: p, score: getProductScore(p) }))
      .filter((x) => x.score > 0);

    // shuffle primero: así los productos con el mismo score
    // no siempre quedan en el mismo orden al ordenar
    const shuffled = shuffle(candidates);

    shuffled.sort((a, b) => b.score - a.score);

    return shuffled.slice(0, MAX_STORIES).map((x) => x.product);
  }, [store.products]);

  if (rankedProducts.length === 0) return null;

  return (
    <section aria-labelledby="new-arrivals-title" className="p-2 pb-3">
      <div className="mb-3 flex items-end justify-between px-1">
        <div>
          <h2
            id="new-arrivals-title"
            className="mt-1.5 font-serif text-2xl font-normal leading-none tracking-tighter text-foreground"
          >
            Novedades
          </h2>
        </div>
        <span className="pb-0.5 text-[10px] text-muted-foreground">
          {rankedProducts.length}{" "}
          {rankedProducts.length === 1 ? "producto" : "productos"}
        </span>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {rankedProducts.map((product) => {
          const currency =
            store.monedas.find((m) => m.id === product.default_moneda)
              ?.nombre || "";
          return (
            <NewArrivalCard
              key={product.productId}
              label={product.title}
              tag={product.favorito ? "Favorito" : "Nuevo"}
              onClick={() => ScrollTo(product.productId, 120)}
              image={
                product.selected_variant?.image ||
                store.urlPoster ||
                BannerApp ||
                logoApp
              }
              price={
                product.venta ? (
                  <ProductPrice
                    price={getVariantBasePrice(product.selected_variant)}
                    old_price={product.selected_variant?.old_price}
                    currency={currency}
                    size="sm"
                    unavailable={!!product.selected_variant?.currencyDisabled}
                  />
                ) : null
              }
            />
          );
        })}
      </div>
    </section>
  );
}

/* ─── NewArrivalCard ─────────────────────────────────────────── */

interface NewArrivalCardProps {
  label: string;
  tag: string;
  onClick: () => void;
  image?: string;
  icon?: React.ReactNode;
  price?: React.ReactNode;
}

function NewArrivalCard({
  label,
  tag,
  onClick,
  image,
  icon,
  price,
}: NewArrivalCardProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-36 shrink-0 rounded-lg border border-border bg-card p-1.5 text-left transition-colors hover:border-primary/30"
    >
      <span className="block overflow-hidden rounded-md bg-secondary">
        {image ? (
          <AppImage
            src={image}
            alt={label}
            width={200}
            height={172}
            className="h-21.5 w-full object-cover"
          />
        ) : (
          <span className="grid h-21.5 place-items-center">{icon}</span>
        )}
      </span>
      <span className="mt-2 block px-0.5 pb-0.5">
        <span className="block text-[8px] font-bold uppercase tracking-widest text-muted-foreground">
          {tag}
        </span>
        <span className="mt-1 block truncate font-serif text-[13px] leading-tight text-foreground">
          {label}
        </span>
        {price ? <span className="mt-1 block">{price}</span> : null}
      </span>
    </button>
  );
}
