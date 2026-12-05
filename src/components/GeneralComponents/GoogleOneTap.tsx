"use client";

import { useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/core/supabase";

type CredentialResponse = { credential: string };

export default function GoogleOneTap() {
  const router = useRouter();

  const handleCallback = useCallback(
    async (response: CredentialResponse) => {
      const { error } = await supabase.auth.signInWithIdToken({
        provider: "google",
        token: response.credential,
      });
      if (error) {
        console.error("Error en One Tap:", error.message);
        return;
      }
      router.refresh();
    },
    [router],
  );

  useEffect(() => {
    let cancelled = false;
    let script: HTMLScriptElement | null = null;

    const initializeGoogle = () => {
      const google = window.google;
      const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
      if (cancelled || !google || !clientId) return;
      try {
        // Si ya hay sesión activa, no mostrar el prompt
        google.accounts.id.initialize({
          client_id: clientId,
          callback: handleCallback,
          auto_select: false,
          cancel_on_tap_outside: false,
          itp_support: true,
          context: "signin",
        });

        google.accounts.id.prompt((notification) => {
          if (notification.isNotDisplayed()) {
            console.warn(
              "One Tap no se mostró:",
              notification.getNotDisplayedReason(),
            );
          } else if (notification.isSkippedMoment()) {
            console.warn("One Tap omitido:", (notification as any).getSkippedReason?.());
          } else if (notification.isDismissedMoment()) {
            console.info("One Tap cerrado:", (notification as any).getDismissedReason?.());
          }
        });
      } catch (err) {
        console.error("Error inicializando Google One Tap:", err);
      }
    };

    const initializeAfterSession = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (cancelled || session?.user) return;

      const existingScript = document.getElementById("google-gsi-script");
      if (existingScript) {
        script = existingScript as HTMLScriptElement;
        if (window.google) initializeGoogle();
        else
          existingScript.addEventListener("load", initializeGoogle, {
            once: true,
          });
        return;
      }

      script = document.createElement("script");
      script.id = "google-gsi-script";
      script.src = "https://accounts.google.com/gsi/client";
      script.async = true;
      script.defer = true;
      script.addEventListener("load", initializeGoogle, { once: true });

      document.body.appendChild(script);
    };

    initializeAfterSession();

    return () => {
      cancelled = true;
      script?.removeEventListener("load", initializeGoogle);
      try {
        window.google?.accounts?.id?.cancel();
      } catch {
        // ignore
      }
    };
  }, [handleCallback]);

  return null;
}
