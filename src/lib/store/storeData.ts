import { cache } from "react";
import { createPublicSupabaseClient } from "@/lib/core/supabase-server";
import {
  AppState,
  Blog,
  Current,
  DIA_NOMBRES,
  EditInterface,
  Product,
  ProductVariant,
  Sends,
  ScheduleEntry,
  Turno,
} from "@/types/InitialStatus";
import type { SupabaseClient } from "@supabase/supabase-js";
import { BannerApp, logoApp } from "../core/image";
import {
  isPublicCatalogProduct,
  normalizeProductCatalogFields,
} from "./product-normalization";

function parseJsonArray<T>(value: unknown, fallback: T): T {
  if (value == null) return fallback;
  if (Array.isArray(value)) return value as T;
  if (typeof value === "string") {
    try {
      return JSON.parse(value) as T;
    } catch {
      return fallback;
    }
  }
  return value as T;
}

function getDayIndex(value: unknown): number | null {
  const numeric =
    typeof value === "number"
      ? value
      : typeof value === "string" && /^\d+$/.test(value)
        ? Number(value)
        : NaN;
  if (Number.isInteger(numeric) && numeric >= 0 && numeric <= 6) {
    return numeric;
  }

  if (typeof value !== "string") return null;
  const normalized = value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("es");
  const index = DIA_NOMBRES.findIndex(
    (name) =>
      name
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLocaleLowerCase("es") === normalized,
  );
  return index < 0 ? null : index;
}

function normalizeTurno(value: unknown, fallbackId: number): Turno | null {
  if (!value || typeof value !== "object") return null;
  const turno = value as Record<string, unknown>;
  return {
    id: Number(turno.id ?? fallbackId),
    open: turno.open === undefined ? true : turno.open === true,
    apertura: typeof turno.apertura === "string" ? turno.apertura : "",
    cierre: typeof turno.cierre === "string" ? turno.cierre : "",
    es_24h: turno.es_24h === true,
    cruza_medianoche: turno.cruza_medianoche === true,
  };
}

function normalizeHorario(value: unknown): ScheduleEntry[] {
  const entries = parseJsonArray<unknown[]>(value, []);
  if (!Array.isArray(entries)) return [];

  const days = new Map<number, ScheduleEntry>();
  const getDay = (day: number) => {
    let schedule = days.get(day);
    if (!schedule) {
      schedule = {
        dia: day,
        nombre: DIA_NOMBRES[day],
        fecha: "",
        turnos: [],
      };
      days.set(day, schedule);
    }
    return schedule;
  };

  entries.forEach((entry, index) => {
    if (!entry || typeof entry !== "object") return;
    const item = entry as Record<string, unknown>;
    const day = getDayIndex(item.dia ?? item.nombre);
    if (day === null) return;

    const schedule = getDay(day);
    if (typeof item.fecha === "string") schedule.fecha = item.fecha;
    const turns = Array.isArray(item.turnos) ? item.turnos : [item];
    turns.forEach((turn, turnIndex) => {
      const normalized = normalizeTurno(turn, index * 10 + turnIndex + 1);
      if (normalized) schedule.turnos.push(normalized);
    });
  });

  return [...days.values()].sort((a, b) => a.dia - b.dia);
}

function normalizeVariant(value: unknown, index: number): ProductVariant {
  const raw =
    value && typeof value === "object"
      ? (value as Record<string, unknown>)
      : {};
  // El RPC usa `old_price` en unas versiones y `oldPrice` en otras;
  // el catálogo lee `old_price` y el agente lee `oldPrice`. Se escriben ambos.
  const oldPrice = Number(raw.old_price ?? raw.oldPrice ?? 0);
  const esDefault =
    raw.default_variant === true ||
    raw.default === true ||
    raw.es_default === true ||
    index === 0;

  return {
    ...raw,
    id: String(raw.id ?? ""),
    label: typeof raw.label === "string" ? raw.label : "",
    price: Number(raw.price ?? 0),
    old_price: oldPrice,
    oldPrice,
    stock: Number(raw.stock ?? 0),
    embalaje: Number(raw.embalaje ?? 0),
    quantity_discounts: parseJsonArray(raw.quantity_discounts, []),
    default_variant: esDefault,
    default: esDefault,
    image: typeof raw.image === "string" ? raw.image : null,
    Cant: Number(raw.Cant ?? 0),
  } as unknown as ProductVariant;
}

