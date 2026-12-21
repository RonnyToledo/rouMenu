import { randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getStoreShell } from "@/lib/store/storeData";
import { getSupabaseAdminClient } from "@/lib/server/supabase-admin";
import {
  assertResendRecipients,
  createUnsubscribeToken,
  escapeHtml,
  getResendFrom,
  hashMarketingToken,
  normalizeMarketingEmail,
  sendResendEmail,
} from "@/lib/server/marketing-email";
import { SITE_URL } from "@/lib/seo/siteMeta";

export const runtime = "nodejs";

const RESEND_COOLDOWN_MS = 5 * 60 * 1000;

function response(message: string, status = 200) {
  return NextResponse.json({ message }, { status });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null);
    const shop = typeof body?.shop === "string" ? body.shop.trim() : "";
    const email = normalizeMarketingEmail(body?.email);

    if (!shop || !email || body?.consent !== true) {
      return response(
        "Indica un correo válido y acepta recibir ofertas y novedades.",
        400,
      );
    }
    try {
      assertResendRecipients([email]);
    } catch (error) {
      return response(
        error instanceof Error
          ? error.message
          : "Configura un dominio verificado para enviar correos de confirmación.",
        503,
      );
    }

    const store = await getStoreShell(shop);
    if (!store?.store_id || !store.slug || store.slug !== shop) {
      return response("No se encontró el catálogo.", 404);
    }
    const supabase = getSupabaseAdminClient();
    const { data: subscriptionsEnabled, error: featureError } = await supabase.rpc(
      "store_has_feature",
      {
        p_store_id: store.store_id,
        p_feature_key: "marketing_subscriptions",
      },
    );
    if (featureError) {
      console.error("[marketing/subscribe] Could not verify plan feature:", featureError);
      return response("No se pudo verificar la disponibilidad de suscripciones.", 503);
    }
    if (
      !store.marketing ||
      subscriptionsEnabled !== true ||
      store.active === false
    ) {
      return response("Las suscripciones no están disponibles en esta tienda.", 403);
    }
    if (store.plan_expires_at) {
      const expiresAt = Date.parse(store.plan_expires_at);
      if (!Number.isFinite(expiresAt) || expiresAt <= Date.now()) {
        return response("Las suscripciones no están disponibles en esta tienda.", 403);
      }
    }

    const secret = process.env.MARKETING_UNSUBSCRIBE_SECRET;
    if (!secret) {
      console.error("[marketing/subscribe] Unsubscribe secret is not configured.");
      return response("No se pudo procesar la suscripción en este momento.", 503);
    }

    const { data: existing, error: existingError } = await supabase
      .from("store_marketing_subscribers")
      .select("status, updated_at")
      .eq("store_id", store.store_id)
      .eq("email", email)
      .maybeSingle();

    if (existingError) throw existingError;
    if (existing?.status === "confirmed") {
      return response("Si el correo puede suscribirse, recibirá un mensaje de confirmación.");
    }
    if (
      existing?.status === "pending" &&
      Date.now() - Date.parse(existing.updated_at) < RESEND_COOLDOWN_MS
    ) {
      return response("Si el correo puede suscribirse, recibirá un mensaje de confirmación.");
    }

    const confirmationToken = randomBytes(32).toString("base64url");
    const unsubscribeToken = createUnsubscribeToken(
      store.store_id,
      email,
      secret,
    );
    const now = new Date();
    const { error: saveError } = await supabase
      .from("store_marketing_subscribers")
      .upsert(
        {
          store_id: store.store_id,
          email,
          status: "pending",
          consent_at: now.toISOString(),
          confirmed_at: null,
          unsubscribed_at: null,
          confirmation_token_hash: hashMarketingToken(confirmationToken),
          confirmation_token_expires_at: new Date(
            now.getTime() + 24 * 60 * 60 * 1000,
          ).toISOString(),
          unsubscribe_token_hash: hashMarketingToken(unsubscribeToken),
          updated_at: now.toISOString(),
        },
        { onConflict: "store_id,email" },
      );

    if (saveError) throw saveError;

    const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || SITE_URL;
    const confirmationUrl = new URL("/api/marketing/confirm", baseUrl);
    confirmationUrl.searchParams.set("shop", store.slug);
    confirmationUrl.searchParams.set("token", confirmationToken);
    const safeStoreName = escapeHtml(store.name || "la tienda");
    try {
      await sendResendEmail({
        from: getResendFrom(),
        to: [email],
        subject: `Confirma las ofertas y novedades de ${String(store.name || "la tienda").replace(/[\r\n]/g, " ")}`,
        text: `Confirma tu suscripción a ofertas y novedades de ${store.name || "la tienda"}: ${confirmationUrl.toString()}`,
        html: `
        <div style="font-family:Arial,sans-serif;line-height:1.6;color:#172033">
          <h2>Confirma tu suscripción</h2>
          <p>Solicitaste recibir ofertas y novedades de <strong>${safeStoreName}</strong>.</p>
          <p>Confirma tu dirección de correo para activar la suscripción.</p>
          <p><a href="${escapeHtml(confirmationUrl.toString())}" style="display:inline-block;padding:10px 16px;background:#111827;color:#fff;text-decoration:none;border-radius:8px">Confirmar suscripción</a></p>
          <p style="font-size:12px;color:#64748b">Si no hiciste esta solicitud, puedes ignorar este mensaje.</p>
        </div>
      `,
      });
    } catch (error) {
      console.error("[marketing/subscribe] Resend failed:", error);
      return response(
        error instanceof Error
          ? `No se pudo enviar la confirmación: ${error.message}`
          : "No se pudo enviar el correo de confirmación. Inténtalo más tarde.",
        503,
      );
    }

    return response("Revisa tu correo para confirmar la suscripción.", 202);
  } catch (error) {
    console.error("[marketing/subscribe] Request failed:", error);
    return response("No se pudo procesar la suscripción.", 500);
  }
}
