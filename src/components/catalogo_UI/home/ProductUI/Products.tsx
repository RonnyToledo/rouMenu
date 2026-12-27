"use client";

import React, { useContext, useMemo, useState, useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { MyContext } from "@/context/MyContext";
import { useCatalog } from "@/context/domainContexts";
import {
  deduplicateProductsByProductId,
  getUncategorizedProducts,
} from "@/lib/catalog/categorySelectors";
import { AppState, Category, Product } from "@/types/InitialStatus";
import { useStickyHeader } from "@/hooks/useStickyHeader";
import { useActiveSection } from "@/hooks/useActiveSection";
import { CategoryStickyBar } from "./CategoryStickyBar";
import { BannerApp, logoApp } from "@/lib/core/image";
import ProductGrid from "./Product-Grid";

const SCROLL_SPY_OFFSET = 170;
const UNCATEGORIZED_ID = "sin-categoria";

/** Modo de layout del catálogo, elegido por el owner desde RouAdmin
 *  (store.edit.catalog_layout). Default: "classic". */
type catalog_layoutMode = "classic" | "masonry";

/* Un item del grid aplanado (solo para el modo "masonry"): o es un anchor
   invisible (marca el inicio de una categoría, para scroll-spy /
   click-to-scroll de CategoryStickyBar) o es un producto real. */
type FlatItem =
  | { kind: "anchor"; id: string }
  | { kind: "product"; product: Product; categoryName: string };

export default function Products() {
  const { store } = useContext(MyContext);
  const { categories, products, totalCount, hasMore, loadingMore, loadMore, searchCatalog } = useCatalog();
  const { sentinelRef } = useStickyHeader();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [query, setQuery] = useState(searchParams.get("q") ?? "");
  const [categoryFilter, setCategoryFilter] = useState(
    searchParams.get("cat") ?? "all",
  );
  const [onlyAvailable, setOnlyAvailable] = useState(
    searchParams.get("disp") === "1",
  );
  const initialCatalogSearchRef = useRef(false);

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      setQuery(searchParams.get("q") ?? "");
      setCategoryFilter(searchParams.get("cat") ?? "all");
      setOnlyAvailable(searchParams.get("disp") === "1");
    }, 0);
    return () => window.clearTimeout(timeout);
  }, [searchParams]);

  useEffect(() => {
    if (!initialCatalogSearchRef.current) {
      initialCatalogSearchRef.current = true;
      if (!query && categoryFilter === "all" && !onlyAvailable) return;
    }
    const timeout = window.setTimeout(() => {
      void searchCatalog(
        query,
        categoryFilter === "all" ? null : categoryFilter,
        onlyAvailable,
      );
    }, 300);
    return () => window.clearTimeout(timeout);
  }, [query, categoryFilter, onlyAvailable, searchCatalog]);

  useEffect(() => {
    const t = setTimeout(() => {
      const params = new URLSearchParams(searchParams.toString());
      const q = query.trim();
      if (q) params.set("q", q);
      else params.delete("q");
      if (categoryFilter && categoryFilter !== "all")
        params.set("cat", categoryFilter);
      else params.delete("cat");
      if (onlyAvailable) params.set("disp", "1");
      else params.delete("disp");
      const qs = params.toString();
      const next = qs ? `${pathname}?${qs}` : pathname;
      const current = `${pathname}${searchParams.toString() ? `?${searchParams.toString()}` : ""}`;
      if (next !== current) router.replace(next, { scroll: false });
    }, 250);
    return () => clearTimeout(t);
  }, [query, categoryFilter, onlyAvailable, pathname, router, searchParams]);

  const layoutMode: catalog_layoutMode =
    store?.edit?.catalog_layout === "masonry" ? "masonry" : "classic";

  const sortedCategories = useMemo(() => {
    if (!categories || !products) return [];
    const categoryIdsOnPage = new Set(
      products.map((product) => product.category_id).filter(Boolean),
    );
    return categories
      .filter(
        (category) =>
          (!category.premium || store.isPremiumMember) &&
          (Number(category.product_count ?? 0) > 0 || categoryIdsOnPage.has(category.id)),
      )
      .sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0));
  }, [categories, products, store.isPremiumMember]);

  const uncategorizedProducts = useMemo(() => {
    if (!categories || !products) return [];
    return getUncategorizedProducts(categories, products);
  }, [categories, products]);

  const activeCategoryId = useActiveSection(
    sortedCategories.map((c) => c.id),
    SCROLL_SPY_OFFSET,
  );

  const normalizedQuery = query.trim().toLowerCase();
  const hasActiveFilters =
    normalizedQuery.length > 0 || categoryFilter !== "all" || onlyAvailable;
  const filteredProducts = useMemo(() => {
    if (!hasActiveFilters) return [];
    return deduplicateProductsByProductId(products ?? [])
      .filter((p) => p.visible !== false)
      .filter((p) =>
        categoryFilter === "all" ? true : p.category_id === categoryFilter,
      )
      .filter(
        (p) =>
          !onlyAvailable ||
          (p.for_sale !== false &&
            (!store.stock_enabled || (p.selected_variant?.stock ?? 0) > 0)),
      )
      // El servidor ya buscó en todo el catálogo, incluidos atributos y variantes.
      .sort((a, b) => Number(a.sort_order ?? 0) - Number(b.sort_order ?? 0));
  }, [
    products,
    hasActiveFilters,
    categoryFilter,
    onlyAvailable,
    store.stock_enabled,
  ]);

  return (
    <div className="mt-2" id="products">
      {/* sentinel de 1px, no ocupa espacio real */}
      <div ref={sentinelRef} className="h-px" />

      {hasActiveFilters ? (
        <section className="mb-8 px-2">
          <div className="mb-3 flex items-end justify-between gap-3 px-2">
            <h2 className="font-serif text-xl font-normal leading-tight tracking-tight">
              Resultados
            </h2>
            <span className="shrink-0 text-xs text-muted-foreground">
              {(totalCount || filteredProducts.length)}{" "}
              {(totalCount || filteredProducts.length) === 1 ? "producto" : "productos"}
            </span>
          </div>
          {filteredProducts.length > 0 ? (
            <div className="grid grid-cols-2 gap-x-2 gap-y-4 sm:grid-cols-3 sm:gap-x-3 xl:grid-cols-4">
              {filteredProducts.map((product, i) => (
                <div key={product.product_id} className="break-inside-avoid">
                  <ProductGrid
                    product={product}
                    banner={store?.poster_url || BannerApp || logoApp}
                    i={i}
                  />
                </div>
              ))}
            </div>
          ) : (
            <p className="px-2 py-8 text-sm text-muted-foreground">
              No encontramos productos con esos filtros.
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setCategoryFilter("all");
                  setOnlyAvailable(false);
                }}
                className="ml-2 font-semibold text-foreground underline underline-offset-4"
              >
                Limpiar filtros
              </button>
            </p>
          )}
        </section>
      ) : (
        <>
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
              products={products}
              sortedCategories={sortedCategories}
              uncategorizedProducts={uncategorizedProducts}
            />
          )}
        </>
      )}

      {!normalizedQuery && (
        <div className="flex flex-wrap gap-2 mb-8 px-2">
          {sortedCategories.map((tag) => (
            <Link
              href={`#${tag.id}`}
              key={tag.id}
              className="min-h-11 inline-flex items-center rounded-full bg-secondary px-3 py-1.5 text-xs font-normal text-muted-foreground transition-colors hover:text-foreground"
            >
              {tag.name}
            </Link>
          ))}
        </div>
      )}
      {hasMore ? (
        <div className="mb-10 flex justify-center px-3">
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
  products,
  sortedCategories,
  uncategorizedProducts,
}: {
  store: AppState;
  products: Product[];
  sortedCategories: Category[];
  uncategorizedProducts: Product[];
}) {
  return (
    <>
      {sortedCategories.map((categoria) => (
        <CategoryItem key={categoria.id} categoria={categoria} store={store} products={products} />
      ))}

      {uncategorizedProducts.length > 0 && (
        <UncategorizedSection
          products={uncategorizedProducts}
          banner={store?.poster_url || BannerApp || logoApp}
        />
      )}
    </>
  );
}