const EMPTY_VARIANT: ProductVariant = {
  id: "",
  label: "",
  attributes: { es_default: true },
  price: 0,
  old_price: 0,
  stock: 0,
  image: null,
  default_variant: true,
  packaging: 0,
  quantity_discounts: [],
  Cant: 0,
  product_id: "",
  purchase_price: 0,
  basePrice: 0,
  color: null,
  created_at: "",
  updated_at: "",
};

/**
 * El RPC no siempre manda `selected_variant`. Si llega como id, como JSON
 * string o con otro nombre, se resuelve contra `variants`; si no llega, se
 * toma la variante por defecto (o la primera).
 */
function pickSelectedVariant(
  item: Record<string, unknown>,
  variants: ProductVariant[],
): ProductVariant {
  let raw =
    item.selected_variant ??
    item.selectedVariant ??
    item.variant ??
    item.variante ??
    item.variante_seleccionada;

  if (typeof raw === "string" && raw.trim().startsWith("{")) {
    try {
      raw = JSON.parse(raw) as Record<string, unknown>;
    } catch {
      raw = null;
    }
  }

  if (typeof raw === "string" || typeof raw === "number") {
    const valor = String(raw);
    const encontrada = variants.find((variant) => variant.id === valor);
    if (encontrada) return { ...encontrada, Cant: 0 };
    const indice = Number(valor);
    if (Number.isInteger(indice) && variants[indice]) {
      return { ...variants[indice], Cant: 0 };
    }
  } else if (raw && typeof raw === "object") {
    const rawRecord = raw as Record<string, unknown>;
    const candidata = normalizeVariant(raw, -1);
    // Si el objeto no trae id, se completa con la variante por defecto.
    const encontrada =
      variants.find(
        (variant) => candidata.id !== "" && variant.id === candidata.id,
      ) ??
      (candidata.id === ""
        ? (variants.find((variant) => variant.default_variant) ?? variants[0])
        : undefined);
    if (!encontrada) return { ...candidata, Cant: 0 };
    return {
      ...encontrada,
      ...(rawRecord.id !== undefined ? { id: candidata.id } : {}),
      ...(rawRecord.label !== undefined ? { label: candidata.label } : {}),
      ...(rawRecord.price !== undefined ? { price: candidata.price } : {}),
      ...(rawRecord.old_price !== undefined || rawRecord.oldPrice !== undefined
        ? { old_price: candidata.old_price, oldPrice: candidata.old_price }
        : {}),
      ...(rawRecord.stock !== undefined ? { stock: candidata.stock } : {}),
      Cant: 0,
    };
  }

  const fallback =
    variants.find((variant) => variant.default_variant) ?? variants[0];

  return fallback ? { ...fallback, Cant: 0 } : { ...EMPTY_VARIANT };
}

function normalizeProductPayload(payload: unknown): Product | null {
  if (!payload || typeof payload !== "object") return null;
  const item = payload as Record<string, unknown>;

  const variantsRaw = parseJsonArray<unknown[]>(
    item.variants ?? item.product_variants ?? item.variante,
    [],
  );
  const variants = Array.isArray(variantsRaw)
    ? variantsRaw.map((variant, index) => normalizeVariant(variant, index))
    : variantsRaw && typeof variantsRaw === "object"
      ? Object.values(variantsRaw).map((variant, index) =>
          normalizeVariant(variant, index),
        )
      : [];
  const selectedVariant = pickSelectedVariant(item, variants);

  return {
    ...item,
    ...normalizeProductCatalogFields(item),
    id: Number(item.id ?? 0),
    comparar: Boolean(item.comparar),
    visitas: Number(item.visitas ?? 0),
    variants_count: Number(item.variants_count ?? variants.length),
    coment:
      item.coment && typeof item.coment === "object"
        ? {
            promedio: Number(
              (item.coment as Record<string, unknown>).promedio ?? 0,
            ),
            total: Number((item.coment as Record<string, unknown>).total ?? 0),
            porEstrellas: ((item.coment as Record<string, unknown>)
              .porEstrellas as Product["coment"]["porEstrellas"]) ?? {
              "0": 0,
              "1": 0,
              "2": 0,
              "3": 0,
              "4": 0,
              "5": 0,
            },
          }
        : {
            promedio: 0,
            total: 0,
            porEstrellas: {
              "0": 0,
              "1": 0,
              "2": 0,
              "3": 0,
              "4": 0,
              "5": 0,
            },
          },
    selected_variant: selectedVariant,
    variants,
  } as unknown as Product;
}

