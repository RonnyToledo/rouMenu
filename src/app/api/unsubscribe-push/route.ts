/**
 * API Route: POST /api/unsubscribe-push
 * Elimina la suscripción de Web Push del usuario
 */

import { getSupabaseAdminClient } from "@/lib/server/supabase-admin";
import {
  isSameOriginRequest,
  isValidPushEndpoint,
} from "@/lib/push/validation";
import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json(
      { error: "Invalid request origin" },
      { status: 403 },
    );
  }

  try {
    const body: unknown = await request.json();
    const endpoint =
      typeof body === "object" &&
      body !== null &&
      "endpoint" in body &&
      typeof body.endpoint === "string"
        ? body.endpoint
        : "";
    if (!isValidPushEndpoint(endpoint)) {
      return NextResponse.json({ error: "Invalid endpoint" }, { status: 400 });
    }

    const supabase = getSupabaseAdminClient();
    const { error: subscriptionError } = await supabase
      .from("push_subscriptions")
      .delete()
      .eq("endpoint", endpoint);

    if (subscriptionError) {
      console.error("Error eliminando suscripción:", subscriptionError);
      return NextResponse.json(
        { error: "Error eliminando suscripción" },
        { status: 500 },
      );
    }

    const { error: reminderError } = await supabase
      .from("cart_push_reminders")
      .delete()
      .eq("endpoint", endpoint);

    if (reminderError) {
      console.error("Error cancelando recordatorios:", reminderError);
      return NextResponse.json(
        { error: "Error cancelando recordatorios" },
        { status: 503 },
      );
    }

    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    console.error("Error en unsubscribe-push:", error);
    return NextResponse.json(
      { error: "Error procesando desuscripción" },
      { status: 500 },
    );
  }
}
