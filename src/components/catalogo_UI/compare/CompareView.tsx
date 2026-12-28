"use client";

import React, { useContext, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowLeftRight,
  Check,
  Minus,
  Plus,
  ShoppingCart,
  Star,
  X,
} from "lucide-react";
import { MyContext } from "@/context/MyContext";
import { useCart, useCatalog, useCurrency } from "@/context/domainContexts";
import { Product } from "@/types/InitialStatus";
import { cn } from "@/lib/utils";
import AppImage from "@/components/ui/AppImage";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { useCompare } from "@/hooks/useCompare";
import { BannerApp, logoApp } from "@/lib/core/image";
import {
  getVariantBasePrice,
} from "@/lib/cart/discountUtils";
import { formatAmount } from "@/lib/pricing/currency";
import { fixMojibake } from "@/components/catalogo_UI/Specific/productDetailUtils";
import {
  best,
  buildColumn,
  cleanText,
  Column,
  pairSections,
  Side,
  splitCharacteristics,
  uniqueProducts,
  variantLabel,
  variantOptions,
} from "./compareUtils";

export default function CompareView({
  onNavigate,
}: {
  /** Para cerrar el drawer al abrir un producto */
  onNavigate?: () => void;
}) {
  const { store } = useContext(MyContext);
  const cart = useCart();
  const { sourceProducts: routeSourceProducts } = useCatalog();
  const { convertProduct, selectedCurrency } = useCurrency();
  const { ids, setSlot, swap, products: savedComparedProducts } = useCompare();
  const [browseProducts, setBrowseProducts] = useState<Product[]>([]);
  const [browseStoreSlug, setBrowseStoreSlug] = useState("");
  const [browsePage, setBrowsePage] = useState(1);
  const [browseHasMore, setBrowseHasMore] = useState(false);
  const [loadingBrowseMore, setLoadingBrowseMore] = useState(false);
  const [picking, setPicking] = useState<0 | 1 | null>(null);
  const [variantIds, setVariantIds] = useState<Record<string, string>>({});
  const [onlyDiff, setOnlyDiff] = useState(false);

  useEffect(() => {
    if (!store.slug) return;
    let cancelled = false;
    void fetch(
      "/api/tienda/" + encodeURIComponent(store.slug) + "/products?page=1&pageSize=60",
      { cache: "no-store" },
    )
      .then(async (response) => {
        if (!response.ok) throw new Error("No se pudo cargar el catálogo para comparar.");
        return (await response.json()) as { products?: Product[]; page?: number; hasMore?: boolean };
      })
      .then((payload) => {
        if (!cancelled) {
          setBrowseProducts(Array.isArray(payload.products) ? payload.products : []);
          setBrowseStoreSlug(store.slug);
          setBrowsePage(payload.page ?? 1);
          setBrowseHasMore(payload.hasMore === true);
          setLoadingBrowseMore(false);
        }
      })
      .catch((error) => {
        console.error("Comparison catalog lookup failed:", error);
        if (!cancelled) {
          setBrowseProducts([]);
          setBrowseStoreSlug("");
          setBrowseHasMore(false);
          setLoadingBrowseMore(false);
        }
      });
    return () => { cancelled = true; };
  }, [store.slug]);

  const loadMoreBrowseProducts = async () => {
    if (browseStoreSlug !== store.slug || !store.slug || !browseHasMore || loadingBrowseMore) return;
    const nextPage = browsePage + 1;
    setLoadingBrowseMore(true);
    try {
      const response = await fetch(
        "/api/tienda/" + encodeURIComponent(store.slug) +
          "/products?page=" + String(nextPage) + "&pageSize=60",
        { cache: "no-store" },
      );
      if (!response.ok) throw new Error("No se pudieron cargar más productos para comparar.");
      const payload = (await response.json()) as {
        products?: Product[];
        page?: number;
        hasMore?: boolean;
      };
      setBrowseProducts((current) => {
        const merged = new Map(current.map((product) => [product.product_id, product]));
        for (const product of payload.products ?? []) merged.set(product.product_id, product);
        return [...merged.values()];
      });
      setBrowsePage(payload.page ?? nextPage);
      setBrowseHasMore(payload.hasMore === true);
    } catch (error) {
      console.error("Comparison catalog pagination failed:", error);
    } finally {
      setLoadingBrowseMore(false);
    }
  };

  const sourceBrowseProducts = useMemo(
    () => (browseStoreSlug === store.slug ? browseProducts : []),
    [browseStoreSlug, store.slug, browseProducts],
  );
  const sourceCatalog = useMemo(
    () =>
      uniqueProducts([
        ...routeSourceProducts,
        ...sourceBrowseProducts,
        ...savedComparedProducts,
      ]).filter((product) => product.visible !== false),
    [routeSourceProducts, sourceBrowseProducts, savedComparedProducts],
  );
  const catalog = useMemo(
    () => sourceCatalog.map(convertProduct),
    [sourceCatalog, convertProduct],
  );

  const columns = [0, 1].map((i) => {
    const product = catalog.find((p) => p.product_id === ids[i]);
    return product
      ? buildColumn(product, variantIds[product.product_id], cart.lines)
      : null;
  }) as [Column | null, Column | null];
  const [a, b] = columns;

  const currencyName = (product: Product) =>
    selectedCurrency?.nombre ||
    store.monedas.find((currency) => currency.id === product.default_currency_id)?.nombre ||
    "";

  if (picking !== null) {
    return (
      <ProductPicker
        catalog={catalog}
        exclude={ids}
        hasMore={browseStoreSlug === store.slug && browseHasMore}
        loadingMore={loadingBrowseMore}
        onLoadMore={() => void loadMoreBrowseProducts()}
        reference={columns[picking === 0 ? 1 : 0]?.product}
        currencyName={currencyName}
        onBack={() => setPicking(null)}
        onSelect={(id) => {
          setSlot(picking, id);
          setPicking(null);
        }}
      />
    );
  }

  return (
    <div className="mx-auto w-full max-w-2xl">
      {/* ── Cabecera fija ── */}
      <div className="sticky top-0 z-10 border-b border-border bg-background px-3 pb-3 pt-1">
        <div className="relative grid grid-cols-2 gap-3">
          {columns.map((col, i) =>
            col ? (
              <ProductHead
                key={col.product.product_id}
                col={col}
                banner={store.poster_url || BannerApp}
                href={`/t/${store.slug}/producto/${col.product.product_id}`}
                onNavigate={onNavigate}
                onChange={() => setPicking(i as 0 | 1)}
                onRemove={() => setSlot(i as 0 | 1, null)}
                onVariant={(id) =>
                  setVariantIds((v) => ({ ...v, [col.product.product_id]: id }))
                }
              />
            ) : (
              <button
                key={`empty-${i}`}
                type="button"
                onClick={() => setPicking(i as 0 | 1)}
                className="flex min-h-40 flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-border text-xs text-muted-foreground hover:text-foreground"
              >
                <Plus className="size-5" />
                Elegir producto
              </button>
            ),
          )}
          {a && b && (
            <button
              type="button"
              onClick={swap}
              aria-label="Intercambiar columnas"
              className="absolute left-1/2 top-14 flex size-8 -translate-x-1/2 items-center justify-center rounded-full border border-border bg-background shadow-sm"
            >
              <ArrowLeftRight className="size-3.5" />
            </button>
          )}
        </div>
      </div>

      {a && b ? (
        <Details
          a={a}
          b={b}
          currencies={[currencyName(a.product), currencyName(b.product)]}
          onlyDiff={onlyDiff}
          setOnlyDiff={setOnlyDiff}
        />
      ) : (
        <p className="px-6 py-10 text-center text-sm text-muted-foreground">
          Elige dos productos para ver sus diferencias.
        </p>
      )}

      {/* ── Acciones fijas ── */}
      {store.cart_enabled && (a || b) && (
        <div className="sticky bottom-0 z-10 grid grid-cols-2 gap-3 border-t border-border bg-background p-3">
          {columns.map((col, i) =>
            col ? (
              <CartControl
                key={col.product.product_id}
                col={col}
                sourceProduct={sourceCatalog.find((item) => item.product_id === col.product.product_id) ?? col.product}
              />
            ) : (
              <div key={i} />
            ),
          )}
        </div>
      )}
    </div>
  );
}

