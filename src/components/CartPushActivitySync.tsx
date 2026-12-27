"use client";

import { useEffect, useRef } from "react";
import { useCart } from "@/context/domainContexts";
import { syncCartPushActivity } from "@/lib/cart/cartPushActivity";

interface CartPushActivitySyncProps {
  shopKey: string;
}

export function CartPushActivitySync({ shopKey }: CartPushActivitySyncProps) {
  const cart = useCart();
  const lastSignature = useRef<string | null>(null);
  const itemCount = cart.sourceLines.filter(
    (product) => (product.selected_variant?.Cant ?? 0) > 0,
  ).length;
  const signature = cart.sourceLines
    .map((product) => product.product_id + ":" + String(product.selected_variant?.id ?? "") + ":" + String(product.selected_variant?.Cant ?? 0))
    .sort()
    .join("|");

  useEffect(() => {
    if (!cart.hydrated) return;
    // La hidratación inicial no debe registrarse como una nueva interacción.
    if (lastSignature.current === null) {
      lastSignature.current = signature;
      return;
    }
    if (signature === lastSignature.current) return;
    lastSignature.current = signature;

    const timeout = window.setTimeout(() => {
      syncCartPushActivity(shopKey, itemCount).catch((error) => {
        console.error("[cart-push-activity] Could not sync cart activity:", error);
      });
    }, 500);

    return () => window.clearTimeout(timeout);
  }, [cart.hydrated, signature, itemCount, shopKey]);

  return null;
}
