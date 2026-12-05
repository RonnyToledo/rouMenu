import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdminClient } from "@/lib/server/supabase-admin";
import { escapeHtml, hashMarketingToken } from "@/lib/server/marketing-email";
import { SITE_URL } from "@/lib/seo/siteMeta";

export const runtime = "nodejs";

function htmlResponse(title: string, message: string, status = 200, link?: string) {
  const action = link
    ? `<p><a href="${escapeHtml(link)}">Volver al catálogo</a></p>`
    : "";
  return new NextResponse(
    `<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(title)}</title><body style="font-family:Arial,sans-serif;max-width:560px;margin:12vh auto;padding:24px;color:#172033"><h1>${escapeHtml(title)}</h1><p>${escapeHtml(message)}</p>${action}</body></html>`,
    {
      status,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store",
      },
    },
  );
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const shop = searchParams.get("shop")?.trim();
  const token = searchParams.get("token");
  if (!shop || !token || token.length > 200) {
    return htmlResponse("Enlace inválido", "Solicita una nueva suscripción.", 400);
  }

  try {
    const supabase = getSupabaseAdminClient();
    const { data: store, error: storeError } = await supabase
      .from("stores")
      .select("id_uuid, slug")
      .eq("slug", shop)
      .maybeSingle();

    if (storeError) throw storeError;
    if (!store) {
      return htmlResponse("Catálogo no encontrado", "No se pudo confirmar la suscripción.", 404);
    }

    const { data: subscriber, error: subscriberError } = await supabase
      .from("store_marketing_subscribers")
      .select("id")
      .eq("store_id", store.id_uuid)
      .eq("status", "pending")
      .eq("confirmation_token_hash", hashMarketingToken(token))
      .gt("confirmation_token_expires_at", new Date().toISOString())
      .maybeSingle();

    if (subscriberError) throw subscriberError;
    if (!subscriber) {
      return htmlResponse(
        "Enlace vencido o inválido",
        "Solicita una nueva suscripción para recibir otro enlace de confirmación.",
        400,
      );
    }

    const { error: updateError } = await supabase
      .from("store_marketing_subscribers")
      .update({
        status: "confirmed",
        confirmed_at: new Date().toISOString(),
        confirmation_token_hash: null,
        confirmation_token_expires_at: null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", subscriber.id);

    if (updateError) throw updateError;

    const catalogUrl = new URL(
      `/t/${encodeURIComponent(store.slug)}`,
      process.env.NEXT_PUBLIC_SITE_URL || SITE_URL,
    ).toString();
    return htmlResponse(
      "Suscripción confirmada",
      "Recibirás ofertas y novedades de este catálogo. Puedes cancelar la suscripción desde cualquier correo.",
      200,
      catalogUrl,
    );
  } catch (error) {
    console.error("[marketing/confirm] Confirmation failed:", error);
    return htmlResponse(
      "No se pudo confirmar",
      "Inténtalo de nuevo más tarde.",
      503,
    );
  }
}
