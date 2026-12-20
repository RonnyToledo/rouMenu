/**
 * API Route: POST /api/subscribe-push
 * Guarda la suscripción de Web Push del usuario.
 *
 * Soporta dos modos:
 * - Autenticado: asocia la suscripción al user_id
 * - Anónimo:     asocia la suscripción al shop_key del header x-shop-key
 *
 * El schema de la tabla soporta ambos casos (user_id nullable).
 */

import { createServerSupabaseClient } from "@/lib/core/supabase-server";
import { getSupabaseAdminClient } from "@/lib/server/supabase-admin";
import {
  isSameOriginRequest,
  isValidPushEndpoint,
} from "@/lib/push/validation";
import { NextRequest, NextResponse } from "next/server";

interface PushSubscriptionBody {
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
}

function isPushSubscriptionBody(value: unknown): value is PushSubscriptionBody {
  if (typeof value !== "object" || value === null || !("keys" in value)) {
    return false;
  }
  const keys = value.keys;
  return (
    "endpoint" in value &&
    typeof value.endpoint === "string" &&
    typeof keys === "object" &&
    keys !== null &&
    "p256dh" in keys &&
    typeof keys.p256dh === "string" &&
    "auth" in keys &&
    typeof keys.auth === "string"
  );
}

export async function POST(request: NextRequest) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  try {
    const body: unknown = await request.json();
    if (!isPushSubscriptionBody(body)) {
      return NextResponse.json(
        { error: "Suscripción inválida — faltan endpoint o keys" },
        { status: 400 },
      );
    }

    const subscription = body;

    if (
      !isValidPushEndpoint(subscription.endpoint) ||
      typeof subscription.keys.p256dh !== "string" ||
      typeof subscription.keys.auth !== "string" ||
      subscription.keys.p256dh.length > 256 ||
      subscription.keys.auth.length > 256
    ) {
      return NextResponse.json(
        { error: "Suscripción inválida — faltan endpoint o keys" },
        { status: 400 },
      );
    }

    const rawShopKey = request.headers.get("x-shop-key");
    const shopKey = rawShopKey?.trim() || null;
    if (
      shopKey &&
      (shopKey.length > 180 || /[/?#]/.test(shopKey))
    ) {
      return NextResponse.json({ error: "Invalid shop key" }, { status: 400 });
    }

    // Intentar obtener el usuario autenticado (puede no existir)
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    // Si no hay usuario ni shopKey, no sabemos a quién asociar la suscripción
    if (!user && !shopKey) {
      return NextResponse.json(
        { error: "Se requiere autenticación o x-shop-key" },
        { status: 400 },
      );
    }

    // Guardar con admin client (bypasea RLS, funciona para ambos casos)
    const supabaseAdmin = getSupabaseAdminClient();
    const { error } = await supabaseAdmin.from("push_subscriptions").upsert(
      {
        // Identificadores — al menos uno estará presente
        user_id: user?.id ?? null,
        shop_key: shopKey,

        // Datos de la suscripción Web Push
        subscription,
        endpoint: subscription.endpoint,
        p256dh: subscription.keys.p256dh,
        auth: subscription.keys.auth,

        updated_at: new Date().toISOString(),
      },
      {
        // endpoint es único por dispositivo/navegador
        onConflict: "endpoint",
      },
    );

    if (error) {
      console.error("[subscribe-push] Error guardando suscripción:", error);
      return NextResponse.json(
        { error: "Error guardando suscripción" },
        { status: 500 },
      );
    }

    const who = user ? `usuario ${user.id}` : `tienda ${shopKey}`;
    console.info(`[subscribe-push] ✓ Suscripción guardada para ${who}`);

    return NextResponse.json(
      { success: true, message: "Suscripción guardada" },
      { status: 200 },
    );
  } catch (error) {
    console.error("[subscribe-push] Error:", error);
    return NextResponse.json(
      { error: "Error procesando suscripción" },
      { status: 500 },
    );
  }
}
