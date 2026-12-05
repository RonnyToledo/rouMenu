//Lectura de pedidos del comprador desde el modelo normalizado.
//
// Antes el historial dependía de `get_events_with_site`, que consulta la tabla
// heredada "Events". Los pedidos nuevos viven en `orders` y sus tablas hijas;
// esta capa respeta RLS (buyer_user_id = usuario autenticado) y conserva un
// `desc` compatible con los componentes que aún consumen el JSON histórico.

import { supabase } from "@/lib/core/supabase";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Row = Record<string, any>;

export type UserOrderItem = {
  id: string;
  productId: string;
  title: string;
  quantity: number;
  price: number;
  image?: string;
  variantLabel?: string;
  stock?: number;
};

export type UserOrder = {
  order_id: string;
  external_order_id: string | null;
  legacy_event_id: number | null;
  order_code: string | null;
  status: string;
  is_seen: boolean;
  event_type: string | null;
  customer_name: string | null;
  customer_phone: number | null;
  currency: string | null;
  payment_method: string | null;
  fulfillment_location: string | null;
  total: number;
  subtotal: number;
  shipping_cost: number;
  discount_amount: number;
  shipping_address: string | null;
  shipping_zone: string | null;
  customer_notes: string | null;
  item_count: number;
  created_at: string | null;
  updated_at: string | null;
  store_id: string;
  store: { uuid: string; slug: string | null; name: string | null };
  // JSON histórico enriquecido con los campos normalizados; `pedido` siempre
  // es un array, así que los componentes existentes pueden seguir usándolo.
  desc: Row;
  items: UserOrderItem[];
  shipping: {
    method: string | null;
    zone: string | null;
    address: string | null;
    cost: number;
    instructions: string | null;
  } | null;
  payments: Array<{
    method: string | null;
    status: string;
    amount: number;
    currency: string | null;
  }>;
};

const num = (value: unknown, fallback = 0): number => {
  const result = Number(value);
  return Number.isFinite(result) ? result : fallback;
};

const text = (value: unknown): string | null => {
  if (value === null || value === undefined) return null;
  const result = String(value).trim();
  return result.length ? result : null;
};

const asRecord = (value: unknown): Row => {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return value as Row;
  }
  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value);
      return parsed && typeof parsed === "object" && !Array.isArray(parsed)
        ? (parsed as Row)
        : {};
    } catch {
      return {};
    }
  }
  return {};
};

function mapItem(row: Row, index: number): UserOrderItem {
  const snapshot = asRecord(row.product_snapshot);
  const selected = asRecord(row.selected_options);

  return {
    id: String(row.product_numeric_id ?? snapshot.id ?? index),
    productId: String(
      row.product_ref ?? snapshot.productId ?? snapshot.product_id ?? index,
    ),
    title: String(row.product_title ?? snapshot.title ?? `Producto ${index + 1}`),
    quantity: num(row.quantity),
    price: num(row.unit_price ?? snapshot.price),
    image: typeof snapshot.image === "string" ? snapshot.image : undefined,
    variantLabel:
      typeof selected.label === "string" ? selected.label : undefined,
    stock: num(row.stock_quantity),
  };
}

function descItems(items: UserOrderItem[], rows: Row[]): Row[] {
  return items.map((item, index) => {
    const row = rows[index] ?? {};
    const selected = asRecord(row.selected_options);
    const hasVariant = Boolean(text(selected.id) ?? text(selected.label));

    return {
      id: row.product_numeric_id ?? item.id,
      productId: item.productId,
      title: item.title,
      Cant: item.quantity,
      price: item.price,
      image: item.image ?? "",
      stock: item.stock,
      ...(hasVariant
        ? {
            selected_variant: {
              id: text(selected.id) ?? row.variant_id ?? undefined,
              label: text(selected.label) ?? undefined,
              Cant: item.quantity,
              price: item.price,
              stock: item.stock,
            },
          }
        : {}),
    };
  });
}

function groupByOrder(rows: Row[]): Map<string, Row[]> {
  const grouped = new Map<string, Row[]>();
  for (const row of rows) {
    const orderId = text(row.order_id);
    if (!orderId) continue;
    const list = grouped.get(orderId) ?? [];
    list.push(row);
    grouped.set(orderId, list);
  }
  return grouped;
}