function CategoryItem({
  categoria,
  store,
  products: allProducts,
}: {
  categoria: Category;
  store: AppState;
  products: Product[];
}) {
  const products = useMemo(
    () =>
      deduplicateProductsByProductId(
        allProducts.filter((p) => p.category_id === categoria.id),
      ).sort((a, b) => Number(a.sort_order ?? 0) - Number(b.sort_order ?? 0)),
    [allProducts, categoria.id],
  );

  return (
    <section id={categoria.id} className="scroll-mt-24 mb-8 md:mb-12">
      <div className="mb-3 flex items-end justify-between gap-3 px-4">
        <h2 className="line-clamp-1 font-serif text-xl font-normal leading-tight tracking-tight">
          {categoria.name}
        </h2>
        <span className="shrink-0 text-xs text-muted-foreground">
          {products.length} {products.length === 1 ? "producto" : "productos"}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-x-2 gap-y-4 px-2 sm:grid-cols-3 sm:gap-x-3 xl:grid-cols-4">
        {products.map((product, i) => (
          <div key={product.product_id} className="break-inside-avoid">
            <ProductGrid
              product={product}
              banner={store?.poster_url || BannerApp || logoApp}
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
        (a, b) => (a.sort_order || 0) - (b.sort_order || 0),
      ),
    [products],
  );

  return (
    <section id={UNCATEGORIZED_ID} className="scroll-mt-24 mb-6">
      <div className="mb-3 flex items-end justify-between gap-3 px-4">
        <h2 className="font-serif text-xl font-normal leading-tight tracking-tight">
          Otros productos
        </h2>
        <span className="shrink-0 text-xs text-muted-foreground">
          {visibleProducts.length}{" "}
          {visibleProducts.length === 1 ? "producto" : "productos"}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-x-2 gap-y-4 px-2 sm:grid-cols-3 sm:gap-x-3 xl:grid-cols-4">
        {visibleProducts.map((product, i) => (
          <div key={product.product_id} className="break-inside-avoid">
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
  sortedCategories: Category[];
  products: Product[];
  uncategorizedProducts: Product[];
}) {
  const flatItems = useMemo(() => {
    const items: FlatItem[] = [];

    sortedCategories.forEach((categoria) => {
      const catProducts = deduplicateProductsByProductId(
        products.filter((p) => p.category_id === categoria.id),
      ).sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0));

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
        .sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0))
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
        key={item.product.product_id}
        product={item.product}
        banner={store?.poster_url || BannerApp || logoApp}
        i={0}
        categoryName={item.categoryName}
      />
    );

  return (
    <div className="mx-auto mt-2 flex max-w-5xl gap-3 px-3">
      <div className="flex-1 flex flex-col gap-2 min-w-0">
        {leftItems.map(renderItem)}
      </div>
      <div className="flex-1 flex flex-col gap-2 min-w-0">
        {rightItems.map(renderItem)}
      </div>
    </div>
  );
}
