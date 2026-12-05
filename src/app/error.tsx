"use client";

import { useEffect } from "react";
import { reportError } from "@/lib/monitoring/capture";

export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    reportError(error, {
      error_type: "NEXT_ROUTE_ERROR",
      metadata: { digest: error.digest },
    });
  }, [error]);

  return (
    <main className="mx-auto max-w-xl px-5 py-16 text-center">
      <h1 className="text-2xl font-semibold">No se pudo cargar esta página</h1>
      <p className="mt-2 text-sm text-neutral-600">
        El error quedó registrado. Intenta cargar la página de nuevo.
      </p>
      <button
        className="mt-5 rounded-md bg-neutral-900 px-4 py-2 text-sm text-white"
        onClick={reset}
        type="button"
      >
        Reintentar
      </button>
    </main>
  );
}