function toUserOrder(
  row: Row,
  itemRows: Row[],
  shippingRows: Row[],
  paymentRows: Row[],
  storeRow: Row | undefined,
): UserOrder {
  const items = [...itemRows]
    .sort((a, b) => num(a.line_number) - num(b.line_number))
    .map(mapItem);
  const legacy = asRecord(row.legacy_desc);
  const legacyItems = Array.isArray(legacy.pedido) ? legacy.pedido : [];
  const shippingRow = shippingRows[0];

  const desc: Row = {
    ...legacy,
    total: num(row.total ?? legacy.total),
    shipping: num(row.shipping_cost ?? legacy.shipping),
    moneda: text(row.currency) ?? text(legacy.moneda),
    pago: text(row.payment_method) ?? text(legacy.pago),
    lugar: text(row.fulfillment_location) ?? text(legacy.lugar),
    direccion: text(row.shipping_address) ?? text(legacy.direccion),
    descripcion: text(row.customer_notes) ?? text(legacy.descripcion),
    phonenumber: text(row.customer_phone) ?? text(legacy.phonenumber),
    people: text(row.customer_name) ?? text(legacy.people),
    code: asRecord(legacy.code),
    pedido: legacyItems.length
      ? legacyItems
      : descItems(items, [...itemRows].sort((a, b) => num(a.line_number) - num(b.line_number))),
  };

  return {
    order_id: String(row.id),
    external_order_id: text(row.external_order_id),
    legacy_event_id: row.legacy_event_id === null ? null : num(row.legacy_event_id),
    order_code: text(row.order_code),
    status: text(row.status) ?? "pending",
    is_seen: Boolean(row.is_seen),
    event_type: text(row.event_type),
    customer_name: text(row.customer_name),
    customer_phone: row.customer_phone === null ? null : num(row.customer_phone),
    currency: text(row.currency),
    payment_method: text(row.payment_method),
    fulfillment_location: text(row.fulfillment_location),
    total: num(row.total ?? legacy.total),
    subtotal: num(row.subtotal),
    shipping_cost: num(row.shipping_cost),
    discount_amount: num(row.discount_amount),
    shipping_address: text(row.shipping_address),
    shipping_zone: text(row.shipping_zone),
    customer_notes: text(row.customer_notes),
    item_count: num(row.item_count, items.length),
    created_at: text(row.created_at),
    updated_at: text(row.updated_at),
    store_id: String(row.store_id),
    store: {
      uuid: String(row.store_id),
      slug: text(storeRow?.slug ?? storeRow?.sitioweb),
      name: text(storeRow?.name),
    },
    desc,
    items,
    shipping: shippingRow
      ? {
          method: text(shippingRow.method),
          zone: text(shippingRow.zone),
          address: text(shippingRow.address),
          cost: num(shippingRow.cost),
          instructions: text(shippingRow.instructions),
        }
      : null,
    payments: paymentRows.map((payment) => ({
      method: text(payment.method),
      status: text(payment.status) ?? "pending",
      amount: num(payment.amount),
      currency: text(payment.currency),
    })),
  };
}

export async function fetchUserOrders(userId: string): Promise<UserOrder[]> {
  const { data: rows, error } = await supabase
    .from("orders")
    .select(
      `id, store_id, legacy_event_id, order_code, buyer_user_id, event_type,
       customer_name, customer_phone, description, currency, payment_method,
       fulfillment_location, total, item_count, subtotal, shipping_cost,
       discount_amount, shipping_address, shipping_zone, customer_notes,
       created_at, updated_at, legacy_desc, external_order_id, status, is_seen`,
    )
    .eq("buyer_user_id", userId)
    .order("created_at", { ascending: false });

  if (error) throw error;
  const orderRows = (rows ?? []) as Row[];
  if (!orderRows.length) return [];

  const orderIds = orderRows.map((row) => String(row.id));
  const storeIds = [...new Set(orderRows.map((row) => String(row.store_id)))];

  const [itemsRes, shippingRes, paymentsRes] = await Promise.all([
    supabase.from("order_items").select("*").in("order_id", orderIds),
    supabase.from("order_shipping").select("*").in("order_id", orderIds),
    supabase.from("order_payments").select("*").in("order_id", orderIds),
  ]);

  if (itemsRes.error) throw itemsRes.error;
  if (shippingRes.error) throw shippingRes.error;
  if (paymentsRes.error) throw paymentsRes.error;

  // La tabla normalizada `stores` (o su vista pública) es la fuente canónica;
  // si no es visible para el rol se simplifica la consulta.
  const storesRes = await supabase
    .from("stores")
    .select("id_uuid, slug, name")
    .in("id_uuid", storeIds);
  if (storesRes.error) throw storesRes.error;
  const storeRows = (storesRes.data ?? []) as Row[];
  const storesById = new Map(
    storeRows.map((row) => [String(row.id_uuid ?? row.UUID), row]),
  );

  const itemsByOrder = groupByOrder((itemsRes.data ?? []) as Row[]);
  const shippingByOrder = groupByOrder((shippingRes.data ?? []) as Row[]);
  const paymentsByOrder = groupByOrder((paymentsRes.data ?? []) as Row[]);

  return orderRows.map((row) =>
    toUserOrder(
      row,
      itemsByOrder.get(String(row.id)) ?? [],
      shippingByOrder.get(String(row.id)) ?? [],
      paymentsByOrder.get(String(row.id)) ?? [],
      storesById.get(String(row.store_id)),
    ),
  );
}
