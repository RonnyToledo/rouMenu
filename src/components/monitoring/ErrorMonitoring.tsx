"use client";

import { useEffect } from "react";
import { reportError } from "@/lib/monitoring/report-error";

export function ErrorMonitoring() {
  useEffect(() => {
    const handleError = (event: ErrorEvent) => {
      reportError(event.error ?? event.message, {
        error_type: "UNCAUGHT_CLIENT_ERROR",
        metadata: {
          filename: event.filename,
          line: event.lineno,
          column: event.colno,
        },
      });
    };

    const handleRejection = (event: PromiseRejectionEvent) => {
      reportError(event.reason, { error_type: "UNHANDLED_REJECTION" });
    };

    window.addEventListener("error", handleError);
    window.addEventListener("unhandledrejection", handleRejection);

    return () => {
      window.removeEventListener("error", handleError);
      window.removeEventListener("unhandledrejection", handleRejection);
    };
  }, []);

  return null;
}
