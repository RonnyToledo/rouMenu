"use client";

import React, { useContext, useMemo, useCallback } from "react";
import { motion } from "framer-motion";
import { Product } from "@/types/InitialStatus";
import { cn } from "@/lib/utils";
import { MyContext } from "@/context/MyContext";
import Link from "next/link";
import AppImage from "@/components/ui/AppImage";
import { ButtonOfCart } from "../ButtonOfCart";
import { useRouter } from "next/navigation";
import { Star, Plus } from "lucide-react";
import { ScrollTo } from "@/functions/ScrollTo";
import { FaRegTrashCan } from "react-icons/fa6";
import {
  TbShoppingCartOff,
  TbShoppingCartMinus,
  TbShoppingCart,
} from "react-icons/tb";
import {
  getVariantBasePrice,
  repriceVariantForQuantity,
} from "@/lib/cart/discountUtils";
import StockAlertButton from "@/functions/StockAlertButton";
import { Button } from "@/components/ui/button";
import { ProductPrice } from "./ProductPrice";

/* ─── Token helpers ─────────────────────────────────────────── */

/** Stock chip: agotado / pocas unidades, mismo lenguaje que los badges sobre imagen del resto de la app */
function stockChip(stock: number, stockEnabled: boolean) {
  if (stock === 0)
    return {
      label: "Agotado",
      cls: "bg-black/55 text-white/80 backdrop-blur-lg",
    };
  if (stock <= 5 && stockEnabled)
    return {
      label: "Pocas unidades",
      cls: "bg-amber-500/85 text-white backdrop-blur-lg",
    };
  return { label: "", cls: "bg-transparent" };
}

/** Discount badge */
function discountPct(price: number, old_price?: number | null) {
  if (!old_price || old_price <= price) return null;
  return Math.round(((old_price - price) / old_price) * 100);
}

/** Is product new (≤ 7 days) */
export function isNewProduct(date?: string): boolean {
  if (!date) return false;
  const diff = Date.now() - new Date(date).getTime();
  return diff / (1000 * 60 * 60 * 24) <= 7;
}

/* ─── Main export ───────────────────────────────────────────── */

interface ProductGridInterface {
  product: Product;
  banner: string;
  i: number;
  featured?: boolean;
  categoryName?: string;
}

