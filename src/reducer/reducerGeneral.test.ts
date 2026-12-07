import test from "node:test";
import assert from "node:assert/strict";

import { reducerStore } from "./reducerGeneral";

const makeState = () => ({
  sitioweb: "demo-shop",
  products: [
    {
      productId: "p1",
      title: "Producto 1",
      visible: true,
      comparar: false,
      caracteristicas: [],
      id: 1,
      order: 1,
      visitas: 0,
      venta: true,
      default_moneda: 1,
      coment: {
        porEstrellas: { "0": 0, "1": 0, "2": 0, "3": 0, "4": 0, "5": 0 },
        promedio: 0,
        total: 0,
      },
      variants: [],
      selected_variant: {
        id: "v1",
        label: "Base",
        default_variant: true,
        default: true,
        stock: 5,
        price: 100,
        oldPrice: 120,
        embalaje: 0,
        Cant: 0,
      },
    },
  ],
  moneda: [],
  envios: [],
  comentarios: {
    porEstrellas: { "0": 0, "1": 0, "2": 0, "3": 0, "4": 0, "5": 0 },
    promedio: 0,
    total: 0,
  },
  compras: [],
  afiliate: "",
  compraUUID: "",
});

test("HydrateCart descarta productos sin stock válido o expirados", () => {
  const state = makeState();
  const next = reducerStore(state as Parameters<typeof reducerStore>[0], {
    type: "HydrateCart",
    payload: [
      {
        productId: "p1",
        selected_variant: {
          id: "v1",
          Cant: 8,
          stock: 5,
          default_variant: true,
          default: true,
          price: 100,
          embalaje: 0,
        },
      },
      {
        productId: "ghost",
        selected_variant: {
          id: "v99",
          Cant: 1,
          stock: 3,
          default_variant: true,
          default: true,
          price: 10,
          embalaje: 0,
        },
      },
      {
        productId: "p1",
        selected_variant: {
          id: "v1",
          Cant: 2,
          stock: 0,
          default_variant: true,
          default: true,
          price: 100,
          embalaje: 0,
        },
      },
    ] as any,
  });

  assert.equal(next.products.length, 1);
  assert.equal(next.products[0].selected_variant.Cant, 5);
});

test("AddCart rechaza un producto agotado y no duplica el mismo item", () => {
  const state = makeState();
  const first = reducerStore(state as any, {
    type: "AddCart",
    payload: JSON.stringify({
      productId: "p1",
      title: "Producto 1",
      selected_variant: {
        id: "v1",
        default_variant: true,
        default: true,
        stock: 5,
        price: 100,
        embalaje: 0,
        Cant: 3,
      },
    }),
  });

  const second = reducerStore(first as any, {
    type: "AddCart",
    payload: JSON.stringify({
      productId: "p1",
      title: "Producto 1",
      selected_variant: {
        id: "v1",
        default_variant: true,
        default: true,
        stock: 5,
        price: 100,
        embalaje: 0,
        Cant: 2,
      },
    }),
  });

  assert.equal(second.products.length, 1);
  assert.equal(second.products[0].selected_variant.Cant, 3);

  const blocked = reducerStore(second as any, {
    type: "AddCart",
    payload: JSON.stringify({
      productId: "p1",
      title: "Producto 1",
      selected_variant: {
        id: "v1",
        default_variant: true,
        default: true,
        stock: 0,
        price: 100,
        embalaje: 0,
        Cant: 1,
      },
    }),
  });

  assert.equal(blocked.products.length, 1);
  assert.equal(blocked.products[0].selected_variant.Cant, 3);
});

test("AddCart conserva los productos del catalogo fuera del carrito", () => {
  const state = makeState();
  state.products.push({
    ...state.products[0],
    productId: "p2",
    title: "Producto 2",
    selected_variant: {
      ...state.products[0].selected_variant,
      id: "v2",
      Cant: 0,
    },
  });

  const next = reducerStore(state as any, {
    type: "AddCart",
    payload: JSON.stringify({
      ...state.products[0],
      selected_variant: {
        ...state.products[0].selected_variant,
        Cant: 1,
      },
    }),
  });

  assert.equal(next.products.length, 2);
  assert.equal(
    next.products.find((product) => product.product_id === "p2")
      ?.selected_variant.Cant,
    0,
  );
});

test("HydrateCart conserva el catalogo al restaurar el carrito", () => {
  const state = makeState();
  state.products.push({
    ...state.products[0],
    productId: "p2",
    title: "Producto 2",
    selected_variant: {
      ...state.products[0].selected_variant,
      id: "v2",
      Cant: 0,
    },
  });

  const next = reducerStore(state as any, {
    type: "HydrateCart",
    payload: [
      {
        productId: "p1",
        selected_variant: {
          ...state.products[0].selected_variant,
          Cant: 2,
        },
      },
    ] as any,
  });

  assert.equal(next.products.length, 2);
  assert.equal(next.products[0].selected_variant.Cant, 2);
  assert.equal(next.products[1].selected_variant.Cant, 0);
});

test("AddCart permite quitar un producto aunque ya no tenga stock", () => {
  const state = makeState();
  state.products[0].selected_variant.Cant = 1;
  state.products[0].selected_variant.stock = 0;

  const next = reducerStore(state as any, {
    type: "AddCart",
    payload: JSON.stringify({
      ...state.products[0],
      selected_variant: {
        ...state.products[0].selected_variant,
        Cant: 0,
      },
    }),
  });

  assert.equal(next.products.length, 1);
  assert.equal(next.products[0].selected_variant.Cant, 0);
});

test("AddCart no limita cantidades cuando la tienda no usa stock real", () => {
  const state = makeState();
  (state as any).stocks = false;

  const next = reducerStore(state as any, {
    type: "AddCart",
    payload: JSON.stringify({
      ...state.products[0],
      selected_variant: {
        ...state.products[0].selected_variant,
        Cant: 3,
      },
    }),
  });

  assert.equal(next.products[0].selected_variant.Cant, 3);
});

test("ChangeCurrent convierte precio base y actualiza la moneda del producto", () => {
  const variant = {
    id: "v1",
    label: "Base",
    default_variant: true,
    default: true,
    stock: 5,
    price: 100,
    basePrice: 100,
    old_price: 120,
    embalaje: 0,
    Cant: 1,
  };
  const state = {
    ...makeState(),
    monedas: [
      { id: 1, nombre: "USD", valor: 1, defecto: true },
      { id: 2, nombre: "CUP", valor: 2, defecto: false },
    ],
    products: [
      {
        ...makeState().products[0],
        default_currency_id: 1,
        default_moneda: 1,
        variants: [variant],
        selected_variant: variant,
      },
    ],
  };

  const next = reducerStore(state as any, {
    type: "ChangeCurrent",
    payload: 2,
  });

  assert.equal(next.products[0].default_currency_id, 2);
  assert.equal(next.products[0].default_moneda, 2);
  assert.equal(next.products[0].selected_variant.price, 50);
  assert.equal(next.products[0].selected_variant.basePrice, 50);
  assert.equal(next.products[0].selected_variant.old_price, 60);
  assert.equal(next.monedas.find((currency) => currency.defecto)?.id, 2);
});