/**
 * El RPC puede devolver las zonas de envío en `envios` (array de
 * { lugar, precio }) o en `shipping_config` (string JSON con el mismo array,
 * o un mapa { "Santa Clara": 250 }). Ambos se convierten a Sends[].
 */
function normalizeEnvios(value: unknown): Sends[] {
  const parsed = parseJsonArray<unknown>(value, []);
  const entries: Record<string, unknown>[] = Array.isArray(parsed)
    ? parsed.filter(
        (item): item is Record<string, unknown> =>
          !!item && typeof item === "object",
      )
    : parsed && typeof parsed === "object"
      ? Object.entries(parsed as Record<string, unknown>).map(
          ([lugar, precio]) => ({ lugar, precio }),
        )
      : [];

  return entries
    .map((entry) => {
      if (typeof entry.lugar === "string" && entry.lugar.trim() !== "") {
        return { lugar: entry.lugar, precio: Number(entry.precio ?? 0) };
      }
      const [lugar, precio] = Object.entries(entry)[0] ?? [];
      return lugar ? { lugar, precio: Number(precio ?? 0) } : null;
    })
    .filter((envio): envio is Sends => envio !== null);
}

function normalizeCurrencies(value: unknown): Current[] {
  const entries = parseJsonArray<unknown[]>(value, []);
  if (!Array.isArray(entries)) return [];
  return entries
    .filter(
      (item): item is Record<string, unknown> =>
        !!item && typeof item === "object",
    )
    .map((item) => ({
      id: Number(item.id ?? 0),
      valor: Number(item.valor ?? 1),
      nombre: typeof item.nombre === "string" ? item.nombre : "",
      ui_store: typeof item.ui_store === "string" ? item.ui_store : "",
      defecto: item.defecto === true,
    }));
}

function normalizeBlogs(value: unknown): Blog[] {
  const entries = parseJsonArray<unknown[]>(value, []);
  if (!Array.isArray(entries)) return [];
  return entries
    .filter(
      (item): item is Record<string, unknown> =>
        !!item && typeof item === "object",
    )
    .filter((item) => Boolean(item.slug && item.title))
    .map((item) => ({
      ...item,
      id: Number(item.id ?? 0),
      slug: String(item.slug),
      title: String(item.title),
      image: typeof item.image === "string" ? item.image : "",
      description: typeof item.description === "string" ? item.description : "",
      abstract: typeof item.abstract === "string" ? item.abstract : "",
      created_at:
        typeof item.created_at === "string"
          ? item.created_at
          : typeof item.publish_at === "string"
            ? item.publish_at
            : "",
      ui_store: typeof item.ui_store === "string" ? item.ui_store : "",
      published: item.published === true,
      publish_at: typeof item.publish_at === "string" ? item.publish_at : "",
      next: typeof item.next === "string" ? item.next : null,
      former: typeof item.former === "string" ? item.former : null,
      visits: Number(item.visits ?? 0),
    }));
}

const DEFAULT_EDIT: EditInterface = {
  colorAutomatic: true,
  category_hidden: true,
  minimalista: false,
  view_news: false,
  catalogLayout: "classic",
};

