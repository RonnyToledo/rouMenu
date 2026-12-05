import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdminClient } from "@/lib/server/supabase-admin";
import { hashMarketingToken } from "@/lib/server/marketing-email";

export const runtime = "nodejs";

function htmlResponse(title: string, message: string, status = 200) {
  return new NextResponse(
    `<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title><body style="font-family:Arial,sans-serif;max-width:560px;margin:12vh auto;padding:24px;color:#172033"><h1>${title}</h1><p>${message}</p></body></html>`,
    {
      status,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store",
      },
    },
  );
}

async function unsubscribe(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const shop = searchParams.get("shop")?.trim();
  const token = searchParams.get("token");
  if (!shop || !token || token.length > 200) {
    return htmlResponse("Enlace inválido", "No se pudo procesar la baja.", 400);
  }

  try {
    const supabase = getSupabaseAdminClient();
    const { data: store, error: storeError } = await supabase
      .from("stores")
      .select("id_uuid")
      .eq("slug", shop)
      .maybeSingle();

    if (storeError) throw storeError;
    if (!store) {
      return htmlResponse("Catálogo no encontrado", "No se pudo procesar la baja.", 404);
    }

    const { data: subscriber, error: subscriberError } = await supabase
      .from("store_marketing_subscribers")
      .select("id")
      .eq("store_id", store.id_uuid)
      .eq("unsubscribe_token_hash", hashMarketingToken(token))
      .maybeSingle();

    if (subscriberError) throw subscriberError;
    if (!subscriber) {
      return htmlResponse("Enlace inválido", "No se pudo procesar la baja.", 400);
    }

    const { error: updateError } = await supabase
      .from("store_marketing_subscribers")
      .update({
        status: "unsubscribed",
        unsubscribed_at: new Date().toISOString(),
        confirmation_token_hash: null,
        confirmation_token_expires_at: null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", subscriber.id);

    if (updateError) throw updateError;

    return htmlResponse(
      "Suscripción cancelada",
      "No volverás a recibir ofertas ni novedades de este catálogo.",
    );
  } catch (error) {
    console.error("[marketing/unsubscribe] Unsubscribe failed:", error);
    return htmlResponse(
      "No se pudo cancelar",
      "Inténtalo de nuevo más tarde.",
      503,
    );
  }
}

export async function GET(request: NextRequest) {
  return unsubscribe(request);
}

export async function POST(request: NextRequest) {
  return unsubscribe(request);
}