export default React.memo(function ProductGrid({
  product,
  banner,
  i,
  featured = false,
  categoryName,
}: ProductGridInterface) {
  const { store } = useContext(MyContext);
  const router = useRouter();

  const isNew = useMemo(() => isNewProduct(product.creado), [product.creado]);
  const currentCurrency = useMemo(
    () =>
      store.monedas.find((m) => m.id === product.default_moneda)?.nombre || "",
    [store.monedas, product.default_moneda],
  );
  const displayPrice = useMemo(
    () => getVariantBasePrice(product.selected_variant),
    [product.selected_variant],
  );
  const variantCount = product.variants_count ?? product.variants.length;
  const old_price = product.selected_variant?.old_price;
  const pct = discountPct(displayPrice, old_price);
  const isInStock = product.selected_variant?.stock || 0;
  const currencyDisabled = !!product.selected_variant?.currencyDisabled;
  const needsProductPage = useMemo(() => variantCount > 1, [variantCount]);
  const hasMultipleVariants = variantCount > 1;

  const productUrl = useMemo(
    () => `/t/${store.sitioweb}/producto/${product.productId}`,
    [store.sitioweb, product.productId],
  );
  const handleNavigateToProduct = useCallback(() => {
    router.push(productUrl);
  }, [router, productUrl]);
console.log(product)
  /* ── Featured card ── */
  if (featured) {
    return (
      <motion.div
        id={product.productId}
        className="col-span-2 row-span-2"
        initial={{ opacity: 0, scale: 0.97 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.1, duration: 0.45 }}
      >
        <FeaturedProductCard
          product={product}
          productUrl={productUrl}
          banner={banner}
          isInStock={isInStock}
          currentCurrency={currentCurrency}
        />
      </motion.div>
    );
  }

  /* ── Image aspect ── */
  const imgAspect = cn(
    "object-cover w-full transition-transform duration-500 min-h-32 group-hover:scale-[1.04] aspect-square",
    !isInStock || currencyDisabled ? "grayscale opacity-60" : "",
    store.edit.catalogLayout === "classic" ? "aspect-square" : "aspect-auto",
  );

  /* ── Outer wrapper ── */
  const wrapperCls = cn("group relative");

  const { label: stockLabel, cls: stockCls } = stockChip(
    isInStock,
    store.stocks,
  );
  const { label: currencyLabel, cls: currencyCls } = currencyDisabled
    ? {
        label: "No disp. en tu moneda",
        cls: "bg-neutral-900/70 text-neutral-200 backdrop-blur-lg",
      }
    : { label: "", cls: "" };

  return (
    <motion.div
      id={product.productId}
      className={wrapperCls}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.15 + i * 0.05, duration: 0.4, ease: "easeOut" }}
    >
      {/* ── Image block ── */}
      <Link
        href={productUrl}
        className={cn("relative block overflow-hidden rounded-lg shrink-0")}
      >
        <AppImage
          key={`${product.productId}-${product.selected_variant?.image || ""}-${banner}`}
          width={200}
          height={100}
          placeholder="blur"
          blurDataURL={product.selected_variant?.image || banner}
          alt={product.title || `Producto ${i}`}
          className={imgAspect}
          src={[product.selected_variant?.image || "", banner]}
        />

        {/* Degradado inferior permanente: sostiene la legibilidad del
            badge de categoría siempre, no solo al hover */}
        {categoryName && (
          <div className="absolute inset-x-0 bottom-0 h-14 bg-linear-to-t from-black/70 to-transparent pointer-events-none" />
        )}

        {/* Gradient overlay on hover */}
        <div className="absolute inset-0 bg-linear-to-t from-black/55 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />

        {/* Stock chip */}
        {currencyLabel ? (
          <span
            className={cn(
              "absolute top-2 left-2 text-[9px] font-medium tracking-wide uppercase px-2 py-0.75 rounded-full",
              currencyCls,
            )}
          >
            {currencyLabel}
          </span>
        ) : (
          stockLabel && (
            <span
              className={cn(
                "absolute top-2 left-2 text-[9px] font-medium tracking-wide uppercase px-2 py-0.75 rounded-full",
                stockCls,
              )}
            >
              {stockLabel}
            </span>
          )
        )}

        {/* Rating badge */}
        {product.coment?.promedio ? (
          <span className="absolute top-2 right-2 flex items-center gap-1 text-[10px] text-white bg-black/55 backdrop-blur-lg px-2 py-0.75 rounded-full">
            <Star className="w-2.5 h-2.5 fill-amber-400 text-amber-400" />
            {product.coment.promedio}
          </span>
        ) : null}

        {/* Discount badge */}
        {pct ? (
          <span className="absolute bottom-2 left-2 text-[10px] font-medium bg-rose-500/85 text-white backdrop-blur-lg px-2 py-0.75 rounded-full">
            -{pct}%
          </span>
        ) : null}

        {/* Category badge */}
        {categoryName && (
          <span className="absolute bottom-2 right-2 text-[9px] font-medium uppercase tracking-wider text-white/90 bg-black/40 backdrop-blur-sm px-2 py-0.75 rounded-full">
            {categoryName}
          </span>
        )}
      </Link>

      {/* ── Content block ── */}
      <div className="p-2 flex flex-col justify-between gap-1.5 min-w-0 flex-1">
        {/* Variants pill */}
        {hasMultipleVariants && (
          <span className="text-[9px] font-medium text-muted-foreground bg-secondary px-2 py-0.5 rounded-full self-start leading-tight">
            {variantCount} variantes
          </span>
        )}

        {/* Title */}
        <Link href={productUrl}>
          <h4
            className={cn(
              "font-serif text-[15px] font-normal tracking-tight text-foreground line-clamp-2 leading-snug",
              "group-hover:text-primary transition-colors duration-200",
            )}
          >
            {product.title}
          </h4>
        </Link>

        {/* Description */}
        {!store?.edit?.minimalista && product.descripcion && (
          <p className="text-[10px] text-muted-foreground line-clamp-2 leading-relaxed">
            {cleanDescription(product.descripcion)}
          </p>
        )}

        {/* Badges row */}
        <div className="flex flex-wrap gap-1">
          {isNew && <EclipseBadge color="red">Nuevo</EclipseBadge>}
          {product.favorito && (
            <EclipseBadge color="caramel">Popular</EclipseBadge>
          )}
          {product.selected_variant?.quantity_discounts?.length ? (
            <EclipseBadge color="teal">Precio por volumen</EclipseBadge>
          ) : null}
        </div>

        {/* Price + CTA */}
        <div className="flex items-center justify-between mt-auto pt-1 h-8">
          {product.venta ? (
            <ProductPrice
              price={displayPrice}
              old_price={old_price}
              currency={currentCurrency}
              size="sm"
              unavailable={currencyDisabled}
            />
          ) : (
            <div />
          )}

          {store?.carrito &&
            product.venta &&
            !currencyDisabled &&
            (needsProductPage ? (
              <Button
                type="button"
                onClick={handleNavigateToProduct}
                aria-label="Ver opciones"
                className={cn(
                  "size-7 flex items-center bg-primary justify-center shrink-0 rounded-full",
                  "text-primary-foreground transition-colors duration-200 hover:bg-primary/90",
                )}
              >
                <TbShoppingCart className="size-4" />
              </Button>
            ) : (
              <EclipseCartAction product={product} isInStock={isInStock} />
            ))}
        </div>
      </div>
    </motion.div>
  );
});

