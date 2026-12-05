"use client";

import { useEffect } from "react";
import { reportError } from "@/lib/monitoring/capture";
import "./globals.css";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    reportError(error, {
      error_type: "NEXT_GLOBAL_ERROR",
      metadata: { digest: error.digest },
    });
  }, [error]);

  return (
    <html lang="es">
      <body>
        <main className="mx-auto max-w-xl px-5 py-16 text-center">
          <h1 className="text-2xl font-semibold">Error del sistema</h1>
          <p className="mt-2 text-sm text-neutral-600">
            No se pudo cargar la aplicación. Intenta de nuevo.
          </p>
          <button
            className="mt-5 rounded-md bg-neutral-900 px-4 py-2 text-sm text-white"
            onClick={reset}
            type="button"
          >
            Reintentar
          </button>
        </main>
      </body>
    </html>
  );
}
