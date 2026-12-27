"use client";

import React, { useContext, useEffect, useMemo, useState } from "react";
import { MyContext } from "@/context/MyContext";
import { useCart, useCurrency } from "@/context/domainContexts";
import { v4 as uuidv4 } from "uuid";
import { smartRound } from "@/lib/pricing/rounding";
import { useAuth } from "@/context/AppContext";
import PreviewRatingGeneral from "../General/PreviewRatingGeneral";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/button";
import Details from "./Details";
import Resumen from "./Resumen";
import CodeDiscount from "./CodeDiscount";
import CartItems from "./CartItems";
import CartDock from "../../cart/CartDock";
import StepIndicator from "../../cart/StepIndicator";
import { useSyncPurchaseWithStore } from "@/hooks/useSyncPurchaseWithStore";
import { useStickyHeader } from "@/hooks/useStickyHeader";
import { useOrderSubmission } from "@/hooks/useOrderSubmission";
import {
  loadStoredCartContact,
  saveStoredCartContact,
} from "../../cart/CartContactStorage";
import type { CompraInterface } from "@/types/interfaces_Cart";
import { isAcceptingOrdersNow } from "@/lib/store/orderAvailability";
import { CartReminderPrompt } from "@/components/CartReminderPrompt";

const INITIAL_PURCHASE: CompraInterface = {
  pago: "cash",
  pedido: [],
  total: 0,
  lugar: "Local",
  phonenumber: "",
  descripcion: "",
  direccion: "",
  shipping: 0,
  code: { discount: 0, name: "" },
  people: "",
  moneda: "",
};

const stepVariants = {
  enter: (step: number) => ({ opacity: 0, x: step === 1 ? -24 : 24 }),
  center: { opacity: 1, x: 0 },
  exit: (step: number) => ({ opacity: 0, x: step === 1 ? 24 : -24 }),
};

