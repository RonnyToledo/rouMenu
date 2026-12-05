import { getSupabaseAdminClient } from "@/lib/server/supabase-admin";
import { createServerSupabaseClient } from "@/lib/core/supabase-server";
import { NextRequest, NextResponse } from "next/server";
import webpush, { type PushSubscription as WebPushSubscription } from "web-push";

interface PushSubscriptionRow {
  endpoint: string;
  p256dh: string;
  auth: string;
}

function isPushSubscriptionRow(value: unknown): value is PushSubscriptionRow {
  return (
    typeof value === "object" &&
    value !== null &&
    "endpoint" in value &&
    typeof value.endpoint === "string" &&
    "p256dh" in value &&
    typeof value.p256dh === "string" &&
    "auth" in value &&
    typeof value.auth === "string"
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export async function POST(request: NextRequest) {
  try {
    const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
    const privateKey = process.env.VAPID_PRIVATE_KEY;
    if (!publicKey || !privateKey) {
      return NextResponse.json(
        { error: "Web Push server keys are not configured" },
        { status: 503 },
      );
    }
    webpush.setVapidDetails("mailto:noreply@roumenu.com", publicKey, privateKey);

    const data: unknown = await request.json();
    if (!isRecord(data)) {
      return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
    }

    const { title, body, link, icon, badge } = data;

    if (
      typeof title !== "string" ||
      typeof body !== "string" ||
      !title.trim() ||
      !body.trim() ||
      title.length > 120 ||
      body.length > 2000 ||
      (link !== undefined && typeof link !== "string") ||
      (icon !== undefined && typeof icon !== "string") ||
      (badge !== undefined && typeof badge !== "string")
    ) {
      return NextResponse.json(
        { error: "A valid title and body are required" },
        { status: 400 },
      );
    }

    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "No autenticado" }, { status: 401 });
    }

    const adminSupabase = getSupabaseAdminClient();
    const { data: subscriptionData, error } = await adminSupabase
      .from("push_subscriptions")
      .select("endpoint,p256dh,auth")
      .eq("user_id", user.id);

    if (error) {
      console.error("Error leyendo suscripciones:", error);
      return NextResponse.json(
        { error: "Unable to load push subscriptions" },
        { status: 503 },
      );
    }

    const subscriptions = (Array.isArray(subscriptionData)
      ? subscriptionData
      : []
    ).filter(isPushSubscriptionRow);

    if (subscriptions.length === 0) {
      return NextResponse.json(
        { message: "No hay suscripciones para enviar", count: 0 },
        { status: 200 },
      );
    }

    // Preparar payload
    const payload = JSON.stringify({
      title,
      body,
      icon: icon || "/icon-192x192.svg",
      badge: badge || "/badge-72x72.svg",
      data: {
        link: link || "/",
      },
    });

    // Enviar a todas las suscripciones
    const results = await Promise.allSettled(
      subscriptions.map((subscription) =>
        webpush.sendNotification(
          {
            endpoint: subscription.endpoint,
            keys: { p256dh: subscription.p256dh, auth: subscription.auth },
          } satisfies WebPushSubscription,
          payload,
        ),
      ),
    );

    const succeeded = results.filter((r) => r.status === "fulfilled").length;
    const failed = results.filter((r) => r.status === "rejected").length;

    const expiredEndpoints = results.flatMap((result, index) => {
      if (result.status !== "rejected") return [];
      const statusCode =
        typeof result.reason === "object" &&
        result.reason !== null &&
        "statusCode" in result.reason
          ? result.reason.statusCode
          : undefined;
      return statusCode === 404 || statusCode === 410
        ? [subscriptions[index].endpoint]
        : [];
    });

    if (expiredEndpoints.length > 0) {
      const { error: cleanupError } = await adminSupabase
        .from("push_subscriptions")
        .delete()
        .eq("user_id", user.id)
        .in("endpoint", expiredEndpoints);
      if (cleanupError) {
        console.error("Error limpiando suscripciones expiradas:", cleanupError);
      }
    }

    console.info(
      `✓ Notificaciones enviadas: ${succeeded} exitosas, ${failed} fallidas`,
    );

    return NextResponse.json(
      {
        success: true,
        message: `Notificación enviada a ${succeeded} usuarios`,
        stats: { sent: succeeded, failed, total: subscriptions.length },
      },
      { status: 200 },
    );
  } catch (error) {
    console.error("Error en send-push:", error);
    return NextResponse.json(
      { error: "Error enviando notificaciones" },
      { status: 500 },
    );
  }
}
