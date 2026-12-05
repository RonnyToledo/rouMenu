import {
  buildErrorPayload,
  forwardErrorPayload,
} from "@/lib/monitoring/capture";

export const dynamic = "force-dynamic";

const SEVERITIES = new Set(["INFO", "WARNING", "ERROR", "CRITICAL"]);
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function json(body: unknown, status: number) {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

export async function POST(request: Request) {
  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().startsWith("application/json")) {
    return json({ error: "El Content-Type debe ser application/json." }, 415);
  }
  const origin = request.headers.get("origin");
  if (origin) {
    try {
      if (new URL(origin).origin !== new URL(request.url).origin) {
        return json({ error: "Origen no permitido." }, 403);
      }
    } catch {
      return json({ error: "Origen no válido." }, 403);
    }
  }

  let rawBody: string;
  try {
    rawBody = await request.text();
  } catch {
    return json({ error: "No se pudo leer el reporte." }, 400);
  }
  if (new TextEncoder().encode(rawBody).byteLength > 16_384) {
    return json({ error: "El reporte supera el tamaño permitido." }, 413);
  }

  let input: unknown;
  try {
    input = JSON.parse(rawBody);
  } catch {
    return json({ error: "El reporte debe ser JSON válido." }, 400);
  }
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return json({ error: "El reporte no tiene un formato válido." }, 400);
  }

  const report = input as Record<string, unknown>;
  if (typeof report.message !== "string" || !report.message.trim()) {
    return json({ error: "El reporte debe incluir un mensaje." }, 400);
  }
  if (
    report.severity !== undefined &&
    (typeof report.severity !== "string" || !SEVERITIES.has(report.severity))
  ) {
    return json({ error: "La severidad no es válida." }, 400);
  }
  if (report.store_id !== undefined &&
      (typeof report.store_id !== "string" || !UUID_PATTERN.test(report.store_id))) {
    return json({ error: "store_id debe ser un UUID válido." }, 400);
  }
  if (
    report.metadata !== undefined &&
    (!report.metadata ||
      typeof report.metadata !== "object" ||
      Array.isArray(report.metadata))
  ) {
    return json({ error: "metadata debe ser un objeto." }, 400);
  }

  const payload = buildErrorPayload(new Error(report.message), {
    error_type:
      typeof report.error_type === "string" ? report.error_type : "Error",
    severity:
      typeof report.severity === "string"
        ? (report.severity as "INFO" | "WARNING" | "ERROR" | "CRITICAL")
        : "ERROR",
    store_id: typeof report.store_id === "string" ? report.store_id : undefined,
    route: typeof report.route === "string" ? report.route : undefined,
    method: typeof report.method === "string" ? report.method : undefined,
    request_id:
      typeof report.request_id === "string" ? report.request_id : undefined,
    stack_trace:
      typeof report.stack_trace === "string" ? report.stack_trace : undefined,
    metadata: report.metadata as Record<string, unknown> | undefined,
  });

  const forwardedIp =
    request.headers.get("x-real-ip") ??
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  try {
    await forwardErrorPayload(payload, forwardedIp);
  } catch (error) {
    console.error("[monitoring-ingest] Forwarding failed:", error);
    return json({ error: "El receptor no aceptó el reporte." }, 502);
  }

  return json({ accepted: true }, 202);
}
