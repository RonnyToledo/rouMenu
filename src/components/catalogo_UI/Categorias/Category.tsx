"use client";
import Image from "next/image";
import { useContext, useEffect, useMemo } from "react";
import { MyContext } from "@/context/MyContext";
import { useCatalog } from "@/context/domainContexts";
import { notFound } from "next/navigation";
import { BannerApp, logoApp } from "@/lib/core/image";

import ProductGrid from "../home/ProductUI/Product-Grid";
import { FaBookmark } from "react-icons/fa";

interface Props {
  categoria: string | number;
}

export default function Category({ categoria }: Props) {
  const { store } = useContext(MyContext);
  const { products, totalCount, hasMore, loadingMore, loadMore } = useCatalog();
  const finCategory = store?.categories?.find((obj) => obj.id === categoria);

  useEffect(() => {
    if (!finCategory && store?.categories && store?.categories.length > 0) {
      notFound();
    }
  }, [categoria, finCategory, store?.categories]);

  const items = useMemo(
    () =>
      (products ?? [])
        .filter((obj) => obj.category_id == categoria)
        .sort(
          (a, b) => Number(a?.sort_order ?? 0) - Number(b?.sort_order ?? 0),
        ),
    [products, categoria],
  );

  const cover =
    finCategory?.image_url || store?.poster_url || BannerApp || logoApp;

  return (
    <div>
      <section className="space-y-4 px-4 pb-4 pt-2">
        {/* Hero */}
        <div className="relative overflow-hidden rounded-2xl border border-border shadow-sm">
          <Image
            width={250}
            height={250}
            placeholder="blur"
            blurDataURL={cover}
            alt={finCategory?.name || "Categoria"}
            className="h-56 w-full object-cover"
            src={cover}
          />
          <h1 className="absolute bottom-3 left-3 max-w-[calc(100%-1.5rem)] truncate rounded-full border border-border bg-background/80 px-4 py-1.5 text-sm font-semibold tracking-tight text-foreground backdrop-blur-md">
            {finCategory?.name}
          </h1>
        </div>

        {/* Descripción + conteo */}
        <div className="flex flex-col gap-3">
          {!store?.edit?.minimalista && finCategory?.description && (
            <p className="line-clamp-2 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
              {finCategory.description}
            </p>
          )}
          <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1 text-xs text-muted-foreground">
            <FaBookmark className="size-3" />
            {totalCount || items.length} {(totalCount || items.length) === 1 ? "producto" : "productos"}
          </span>
        </div>
      </section>

      {/* Productos */}
      <section className="px-3 pb-8">
        <div className="grid grid-cols-2 gap-2 grid-flow-row-dense">
          {items.map((product, index) => (
            <ProductGrid
              product={product}
              key={product.product_id ?? index}
              i={index}
              banner={store?.poster_url || BannerApp || logoApp}
            />
          ))}
        </div>
        {hasMore ? (
          <div className="mt-6 flex justify-center">
            <button
              type="button"
              onClick={() => void loadMore()}
              disabled={loadingMore}
              className="min-h-11 rounded-full border border-border bg-background px-5 text-sm font-medium text-foreground disabled:opacity-50"
            >
              {loadingMore ? "Cargando…" : "Cargar más productos"}
            </button>
          </div>
        ) : null}
      </section>
    </div>
  );
}
