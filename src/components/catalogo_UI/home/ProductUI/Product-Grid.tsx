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
import VariantImageCarousel from "./variantImageCarousel";
import { Button } from "@/components/ui/button";
import { ProductPrice } from "./ProductPrice";
import CompareToggle from "@/components/catalogo_UI/compare/CompareToggle";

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

  const isNew = useMemo(
    () => isNewProduct(product.created_at),
    [product.created_at],
  );
  const currentCurrency = useMemo(
    () =>
      store.monedas.find((m) => m.id === product.default_currency_id)?.nombre ||
      "",
    [store.monedas, product.default_currency_id],
  );
  const displayPrice = useMemo(
    () => getVariantBasePrice(product.selected_variant),
    [product.selected_variant],
  );
  const variantCount = product.variants_count ?? product.variants.length;
  // Imágenes de la variante: principal + secundarias (máx. 3).
  const variantImages = useMemo(() => {
    const v = product.selected_variant;
    if (!v) return [];
    const list = [v.image, ...(v.secondary_images ?? [])].filter(
      (x): x is string => typeof x === "string" && x.trim() !== "",
    );
    return Array.from(new Set(list));
  }, [product.selected_variant]);
  const old_price = product.selected_variant?.old_price;
  const pct = discountPct(displayPrice, old_price);
  const isInStock = product.selected_variant?.stock || 0;
  const currencyDisabled = !!product.selected_variant?.currencyDisabled;
  const needsProductPage = useMemo(() => variantCount > 1, [variantCount]);
  const hasMultipleVariants = variantCount > 1;
  const hasVolumeDiscount =
    (product.selected_variant?.quantity_discounts?.length ?? 0) > 0;
  const hasBadges = isNew || !!product.favorite || hasVolumeDiscount;

  const productUrl = useMemo(
    () => `/t/${store.slug}/producto/${product.product_id}`,
    [store.slug, product.product_id],
  );
  const handleNavigateToProduct = useCallback(() => {
    router.push(productUrl);
  }, [router, productUrl]);

  /* ── Featured card ── */
  if (featured) {
    return (
      <motion.div
        id={product.product_id}
        className="relative col-span-2 row-span-2"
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
        {store.feature_flags?.product_comparison === true ? (
          <CompareToggle
            productId={product.product_id}
            title={product.title}
            className="absolute right-3 top-3"
          />
        ) : null}
      </motion.div>
    );
  }

  /* ── Image aspect ── */
  // Solo "masonry" respeta la proporción original, y dentro de un rango:
  // entre 4:3 (75cqw) y 3:4 (133cqw). Lo que se salga se recorta.
  const isMasonry = store.edit.catalog_layout === "masonry";
  const imgAspect = cn(
    "block w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]",
    isMasonry ? "h-auto min-h-[75cqw] max-h-[133cqw]" : "aspect-square h-auto",
    !isInStock || currencyDisabled ? "grayscale opacity-60" : "",
  );

  /* ── Outer wrapper ── */
  const wrapperCls = cn("group relative");

  const { label: stockLabel, cls: stockCls } = stockChip(
    isInStock,
    store.stock_enabled,
  );
  const { label: currencyLabel, cls: currencyCls } = currencyDisabled
    ? {
        label: "No disp. en tu moneda",
        cls: "bg-neutral-900/70 text-neutral-200 backdrop-blur-lg",
      }
    : { label: "", cls: "" };

  return (
    <motion.div
      id={product.product_id}
      className={wrapperCls}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.15 + i * 0.05, duration: 0.4, ease: "easeOut" }}
    >
      {store.feature_flags?.product_comparison === true ? (
        <CompareToggle
          productId={product.product_id}
          title={product.title}
          className="absolute right-1.5 top-1.5 z-10 size-8"
        />
      ) : null}

      {/* ── Image block ── */}
      <Link
        href={productUrl}
        prefetch={false}
        className="@container relative block shrink-0 overflow-hidden rounded-lg bg-secondary"
      >
        <AppImage
          key={`${product.product_id}-${product.selected_variant?.image || ""}-${banner}`}
          width={400}
          height={400}
          sizes="(min-width: 1280px) 320px, (min-width: 640px) 33vw, 50vw"
          alt={product.title || `Producto ${i}`}
          className={imgAspect}
          src={[product.selected_variant?.image || "", banner]}
        />
        {variantImages.length > 1 && (
          <VariantImageCarousel
            images={variantImages}
            alt={product.title || `Producto ${i}`}
          />
        )}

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
              "absolute top-2 left-2 rounded-full px-2 py-1 text-[10px] font-medium uppercase tracking-wide",
              currencyCls,
            )}
          >
            {currencyLabel}
          </span>
        ) : (
          stockLabel && (
            <span
              className={cn(
                "absolute top-2 left-2 rounded-full px-2 py-1 text-[10px] font-medium uppercase tracking-wide",
                stockCls,
              )}
            >
              {stockLabel}
            </span>
          )
        )}

        {/* Rating badge */}
        {product.coment?.promedio ? (
          <span className="absolute top-2 right-11 flex items-center gap-1 rounded-full bg-black/55 px-2 py-1 text-[10px] text-white backdrop-blur-lg">
            <Star className="w-2.5 h-2.5 fill-amber-400 text-amber-400" />
            {product.coment.promedio}
          </span>
        ) : null}

        {/* Discount badge */}
        {pct ? (
          <span className="absolute bottom-2 left-2 rounded-full bg-rose-500/85 px-2 py-1 text-[10px] font-medium text-white backdrop-blur-lg">
            -{pct}%
          </span>
        ) : null}

        {/* Category badge */}
        {categoryName && (
          <span className="absolute bottom-2 right-2 rounded-full bg-black/40 px-2 py-1 text-[10px] font-medium uppercase tracking-wider text-white/90 backdrop-blur-sm">
            {categoryName}
          </span>
        )}
      </Link>

      {/* ── Content block ── */}
      <div className="flex min-w-0 flex-1 flex-col justify-between gap-1 p-1.5 pt-2 md:gap-1.5 md:p-3">
        {/* Variants pill */}
        {hasMultipleVariants && (
          <span className="self-start rounded-full bg-secondary px-2 py-0.5 text-[10px] font-medium leading-tight text-muted-foreground">
            {variantCount} variantes
          </span>
        )}

        {/* Title */}
        <Link href={productUrl} prefetch={false}>
          <h4
            className={cn(
              "line-clamp-2 font-serif text-[15px] font-normal leading-snug tracking-tight text-foreground md:text-base",
              "group-hover:text-primary transition-colors duration-200",
            )}
          >
            {product.title}
          </h4>
        </Link>

        {/* Description */}
        {!store?.edit?.minimalista && product.description && (
          <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground md:text-sm">
            {cleanDescription(product.description)}
          </p>
        )}

        {/* Badges row */}
        {hasBadges && (
          <div className="flex flex-wrap gap-1">
            {isNew && <EclipseBadge color="red">Nuevo</EclipseBadge>}
            {product.favorite && (
              <EclipseBadge color="caramel">Popular</EclipseBadge>
            )}
            {hasVolumeDiscount ? (
              <EclipseBadge color="teal">Precio por volumen</EclipseBadge>
            ) : null}
          </div>
        )}

        {/* Price + CTA */}
        <div className="flex items-center justify-between mt-auto pt-1 min-h-9">
          {product.for_sale ? (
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

          {store?.cart_enabled &&
            product.for_sale &&
            !currencyDisabled &&
            (needsProductPage ? (
              <Button
                type="button"
                onClick={handleNavigateToProduct}
                aria-label={`Ver opciones de compra de ${product.title}`}
                className={cn(
                  "size-9 flex items-center bg-primary justify-center shrink-0 rounded-full",
                  "text-primary-foreground transition-colors duration-200 hover:bg-primary/90",
                )}
              >
                <TbShoppingCart className="size-4" />
              </Button>
            ) : (
              <EclipseCartAction
                product={product}
                isInStock={isInStock}
                stockAlertsEnabled={store.feature_flags?.stock_alerts === true}
              />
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
        "text-[10px] font-semibold uppercase tracking-[0.08em] px-1.5 py-0.5 rounded-sm",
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
  stockAlertsEnabled,
}: {
  product: Product;
  isInStock: number;
  stockAlertsEnabled: boolean;
}) {
  if (!isInStock) {
    if (!stockAlertsEnabled) {
      return <span className="px-2 text-xs text-muted-foreground">Agotado</span>;
    }
    return (
      <StockAlertButton
        productId={product.product_id}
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
  // Imágenes de la variante: principal + secundarias (máx. 3).
  const variantImages = useMemo(() => {
    const v = product.selected_variant;
    if (!v) return [];
    const list = [v.image, ...(v.secondary_images ?? [])].filter(
      (x): x is string => typeof x === "string" && x.trim() !== "",
    );
    return Array.from(new Set(list));
  }, [product.selected_variant]);

  return (
    <Link
      href={productUrl}
      prefetch={false}
      className={cn(
        "group relative block rounded-2xl overflow-hidden border border-border hover:border-primary/40 transition duration-200 h-full aspect-14/9 hover:shadow-lg",
      )}
    >
      <AppImage
        key={`${product.product_id}-${product.selected_variant?.image || ""}-${banner}`}
        width={800}
        height={514}
        sizes="(min-width: 1280px) 640px, (min-width: 640px) 66vw, 100vw"
        alt={product.title || "Producto destacado"}
        className={cn(
          "absolute inset-0 w-full h-full object-cover min-h-32 transition-transform duration-700 group-hover:scale-105",
          !isInStock ? "grayscale opacity-70" : "",
        )}
        src={[product.selected_variant?.image || "", banner]}
      />
      {variantImages.length > 1 && (
        <VariantImageCarousel
          images={variantImages}
          alt={product.title || "Producto destacado"}
        />
      )}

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
          {product.favorite && (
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
        {product.description && (
          <p className="text-[12px] text-white/65 mb-3 line-clamp-1">
            {cleanDescription(product.description)}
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
    (store.stock_enabled && productCant >= productStock) ||
    currencyDisabled ||
    product.for_sale === false;

  const handleIncrement = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault();
      if (isDisabled) return;
      ScrollTo(product.product_id, 120);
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
      {product.for_sale ? (
        <ProductPrice
          price={displayPrice}
          old_price={old_price}
          currency={currentCurrency}
          size="lg"
          onDark
          unavailable={currencyDisabled}
        />
      ) : (
        <span className="text-sm font-medium text-white/80">
          No disponible para compra
        </span>
      )}

      {/* Cart controls */}
      {!product.for_sale ? (
        productCant > 0 ? (
          <div className="flex items-center gap-2 rounded-full bg-white/10 px-2 py-1 text-white">
            <button
              type="button"
              onClick={handleDecrement}
              className="flex size-9 items-center justify-center rounded-full hover:bg-white/15"
              aria-label={
                productCant === 1 ? "Eliminar del carrito" : "Reducir cantidad"
              }
            >
              {productCant === 1 ? (
                <FaRegTrashCan className="size-4" />
              ) : (
                <TbShoppingCartMinus className="size-4" />
              )}
            </button>
            <span className="min-w-5 text-center text-sm font-medium">
              {productCant}
            </span>
          </div>
        ) : (
          <div className="flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-sm text-white/60">
            <TbShoppingCartOff className="size-4" />
            No disponible
          </div>
        )
      ) : currencyDisabled ? (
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
 * Limpia el formato raro del campo description que viene del backend:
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