export default function CartPage() {
  const { user, loading } = useAuth();

  const { store } = useContext(MyContext);
  const cart = useCart();
  const currency = useCurrency();
  const cartHydrated = cart.hydrated;
  const cartHydrationError = cart.hydrationError;

  const newUID = useMemo(() => uuidv4(), []);

  const [currentStep, setCurrentStep] = useState<1 | 2>(1);
  const [cartSyncReady, setCartSyncReady] = useState(false);
  const [scheduleCheckTime, setScheduleCheckTime] = useState(() => new Date());

  // Configuración procedente de get_store_shell.
  // Si no existe, se conserva el comportamiento anterior.
  const orderMode = store.order_config?.mode === "quick" ? "quick" : "detailed";

  const isQuickMode = orderMode === "quick";

  const isAcceptingOrders =
    !!store.compraUUID || isAcceptingOrdersNow(store, scheduleCheckTime);

  const persistedContact = useMemo(
    () => loadStoredCartContact(store.slug || ""),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const [purchase, setPurchase] = useState<CompraInterface>({
    ...INITIAL_PURCHASE,
    people: persistedContact.nombre,
    phonenumber: persistedContact.phone.startsWith("+")
      ? persistedContact.phone.slice(1)
      : persistedContact.phone,
    lugar: persistedContact.lugar || "Local",
    direccion: persistedContact.direccion || "",
    descripcion: persistedContact.descripcion || "",
  });

  const { sentinelRef } = useStickyHeader();

  useSyncPurchaseWithStore(store, cart.lines, currency.selectedCurrency, setPurchase);

  useEffect(() => {
    setCartSyncReady(cartHydrated);
  }, [cartHydrated]);

  const { downloading, showRatingModal, handleOrderClick, handleCloseRating } =
    useOrderSubmission({
      purchase: isQuickMode ? { ...purchase, descripcion: "" } : purchase,
      store,
      userId: user?.id,
      newUID,
      onOrderSent: () => {
        cart.clear();
        cart.setPurchaseUuid("");
      },
    });

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [currentStep]);

  useEffect(() => {
    const interval = setInterval(
      () => setScheduleCheckTime(new Date()),
      30_000,
    );

    return () => clearInterval(interval);
  }, []);

  // Persistencia de los datos de contacto.
  useEffect(() => {
    if (!store.slug) return;

    saveStoredCartContact(store.slug, {
      nombre: purchase.people,
      phone: purchase.phonenumber,
      lugar: purchase.lugar,
      direccion: purchase.direccion,
      descripcion: purchase.descripcion,
    });
  }, [
    purchase.people,
    purchase.phonenumber,
    purchase.lugar,
    purchase.direccion,
    purchase.descripcion,
    store.slug,
  ]);

  // Sincronización de las opciones de entrega de la tienda.
  useEffect(() => {
    const deliveryOptions = [
      ...(store.local_enabled || (store.envios?.length ?? 0) === 0
        ? [{ lugar: "Local", precio: 0 }]
        : []),
      ...(store.envios ?? []),
    ];

    if (deliveryOptions.length === 0) return;

    const selected =
      deliveryOptions.find((o) => o.lugar === purchase.lugar) ??
      deliveryOptions[0];

    if (
      selected.lugar !== purchase.lugar ||
      selected.precio !== purchase.shipping
    ) {
      setPurchase((prev) => ({
        ...prev,
        lugar: selected.lugar,
        shipping: selected.precio,
      }));
    }
  }, [store.envios, store.local_enabled, purchase.lugar, purchase.shipping]);

  // Si cambia la modalidad de la tienda, el recorrido se adapta.
  useEffect(() => {
    if (isQuickMode) {
      setCurrentStep(1);
    }
  }, [isQuickMode]);

  const totalItems = useMemo(
    () =>
      purchase.pedido.reduce(
        (total, item) => total + (item.selected_variant?.Cant || 0),
        0,
      ),
    [purchase.pedido],
  );

  const discountAmount = useMemo(
    () => smartRound((purchase.total * purchase.code.discount) / 100),
    [purchase.total, purchase.code.discount],
  );

  const grandTotal = useMemo(
    () => purchase.total + smartRound(purchase.shipping) - discountAmount,
    [purchase.total, purchase.shipping, discountAmount],
  );

  const moneda = currency.selectedCurrency?.nombre || "";

  if (loading || !cartHydrated || !cartSyncReady) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="flex min-h-[65dvh] flex-col items-center justify-center gap-3 bg-background text-muted-foreground"
      >
        <div className="size-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
        <p className="text-sm">Cargando tu pedido…</p>
      </div>
    );
  }

  if (cartHydrationError) {
    return (
      <main
        role="alert"
        className="flex min-h-[65dvh] flex-col items-center justify-center px-6 py-16 text-center"
      >
        <h1 className="font-serif text-2xl font-semibold text-foreground">
          No se pudo cargar tu pedido
        </h1>

        <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
          {cartHydrationError}
        </p>

        <Button
          type="button"
          onClick={() => window.location.reload()}
          className="mt-6 min-h-11 rounded-full px-5"
        >
          Reintentar
        </Button>
      </main>
    );
  }

  if (purchase.pedido.length === 0) {
    return (
      <div className="min-h-[70dvh] bg-background">
        <main className="mx-auto flex min-h-[65dvh] max-w-xl flex-col items-center justify-center px-6 py-16 text-center">
          <span className="mb-5 grid size-14 place-items-center rounded-full bg-secondary text-muted-foreground">
            <ShoppingBag aria-hidden="true" className="size-6" />
          </span>

          <h1 className="font-serif text-2xl font-semibold text-foreground">
            Tu pedido está vacío
          </h1>

          <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
            Explora el catálogo y añade los productos que quieras pedir.
          </p>

          <Button className="mt-6 min-h-11 rounded-full px-5">
            <Link href={`/t/${store.slug}#products`}>Explorar catálogo</Link>
          </Button>
        </main>

        <PreviewRatingGeneral
          reviewOpen={showRatingModal}
          onClose={handleCloseRating}
        />
      </div>
    );
  }

  // En modo rápido CartDock recibe el paso 2 para mostrar
  // directamente la acción de confirmar el pedido.
  const dockStep = isQuickMode ? 2 : currentStep;

  return (
    <div className="min-h-screen bg-background pb-28">
      <div ref={sentinelRef} className="h-px" />

      {!isQuickMode && (
        <div className="sticky top-(--header-offset,4rem) z-20 border-b border-border/60 bg-background/80 p-2 backdrop-blur-lg">
          <StepIndicator
            currentStep={currentStep}
            setCurrentStep={(s) => setCurrentStep(s as 1 | 2)}
          />
        </div>
      )}

      <div className="relative mx-auto max-w-3xl overflow-hidden px-4 pt-4">
        {!isAcceptingOrders && (
          <div
            role="status"
            className="mb-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-foreground"
          >
            La tienda está cerrada y no acepta pedidos en este momento. Puedes
            revisar el carrito, pero no confirmar el pedido.
          </div>
        )}

        {!isQuickMode && store.slug ? (
          <CartReminderPrompt shopKey={store.slug} />
        ) : null}

        <AnimatePresence mode="wait" custom={currentStep}>
          {isQuickMode ? (
            <motion.div
              key="quick-order"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22, ease: "easeOut" }}
              className="space-y-4"
            >
              <CartItems compra={purchase} setCompra={setPurchase} />

              <div className="flex items-center justify-between border-t border-border pt-4">
                <span className="text-sm font-medium text-muted-foreground">
                  Total del pedido
                </span>

                <span className="text-xl font-semibold text-foreground tabular-nums">
                  {smartRound(purchase.total).toLocaleString()} {moneda}
                </span>
              </div>
            </motion.div>
          ) : currentStep === 1 ? (
            <motion.div
              key="step-1"
              custom={1}
              variants={stepVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.25, ease: "easeOut" }}
              className="space-y-2"
            >
              <CartItems compra={purchase} setCompra={setPurchase} />

              {store.marketing && store.discount_codes && !store.afiliate && (
                <CodeDiscount compra={purchase} setCompra={setPurchase} />
              )}
            </motion.div>
          ) : (
            <motion.div
              key="step-2"
              custom={2}
              variants={stepVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.25, ease: "easeOut" }}
              className="space-y-2"
            >
              <Details
                compra={purchase}
                setCompra={setPurchase}
                mode="detailed"
              />

              <Resumen compra={purchase} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <CartDock
        currentStep={dockStep}
        totalItems={totalItems}
        stepTotal={
          isQuickMode
            ? purchase.total
            : currentStep === 2
              ? grandTotal
              : purchase.total
        }
        moneda={moneda}
        downloading={downloading}
        isModification={!!store.compraUUID}
        onContinue={() => {
          if (!isQuickMode) setCurrentStep(2);
        }}
        onSubmitOrder={handleOrderClick}
        ordersAvailable={isAcceptingOrders}
      />

      <PreviewRatingGeneral
        reviewOpen={showRatingModal}
        onClose={handleCloseRating}
      />
    </div>
  );
}
