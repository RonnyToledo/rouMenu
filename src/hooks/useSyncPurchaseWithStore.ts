import { useEffect } from "react";
import type { Dispatch, SetStateAction } from "react";
import type { AppState, Current, Product } from "@/types/InitialStatus";
import type { CompraInterface } from "@/types/interfaces_Cart";
import { smartRound } from "@/lib/pricing/rounding";

/**
 * Sincroniza el checkout con las líneas canónicas del CartContext.
 * Las líneas recibidas ya están convertidas a la moneda seleccionada; no se
 * vuelve a derivar el pedido desde store.products ni a convertir dos veces.
 */
export function useSyncPurchaseWithStore(
  store: AppState,
  cartLines: Product[],
  selectedCurrency: Current | null,
  setPurchase: Dispatch<SetStateAction<CompraInterface>>,
) {
  useEffect(() => {
    const affiliateCoupon = store.afiliate
      ? store.discount_codes.find((coupon) => coupon.code === store.afiliate)
      : undefined;

    const code = affiliateCoupon
      ? {
          discount: affiliateCoupon.discount || 0,
          name: affiliateCoupon.code || "",
        }
      : { discount: 0, name: "" };

    const orderItems = cartLines.filter(
      (item) => (item.selected_variant?.Cant ?? 0) > 0,
    );

    const total = orderItems.reduce((sum, item) => {
      const variant = item.selected_variant;
      const quantity = variant?.Cant ?? 0;
      return sum + ((variant?.price ?? 0) + (variant?.packaging ?? 0)) * quantity;
    }, 0);

    setPurchase((previousPurchase) => ({
      ...previousPurchase,
      code,
      moneda:
        selectedCurrency?.nombre ??
        store.monedas.find((currency) => currency.defecto)?.nombre ??
        "",
      pedido: orderItems,
      total: smartRound(total),
    }));
  }, [
    cartLines,
    selectedCurrency,
    store.afiliate,
    store.discount_codes,
    store.monedas,
    setPurchase,
  ]);
}
