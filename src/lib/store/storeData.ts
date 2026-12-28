import "server-only";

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
  StoreEvent,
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

/* ─────────────────────────────────────────────
   Helpers para resolver alias → campo canónico
   (el primer valor válido gana, en el orden dado)
───────────────────────────────────────────── */

const str = (...vals: unknown[]): string => {
  for (const v of vals) if (typeof v === "string" && v.trim() !== "") return v;
  return "";
};

const bool = (fallback: boolean, ...vals: unknown[]): boolean => {
  for (const v of vals) if (typeof v === "boolean") return v;
  return fallback;
};

const num = (...vals: unknown[]): number | null => {
  for (const v of vals) {
    const n = typeof v === "string" && v.trim() === "" ? NaN : Number(v);
    if (v != null && Number.isFinite(n)) return n;
  }
  return null;
};

// Primer array con contenido (acepta string JSON); [] si ninguno.
const arr = <T>(...vals: unknown[]): T[] => {
  for (const v of vals) {
    const p = parseJsonArray<unknown>(v, null);
    if (Array.isArray(p) && p.length > 0) return p as T[];
  }
  return [];
};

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

export function normalizeProductPayload(payload: unknown): Product | null {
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

const optional = (value: unknown): string | null =>
  typeof value === "string" && value.trim() !== "" ? value : null;

function normalizeEvents(value: unknown): StoreEvent[] {
  return arr<unknown>(value)
    .filter(
      (item): item is Record<string, unknown> =>
        !!item && typeof item === "object",
    )
    .filter(
      (item) =>
        Boolean(str(item.slug) && str(item.title)) &&
        !Number.isNaN(Date.parse(str(item.starts_at))),
    )
    .map((item) => ({
      id: str(item.id),
      store_id: str(item.store_id),
      title: str(item.title),
      slug: str(item.slug),
      description: optional(item.description),
      cover_image: optional(item.cover_image),
      location: optional(item.location),
      event_url: optional(item.event_url),
      starts_at: str(item.starts_at),
      ends_at: optional(item.ends_at),
      status: "published" as const, // el RPC solo devuelve publicados
      created_at: str(item.created_at),
      updated_at: str(item.updated_at),
    }));
}

const DEFAULT_EDIT: EditInterface = {
  color_automatic: true,
  category_hidden: true,
  minimalista: false,
  view_news: false,
  catalog_layout: "classic",
};

/**
 * `edit` puede llegar como objeto o como string JSON desde el RPC, y con
 * claves en snake_case o camelCase. Solo se emiten las de EditInterface.
 */
function normalizeEdit(value: unknown): EditInterface {
  let raw: unknown = value;
  if (typeof raw === "string") {
    try {
      raw = JSON.parse(raw);
    } catch {
      raw = null;
    }
  }
  const e = (raw && typeof raw === "object" ? raw : {}) as Record<
    string,
    unknown
  >;
  return {
    catalog_layout:
      str(e.catalog_layout, e.catalogLayout) || DEFAULT_EDIT.catalog_layout,
    category_hidden: bool(
      DEFAULT_EDIT.category_hidden,
      e.category_hidden,
      e.categoryHidden,
    ),
    color_automatic: bool(
      DEFAULT_EDIT.color_automatic,
      e.color_automatic,
      e.colorAutomatic,
    ),
    minimalista: bool(DEFAULT_EDIT.minimalista, e.minimalista),
    view_news: bool(DEFAULT_EDIT.view_news, e.view_news, e.viewNews),
  };
}

function normalizeComentarios(raw: unknown): AppState["comentarios"] {
  const emptyDistribution = { "0": 0, "1": 0, "2": 0, "3": 0, "4": 0, "5": 0 };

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
  } as AppState["comentarios"];
}

/**
 * Construye el AppState usando solo las claves de la interfaz.
 * Los alias legados del RPC (sitioweb, UUID, redes, banner, etc.) se
 * resuelven hacia su nombre canónico y no se propagan.
 */
