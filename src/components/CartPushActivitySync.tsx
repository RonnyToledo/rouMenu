"use client";

import { useContext, useEffect, useRef } from "react";
import { MyContext } from "@/context/MyContext";
import { syncCartPushActivity } from "@/lib/cart/cartPushActivity";

interface CartPushActivitySyncProps {
  shopKey: string;
}

export function CartPushActivitySync({ shopKey }: CartPushActivitySyncProps) {
  const { store } = useContext(MyContext);
  const lastVersion = useRef(store.cartActivityVersion ?? 0);
  const itemCount = store.products.filter(
    (product) => (product.selected_variant?.Cant ?? 0) > 0,
  ).length;

  useEffect(() => {
    const currentVersion = store.cartActivityVersion ?? 0;
    if (currentVersion === lastVersion.current) return;
    lastVersion.current = currentVersion;

    const timeout = window.setTimeout(() => {
      syncCartPushActivity(shopKey, itemCount).catch((error) => {
        console.error("[cart-push-activity] Could not sync cart activity:", error);
      });
    }, 500);

    return () => window.clearTimeout(timeout);
  }, [itemCount, shopKey, store.cartActivityVersion]);

  return null;
}
