"use client";

import { useCallback, useMemo, type Dispatch, type SetStateAction } from "react";
import { toast } from "sonner";
import type { AppState } from "@/types/InitialStatus";
import type { Product, ProductVariant } from "@/types/domains/catalog";
import type { Current } from "@/types/domains/pricing";
import type { AppAction } from "@/reducer/reducerGeneral";
import type { CurrencyValue } from "@/context/domains";
import { convertAndRoundCurrency, resolveForcedPrice } from "@/lib/pricing/currency";
import { convertQuantityDiscount } from "@/lib/cart/discountUtils";
import { getCurrencyConversionFactor, isCurrencyDisabled } from "@/lib/pricing/domainCurrency";

export function useCurrencyDomain(
  store: AppState,
  dispatchStore: Dispatch<AppAction>,
  sourceLines: Product[],
  setSourceLines: Dispatch<SetStateAction<Product[]>>,
): CurrencyValue {
const selectedCurrency = useMemo(
    () => store.monedas.find((currency) => currency.defecto) ?? store.monedas[0] ?? null,
    [store.monedas],
  );

  const convertVariant = useCallback(
    (variant: ProductVariant, sourceCurrencyId: number | null): ProductVariant => {
      if (!selectedCurrency) return variant;
      const source = store.monedas.find((currency) => currency.id === sourceCurrencyId) ?? selectedCurrency;
      const sourceRate = Number(source.valor ?? 1) || 1;
      const targetRate = Number(selectedCurrency.valor ?? 1) || 1;
      const factor = getCurrencyConversionFactor(sourceRate, targetRate);
      const resolve = (value: number | null | undefined) =>
        resolveForcedPrice(
          Number(value ?? 0), sourceRate, targetRate,
          variant.force_price, selectedCurrency.id,
        );
      return {
        ...variant,
        price: resolve(variant.price),
        old_price: resolve(variant.old_price),
        basePrice: resolve(variant.basePrice ?? variant.price),
        purchase_price: convertAndRoundCurrency(variant.purchase_price ?? 0, sourceRate, targetRate),
        packaging: convertAndRoundCurrency(variant.packaging ?? 0, sourceRate, targetRate),
        quantity_discounts: variant.quantity_discounts?.map((rule) => convertQuantityDiscount(rule, factor)) ?? [],
        currencyDisabled: isCurrencyDisabled(variant.force_price, selectedCurrency.id),
      };
    },
    [selectedCurrency, store.monedas],
  );

  const convertProduct = useCallback(
    (product: Product): Product => {
      const variants = (product.variants ?? []).map((variant) =>
        convertVariant(variant, product.default_currency_id),
      );
      const selectedSource =
        product.variants?.find((variant) => variant.id === product.selected_variant?.id) ??
        product.selected_variant;
      const selected_variant = selectedSource
        ? convertVariant(selectedSource, product.default_currency_id)
        : product.selected_variant;
      return {
        ...product,
        default_currency_id: selectedCurrency?.id ?? product.default_currency_id,
        variants,
        selected_variant,
      };
    },
    [convertVariant, selectedCurrency],
  );

  const selectCurrency = useCallback(
    (id: number) => {
      if (!store.monedas.some((currency) => currency.id === id)) return;
      if (store.monedas.find((currency) => currency.defecto)?.id === id) return;
      dispatchStore({ type: "ChangeCurrent", payload: id });
      const removed = sourceLines.filter(
        (line) => line.selected_variant?.force_price?.[String(id)]?.mode === "disabled",
      );
      if (removed.length > 0) {
        setSourceLines((current) => current.filter(
          (line) => line.selected_variant?.force_price?.[String(id)]?.mode !== "disabled",
        ));
        toast.error(
          removed.length === 1
            ? "Un producto se quitó del carrito porque no se vende en esa moneda."
            : removed.length + " productos se quitaron del carrito porque no se venden en esa moneda.",
        );
      }
    },
    [store.monedas, dispatchStore, sourceLines],
  );

  const currency = useMemo<CurrencyValue>(
    () => ({
      currencies: store.monedas, selectedCurrencyId: selectedCurrency?.id ?? null,
      selectedCurrency, selectCurrency, convertProduct, convertVariant,
    }),
    [store.monedas, selectedCurrency, selectCurrency, convertProduct, convertVariant],
  );
  return currency;
}