export function normalizeStorePayload(payload: unknown): AppState | null {
  if (!payload || typeof payload !== "object") return null;
  const store = payload as Record<string, unknown>;
  const products = Array.isArray(store.products) ? store.products : [];

  const r = (
    store.region && typeof store.region === "object" ? store.region : {}
  ) as Record<string, unknown>;
  const bannerRaw = str(store.banner_url, store.banner);

  return {
    /* Identificación */
    id: Number(store.id ?? 0),
    store_id: str(store.store_id, store.UUID),
    slug: str(store.slug, store.sitioweb),
    name: str(store.name),

    /* Información general */
    description: str(store.description, store.parrrafo),
    category_type: str(store.category_type, store.tipo) || null,
    color: str(store.color),
    banner_url: bannerRaw || BannerApp,
    poster_url: str(store.poster_url, store.urlPoster, bannerRaw) || logoApp,

    /* Ubicación */
    region: {
      region: str(r.region),
      region_name: str(r.region_name),
      municipality: str(r.municipality, r.municipio) || null,
      country: str(r.country) || null,
      country_name: str(r.country_name) || null,
    },
    region_code: str(store.region_code, r.region) || null,
    municipality:
      str(store.municipality, store.municipio, r.municipality, r.municipio) ||
      null,
    address: str(store.address, store.direccion) || null,
    location: (store.location ?? null) as AppState["location"],

    /* Contacto */
    phone: num(store.phone, store.cell),
    email: str(store.email),
    social_links: arr(store.social_links, store.redes),
    contacts: arr(store.contacts, store.contacto),

    /* Configuración */
    edit: normalizeEdit(store.edit),
    shipping_config: null, // duplicado de `envios`, que se normaliza abajo
    accept_orders_when_closed: store.accept_orders_when_closed !== false,

    /* Catálogo */
    categories: arr(store.categories, store.categorias),
    discount_codes: arr(store.discount_codes, store.codeDiscount),
    blogs: normalizeBlogs(store.blogs),
    events: normalizeEvents(store.events ?? store.eventos),
    monedas: normalizeCurrencies(store.monedas ?? store.moneda),
    envios: normalizeEnvios(store.envios ?? store.shipping_config),
    products: products
      .map((product) => normalizeProductPayload(product))
      .filter(
        (product): product is Product =>
          product !== null && isPublicCatalogProduct(product),
      ),

    /* Comentarios */
    comentarios: normalizeComentarios(store.comentarios),
    order_config: store.order_config,
    /* Horarios */
    horario: normalizeHorario(store.horario),
    estadoHorario:
      store.estadoHorario && typeof store.estadoHorario === "object"
        ? (store.estadoHorario as AppState["estadoHorario"])
        : undefined,

    /* Funciones y estado */
    // Algunas versiones del RPC no incluyen `active`; en ese caso se
    // considera activa (la visibilidad pública ya la filtra el RPC/view).
    active: store.active === undefined ? true : store.active === true,
    verified: store.verified === true,
    visitas: Number(store.visitas ?? 0),
    productEnStock: bool(false, store.productEnStock),

    /* Opciones comerciales */
    cart_enabled: bool(false, store.cart_enabled, store.carrito),
    delivery_enabled: bool(false, store.delivery_enabled, store.domicilio),
    stock_enabled: bool(false, store.stock_enabled, store.stocks),
    marketing: Boolean(store.marketing),
    login_enabled: bool(false, store.login_enabled, store.login),
    local_enabled: bool(false, store.local_enabled, store.local),
    code_promo_enabled: bool(false, store.code_promo_enabled, store.CodePromo),

    /* Plan */
    plan_id: str(store.plan_id, store.plan),
    plan_expires_at: str(store.plan_expires_at, store.plan_vence) || null,
    limit_value: num(store.limit_value, store.limite) ?? 0,
    api_monedas: str(store.api_monedas) || null,

    /* Fechas */
    created_at: str(store.created_at) || new Date().toISOString(),
    updated_at: str(store.updated_at, store.updated) || null,

    /* Frontend / varios */
    isPremiumMember: store.isPremiumMember === true,
    afiliate: str(store.afiliate),
    history: str(store.history),
    font: str(store.font) || "Inter",
    reservas: store.reservas === true,
    top: store.top === true,
    compraUUID: str(store.compraUUID),
    Editor: str(store.Editor, store.editor_id),
  } as unknown as AppState;
}

