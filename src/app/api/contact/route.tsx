import EmailTemplate from "@/components/emial/Emailtemplate";
import { NextResponse } from "next/server";
import {
  ResendConfigurationError,
  assertResendRecipients,
  getResendFrom,
  sendResendEmail,
} from "@/lib/server/marketing-email";

const MAX_LENGTH = {
  name: 120,
  email: 254,
  reason: 120,
  subject: 180,
  message: 5000,
};

function cleanText(value: unknown, maxLength: number) {
  return typeof value === "string" ? value.trim().slice(0, maxLength) : "";
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "La solicitud no es JSON válido." },
      { status: 400 },
    );
  }

  if (!body || typeof body !== "object") {
    return NextResponse.json(
      { error: "Datos de contacto inválidos." },
      { status: 400 },
    );
  }

  const input = body as Record<string, unknown>;
  const name = cleanText(input.name, MAX_LENGTH.name);
  const email = cleanText(input.email, MAX_LENGTH.email).toLowerCase();
  const reason = cleanText(input.reason, MAX_LENGTH.reason);
  const subject = cleanText(input.subject, MAX_LENGTH.subject).replace(
    /[\r\n]+/g,
    " ",
  );
  const message = cleanText(input.message, MAX_LENGTH.message);

  if (!name || !email || !reason || !subject || !message) {
    return NextResponse.json(
      { error: "Completa todos los campos requeridos." },
      { status: 400 },
    );
  }

  if (!/^\S+@\S+\.\S+$/.test(email)) {
    return NextResponse.json(
      { error: "Introduce un correo válido." },
      { status: 400 },
    );
  }

  const to = process.env.CONTACT_TO_EMAIL || "ronnytoledo87@gmail.com";

  try {
    assertResendRecipients([to]);
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Configura un dominio verificado para enviar mensajes de contacto.",
      },
      { status: 503 },
    );
  }

  try {
    const data = await sendResendEmail({
      from: getResendFrom(),
      to: [to],
      replyTo: email,
      subject: `[RouMenu · ${reason}] ${subject}`,
      text: `Nombre: ${name}\nCorreo: ${email}\nMotivo: ${reason}\nAsunto: ${subject}\n\nMensaje:\n${message}`,
      react: (
        <EmailTemplate
          name={name}
          email={email}
          reason={reason}
          subject={subject}
          message={message}
        />
      ),
    });
    return NextResponse.json({ success: true, id: data?.id });
  } catch (error) {
    const status = error instanceof ResendConfigurationError ? 503 : 502;
    console.error(
      "Contact email request failed:",
      error instanceof Error ? error.message : "Unknown error",
    );
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? `No se pudo enviar el mensaje: ${error.message}`
            : "No se pudo enviar el mensaje. Inténtalo nuevamente más tarde.",
      },
      { status },
    );
  }
}
