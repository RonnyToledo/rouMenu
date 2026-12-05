import "server-only";

import { createHash, createHmac } from "node:crypto";
import { Resend } from "resend";

const DEV_SANDBOX_FROM = "RouMenu <onboarding@resend.dev>";
const RESEND_TEST_EMAIL =
  /^(?:delivered|bounced|complained|suppressed)(?:\+[A-Za-z0-9._-]+)?@resend\.dev$/i;

export class ResendConfigurationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ResendConfigurationError";
  }
}

export function escapeHtml(value: string): string {
  const escapes: Record<string, string> = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  };
  return value.replace(/[&<>"']/g, (character) => escapes[character]);
}

export function normalizeMarketingEmail(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const email = value.trim().toLowerCase();
  if (
    email.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  ) {
    return null;
  }
  return email;
}

export function hashMarketingToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function createUnsubscribeToken(
  storeId: string,
  email: string,
  secret: string,
): string {
  return createHmac("sha256", secret)
    .update(`${storeId}:${email.toLowerCase()}`)
    .digest("base64url");
}

export function createResendClient(): Resend {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) {
    throw new ResendConfigurationError(
      "RESEND_API_KEY no está configurado en el servidor.",
    );
  }
  return new Resend(apiKey);
}

export function getResendFrom(): string {
  const from = process.env.RESEND_FROM_EMAIL?.trim();
  if (from) return from;
  if (process.env.NODE_ENV === "development") return DEV_SANDBOX_FROM;
  throw new ResendConfigurationError(
    "RESEND_FROM_EMAIL no está configurado. Configura un remitente de un dominio verificado en Resend.",
  );
}

export function isResendSandboxMode(): boolean {
  const from = process.env.RESEND_FROM_EMAIL?.trim();
  return from
    ? /@resend\.dev(?:>|$)/i.test(from)
    : process.env.NODE_ENV === "development";
}

export function assertResendRecipients(recipients: string[]): void {
  if (
    isResendSandboxMode() &&
    recipients.some((recipient) => !RESEND_TEST_EMAIL.test(recipient))
  ) {
    throw new Error(
      "El remitente sandbox local solo admite las direcciones de prueba de Resend. Configura RESEND_FROM_EMAIL con un dominio verificado para enviar a destinatarios reales.",
    );
  }
}

export async function sendResendEmail(
  payload: Parameters<Resend["emails"]["send"]>[0],
) {
  const recipients = Array.isArray(payload.to) ? payload.to : [payload.to];
  assertResendRecipients(recipients);
  const { data, error } = await createResendClient().emails.send({
    from: getResendFrom(),
    ...payload,
  });
  if (error) throw new Error(error.message);
  return data;
}
