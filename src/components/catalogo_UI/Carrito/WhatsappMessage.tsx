import type { CompraInterface } from "@/types/interfaces_Cart";
import { smartRound } from "@/lib/pricing/rounding";
import { formatAmount } from "@/lib/pricing/currency";
import {
  discountLabel,
  getApplicableDiscount,
  getVariantBasePrice,
} from "@/lib/cart/discountUtils";
import { buildCartTitle } from "@/lib/cart/variantUtils";

type WhatsAppMessageOptions = {
  moneda: string;
  isModification: boolean;
  isAfiliateCode: boolean;
  adminOrderUid?: string;
};

/**
 * Arma el texto del mensaje de WhatsApp para un pedido.
 * Función pura: no toca contexto ni DOM, así es testeable sola.
 */
export function buildWhatsAppOrderMessage(
  order: CompraInterface,
  orderId: string,
  {
    moneda,
    isModification,
    isAfiliateCode,
    adminOrderUid,
  }: WhatsAppMessageOptions,
): string {
  const subtotal = smartRound(order.total);
  const discountAmount = smartRound(subtotal * (order.code.discount / 100));
  const total = smartRound(
    subtotal - discountAmount + smartRound(order.shipping),
  );

  const lines: string[] = [
    `🛒 *SOLICITUD DE ${isModification ? "MODIFICACIÓN" : "NUEVO"} DE PEDIDO*`,
    `━━━━━━━━━━━━━━━━━━━━━━`,
    ``,
    `📋 *Información del Pedido*`,
    `• ID de Venta: *${orderId}*`,
    `• Cliente: ${order.people}`,
    `• Método de envío: ${order.lugar}`,
  ];

  if (order.direccion) lines.push(`• Dirección: ${order.direccion}`);
  if (order.descripcion) lines.push(`• Aclaración: ${order.descripcion}`);

  lines.push(``, `📦 *Productos*`, `──────────────────────`);

  order.pedido.forEach((producto, index) => {
    const quantity = producto.selected_variant?.Cant || 0;
    if (quantity <= 0) return;

    const unitPrice = producto.selected_variant?.price || 0;
    const packaging = producto.selected_variant?.packaging || 0;
    const lineSubtotal = formatAmount((unitPrice + packaging) * quantity);
    const activeDiscount = getApplicableDiscount(
      producto.selected_variant,
      quantity,
    );
    const baseUnitPrice = getVariantBasePrice(producto.selected_variant);

    lines.push(
      `${index + 1}. ${buildCartTitle(producto.title, producto.selected_variant)}`,
      `   Cantidad: x${quantity} — Precio unitario: ${formatAmount(unitPrice)} ${moneda}`,
    );

    if (activeDiscount) {
      lines.push(`   Descuento aplicado: ${discountLabel(activeDiscount)}`);
    } else if (baseUnitPrice > unitPrice) {
      lines.push(`   Precio base: ${formatAmount(baseUnitPrice)} ${moneda}`);
    }

    if (packaging > 0) {
      lines.push(
        `   Embalaje: ${formatAmount(packaging)} ${moneda} por unidad`,
      );
    }

    lines.push(`   Subtotal: ${lineSubtotal} ${moneda}`);
  });

  lines.push(
    `──────────────────────`,
    ``,
    `💰 *Resumen de Pago*`,
    `• Subtotal: *${formatAmount(subtotal)} ${moneda}*`,
  );

  if (order.code.discount > 0) {
    lines.push(`• Descuento: *-${formatAmount(discountAmount)} ${moneda}*`);
  }
  if (order.lugar !== "Local") {
    lines.push(
      `• Costo de domicilio: ${formatAmount(smartRound(order.shipping))} ${moneda}`,
    );
  }

  lines.push(
    `• Total de la orden: *${formatAmount(total)} ${moneda}*`,
    `• Moneda: ${order.moneda}`,
  );

  if (order.code.name) {
    lines.push(
      `• Código de ${isAfiliateCode ? "Afiliado" : "Descuento"}: *${order.code.name}*`,
    );
  }

  lines.push(`• Numero de telefono: *${order.phonenumber}*`);

  // El enlace usa `order_id`; `adminOrderUid` se conserva como override.
  lines.push(
    ``,
    `🔗 *Enlace del pedido:*`,
    `https://rouadmin.vercel.app/orders/${adminOrderUid ?? orderId}`,
  );

  lines.push(
    ``,
    `━━━━━━━━━━━━━━━━━━━━━━`,
    `_Gracias por confiar en nosotros._ 🙏`,
  );

  return lines.join("\n");
}