function ProductHead({
  col,
  banner,
  href,
  onNavigate,
  onChange,
  onRemove,
  onVariant,
}: {
  col: Column;
  banner: string;
  href: string;
  onNavigate?: () => void;
  onChange: () => void;
  onRemove: () => void;
  onVariant: (id: string) => void;
}) {
  const { product, variant } = col;
  const options = variantOptions(product);
  const hiddenVariants =
    options.length <= 1 && (product.variants_count ?? 0) > 1;

  return (
    <div className="min-w-0 space-y-1.5">
      <div className="relative">
        <Link href={href} prefetch={false} onClick={onNavigate}>
          <AppImage
            key={variant.image || product.product_id}
            src={[variant.image || "", banner, logoApp]}
            alt={product.title || "Producto"}
            width={240}
            height={180}
            className="aspect-4/3 w-full rounded-2xl object-cover"
          />
        </Link>
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Quitar ${product.title}`}
          className="absolute right-1.5 top-1.5 flex size-7 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-lg"
        >
          <X className="size-3.5" />
        </button>
      </div>

      <p className="line-clamp-2 min-h-9 text-[13px] font-medium leading-snug">
        {product.title}
      </p>

      {options.length > 1 ? (
        <select
          value={variant.id}
          onChange={(e) => onVariant(e.target.value)}
          aria-label={`Variante de ${product.title}`}
          className="h-8 w-full rounded-full border border-border bg-background px-2 text-xs"
        >
          {options.map((v) => (
            <option key={v.id} value={v.id}>
              {variantLabel(v)}
              {(v.stock ?? 0) > 0 ? "" : " (agotado)"}
            </option>
          ))}
        </select>
      ) : hiddenVariants ? (
        <Link
          href={href}
          prefetch={false}
          onClick={onNavigate}
          className="block text-xs text-primary underline-offset-4 hover:underline"
        >
          Ver {product.variants_count} variantes
        </Link>
      ) : null}

      <button
        type="button"
        onClick={onChange}
        className="text-xs font-medium text-muted-foreground underline underline-offset-4"
      >
        Cambiar
      </button>
    </div>
  );
}

function Details({
  a,
  b,
  currencies,
  onlyDiff,
  setOnlyDiff,
}: {
  a: Column;
  b: Column;
  currencies: [string, string];
  onlyDiff: boolean;
  setOnlyDiff: (v: boolean) => void;
}) {
  const { store } = useContext(MyContext);
  const cols = [a, b];

  // Solo se compara dinero si ambos se pueden comprar y en la misma moneda
  const priceComparable =
    a.buyable && b.buyable && currencies[0] === currencies[1];
  const cheaper: Side = priceComparable
    ? best(a.total, b.total, "lower")
    : null;
  const topRated: Side =
    a.reviews > 0 && b.reviews > 0 ? best(a.rating, b.rating) : null;
  const moreOff: Side = priceComparable ? best(a.discount, b.discount) : null;

  const highlights: string[] = [];
  if (cheaper !== null) {
    const diff = Math.abs(a.total - b.total);
    const pct = Math.round((diff / Math.max(a.total, b.total)) * 100);
    highlights.push(
      `${cols[cheaper].product.title} cuesta $${formatAmount(diff)} ${currencies[0]} menos (${pct}%).`,
    );
  } else if (priceComparable) {
    highlights.push("Ambos cuestan lo mismo.");
  }
  if (topRated !== null) {
    highlights.push(
      `${cols[topRated].product.title} está mejor valorado (${cols[topRated].rating.toFixed(1)} con ${cols[topRated].reviews} reseñas).`,
    );
  }
  if (a.stock > 0 !== b.stock > 0) {
    highlights.push(
      `Solo ${cols[a.stock > 0 ? 0 : 1].product.title} está disponible ahora.`,
    );
  }

  const chars = splitCharacteristics(a.product, b.product);
  const sections = pairSections(a.product, b.product);
  const category = (p: Product) =>
    store.categories.find((c) => c.id === p.category_id)?.name || "—";
  const description = (p: Product) => fixMojibake(cleanText(p.description));

  const priceCell = (c: Column, i: number) =>
    c.product.for_sale === false ? (
      <Muted>No disponible para compra</Muted>
    ) : c.currencyDisabled ? (
      <Muted>No disponible en {currencies[i]}</Muted>
    ) : (
      <div>
        <p className="font-serif text-xl font-bold">
          ${formatAmount(c.price)}{" "}
          <span className="text-xs font-normal text-muted-foreground">
            {currencies[i]}
          </span>
        </p>
        {c.discount > 0 && (
          <p className="text-xs">
            <span className="text-muted-foreground line-through">
              ${formatAmount(c.oldPrice)}
            </span>{" "}
            <span
              className={cn(
                "font-semibold text-rose-500",
                moreOff === i && "rounded-full bg-rose-500/10 px-1.5",
              )}
            >
              -{c.discount}%
            </span>
          </p>
        )}
      </div>
    );

  const stockCell = (c: Column) => (
    <span
      className={cn(
        "text-sm font-medium",
        c.stock > 0 ? "text-emerald-600 dark:text-emerald-400" : "text-red-500",
      )}
    >
      {c.stock <= 0
        ? "Agotado"
        : store.stock_enabled
          ? `${c.stock} disponibles`
          : "Disponible"}
    </span>
  );

  const ratingCell = (c: Column) =>
    c.reviews > 0 ? (
      <span className="inline-flex items-center gap-1 text-sm font-medium">
        <Star className="size-3.5 fill-amber-400 text-amber-400" />
        {c.rating.toFixed(1)}
        <span className="text-xs text-muted-foreground">({c.reviews})</span>
      </span>
    ) : (
      <Muted>Sin reseñas</Muted>
    );

  const hide = (same: boolean) => onlyDiff && same;

  return (
    <div className="space-y-2 px-3 py-3">
      {highlights.length > 0 && (
        <ul className="space-y-1.5 rounded-2xl bg-secondary/60 p-3">
          {highlights.map((h) => (
            <li key={h} className="flex gap-2 text-xs leading-relaxed">
              <Check className="mt-0.5 size-3.5 shrink-0 text-primary" />
              {h}
            </li>
          ))}
        </ul>
      )}

      <label className="flex items-center justify-end gap-2 text-xs text-muted-foreground">
        <input
          type="checkbox"
          checked={onlyDiff}
          onChange={(e) => setOnlyDiff(e.target.checked)}
          className="accent-primary"
        />
        Solo diferencias
      </label>

      <Row
        label="Precio"
        winner={cheaper}
        cells={[priceCell(a, 0), priceCell(b, 1)]}
      />

      {(a.packaging > 0 || b.packaging > 0) && priceComparable && (
        <Row
          label="Total con embalaje"
          winner={cheaper}
          cells={cols.map((c, i) => (
            <span key={i} className="text-sm font-medium">
              ${formatAmount(c.total)}
            </span>
          ))}
        />
      )}

      {!hide(a.stock === b.stock) && (
        <Row label="Disponibilidad" cells={[stockCell(a), stockCell(b)]} />
      )}

      {!hide(a.rating === b.rating && a.reviews === b.reviews) && (
        <Row
          label="Valoración"
          winner={topRated}
          cells={[ratingCell(a), ratingCell(b)]}
        />
      )}

      {(a.volume || b.volume) && !hide(a.volume === b.volume) && (
        <Row
          label="Precio por volumen"
          cells={cols.map((c, i) => (
            <span key={i} className="text-sm">
              {c.volume ? "Sí" : "No"}
            </span>
          ))}
        />
      )}

      {!hide(a.product.category_id === b.product.category_id) && (
        <Row
          label="Categoría"
          cells={cols.map((c, i) => (
            <span key={i} className="text-sm">
              {category(c.product)}
            </span>
          ))}
        />
      )}

      {chars.onlyA.length + chars.onlyB.length > 0 && (
        <Row
          label="Características distintas"
          cells={[chars.onlyA, chars.onlyB].map((list, i) => (
            <Chips key={i} list={list} />
          ))}
        />
      )}

      {!onlyDiff && chars.shared.length > 0 && (
        <section className="rounded-2xl border border-border p-3">
          <h4 className="mb-2 text-center text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
            En común
          </h4>
          <Chips list={chars.shared} />
        </section>
      )}

      {sections.map((s) =>
        hide(s.values[0] === s.values[1]) ? null : (
          <Row
            key={s.label}
            label={fixMojibake(s.label)}
            cells={s.values.map((v, i) => (
              <p
                key={i}
                className="whitespace-pre-line text-left text-xs leading-relaxed"
              >
                {v ? fixMojibake(v) : "—"}
              </p>
            ))}
          />
        ),
      )}

      {(description(a.product) || description(b.product)) &&
        !hide(description(a.product) === description(b.product)) && (
          <Row
            label="Descripción"
            cells={cols.map((c, i) => (
              <p
                key={i}
                className="text-left text-xs leading-relaxed text-muted-foreground"
              >
                {description(c.product) || "—"}
              </p>
            ))}
          />
        )}
    </div>
  );
}

function Row({
  label,
  cells,
  winner = null,
}: {
  label: string;
  cells: React.ReactNode[];
  winner?: Side;
}) {
  return (
    <section className="rounded-2xl border border-border p-2">
      <h4 className="mb-1.5 text-center text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
        {label}
      </h4>
      <div className="grid grid-cols-2 gap-2">
        {cells.map((cell, i) => (
          <div
            key={i}
            className={cn(
              "min-w-0 wrap-break-word rounded-xl p-2 text-center",
              winner === i && "bg-primary/10 ring-1 ring-primary/40",
            )}
          >
            {cell}
          </div>
        ))}
      </div>
    </section>
  );
}

function Muted({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-xs font-medium text-muted-foreground">{children}</p>
  );
}

function Chips({ list }: { list: string[] }) {
  if (!list.length) return <Muted>—</Muted>;
  return (
    <div className="flex flex-wrap justify-center gap-1">
      {list.map((x, i) => (
        <span
          key={`${x}-${i}`}
          className="rounded-full bg-secondary px-2 py-0.5 text-xs"
        >
          {x}
        </span>
      ))}
    </div>
  );
}

function CartControl({ col, sourceProduct }: { col: Column; sourceProduct: Product }) {
  const { store } = useContext(MyContext);
  const { setQuantity } = useCart();
  const { product, variant, qty, stock, buyable } = col;

  const setQty = (next: number) =>
    setQuantity(
      product.product_id,
      variant.id ?? null,
      next,
      sourceProduct,
    );

  // Si ya está en el carrito siempre se puede restar, aunque no sea comprable
  if (qty > 0) {
    const maxed = !buyable || (store.stock_enabled && qty >= stock);
    return (
      <div className="flex h-10 items-center justify-between rounded-full bg-secondary px-1">
        <Button
          variant="ghost"
          size="icon"
          className="size-8 rounded-full"
          aria-label="Reducir cantidad"
          onClick={() => setQty(qty - 1)}
        >
          <Minus className="size-3.5" />
        </Button>
        <span className="text-sm font-semibold">{qty}</span>
        <Button
          variant="ghost"
          size="icon"
          className="size-8 rounded-full"
          aria-label="Aumentar cantidad"
          disabled={maxed}
          onClick={() => setQty(qty + 1)}
        >
          <Plus className="size-3.5" />
        </Button>
      </div>
    );
  }

  return (
    <Button
      className="h-10 w-full gap-1.5 rounded-full text-xs"
      disabled={!buyable || stock <= 0}
      onClick={() => setQty(1)}
    >
      <ShoppingCart className="size-3.5" />
      {!buyable ? "No disponible" : stock <= 0 ? "Agotado" : "Agregar"}
    </Button>
  );
}

function ProductPicker({
  catalog,
  exclude,
  reference,
  currencyName,
  hasMore,
  loadingMore,
  onLoadMore,
  onBack,
  onSelect,
}: {
  catalog: Product[];
  exclude: string[];
  reference?: Product;
  currencyName: (p: Product) => string;
  hasMore: boolean;
  loadingMore: boolean;
  onLoadMore: () => void;
  onBack: () => void;
  onSelect: (id: string) => void;
}) {
  const options = catalog.filter((p) => !exclude.includes(p.product_id));
  const similar = reference
    ? options.filter((p) => p.category_id === reference.category_id)
    : [];
  const rest = options.filter((p) => !similar.includes(p));

  const item = (p: Product) => (
    <CommandItem
      key={p.product_id}
      // El buscador filtra por value: debe incluir el título
      value={`${p.title} ${p.product_id}`}
      onSelect={() => onSelect(p.product_id)}
      className="gap-3 py-2"
    >
      <AppImage
        src={[p.selected_variant?.image || "", logoApp]}
        alt=""
        width={44}
        height={44}
        className="size-11 shrink-0 rounded-lg object-cover"
      />
      <span className="min-w-0 flex-1 truncate text-sm">{p.title}</span>
      {p.for_sale !== false && !p.selected_variant?.currencyDisabled && (
        <span className="shrink-0 text-xs text-muted-foreground">
          ${formatAmount(getVariantBasePrice(p.selected_variant))}{" "}
          {currencyName(p)}
        </span>
      )}
    </CommandItem>
  );

  return (
    <div className="mx-auto w-full max-w-2xl p-3">
      <Button
        variant="ghost"
        size="sm"
        onClick={onBack}
        className="mb-2 gap-1.5"
      >
        <ArrowLeft className="size-4" />
        Volver
      </Button>
      <Command className="bg-background">
        <CommandInput placeholder="Buscar producto..." />
        <CommandList className="max-h-[55dvh]">
          <CommandEmpty>No se encontró.</CommandEmpty>
          {similar.length > 0 && (
            <CommandGroup heading="Misma categoría">
              {similar.map(item)}
            </CommandGroup>
          )}
          <CommandGroup heading={similar.length ? "Otros" : "Productos"}>
            {rest.map(item)}
          </CommandGroup>
        </CommandList>
      </Command>
      {hasMore ? (
        <div className="flex justify-center pt-3">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={loadingMore}
            onClick={onLoadMore}
          >
            {loadingMore ? "Cargando…" : "Cargar más productos"}
          </Button>
        </div>
      ) : null}
    </div>
  );
}