/** `edit` puede llegar como objeto o como string JSON desde el RPC. */
function normalizeEdit(value: unknown): EditInterface {
  if (value && typeof value === "object") {
    return { ...DEFAULT_EDIT, ...(value as Partial<EditInterface>) };
  }
  if (typeof value === "string") {
    try {
      const parsed: unknown = JSON.parse(value);
      if (parsed && typeof parsed === "object") {
        return { ...DEFAULT_EDIT, ...(parsed as Partial<EditInterface>) };
      }
    } catch {
      // Se conserva el valor por defecto.
    }
  }
  return { ...DEFAULT_EDIT };
}

function normalizeStorePayload(payload: unknown): AppState | null {
  if (!payload || typeof payload !== "object") return null;
  const store = payload as Record<string, unknown>;
  const products = Array.isArray(store.products) ? store.products : [];
  return {
    ...store,
    id: Number(store.id ?? 0),
    store_id:
      typeof store.store_id === "string"
        ? store.store_id
        : typeof store.UUID === "string"
          ? store.UUID
          : "",
    slug:
      typeof store.slug === "string" && store.slug
        ? store.slug
        : typeof store.sitioweb === "string"
          ? store.sitioweb
          : "",
    plan_id:
      typeof store.plan_id === "string" && store.plan_id
        ? store.plan_id
        : typeof store.plan === "string"
          ? store.plan
          : "",
    plan_expires_at:
      typeof store.plan_expires_at === "string"
        ? store.plan_expires_at
        : typeof store.plan_vence === "string"
          ? store.plan_vence
          : null,
    parrrafo: typeof store.parrrafo === "string" ? store.parrrafo : "",
    UUID: typeof store.UUID === "string" ? store.UUID : "",
    // El RPC devuelve `slug`; el catálogo espera `sitioweb`.
    sitioweb:
      typeof store.sitioweb === "string" && store.sitioweb
        ? store.sitioweb
        : typeof store.slug === "string"
          ? store.slug
          : "",
    name: typeof store.name === "string" ? store.name : "",
    banner: typeof store.banner === "string" ? store.banner : BannerApp,
    marketing: Boolean(store.marketing),
    plan: typeof store.plan === "string" ? store.plan : null,
    plan_vence: typeof store.plan_vence === "string" ? store.plan_vence : null,
    isPremiumMember: store.isPremiumMember === true,
    direccion: typeof store.direccion === "string" ? store.direccion : "",
    tipo: typeof store.tipo === "string" ? store.tipo : "",
    urlPoster: typeof store.urlPoster === "string" ? store.urlPoster : logoApp,
    limite: Number(store.limite ?? 0),
    domicilio: Boolean(store.domicilio),
    cell: Number(store.cell ?? 0),
    CodePromo: Boolean(store.CodePromo),
    color: typeof store.color === "string" ? store.color : "",
    login: Boolean(store.login),
    local: Boolean(store.local),
    // Algunas versiones del RPC no incluyen `active`; en ese caso se
    // considera activa (la visibilidad pública ya la filtra el RPC/view).
    active: store.active === undefined ? true : store.active === true,
    history: typeof store.history === "string" ? store.history : "",
    carrito: Boolean(store.carrito),
    created_at:
      typeof store.created_at === "string"
        ? store.created_at
        : new Date().toISOString(),
    email: typeof store.email === "string" ? store.email : "",
    municipio: typeof store.municipio === "string" ? store.municipio : "",
    visitas: Number(store.visitas ?? 0),
    stocks: Boolean(store.stocks),
    accept_orders_when_closed: store.accept_orders_when_closed !== false,
    productEnStock:
      typeof store.productEnStock === "string" ? store.productEnStock : "",
    afiliate: typeof store.afiliate === "string" ? store.afiliate : "",
    reservas: store.reservas === true,
    font: typeof store.font === "string" && store.font ? store.font : "Inter",
    compraUUID: typeof store.compraUUID === "string" ? store.compraUUID : "",

    edit: normalizeEdit(store.edit),
    contacto: parseJsonArray(store.contacto, []),
    redes: parseJsonArray(store.redes, []),
    estadoHorario:
      store.estadoHorario && typeof store.estadoHorario === "object"
        ? (store.estadoHorario as AppState["estadoHorario"])
        : undefined,
    horario: normalizeHorario(store.horario),
    envios: normalizeEnvios(store.envios ?? store.shipping_config),
    monedas: normalizeCurrencies(store.monedas ?? store.moneda),
    blogs: normalizeBlogs(store.blogs),
    codeDiscount: parseJsonArray(store.codeDiscount, []),

    comentarios: (() => {
      const raw = store.comentarios;

      const emptyDistribution = {
        "0": 0,
        "1": 0,
        "2": 0,
        "3": 0,
        "4": 0,
        "5": 0,
      };

      if (!raw || typeof raw !== "object") {
        return {
          promedio: 0,
          total: 0,
          porEstrellas: emptyDistribution,
          data: [],
        };
      }

      const value = raw as Record<string, unknown>;

      const distribution =
        value.porEstrellas && typeof value.porEstrellas === "object"
          ? (value.porEstrellas as Record<string, unknown>)
          : {};

      return {
        promedio: Number(value.promedio ?? value.rating ?? 0),
        total: Number(value.total ?? 0),

        porEstrellas: {
          "0": Number(distribution["0"] ?? 0),
          "1": Number(distribution["1"] ?? 0),
          "2": Number(distribution["2"] ?? 0),
          "3": Number(distribution["3"] ?? 0),
          "4": Number(distribution["4"] ?? 0),
          "5": Number(distribution["5"] ?? 0),
        },

        data: parseJsonArray(value.data ?? value.comments, []),
      };
    })(),

    products: products
      .map((product) => normalizeProductPayload(product))
      .filter(
        (product): product is Product =>
          product !== null && isPublicCatalogProduct(product),
      ),
  } as unknown as AppState;
}

