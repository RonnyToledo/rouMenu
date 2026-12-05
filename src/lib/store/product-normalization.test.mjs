import assert from "node:assert/strict";
import test from "node:test";
import {
  isPublicCatalogProduct,
  normalizeProductCatalogFields,
} from "./product-normalization.ts";

test("normalizes catalog aliases, flags, characteristics, info sections and combos", () => {
  const product = normalizeProductCatalogFields({
    product_id: "product-1",
    title: "Producto",
    description: "Descripción",
    category_id: "category-1",
    visible: "true",
    for_sale: "false",
    favorite: true,
    default_currency_id: "2",
    sort_order: "4",
    characteristics: "[]",
    caracteristicas: ["Vegano", "Sin gluten"],
    info_sections: '[{"label":"Detalles","content":"Contenido"}]',
    product_combos: [{ related_id: "product-2" }],
  });

  assert.equal(product.visible, true);
  assert.equal(product.for_sale, false);
  assert.equal(product.venta, false);
  assert.equal(product.favorite, true);
  assert.equal(product.favorito, true);
  assert.equal(product.default_currency_id, 2);
  assert.equal(product.category_id, "category-1");
  assert.deepEqual(product.characteristics, ["Vegano", "Sin gluten"]);
  assert.deepEqual(product.caracteristicas, ["Vegano", "Sin gluten"]);
  assert.deepEqual(product.info_sections, [
    { label: "Detalles", content: "Contenido" },
  ]);
  assert.deepEqual(product.combos, [
    { related_id: "product-2", product_id: "product-2" },
  ]);
});

test("parses JSON characteristics without exposing bracket characters as tags", () => {
  assert.deepEqual(
    normalizeProductCatalogFields({
      characteristics: '"[]"',
      caracteristicas: [],
    }).characteristics,
    [],
  );
  assert.deepEqual(
    normalizeProductCatalogFields({ characteristics: '["Hecho a mano"]' })
      .characteristics,
    ["Hecho a mano"],
  );
});

test("filters hidden and not-yet-published products from public catalogs", () => {
  const now = Date.parse("2026-12-04T12:00:00.000Z");

  assert.equal(isPublicCatalogProduct({ visible: true }, now), true);
  assert.equal(isPublicCatalogProduct({ visible: false }, now), false);
  assert.equal(
    isPublicCatalogProduct(
      { visible: true, publish_at: "2026-12-04T13:00:00Z" },
      now,
    ),
    false,
  );
  assert.equal(
    isPublicCatalogProduct(
      { visible: true, publish_at: "2026-12-04T11:00:00Z" },
      now,
    ),
    true,
  );
});