/* ─── EclipseBadge ──────────────────────────────────────────── */
// Mismo mapeo semántico que EclipseTag en ProductSpecific: rose=nuevo,
// amber=popular/destacado, emerald=positivo/ahorro.

type BadgeColor = "red" | "caramel" | "teal" | "violet";
const badgeColors: Record<BadgeColor, string> = {
  red: "bg-secondary text-rose-600",
  caramel: "bg-secondary text-amber-700",
  teal: "bg-secondary text-emerald-700",
  violet: "bg-secondary text-violet-700",
};

function EclipseBadge({
  color,
  children,
}: {
  color: BadgeColor;
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        "text-[8px] font-semibold uppercase tracking-[0.08em] px-1.5 py-0.5 rounded-sm",
        badgeColors[color],
      )}
    >
      {children}
    </span>
  );
}

/* ─── EclipseCartAction ─────────────────────────────────────── */

function EclipseCartAction({
  product,
  isInStock,
}: {
  product: Product;
  isInStock: number;
}) {
  if (!isInStock) {
    return (
      <StockAlertButton
        productId={product.productId}
        variantId={product.selected_variant.id}
        variant="icon"
      />
    );
  }
  return <ButtonOfCart product={product} />;
}

/* ─── FeaturedProductCard ───────────────────────────────────── */

interface FeaturedCardProps {
  product: Product;
  productUrl: string;
  banner: string;
  isInStock?: number;
  currentCurrency: string;
}

const FeaturedProductCard = React.memo(function FeaturedProductCard({
  product,
  productUrl,
  banner,
  isInStock,
  currentCurrency,
}: FeaturedCardProps) {
  return (
    <Link
      href={productUrl}
      className={cn(
        "group relative block rounded-2xl overflow-hidden border border-border hover:border-primary/40 transition-all duration-400 h-full aspect-14/9 hover:shadow-lg",
      )}
    >
      <AppImage
        key={`${product.productId}-${product.selected_variant?.image || ""}-${banner}`}
        width={200}
        height={100}
        placeholder="blur"
        blurDataURL={product.selected_variant?.image || banner}
        alt={product.title || "Producto destacado"}
        className={cn(
          "absolute inset-0 w-full h-full object-cover min-h-32 transition-transform duration-700 group-hover:scale-105",
          !isInStock ? "grayscale opacity-70" : "",
        )}
        src={[product.selected_variant?.image || "", banner]}
      />

      {/* Gradient */}
      <div className="absolute inset-0 bg-linear-to-t from-black/80 via-black/20 to-transparent" />

      {/* Content */}
      <div className="absolute bottom-0 left-0 right-0 p-5 text-white">
        {/* Top badges */}
        <div className="flex items-center gap-2 mb-2">
          <span className="text-[10px] font-medium px-3 py-1 rounded-full bg-white/15 border border-white/20 backdrop-blur-lg text-white">
            Destacado
          </span>
          {product.coment?.promedio ? (
            <span className="flex items-center gap-1 text-[11px] text-white/80">
              <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
              {product.coment.promedio}
              <span className="text-white/50">({product.coment.total})</span>
            </span>
          ) : null}
          {!isInStock && (
            <span className="text-[10px] px-3 py-1 rounded-full bg-white/15 text-white/60">
              Agotado
            </span>
          )}
          {product.favorito && (
            <span className="text-[10px] px-3 py-1 rounded-full bg-amber-500/25 text-amber-300">
              Popular
            </span>
          )}
        </div>

        {/* Title */}
        <h3 className="font-serif text-2xl font-bold leading-tight mb-1">
          {product.title}
        </h3>

        {/* Description */}
        {product.descripcion && (
          <p className="text-[12px] text-white/65 mb-3 line-clamp-1">
            {cleanDescription(product.descripcion)}
          </p>
        )}

        <FeaturedFooter
          product={product}
          isInStock={isInStock}
          currentCurrency={currentCurrency}
        />
      </div>
    </Link>
  );
});