export async function getStoreShell(
  shop: string,
  supabaseClient?: SupabaseClient,
): Promise<AppState | null> {
  const supabase = supabaseClient ?? createPublicSupabaseClient();
  const { data, error } = await supabase.rpc("get_store_shell", {
    tienda_slug: shop,
  });

  if (error || !data) {
    console.error("getStoreShell RPC error:", error);
    return null;
  }

  return normalizeStorePayload(data);
}

async function getProductDetailUncached(
  shop: string,
  productId: string,
): Promise<Product | null> {
  const supabase = createPublicSupabaseClient();
  const { data, error } = await supabase.rpc("get_product_detail", {
    tienda_slug: shop,
    product_id: productId,
  });

  if (error || !data) {
    console.error("getProductDetail RPC error:", error);
    return null;
  }

  const product = normalizeProductPayload(data);
  if (!product || !isPublicCatalogProduct(product)) return null;

  // El RPC no devuelve product_variants.color. Lo consultamos aparte (RLS
  // permite leer variantes de productos públicos) para usar el color
  // predefinido que guarda el admin.
  const [
    { data: variantColors, error: variantsError },
    { data: comboRows, error: combosError },
  ] = await Promise.all([
    supabase
      .from("product_variants")
      .select("id, color")
      .eq("product_id", productId),
    supabase
      .from("product_combos")
      .select("related_id")
      .eq("product_id", productId),
  ]);

  if (variantsError) {
    console.error("getProductDetail variant colors error:", variantsError);
  }
  if (combosError) {
    console.error("getProductDetail combos error:", combosError);
  }

  const colorById = new Map(
    (variantColors ?? []).map((variant) => [
      variant.id,
      variant.color ?? null,
    ]),
  );

  const applyColor = (variant: ProductVariant): ProductVariant => ({
    ...variant,
    color: colorById.get(variant.id) ?? variant.color ?? null,
  });

  return {
    ...product,
    combos: combosError
      ? product.combos ?? []
      : (comboRows ?? [])
          .filter(
            (combo): combo is typeof combo & { related_id: string } =>
              typeof combo.related_id === "string",
          )
          .map((combo) => ({
            category_id: null,
            image: "",
            price: 0,
            stock: 0,
            title: "",
            for_sale: true,
            old_price: 0,
            product_id: combo.related_id,
          })),
    selected_variant: applyColor(product.selected_variant),
    variants: product.variants.map(applyColor),
  };
}

export const getProductDetail = cache(getProductDetailUncached);
