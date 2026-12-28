"use client";

import React from "react";
import Link from "next/link";
import { Star } from "lucide-react";
import { motion } from "framer-motion";
import type { Product as ProductInterface } from "@/types/domains/catalog";
import EclipseTag from "./EclipseTag";
import CompareToggle from "@/components/catalogo_UI/compare/CompareToggle";
import ShareProductDrawer from "./ShareProductDrawer";
import ProductBreadcrumbs from "./ProductBreadcrumbs";
import { logoApp } from "@/lib/core/image";
import { fixMojibake } from "./productDetailUtils";
import { formatAmount } from "@/lib/pricing/currency";

interface ProductSummaryProps {
  product: ProductInterface;
  id: string;
  storeSlug: string;
  tags: unknown[];
  activeVariantId?: string | null;
  currencyIsDisabled: boolean;
  currentCurrency: string;
  effectivePrice: number;
  effectiveOldPrice: number;
  discountPct: number | null;
  cartTitle: string;
  infoSections: NonNullable<ProductInterface["info_sections"]>;
  links: { name: string; link: string }[];
}

export default function ProductSummary({
  product,
  id,
  storeSlug,
  tags,
  activeVariantId,
  currencyIsDisabled,
  currentCurrency,
  effectivePrice,
  effectiveOldPrice,
  discountPct,
  cartTitle,
  infoSections,
  links,
}: ProductSummaryProps) {
  return (
    <>
<div className="flex items-center justify-between gap-2">
  <div className="min-w-0 flex-1">
    <ProductBreadcrumbs items={links} />
  </div>
  <div className="flex shrink-0 items-center">
    <Link
      href={`/t/${storeSlug}/producto/${product.product_id}/coment`}
      prefetch={false}
      aria-label="Ver comentarios y calificaciones"
      className="flex items-center gap-1.5 hover:opacity-70 transition-opacity"
    >
      <div className="flex gap-0.5">
        {[...Array(5)].map((_, i) => (
          <Star
            key={i}
            className={`w-3.5 h-3.5 ${
              i < Math.floor(product.coment?.promedio || 0)
                ? "fill-amber-400 text-amber-400"
                : "text-product"
            }`}
          />
        ))}
      </div>
    </Link>
  </div>
</div>

{tags.length > 0 && (
  <div className="flex flex-wrap gap-1.5">
    {tags.map((tag, idx) => (
      <EclipseTag key={idx}>{String(tag)}</EclipseTag>
    ))}
  </div>
)}

<motion.div
  key={activeVariantId ?? "price-default"}
  initial={{ opacity: 0, y: 6 }}
  animate={{ opacity: 1, y: 0 }}
  transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
  className="flex items-center justify-between gap-2"
>
  <div className="flex min-w-0 flex-wrap items-end gap-x-2 gap-y-1">
    {currencyIsDisabled ? (
      <span className="text-sm font-medium text-muted-foreground">
        No disponible en {currentCurrency}
      </span>
    ) : !product.for_sale ? (
      <span className="text-sm font-medium text-muted-foreground">
        No disponible para compra
      </span>
    ) : (
      <>
        <span className="eclipse-title text-[28px] font-bold leading-none sm:text-[32px]">
          ${formatAmount(effectivePrice)}
        </span>
        <span className="text-sm mb-1">{currentCurrency}</span>
        {effectiveOldPrice > effectivePrice && (
          <>
            <span className="text-sm text-rose-500 line-through mb-1">
              ${effectiveOldPrice}
            </span>
            <span className="mb-1 text-[10px] font-semibold bg-rose-100 text-rose-600 px-2 py-0.5 rounded-full">
              {" "}
              -{discountPct}% OFF
            </span>
          </>
        )}
      </>
    )}
  </div>
  <div className="flex items-center gap-1">
    <CompareToggle
      variant="button"
      productId={product.product_id || id}
      title={product.title}
    />
    <ShareProductDrawer
      title={cartTitle}
      descripcion={fixMojibake(product.description)}
      price={effectivePrice}
      oldPrice={effectiveOldPrice}
      currency={currentCurrency}
      image={product.selected_variant?.image || logoApp}
      url={`/t/${encodeURIComponent(storeSlug || "")}/producto/${encodeURIComponent(product.product_id || id)}`}
      sections={infoSections}
    />
  </div>
</motion.div>
    </>
  );
}
