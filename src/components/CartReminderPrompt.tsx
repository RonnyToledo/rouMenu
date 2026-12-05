"use client";

import { useContext, useState } from "react";
import { MyContext } from "@/context/MyContext";
import { usePushNotifications } from "@/hooks/usePushNotifications";
import { syncCartPushActivity } from "@/lib/cart/cartPushActivity";
import { Button } from "@/components/ui/button";
import { BellRing } from "lucide-react";

interface CartReminderPromptProps {
  shopKey: string;
}

export function CartReminderPrompt({ shopKey }: CartReminderPromptProps) {
  const { store } = useContext(MyContext);
  const { supported, permission, isSubscribed, requestPermission } =
    usePushNotifications({ shopKey });
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  if (!supported) return null;

  const enableReminders = async () => {
    setLoading(true);
    setErrorMessage("");
    try {
      const result = await requestPermission();
      if (result !== "granted") {
        setErrorMessage("No se habilitaron los permisos de notificación.");
        return;
      }

      const itemCount = store.products.filter(
        (product) => (product.selected_variant?.Cant ?? 0) > 0,
      ).length;
      await syncCartPushActivity(shopKey, itemCount);
    } catch (error) {
      console.error("[cart-reminder] Could not enable reminders:", error);
      setErrorMessage(
        "No se pudieron activar los recordatorios. Inténtalo nuevamente.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary/20 bg-primary/5 px-4 py-3">
      <div className="min-w-0">
        <p className="text-sm font-medium">
          {isSubscribed
            ? "Recordatorios del carrito activados"
            : "¿Quieres que te recordemos tu carrito?"}
        </p>
        <p className="text-xs text-muted-foreground">
          {isSubscribed
            ? "Te avisaremos después de 1 y 24 horas si no hay actividad."
            : "Puedes recibir avisos después de 1 y 24 horas si no hay actividad."}
        </p>
        {errorMessage ? (
          <p role="alert" className="mt-1 text-xs text-destructive">
            {errorMessage}
          </p>
        ) : null}
        {permission === "denied" ? (
          <p className="mt-1 text-xs text-muted-foreground">
            Las notificaciones están bloqueadas en los ajustes del navegador.
          </p>
        ) : null}
      </div>
      {!isSubscribed && permission !== "denied" ? (
        <Button
          type="button"
          size="sm"
          onClick={enableReminders}
          disabled={loading}
        >
          <BellRing data-icon="inline-start" />
          {loading ? "Activando..." : "Activar"}
        </Button>
      ) : null}
    </div>
  );
}
