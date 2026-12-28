"use client";

import { useCallback, useMemo, useState } from "react";
import type { ProductVariant } from "@/types/domains/catalog";
import {
  findVariantByAttributes,
  getVisibleAttributes,
  groupVariantsByAttribute,
} from "@/lib/cart/variantUtils";
import {
  isProductVariantSelectionValid,
  pickInitialVariant,
} from "@/lib/catalog/variant-selection";

export type ProductVariantMode = "default" | "custom";

interface SelectionState {
  sourceVariants: ProductVariant[] | undefined;
  scopeKey: string;
  value: Record<string, unknown>;
}

interface ModeState {
  sourceVariants: ProductVariant[] | undefined;
  scopeKey: string;
  value: ProductVariantMode;
}

/**
 * Keeps selection state scoped to the product/variant source. When the route
 * changes, the initial selection is derived during render instead of syncing
 * it through an effect and causing an avoidable cascading render.
 */
export function useProductVariants(
  variants: ProductVariant[] | undefined,
  scopeKey: string,
) {
  const visibleVariants = useMemo(
    () => (variants ?? []).filter((variant) => variant.sold_out !== false),
    [variants],
  );

  const initialSelection = useMemo(() => {
    const initial = pickInitialVariant(visibleVariants);
    return initial ? getVisibleAttributes(initial) : {};
  }, [visibleVariants]);

  const [selectionState, setSelectionState] = useState<SelectionState>(() => ({
    sourceVariants: variants,
    scopeKey,
    value: initialSelection,
  }));

  const selectionMatchesCurrentSource =
    selectionState.sourceVariants === variants &&
    selectionState.scopeKey === scopeKey;
  const attrSelection = selectionMatchesCurrentSource
    ? selectionState.value
    : initialSelection;

  const updateSelection = useCallback(
    (value: Record<string, unknown>) => {
      setSelectionState({ sourceVariants: variants, scopeKey, value });
    },
    [variants, scopeKey],
  );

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

  const [modeState, setModeState] = useState<ModeState>(() => ({
    sourceVariants: variants,
    scopeKey,
    value: "default",
  }));

  const modeMatchesCurrentSource =
    modeState.sourceVariants === variants && modeState.scopeKey === scopeKey;
  const mode: ProductVariantMode =
    Object.keys(attrSelection).length > 0
      ? "custom"
      : modeMatchesCurrentSource
        ? modeState.value
        : "default";

  const setMode = useCallback(
    (value: ProductVariantMode) => {
      setModeState({ sourceVariants: variants, scopeKey, value });
    },
    [variants, scopeKey],
  );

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
    updateSelection({});
    setMode("default");
  }, [updateSelection, setMode]);

  const handleAttrChange = useCallback(
    (key: string, value: unknown) => {
      const nextSelection = { ...attrSelection, [key]: value };
      const matched = findVariantByAttributes(visibleVariants, nextSelection);
      updateSelection(
        matched ? getVisibleAttributes(matched) : nextSelection,
      );
    },
    [attrSelection, visibleVariants, updateSelection],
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
