"use client";

import { supabase } from "@/lib/core/supabase";
import type { UploadCompraInterface } from "@/types/interfaces_Cart";

interface PedidoItemMinimo {
  id: number;
  productId: string;
  title: string;
  image: string;
  price: number;
  embalaje: number;
  priceCompra: number;
  stock: number;
  Cant: number;
  default_moneda: number | null;
  caja: string;
  selected_variant?: {
    id: string;
    label: string | null;
    price?: number | null;
    oldPrice?: number | null;
    stock?: number | null;
    attributes?: Record<string, string | number | boolean>;
  };
}

const INTERNAL_ATTR_KEYS = new Set(["tipo", "es_default"]);

function minimizarPedido(
  pedido: UploadCompraInterface["desc"]["pedido"],
): PedidoItemMinimo[] {
  return pedido.map((p) => {
    const variant = p.selected_variant;

    const variantMinimo =
      variant && !variant.default_variant
        ? {
            id: variant.id,
            label: variant.label,
            price: variant.price,
            old_price: variant.old_price,
            stock: variant.stock,
            ...(variant.attributes
              ? {
                  attributes: Object.fromEntries(
                    Object.entries(variant.attributes).filter(
                      ([k]) => !INTERNAL_ATTR_KEYS.has(k),
                    ),
                  ),
                }
              : {}),
          }
        : undefined;

    return {
      id: p.id,
      productId: p.product_id,
      title: p.title,
      image: p.selected_variant?.image || "",
      price: p.selected_variant?.price ?? 0,
      embalaje: p.selected_variant?.packaging ?? 0,
      priceCompra: p.selected_variant?.purchase_price ?? 0,
      stock: p.selected_variant?.stock ?? 0,
      Cant: p.selected_variant?.Cant ?? 0,
      default_moneda: p.default_currency_id,
      caja: p.category_id || "",
      ...(variantMinimo ? { selected_variant: variantMinimo } : {}),
    };
  });
}

/** Respuesta de `create_order_event`. El id principal es `order_id`. */
export interface CreateOrderResponse {
  ok: boolean;
  order_id: string;
  event_id: null;
  external_order_id: string;
  status: string;
  details?: { storage?: string; stock_managed?: boolean };
}

export async function UploadPedido(dato: UploadCompraInterface) {
  const descMinimo = {
    pago: dato.desc.pago,
    lugar: dato.desc.lugar,
    total: dato.desc.total,
    moneda: dato.desc.moneda,
    shipping: dato.desc.shipping,
    direccion: dato.desc.direccion,
    descripcion: dato.desc.descripcion,
    phonenumber: dato.desc.phonenumber,
    people: dato.desc.people,
    order_mode: dato.order_mode ?? "detailed",
    code: {
      name: dato.desc.code.name,
      discount: dato.desc.code.discount,
    },
    pedido: minimizarPedido(dato.desc.pedido),
  };

  const params = {
    p_uid: dato.UUID_Shop,
    p_events: dato.events,
    p_desc: descMinimo,
    p_uid_venta: dato.uid,
    p_nombre: dato.nombre,
    p_phonenumber: Number(dato.phonenumber) || 0,
    p_descripcion: dato.descripcion,
    p_created_at: dato.date,
    p_user: dato.user_id,
  };

  const { data, error } = await supabase.rpc("create_order_event", params);

  if (error) {
    console.error("Error al subir pedido:", error);
    throw new Error(error.message);
  }

  const result = data as Partial<CreateOrderResponse> | null;
  if (!result?.order_id) {
    throw new Error("El servidor no devolvió el identificador del pedido.");
  }

  return result as CreateOrderResponse;
}
