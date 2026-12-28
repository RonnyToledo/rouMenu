"use client";

import React, { useMemo } from "react";
import { MyContext } from "@/context/MyContext";
import { useCatalog, useCurrency } from "@/context/domainContexts";
import { logoApp, BannerApp } from "@/lib/core/image";
import { ScrollTo } from "@/lib/navigation/scroll";
import { isNewProduct } from "./Product-Grid";
import { Product } from "@/types/InitialStatus";
import { getVariantBasePrice } from "@/lib/cart/discountUtils";
import { ProductPrice } from "./ProductPrice";
import AppImage from "@/components/ui/AppImage";

const MAX_STORIES = 5;

function getProductScore(product: Product) {
  let score = 0;

  if (isNewProduct(product.created_at)) score += 2;
  if (product.favorite) score += 3;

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
  const { store } = React.useContext(MyContext);
  const { products } = useCatalog();
  const { selectedCurrency } = useCurrency();

  const rankedProducts = useMemo(() => {
    const candidates = products
      .map((p) => ({ product: p, score: getProductScore(p) }))
      .filter((x) => x.score > 0);

    // shuffle primero: así los productos con el mismo score
    // no siempre quedan en el mismo orden al ordenar
    const shuffled = shuffle(candidates);

    shuffled.sort((a, b) => b.score - a.score);

    return shuffled.slice(0, MAX_STORIES).map((x) => x.product);
  }, [products]);

  if (rankedProducts.length === 0) return null;

  return (
    <section
      aria-labelledby="new-arrivals-title"
      className="mx-auto w-full max-w-7xl px-3 py-3 sm:px-6 lg:px-8"
    >
      <div className="mb-3 flex items-end justify-between px-1">
        <div>
          <h2
            id="new-arrivals-title"
            className="font-serif text-2xl font-normal leading-tight tracking-tight text-foreground sm:text-3xl"
          >
            Novedades
          </h2>
        </div>
        <span className="pb-0.5 text-xs text-muted-foreground sm:text-sm">
          {rankedProducts.length}{" "}
          {rankedProducts.length === 1 ? "producto" : "productos"}
        </span>
      </div>

      <div
        aria-label="Productos destacados"
        className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {rankedProducts.map((product) => {
          const currency =
            selectedCurrency?.nombre || store.monedas.find((m) => m.id === product.default_currency_id)?.nombre || "";
          return (
            <NewArrivalCard
              key={product.product_id}
              label={product.title}
              tag={product.favorite ? "Favorito" : "Nuevo"}
              onClick={() => ScrollTo(product.product_id, 120)}
              image={
                product.selected_variant?.image ||
                store.poster_url ||
                BannerApp ||
                logoApp
              }
              price={
                product.for_sale ? (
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
      style={{ aspectRatio: "3/4" }}
      className="relative block w-36 shrink-0 snap-start overflow-hidden rounded-2xl bg-secondary text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:w-40"
    >
      {/* Imagen de fondo */}
      {image ? (
        <AppImage
          src={image}
          alt={label}
          fill
          sizes="160px"
          className="object-cover transition-transform duration-300"
        />
      ) : (
        <span className="absolute inset-0 grid place-items-center">{icon}</span>
      )}

      {/* Gradiente oscuro bottom-up */}
      <div className="absolute inset-0 bg-linear-to-t from-black/75 via-black/20 to-transparent" />

      {/* Badge (Nuevo / Favorito) */}
      <span className="absolute left-2 top-2 rounded-full bg-black/55 px-2 py-0.5 text-[11px] font-medium text-white/90 backdrop-blur-lg">
        {tag}
      </span>

      {/* Título + precio sobre la sombra */}
      <span className="absolute inset-x-0 bottom-0 block p-2.5">
        <span className="mb-1 block text-xs font-medium leading-snug text-white line-clamp-2 drop-shadow">
          {label}
        </span>
        {price ? (
          <span className="block text-white drop-shadow **:text-white! **:drop-shadow">
            {price}
          </span>
        ) : null}
      </span>
    </button>
  );
}
