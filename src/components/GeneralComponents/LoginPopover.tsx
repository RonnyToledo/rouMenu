// components/LoginPopover.tsx
"use client";

import { supabase } from "@/lib/core/supabase";
import Link from "next/link";
import { useState } from "react";

interface LoginPopoverProps {
  redirectTo?: string;
  isOpen: boolean;
  onClose: () => void;
  message?: string;
}

export default function LoginPopover({
  redirectTo = "/dashboard",
  isOpen,
  onClose,
  message,
}: LoginPopoverProps) {
  const [loading1, setLoading1] = useState(false);

  const handleGoogleLoginPopup = async () => {
    setLoading1(true);
    let popup: Window | null = null;
    let cleanup = () => {};

    try {
      const callbackUrl = new URL("/auth/callback", window.location.origin);
      callbackUrl.searchParams.set("redirectTo", redirectTo);

      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: callbackUrl.toString(),
          skipBrowserRedirect: true,
          queryParams: {
            access_type: "offline",
            prompt: "consent",
          },
        },
      });

      if (error) throw error;
      if (!data?.url) throw new Error("No se obtuvo la URL de autorización");

      // abrir popup centrado
      const width = 500;
      const height = 650;
      const left = window.screenX + (window.outerWidth - width) / 2;
      const top = window.screenY + (window.outerHeight - height) / 2;

      popup = window.open(
        data.url,
        "Google Login",
        `width=${width},height=${height},left=${left},top=${top},toolbar=no,menubar=no,scrollbars=yes,resizable=yes`,
      );

      if (!popup) {
        alert("Por favor permite las ventanas emergentes para iniciar sesión");
        setLoading1(false);
        return;
      }

      // promise que espera el mensaje desde el popup
      const waitForAuth = new Promise<void>((resolve, reject) => {
        const onMessage = (event: MessageEvent) => {
          // IMPORTANTE: comprobar origin para seguridad
          if (event.origin !== window.location.origin) return;

          const payload = event.data;
          if (payload?.type === "supabase-auth-success") {
            resolve();
          } else if (payload?.type === "supabase-auth-error") {
            reject(new Error(payload?.error || "Auth error from popup"));
          }
        };

        // cleanup function
        cleanup = () => {
          window.removeEventListener("message", onMessage);
        };

        window.addEventListener("message", onMessage);

        // timeout
        const timer = window.setTimeout(() => {
          cleanup();
          reject(new Error("timeout"));
        }, 30000);

        // vigilar si el popup fue cerrado por el usuario
        const interval = window.setInterval(() => {
          if (popup && popup.closed) {
            window.clearTimeout(timer);
            window.clearInterval(interval);
            cleanup();
            reject(new Error("popup_closed"));
          }
        }, 500);
      });

      // esperar el mensaje
      await waitForAuth;

      // si llegamos aquí, login ok
      try {
        popup?.close();
      } catch {}

      onClose();
      // recarga o redirección (según tu flujo)
      window.location.href = redirectTo;
    } catch (err) {
      console.error("Error al iniciar sesión (popup):", err);
    } finally {
      setLoading1(false);
      cleanup(); // asegurar limpieza
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 dark:bg-black/70 flex items-center justify-center z-60">
      <div className="bg-white dark:bg-slate-900 rounded-lg p-6 max-w-md w-full mx-4 relative animate-fadeIn">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 dark:text-slate-500 dark:hover:text-slate-300"
          disabled={loading1}
        >
          <svg
            className="w-6 h-6"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            {" "}
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M6 18L18 6M6 6l12 12"
            />{" "}
          </svg>
        </button>

        {message && (
          <div className="mb-4 p-4 bg-yellow-50 dark:bg-yellow-900/30 border-l-4 border-yellow-400 dark:border-yellow-500 rounded">
            <svg
              className="h-5 w-5 text-yellow-400 dark:text-yellow-500"
              viewBox="0 0 20 20"
              fill="currentColor"
            >
              {" "}
              <path
                fillRule="evenodd"
                d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z"
                clipRule="evenodd"
              />{" "}
            </svg>
            <p className="text-sm text-yellow-700 dark:text-yellow-300 font-medium">
              {message}
            </p>
          </div>
        )}

        <h2 className="text-2xl font-bold mb-2 text-slate-800 dark:text-slate-100">
          Iniciar Sesión
        </h2>
        <p className="text-slate-600 dark:text-slate-400 mb-6">
          Inicia sesión para continuar con tu compra
        </p>

        <button
          onClick={handleGoogleLoginPopup}
          disabled={loading1}
          className="w-full flex items-center justify-center gap-3 bg-white dark:bg-slate-700 border-2 border-slate-300 dark:border-slate-600 rounded-lg px-6 py-3 text-slate-700 dark:text-slate-200 font-medium hover:bg-slate-50 dark:hover:bg-slate-600 hover:border-slate-400 dark:hover:border-slate-500 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading1 ? (
            <div className="w-5 h-5 border-2 border-slate-300 dark:border-slate-500 border-t-slate-700 dark:border-t-slate-200 rounded-full animate-spin" />
          ) : (
            <>
              <svg className="w-5 h-5" viewBox="0 0 24 24">
                {" "}
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />{" "}
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />{" "}
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                />{" "}
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                />{" "}
              </svg>
              Continuar con Google
            </>
          )}
        </button>

        <p className="mt-4 text-sm text-slate-500 dark:text-slate-400 text-center">
          Al continuar, aceptas nuestros{" "}
          <Link href="/terminos" className="underline underline-offset-2">
            términos y condiciones
          </Link>{" "}
          y confirmas que has leído la{" "}
          <Link href="/privacidad" className="underline underline-offset-2">
            política de privacidad
          </Link>
        </p>
      </div>
    </div>
  );
}
