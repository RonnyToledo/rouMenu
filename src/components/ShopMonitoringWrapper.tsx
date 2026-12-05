/**
 * Registra el service worker y sincroniza la actividad del carrito en /t/[shop].
 *
 * Uso en /t/[shop]/layout.tsx:
 *
 * <ShopMonitoringWrapper shop={params.shop} store={storeData} />
 */

import { PushNotificationInitializer } from "@/components/PushNotificationInitializer";
import { CartPushActivitySync } from "@/components/CartPushActivitySync";

interface ShopMonitoringWrapperProps {
  shop: string;
}

export function ShopMonitoringWrapper({ shop }: ShopMonitoringWrapperProps) {
  return (
    <>
      {/* El consentimiento se solicita desde el carrito, no al abrir la tienda. */}
      <PushNotificationInitializer shopKey={shop} autoRequest={false} />
      <CartPushActivitySync shopKey={shop} />
    </>
  );
}

export default ShopMonitoringWrapper;
