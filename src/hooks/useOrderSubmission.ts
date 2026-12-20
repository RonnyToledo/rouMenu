import { useCallback, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { isValidPhoneNumber } from "libphonenumber-js";
// TODO: ajustar la ruta segÃºn dÃ³nde quede UploadPedido.tsx respecto a este hook
import { UploadPedido } from "../components/catalogo_UI/Carrito/UploadPedido";
import { buildWhatsAppOrderMessage } from "../components/catalogo_UI/Carrito/WhatsappMessage";
import { openWhatsAppLink } from "../components/catalogo_UI/Carrito/WhatsappLink ";
import type { CompraInterface } from "@/types/interfaces_Cart";
import { AppState } from "@/types/InitialStatus";
import { supabase } from "@/lib/core/supabase";
import {
  isAcceptingOrdersNow,
  requiresDeliveryAddress,
} from "@/lib/store/orderAvailability";

type PendingOrder = {
  snapshot: CompraInterface;
  uid: string;
  orderId?: string;
};

type UseOrderSubmissionArgs = {
  purchase: CompraInterface;
  store: AppState;
  userId?: string;
  newUID: string;
  onOrderSent: () => void; // ej: dispatchStore({ type: "Clean" })
};

const FALLBACK_USER_ID = "ac645d7e-af66-47fd-befc-46300a2daeb4";

export function useOrderSubmission({
  purchase,
  store,
  userId,
  newUID,
  onOrderSent,
}: UseOrderSubmissionArgs) {
  const router = useRouter();
  const [downloading, setDownloading] = useState(false);
  const [showRatingModal, setShowRatingModal] = useState(false);

  const pendingOrderRef = useRef<PendingOrder | null>(null);
  const hasSentWhatsappRef = useRef(false);
  const isUploadingRef = useRef(false);

  const moneda = store.monedas.find((m) => m.defecto)?.nombre || "";

  const goBackAfterOrder = useCallback(() => {
    if (store.compraUUID) router.push("/user");
    else router.back();
  }, [router, store.compraUUID]);

  const sendWhatsAppOnce = useCallback(
    (orderId: string) => {
      const pending = pendingOrderRef.current;
      if (!pending || hasSentWhatsappRef.current) return;

      const mensaje = buildWhatsAppOrderMessage(pending.snapshot, orderId, {
        moneda,
        isModification: !!store.compraUUID,
        isAfiliateCode: !!store.afiliate,
      });

      hasSentWhatsappRef.current = true;
      openWhatsAppLink(store.phone || 0, mensaje);
      onOrderSent();
    },
    [moneda, store.compraUUID, store.afiliate, store.phone, onOrderSent],
  );

  const handleOrderClick = useCallback(async () => {
    if (isUploadingRef.current || hasSentWhatsappRef.current) return;

    if (!purchase.people.trim()) {
      toast.error("Sin destinatario", {
        description: "Ingrese un nombre para continuar con su pedido",
      });
      return;
    }
    if (!isValidPhoneNumber(`+${purchase.phonenumber}`)) {
      toast.error("NÃºmero de telÃ©fono invÃ¡lido", {
        description: "Por favor, ingrese un nÃºmero de telÃ©fono vÃ¡lido",
      });
      return;
    }
    if (purchase.total === 0) {
      toast.error("No hay productos en su carrito", {
        description: "Agregue productos a su carrito antes de continuar",
      });
      return;
    }
    if (!store.compraUUID && !isAcceptingOrdersNow(store)) {
      toast.error("Tienda cerrada", {
        description:
          "Esta tienda no estÃ¡ aceptando pedidos fuera del horario de atenciÃ³n.",
      });
      return;
    }
    if (
      requiresDeliveryAddress(store, purchase.lugar) &&
      !purchase.direccion.trim()
    ) {
      toast.error("Falta la direcciÃ³n de entrega", {
        description: "Escribe la direcciÃ³n completa para continuar.",
      });
      return;
    }
    if (!store.slug) {
      toast.error("No se pudo identificar la tienda", {
        description: "Actualiza la pÃ¡gina e intÃ©ntalo nuevamente.",
      });
      return;
    }

    isUploadingRef.current = true;
    setDownloading(true);

    const snapshot = structuredClone(purchase);
    const uid = store.compraUUID || newUID;
    pendingOrderRef.current = { snapshot, uid };

    try {
      const data = await UploadPedido({
        UUID_Shop: store.store_id,
        events: "compra",
        descripcion: snapshot.descripcion,
        date: getServerISOString(store.server_now),
        desc: snapshot,
        uid,
        nombre: snapshot.people,
        phonenumber: snapshot.phonenumber,
        user_id: userId || FALLBACK_USER_ID,
      });

      // `event_id` siempre llega null: el identificador del pedido es `order_id`.
      const orderId = data.order_id ?? data.external_order_id ?? uid;
      if (pendingOrderRef.current) {
        pendingOrderRef.current.orderId = orderId;
      }

      let alreadyRated = false;

      if (userId) {
        const { data: hasStoreReview, error: reviewCheckError } =
          await supabase.rpc("has_store_review", {
            tienda_slug: store.slug,
          });
        if (reviewCheckError || typeof hasStoreReview !== "boolean") {
          const error =
            reviewCheckError ??
            new Error("Respuesta de verificaciÃ³n de reseÃ±a no vÃ¡lida");
          console.error("No se pudo verificar la reseÃ±a previa:", error);
          toast.error("No se pudo verificar la reseÃ±a", {
            description:
              "Continuaremos con el pedido sin abrir el formulario de reseÃ±a.",
          });
          sendWhatsAppOnce(orderId);
          goBackAfterOrder();
          return;
        }
        alreadyRated ||= hasStoreReview;
      }

      if (alreadyRated) {
        sendWhatsAppOnce(orderId);
        goBackAfterOrder();
      } else {
        setShowRatingModal(true);
      }
    } catch (err) {
      console.error(err);
      toast.error("Error al enviar el pedido", {
        description: "No se pudo completar la solicitud. Intente nuevamente.",
      });
    } finally {
      isUploadingRef.current = false;
      setDownloading(false);
    }
  }, [purchase, store, newUID, userId, sendWhatsAppOnce, goBackAfterOrder]);

  const handleCloseRating = useCallback(() => {
    setShowRatingModal(false);

    const pending = pendingOrderRef.current;
    if (!pending?.orderId) {
      goBackAfterOrder();
      return;
    }

    sendWhatsAppOnce(pending.orderId);
    goBackAfterOrder();
  }, [sendWhatsAppOnce, goBackAfterOrder]);

  return {
    downloading,
    showRatingModal,
    handleOrderClick,
    handleCloseRating,
  };
}

const getServerISOString = (serverNow?: string | null) => {
  const serverNowMs = Date.parse(serverNow ?? "");
  const serverOffsetMs = Number.isFinite(serverNowMs)
    ? serverNowMs - Date.now()
    : 0;
  // Mantiene el instante UTC corregido por el desfase del reloj del dispositivo.
  return new Date(Date.now() + serverOffsetMs).toISOString();
};

