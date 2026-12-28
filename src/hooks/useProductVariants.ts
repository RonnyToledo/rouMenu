"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { ProductVariant } from "@/types/domains/catalog";
import {
  findVariantByAttributes,
  getVisibleAttributes,
  groupVariantsByAttribute,
} from "@/lib/cart/variantUtils";
import { isProductVariantSelectionValid } from "@/lib/catalog/variant-selection";
import { pickInitialVariant } from "@/lib/catalog/variant-selection";

export type ProductVariantMode = "default" | "custom";

export function useProductVariants(variants: ProductVariant[] | undefined) {
  const visibleVariants = useMemo(
    () => (variants ?? []).filter((variant) => variant.sold_out !== false),
    [variants],
  );

  const [attrSelection, setAttrSelection] = useState<Record<string, unknown>>(
    () => {
      const initial = pickInitialVariant(visibleVariants);
      return initial ? getVisibleAttributes(initial) : {};
    },
  );

  useEffect(() => {
    const initial = pickInitialVariant(visibleVariants);
    if (initial) setAttrSelection(getVisibleAttributes(initial));
  }, [visibleVariants]);

  const secondaryVariants = useMemo(
    () => visibleVariants.filter((variant) => !variant.default_variant),
    [visibleVariants],
  );
  const hasRealVariants = visibleVariants.length > 1;
  const hasSecondaryVariants = secondaryVariants.length > 0;

  const groupedAttributes = useMemo(
    () => groupVariantsByAttribute(secondaryVariants),
    [secondaryVariants],
  );

  const [mode, setMode] = useState<ProductVariantMode>("default");

  useEffect(() => {
    setMode(
      Object.keys(attrSelection).length === 0 ? "default" : "custom",
    );
  }, [attrSelection]);

  const activeVariant = useMemo(() => {
    if (visibleVariants.length === 0) return null;

    if (Object.keys(attrSelection).length === 0) {
      const defaultVariant = visibleVariants.find(
        (variant) => variant.default_variant && (variant.stock ?? 0) > 0,
      );
      if (defaultVariant) return defaultVariant;
    }

    const matched = findVariantByAttributes(visibleVariants, attrSelection);
    if (matched) return matched;

    return (
      visibleVariants.find((variant) => (variant.stock ?? 0) > 0) ??
      visibleVariants[0]
    );
  }, [visibleVariants, attrSelection]);

  const handleSelectDefault = useCallback(() => {
    setAttrSelection({});
    setMode("default");
  }, []);

  const handleAttrChange = useCallback(
    (key: string, value: unknown) => {
      const nextSelection = { ...attrSelection, [key]: value };
      const matched = findVariantByAttributes(visibleVariants, nextSelection);
      setAttrSelection(
        matched ? getVisibleAttributes(matched) : nextSelection,
      );
    },
    [attrSelection, visibleVariants],
  );

  const currentSelectionValid = useMemo(
    () => isProductVariantSelectionValid(visibleVariants, attrSelection),
    [visibleVariants, attrSelection],
  );

  return {
    visibleVariants,
    attrSelection,
    mode,
    setMode,
    activeVariant,
    hasRealVariants,
    hasSecondaryVariants,
    groupedAttributes,
    handleSelectDefault,
    handleAttrChange,
    currentSelectionValid,
  };
}
