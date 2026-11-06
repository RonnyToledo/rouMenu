"use client";

import React, { useContext, useMemo } from "react";
import Link from "next/link";
import { MyContext } from "@/context/MyContext";
import {
  deduplicateProductsByProductId,
  getCategoriesWithProducts,
  getUncategorizedProducts,
} from "@/lib/catalog/categorySelectors";
import { AppState, Categoria, Product } from "@/types/InitialStatus";
import { useStickyHeader } from "@/hooks/useStickyHeader";
import { useActiveSection } from "@/hooks/useActiveSection";
import { CategoryStickyBar } from "./CategoryStickyBar";
import { BannerApp, logoApp } from "@/lib/core/image";
import ProductGrid from "./Product-Grid";

const SCROLL_SPY_OFFSET = 170;
const UNCATEGORIZED_ID = "sin-categoria";

/** Modo de layout del catálogo, elegido por el owner desde RouAdmin
 *  (store.edit.catalogLayout). Default: "classic". */
type CatalogLayoutMode = "classic" | "masonry";

/* Un item del grid aplanado (solo para el modo "masonry"): o es un anchor
   invisible (marca el inicio de una categoría, para scroll-spy /
   click-to-scroll de CategoryStickyBar) o es un producto real. */
type FlatItem =
  | { kind: "anchor"; id: string }
  | { kind: "product"; product: Product; categoryName: string };

export default function Products() {
  const { store } = useContext(MyContext);
  const categories = store.categorias;
  const products = store.products;
  const { sentinelRef } = useStickyHeader();

  console.log(store);

  const layoutMode: CatalogLayoutMode =
    store?.edit?.catalogLayout === "masonry" ? "masonry" : "classic";

  const sortedCategories = useMemo(() => {
    if (!categories || !products) return [];
    return getCategoriesWithProducts(
      categories,
      products,
      store.isPremiumMember,
    ).sort((a, b) => (a.order || 0) - (b.order || 0));
  }, [categories, products, store.isPremiumMember]);

  const uncategorizedProducts = useMemo(() => {
    if (!categories || !products) return [];
    return getUncategorizedProducts(categories, products);
  }, [categories, products]);

  const activeCategoryId = useActiveSection(
    sortedCategories.map((c) => c.id),
    SCROLL_SPY_OFFSET,
  );

  return (
    <div className="mt-2" id="products">
      {/* sentinel de 1px, no ocupa espacio real */}
      <div ref={sentinelRef} className="h-px" />

      <CategoryStickyBar
        categories={sortedCategories}
        activeId={activeCategoryId}
        category_hidden={store.edit.category_hidden}
      />
      {store.edit.category_hidden ? <div className="h-10" /> : null}

      {layoutMode === "masonry" ? (
        <MasonryLayout
          store={store}
          sortedCategories={sortedCategories}
          products={products}
          uncategorizedProducts={uncategorizedProducts}
        />
      ) : (
        <ClassicLayout
          store={store}
          sortedCategories={sortedCategories}
          uncategorizedProducts={uncategorizedProducts}
        />
      )}

      <div className="flex flex-wrap gap-2 mb-8 px-2">
        {sortedCategories.map((tag) => (
          <Link
            href={`#${tag.id}`}
            key={tag.id}
            className="text-xs px-3 py-1.5 rounded-full bg-secondary border border-border text-muted-foreground hover:text-foreground transition-colors  font-normal"
          >
            {tag.name}
          </Link>
        ))}
      </div>
    </div>
  );
}

/* ─── Modo "classic" ────────────────────────────────────────────
   El original: una <section> por categoría, cada una con su propio
   columns-2 y su <h2>. Genera el efecto de grupos separados (con
   pequeños saltos entre categorías), pero es simple y predecible.
   No se pasa categoryName a ProductGrid: el <h2> ya cumple ese rol,
   así que no se muestra el badge sobre la imagen. */

function ClassicLayout({
  store,
  sortedCategories,
  uncategorizedProducts,
}: {
  store: AppState;
  sortedCategories: Categoria[];
  uncategorizedProducts: Product[];
}) {
  return (
    <>
      {sortedCategories.map((categoria) => (
        <CategoryItem key={categoria.id} categoria={categoria} store={store} />
      ))}

      {uncategorizedProducts.length > 0 && (
        <UncategorizedSection
          products={uncategorizedProducts}
          banner={store?.urlPoster || BannerApp || logoApp}
        />
      )}
    </>
  );
}

