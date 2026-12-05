"use client";

import { useEffect } from "react";
import { reportError } from "@/lib/monitoring/capture";

export default function ErrorReporter() {
  useEffect(() => {
    const onError = (event: ErrorEvent) => {
      reportError(event.error ?? new Error(event.message), {
        error_type: "WINDOW_ERROR",
      });
    };
    const onRejection = (event: PromiseRejectionEvent) => {
      reportError(event.reason, { error_type: "UNHANDLED_REJECTION" });
    };

    window.addEventListener("error", onError);
    window.addEventListener("unhandledrejection", onRejection);
    return () => {
      window.removeEventListener("error", onError);
      window.removeEventListener("unhandledrejection", onRejection);
    };
  }, []);

  return null;
}
