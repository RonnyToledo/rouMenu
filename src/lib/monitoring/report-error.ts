"use client";

type ErrorContext = {
  error_type?: string;
  severity?: "INFO" | "WARNING" | "ERROR" | "CRITICAL";
  store_id?: string;
  route?: string;
  method?: string;
  metadata?: Record<string, unknown>;
};

const SOURCE = "roumenu";
const MAX_MESSAGE = 2000;
const recentFingerprints = new Set<string>();

function normalizeError(value: unknown): { message: string; stack?: string } {
  if (value instanceof Error) {
    return { message: value.message || value.name, stack: value.stack };
  }
  if (typeof value === "string") return { message: value };
  try {
    return { message: JSON.stringify(value) };
  } catch {
    return { message: "Unknown client error" };
  }
}

export function reportError(value: unknown, context: ErrorContext = {}) {
  if (typeof window === "undefined") return;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) return;

  const normalized = normalizeError(value);
  const message = normalized.message.slice(0, MAX_MESSAGE);
  const fingerprint = `${context.error_type ?? "CLIENT_ERROR"}|${message}|${normalized.stack?.split("\n")[1] ?? ""}`;
  if (recentFingerprints.has(fingerprint)) return;
  recentFingerprints.add(fingerprint);
  if (recentFingerprints.size > 50) {
    const first = recentFingerprints.values().next().value;
    if (first) recentFingerprints.delete(first);
  }

  const payload = {
    error_type: context.error_type ?? "CLIENT_ERROR",
    severity: context.severity ?? "ERROR",
    message,
    stack_trace: normalized.stack?.slice(0, 12000),
    source: SOURCE,
    environment: process.env.NODE_ENV,
    store_id: context.store_id,
    route: context.route ?? window.location.pathname,
    method: context.method ?? "CLIENT",
    metadata: context.metadata ?? {},
    occurred_at: new Date().toISOString(),
  };

  void fetch(`${url.replace(/\/$/, "")}/functions/v1/error-ingest`, {
    method: "POST",
    mode: "cors",
    credentials: "omit",
    keepalive: true,
    headers: {
      "Content-Type": "application/json",
      apikey: anonKey,
      Authorization: `Bearer ${anonKey}`,
    },
    body: JSON.stringify(payload),
  }).catch(() => {
    // Monitoring is best-effort and must never affect the user operation.
  });
}