/* ─── FeaturedFooter ────────────────────────────────────────── */

interface FeaturedFooterProps {
  product: Product;
  isInStock?: number;
  currentCurrency: string;
}

const FeaturedFooter = React.memo(function FeaturedFooter({
  product,
  isInStock,
  currentCurrency,
}: FeaturedFooterProps) {
  const { store, dispatchStore } = useContext(MyContext);

  const productCant = product.selected_variant?.Cant || 0;
  const productStock = product.selected_variant?.stock || 0;
  const displayPrice = useMemo(
    () => getVariantBasePrice(product.selected_variant),
    [product.selected_variant],
  );
  const old_price = product.selected_variant?.old_price;
  const currencyDisabled = !!product.selected_variant?.currencyDisabled;
  const isDisabled =
    (store.stocks && productCant >= productStock) || currencyDisabled;

  const handleIncrement = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault();
      if (isDisabled) return;
      ScrollTo(product.productId, 120);
      dispatchStore({
        type: "AddCart",
        payload: JSON.stringify({
          ...product,
          selected_variant: repriceVariantForQuantity(
            product.selected_variant,
            productCant + 1,
          ),
        }),
      });
    },
    [dispatchStore, product, productCant, isDisabled],
  );

  const handleDecrement = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault();
      dispatchStore({
        type: "AddCart",
        payload: JSON.stringify({
          ...product,
          selected_variant: repriceVariantForQuantity(
            product.selected_variant,
            Math.max(0, productCant - 1),
          ),
        }),
      });
    },
    [dispatchStore, product, productCant],
  );

  return (
    <div className="flex items-center justify-between">
      {/* Price block */}
      <ProductPrice
        price={displayPrice}
        old_price={old_price}
        currency={currentCurrency}
        size="lg"
        onDark
        unavailable={currencyDisabled}
      />

      {/* Cart controls */}
      {currencyDisabled ? (
        <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 border border-white/20 text-white/40 text-sm">
          <TbShoppingCartOff className="size-4" />
          No disponible
        </div>
      ) : !isInStock ? (
        <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 border border-white/20 text-white/40 text-sm">
          <TbShoppingCartOff className="size-4" />
          Agotado
        </div>
      ) : (
        <div className="flex items-center rounded-full overflow-hidden bg-white/15 border border-white/30 backdrop-blur-lg">
          {productCant > 0 && (
            <>
              <button
                type="button"
                onClick={handleDecrement}
                className="flex items-center px-4 py-2 text-white text-sm hover:bg-white/15 transition-colors"
                aria-label={
                  productCant === 1
                    ? "Eliminar del carrito"
                    : "Reducir cantidad"
                }
              >
                {productCant === 1 ? (
                  <FaRegTrashCan className="size-4" />
                ) : (
                  <TbShoppingCartMinus className="size-4" />
                )}
              </button>
              <span className="text-white text-sm font-medium px-1 min-w-5 text-center">
                {productCant}
              </span>
            </>
          )}
          <button
            type="button"
            onClick={handleIncrement}
            disabled={!!isDisabled}
            className="flex items-center gap-2 px-4 py-2 text-white text-sm hover:bg-white/15 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            aria-label="Agregar al carrito"
          >
            <Plus className="size-4" />
            {productCant === 0 && "Agregar"}
          </button>
        </div>
      )}
    </div>
  );
});

/* ─── Helpers ───────────────────────────────────────────────── */

/**
 * Limpia el formato raro del campo descripcion que viene del backend:
 * {"Yogurt Natural ", " Topin"} → "Yogurt Natural, Topin"
 */
function cleanDescription(raw?: string | null): string {
  if (!raw) return "";
  return raw
    .replace(/[{}"]/g, "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .join(" · ");
}