/**
 * El RPC de la shell puede no incluir secondary_images de las variantes.
 * Se consultan aparte (RLS permite leer variantes de productos públicos)
 * y se fusionan en cada producto: variants[] y selected_variant.
 */
async function mergeVariantSecondaryImages(
  supabase: SupabaseClient,
  payload: Record<string, unknown>,
) {
  const products = (payload.products ?? []) as Record<string, unknown>[];
  if (!Array.isArray(products) || products.length === 0) return payload;

  const productIds = [
    ...new Set(
      products
        .map((p) =>
          typeof p.product_id === "string" ? p.product_id : p.productId,
        )
        .filter(Boolean),
    ),
  ];
  if (productIds.length === 0) return payload;

  const { data: variantRows, error } = await supabase
    .from("product_variants")
    .select("id, product_id, secondary_images")
    .in("product_id", productIds);
  if (error || !Array.isArray(variantRows) || variantRows.length === 0) {
    return payload;
  }

  const map = new Map(); // product_id -> Map(variantId -> secondary_images)
  for (const row of variantRows) {
    if (!row || typeof row !== "object") continue;
    const pid = row.product_id;
    if (!pid) continue;
    if (!map.has(pid)) map.set(pid, new Map());
    const m = map.get(pid);
    m.set(
      String(row.id ?? ""),
      Array.isArray(row.secondary_images) ? row.secondary_images : [],
    );
  }

  return {
    ...payload,
    products: products.map((p) => {
      const pid = typeof p.product_id === "string" ? p.product_id : p.productId;
      const byVariant = (pid ? map.get(pid) : undefined) ?? new Map();
      return {
        ...p,
        variants: Array.isArray(p.variants)
          ? p.variants.map((v) => {
              if (!v || typeof v !== "object") return v;
              const sec = byVariant.get(String(v.id ?? v.productId ?? ""));
              return {
                ...v,
                secondary_images: Array.isArray(sec)
                  ? sec
                  : (v.secondary_images ?? []),
              };
            })
          : p.variants,
        selected_variant: (() => {
          const sv = p.selected_variant as
            | Record<string, unknown>
            | null
            | undefined;
          if (!sv || typeof sv !== "object") return sv;
          const sec = byVariant.get(String(sv.id ?? sv.productId ?? ""));
          return {
            ...sv,
            secondary_images: Array.isArray(sec)
              ? sec
              : (sv.secondary_images ?? []),
          };
        })(),
      };
    }),
  };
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

  // El RPC puede no incluir secondary_images de las variantes; las
  // consultamos aparte (RLS permite leer variantes de productos públicos).
  const mergedPayload = await mergeVariantSecondaryImages(supabase, data);
  const payload = mergedPayload as Record<string, unknown>;

  // get_store_shell no expone editor_id; lo resolvemos aparte para permisos/autoría.
  if (!payload.Editor && !payload.editor_id) {
    const { data: ownerRow } = await supabase
      .from("stores")
      .select("editor_id")
      .eq("slug", shop)
      .maybeSingle();
    if (ownerRow?.editor_id) {
      payload.editor_id = ownerRow.editor_id;
    }
  }

  return normalizeStorePayload(payload);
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

  // El RPC no siempre devuelve color/secondary_images de variantes.
  // Los consultamos aparte (RLS permite leer variantes de productos públicos).
  const [
    { data: variantRows, error: variantsError },
    { data: comboRows, error: combosError },
  ] = await Promise.all([
    supabase
      .from("product_variants")
      .select("id, color, secondary_images")
      .eq("product_id", productId),
    supabase
      .from("product_combos")
      .select("related_id")
      .eq("product_id", productId),
  ]);

  if (variantsError) {
    console.error("getProductDetail variant extras error:", variantsError);
  }
  if (combosError) {
    console.error("getProductDetail combos error:", combosError);
  }

  const extrasById = new Map(
    (variantRows ?? []).map((variant) => {
      const raw = (variant as Record<string, unknown>).secondary_images;
      const secondaryImages = Array.isArray(raw)
        ? raw.filter(
            (img): img is string =>
              typeof img === "string" && img.trim().length > 0,
          )
        : null;
      return [
        variant.id as string,
        {
          color: (variant.color as string | null) ?? null,
          secondary_images: secondaryImages,
        },
      ] as const;
    }),
  );

  const applyVariantExtras = (variant: ProductVariant): ProductVariant => {
    const extras = extrasById.get(variant.id);
    return {
      ...variant,
      color: extras?.color ?? variant.color ?? null,
      secondary_images:
        extras?.secondary_images ?? variant.secondary_images ?? null,
    };
  };

  return {
    ...product,
    combos: combosError
      ? (product.combos ?? [])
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
    selected_variant: applyVariantExtras(product.selected_variant),
    variants: product.variants.map(applyVariantExtras),
  };
}

