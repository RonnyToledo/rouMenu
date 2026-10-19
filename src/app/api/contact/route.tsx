import EmailTemplate from "@/components/emial/Emailtemplate";
import { NextResponse } from "next/server";
import { Resend } from "resend";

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

  const apiKey =
    process.env.RESEND_API_KEY || process.env.NEXT_PUBLIC_RESEND_API;
  const from =
    process.env.RESEND_FROM_EMAIL || "RouMenu <onboarding@resend.dev>";
  const to = process.env.CONTACT_TO_EMAIL || "ronnytoledo87@gmail.com";

  if (!process.env.RESEND_API_KEY && process.env.NEXT_PUBLIC_RESEND_API) {
    console.warn(
      "Using legacy NEXT_PUBLIC_RESEND_API. Move this secret to RESEND_API_KEY and rotate it.",
    );
  }

  if (!apiKey) {
    console.error(
      "Contact email is not configured: RESEND_API_KEY is missing.",
    );
    return NextResponse.json(
      {
        error:
          "El envío de mensajes no está configurado. Escríbenos directamente por correo.",
      },
      { status: 503 },
    );
  }

  try {
    const resend = new Resend(apiKey);
    const { data, error } = await resend.emails.send({
      from,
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

    if (error) {
      console.error("Resend contact email failed:", error.message);
      return NextResponse.json(
        {
          error:
            "No se pudo enviar el mensaje. Inténtalo nuevamente más tarde.",
        },
        { status: 502 },
      );
    }

    return NextResponse.json({ success: true, id: data?.id });
  } catch (error) {
    console.error(
      "Contact email request failed:",
      error instanceof Error ? error.message : "Unknown error",
    );
    return NextResponse.json(
      {
        error: "No se pudo enviar el mensaje. Inténtalo nuevamente más tarde.",
      },
      { status: 500 },
    );
  }
}
