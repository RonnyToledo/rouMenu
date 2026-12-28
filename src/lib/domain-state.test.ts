import test from "node:test";
import assert from "node:assert/strict";

import {
  getCartLineKey,
  getSafeQuantity,
  mergeCartLine,
} from "./cart/domainCart.ts";
import {
  normalizeCompareIds,
  setCompareSlotId,
  swapCompareIds,
  toggleCompareId,
} from "./compare/domainCompare.ts";
import {
  getCurrencyConversionFactor,
  isCurrencyDisabled,
} from "./pricing/domainCurrency.ts";
import { smartRound } from "./pricing/rounding.ts";
import { pickInitialVariant } from "./catalog/initial-variant.ts";
import { isProductVariantSelectionValid } from "./cart/variantUtils.ts";
import type { ProductVariant } from "@/types/domains/catalog";

test("cart: default variant keeps the legacy product key", () => {
  assert.equal(
    getCartLineKey("product-1", { id: "default", default_variant: true }),
    "product-1",
  );
  assert.equal(
    getCartLineKey("product-1", { id: "custom", default_variant: false }),
    "product-1:custom",
  );
});

test("cart: quantities are finite, positive integers", () => {
  assert.equal(getSafeQuantity("3.9"), 3);
  assert.equal(getSafeQuantity(-2), 0);
  assert.equal(getSafeQuantity(Number.NaN), 0);
  assert.equal(getSafeQuantity("not-a-number"), 0);
});

test("cart: updating one variant preserves other variant lines", () => {
  const lines = [
    { product_id: "p1", selected_variant: { id: "default", default_variant: true, Cant: 1 } },
    { product_id: "p1", selected_variant: { id: "blue", default_variant: false, Cant: 2 } },
    { product_id: "p2", selected_variant: { id: "default", default_variant: true, Cant: 1 } },
  ];
  const updated = mergeCartLine(lines, {
    product_id: "p1",
    selected_variant: { id: "blue", default_variant: false, Cant: 4 },
  });
  assert.equal(updated.length, 3);
  assert.equal(updated.find((line) => line.selected_variant?.id === "blue")?.selected_variant?.Cant, 4);
  assert.equal(updated.find((line) => line.product_id === "p2")?.selected_variant?.Cant, 1);
});

test("cart: zero quantity removes only the matching line", () => {
  const lines = [
    { product_id: "p1", selected_variant: { id: "default", default_variant: true, Cant: 1 } },
    { product_id: "p1", selected_variant: { id: "blue", default_variant: false, Cant: 2 } },
  ];
  const updated = mergeCartLine(lines, {
    product_id: "p1",
    selected_variant: { id: "blue", default_variant: false, Cant: 0 },
  });
  assert.equal(updated.length, 1);
  assert.equal(updated[0].selected_variant?.id, "default");
});

test("compare: selections are unique and limited to two without catalog filtering", () => {
  assert.deepEqual(normalizeCompareIds(["p1", "p1", "p2", "p3"]), ["p1", "p2"]);
  assert.deepEqual(toggleCompareId(["p1", "p2"], "p3"), ["p1", "p3"]);
  assert.deepEqual(toggleCompareId(["p1", "p2"], "p1"), ["p2"]);
});

test("compare: replacing slots and swapping preserve the two-slot contract", () => {
  assert.deepEqual(setCompareSlotId(["p1", "p2"], 0, "p3"), ["p3", "p2"]);
  assert.deepEqual(setCompareSlotId(["p1", "p2"], 1, null), ["p1"]);
  assert.deepEqual(swapCompareIds(["p1", "p2"]), ["p2", "p1"]);
  assert.deepEqual(swapCompareIds(["p1"]), ["p1"]);
});

test("currency: conversion factor is source rate divided by target rate", () => {
  assert.equal(getCurrencyConversionFactor(2, 4), 0.5);
  assert.equal(getCurrencyConversionFactor(0, 4), 0.25);
});

test("currency: disabled override applies only to the selected currency", () => {
  const forcePrice = {
    "1": { mode: "default" as const },
    "2": { mode: "disabled" as const },
  };
  assert.equal(isCurrencyDisabled(forcePrice, 2), true);
  assert.equal(isCurrencyDisabled(forcePrice, 1), false);
  assert.equal(isCurrencyDisabled(forcePrice, null), false);
});


test("pricing: decimal rounding uses half-up without binary floating-point drift", () => {
  assert.equal(smartRound(1.005), 1.01);
  assert.equal(smartRound(2.675), 2.68);
  assert.equal(smartRound(12.344), 12.34);
});


test("variants: initial selection prefers an available default variant", () => {
  const variants = [
    { id: "custom", default_variant: false, stock: 9 },
    { id: "default", default_variant: true, stock: 2 },
  ];
  assert.equal(pickInitialVariant(variants)?.id, "default");
});

test("variants: initial selection falls back to available stock, then default, then first", () => {
  assert.equal(
    pickInitialVariant([
      { id: "out-of-stock-default", default_variant: true, stock: 0 },
      { id: "available-custom", default_variant: false, stock: 3 },
    ])?.id,
    "available-custom",
  );
  assert.equal(
    pickInitialVariant([
      { id: "out-of-stock-default", default_variant: true, stock: 0 },
      { id: "out-of-stock-custom", default_variant: false, stock: 0 },
    ])?.id,
    "out-of-stock-default",
  );
  assert.equal(pickInitialVariant([]), undefined);
});


test("variants: only in-stock variants satisfy the selected attribute combination", () => {
  const makeVariant = (
    id: string,
    attributes: ProductVariant["attributes"],
    stock: number,
  ): ProductVariant => ({
    id,
    product_id: "product-1",
    label: null,
    attributes,
    price: 10,
    old_price: 0,
    purchase_price: 0,
    basePrice: 10,
    stock,
    image: null,
    color: null,
    default_variant: false,
    packaging: null,
    created_at: "",
    updated_at: "",
    Cant: 0,
  });

  const variants = [
    makeVariant("blue-s", { color: "Azul", size: "S" }, 4),
    makeVariant("blue-m", { color: "Azul", size: "M" }, 0),
    makeVariant("red-s", { color: "Rojo", size: "S" }, 2),
  ];

  assert.equal(
    isProductVariantSelectionValid(variants, { color: "Azul", size: "S" }),
    true,
  );
  assert.equal(
    isProductVariantSelectionValid(variants, { color: "Azul", size: "M" }),
    false,
  );
  assert.equal(
    isProductVariantSelectionValid(variants, { color: "Verde" }),
    false,
  );
});