export const getProductDetail = cache(getProductDetailUncached);


export interface PublicCatalogPage {
  products: Product[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
  hasMore: boolean;
}

export interface PublicCatalogPageOptions {
  categoryId?: string | null;
  query?: string | null;
  page?: number;
  pageSize?: number;
  onlyAvailable?: boolean;
}

/**
 * Carga únicamente la configuración pública de la tienda.
 * El catálogo se resuelve en el loader de cada ruta, no en el layout.
 */
export async function getStorePublicContext(
  shop: string,
  supabaseClient?: SupabaseClient,
): Promise<AppState | null> {
  const client = supabaseClient ?? createPublicSupabaseClient();
  const { data, error } = await client.rpc("get_store_public_context", {
    p_store_slug: shop,
  });

  if (error || !data) {
    console.error("getStorePublicContext RPC error:", error);
    return null;
  }

  const payload = data as Record<string, unknown>;
  if (!payload.Editor && !payload.editor_id) {
    const { data: ownerRow } = await client
      .from("stores")
      .select("editor_id")
      .eq("slug", shop)
      .maybeSingle();
    if (ownerRow?.editor_id) payload.editor_id = ownerRow.editor_id;
  }

  return normalizeStorePayload(payload);
}

/**
 * Obtiene una página del catálogo público de una sola tienda.
 * Los resultados incluyen variantes y el contrato normalizado que consumen
 * ProductGrid, carrito y comparación.
 */
export async function getPublicCatalogPage(
  shop: string,
  options: PublicCatalogPageOptions = {},
  supabaseClient?: SupabaseClient,
): Promise<PublicCatalogPage> {
  const client = supabaseClient ?? createPublicSupabaseClient();
  const page = Math.min(Math.max(Math.trunc(options.page ?? 1), 1), 10000);
  const pageSize = Math.min(
    Math.max(Math.trunc(options.pageSize ?? 60), 1),
    1500,
  );
  const { data, error } = await client.rpc("get_public_catalog_page", {
    p_store_slug: shop,
    p_category_id: options.categoryId ?? null,
    p_query: options.query?.trim() || null,
    p_page: page,
    p_page_size: pageSize,
    p_only_available: options.onlyAvailable ?? false,
  });

  if (error || !data || typeof data !== "object") {
    console.error("getPublicCatalogPage RPC error:", error);
    return {
      products: [],
      totalCount: 0,
      page,
      pageSize,
      totalPages: 0,
      hasMore: false,
    };
  }

  const payload = data as Record<string, unknown>;
  const products = Array.isArray(payload.products)
    ? payload.products
        .map((item) => normalizeProductPayload(item))
        .filter(
          (product): product is Product =>
            product !== null && isPublicCatalogProduct(product),
        )
    : [];

  return {
    products,
    totalCount: Number(payload.total_count ?? 0),
    page: Number(payload.page ?? page),
    pageSize: Number(payload.page_size ?? pageSize),
    totalPages: Number(payload.total_pages ?? 0),
    hasMore: payload.has_more === true,
  };
}

/**
 * Resuelve solo los productos seleccionados (comparación o restauración de
 * carrito). Nunca requiere cargar el catálogo completo.
 */
export async function getPublicProductsByIds(
  shop: string,
  productIds: string[],
): Promise<Product[]> {
  const ids = [...new Set(
    productIds.filter(
      (id) => typeof id === "string" && id.trim().length > 0,
    ),
  )].slice(0, 50);

  if (!ids.length) return [];
  const products = await Promise.all(
    ids.map((id) => getProductDetail(shop, id)),
  );
  return products.filter((product): product is Product => product !== null);
}