function CategoryItem({
  categoria,
  store,
}: {
  categoria: Categoria;
  store: AppState;
}) {
  const products = useMemo(
    () =>
      deduplicateProductsByProductId(
        store.products.filter((p) => p.caja === categoria.id),
      ).sort((a, b) => Number(a.order ?? 0) - Number(b.order ?? 0)),
    [store.products, categoria.id],
  );

  return (
    <section id={categoria.id} className="scroll-mt-24 mb-12">
      <div className="flex items-center justify-center mx-auto px-2 mb-2">
        <h2 className="text-lg  font-normal font-serif leading-none tracking-tighter uppercase line-clamp-1">
          {categoria.name}
        </h2>
      </div>

      <div className="grid grid-cols-2 gap-2 px-2">
        {products.map((product, i) => (
          <div key={product.productId} className="break-inside-avoid mb-2">
            <ProductGrid
              product={product}
              banner={store?.urlPoster || BannerApp || logoApp}
              i={i}
            />
          </div>
        ))}
      </div>
    </section>
  );
}

function UncategorizedSection({
  products,
  banner,
}: {
  products: Product[];
  banner: string;
}) {
  const visibleProducts = useMemo(
    () =>
      deduplicateProductsByProductId(products).sort(
        (a, b) => (a.order || 0) - (b.order || 0),
      ),
    [products],
  );

  return (
    <section id={UNCATEGORIZED_ID} className="scroll-mt-24 mb-6">
      <div className="px-4 mb-2">
        <h2 className="text-base font-semibold uppercase">Otros productos</h2>
      </div>

      <div className="grid grid-cols-2 gap-2 px-2">
        {visibleProducts.map((product, i) => (
          <div key={product.productId} className="break-inside-avoid mb-2">
            <ProductGrid product={product} banner={banner} i={i} />
          </div>
        ))}
      </div>
    </section>
  );
}

/* ─── Modo "masonry" ────────────────────────────────────────────
   Grid único aplanado, sin <section> por categoría. El sentinel h-px
   reemplaza al section id={categoria.id} para el scroll-spy. Reparto
   alternado en 2 columnas flex (no CSS columns-2, que llenaría la
   columna 1 entera antes de pasar a la 2 y partiría cada categoría
   en dos bloques). El nombre de categoría se muestra como badge sobre
   la imagen de cada card, ya que no hay <h2> de sección. */

function MasonryLayout({
  store,
  sortedCategories,
  products,
  uncategorizedProducts,
}: {
  store: AppState;
  sortedCategories: Categoria[];
  products: Product[];
  uncategorizedProducts: Product[];
}) {
  const flatItems = useMemo(() => {
    const items: FlatItem[] = [];

    sortedCategories.forEach((categoria) => {
      const catProducts = deduplicateProductsByProductId(
        products.filter((p) => p.caja === categoria.id),
      ).sort((a, b) => (a.order || 0) - (b.order || 0));

      if (catProducts.length === 0) return;

      items.push({ kind: "anchor", id: categoria.id });
      catProducts.forEach((product) =>
        items.push({
          kind: "product",
          product,
          categoryName: categoria.name || "Sin Categoria",
        }),
      );
    });

    if (uncategorizedProducts.length > 0) {
      items.push({ kind: "anchor", id: UNCATEGORIZED_ID });
      deduplicateProductsByProductId(uncategorizedProducts)
        .sort((a, b) => (a.order || 0) - (b.order || 0))
        .forEach((product) =>
          items.push({ kind: "product", product, categoryName: "Otros" }),
        );
    }

    return items;
  }, [sortedCategories, products, uncategorizedProducts]);

  const { leftItems, rightItems } = useMemo(() => {
    const left: FlatItem[] = [];
    const right: FlatItem[] = [];
    let productIndex = 0;

    flatItems.forEach((item) => {
      if (item.kind === "anchor") {
        left.push(item);
        return;
      }

      (productIndex % 2 === 0 ? left : right).push(item);
      productIndex += 1;
    });

    return { leftItems: left, rightItems: right };
  }, [flatItems]);

  const renderItem = (item: FlatItem) =>
    item.kind === "anchor" ? (
      <div key={item.id} id={item.id} className="h-px" aria-hidden />
    ) : (
      <ProductGrid
        key={item.product.productId}
        product={item.product}
        banner={store?.urlPoster || BannerApp || logoApp}
        i={0}
        categoryName={item.categoryName}
      />
    );

  return (
    <div className="flex gap-2 px-2 mt-2">
      <div className="flex-1 flex flex-col gap-2 min-w-0">
        {leftItems.map(renderItem)}
      </div>
      <div className="flex-1 flex flex-col gap-2 min-w-0">
        {rightItems.map(renderItem)}
      </div>
    </div>
  );
}
