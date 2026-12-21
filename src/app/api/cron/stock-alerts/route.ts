import { getSupabaseAdminClient } from "@/lib/server/supabase-admin";
import {
  getResendFrom,
  isResendSandboxMode,
} from "@/lib/server/marketing-email";
import { SITE_URL } from "@/lib/seo/siteMeta";
import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";

export const runtime = "nodejs";
export const maxDuration = 60;

type ClaimedStockAlert = {
  id: number | string;
  product_id: string;
  variant_id: string | null;
  email: string;
};

function hasCronAuthorization(request: NextRequest): boolean {
  const expected = process.env.CRON_SECRET;
  const authorization = request.headers.get("authorization");
  if (!expected || !authorization?.startsWith("Bearer ")) return false;

  const supplied = Buffer.from(authorization.slice(7));
  const configured = Buffer.from(expected);
  return (
    supplied.length === configured.length &&
    timingSafeEqual(supplied, configured)
  );
}

const HTML_ESCAPES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => HTML_ESCAPES[character]);
}

export async function GET(request: NextRequest) {
  if (!hasCronAuthorization(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (isResendSandboxMode()) {
    return NextResponse.json(
      {
        error:
          "Las alertas de stock requieren RESEND_FROM_EMAIL de un dominio verificado; el remitente sandbox no se usa con correos de clientes.",
      },
      { status: 503 },
    );
  }

  let resendFrom: string;
  try {
    resendFrom = getResendFrom();
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Configura un remitente verificado de Resend.",
      },
      { status: 503 },
    );
  }

  const resendKey = process.env.RESEND_API_KEY?.trim();
  if (!resendKey) {
    return NextResponse.json(
      { error: "Resend API key is not configured" },
      { status: 503 },
    );
  }

  try {
    const supabase = getSupabaseAdminClient();

    // Claim atómico: evita que dos ejecuciones concurrentes envíen el mismo correo.
    const { data: claimedAlerts, error: alertsError } = await supabase.rpc(
      "claim_stock_alerts",
      { p_limit: 200 },
    );
    const alerts = (claimedAlerts ?? []) as ClaimedStockAlert[];

    if (alertsError) {
      console.error("[stock-alerts] Could not load alerts:", alertsError);
      return NextResponse.json(
        { error: "Unable to load stock alerts" },
        { status: 503 },
      );
    }

    if (!alerts || alerts.length === 0) {
      return NextResponse.json({ checked: 0, sent: 0, failed: 0 });
    }

    const variantIds = [
      ...new Set(
        alerts
          .map((alert) => alert.variant_id)
          .filter((id): id is string => Boolean(id)),
      ),
    ];
    const { data: variants, error: variantsError } = await supabase
      .from("product_variants")
      .select("id, product_id, label, stock")
      .in("id", variantIds);

    if (variantsError) {
      console.error("[stock-alerts] Could not load variants:", variantsError);
      return NextResponse.json(
        { error: "Unable to load variants" },
        { status: 503 },
      );
    }

    // Mapas de producto/tienda para validar el plan y construir los enlaces.
    const variantMap = new Map((variants || []).map((v) => [v.id, v]));
    const productIds = [
      ...new Set((variants || []).map((v) => v.product_id).filter(Boolean)),
    ];
    const shopKeyByProductId = new Map<string, string>();
    const productNameById = new Map<string, string>();
    const storeIdByProductId = new Map<string, string>();
    if (productIds.length > 0) {
      const { data: products, error: productsError } = await supabase
        .from("products")
        .select("product_id,store_id,title")
        .in("product_id", productIds);

      if (productsError) {
        await supabase.from("stock_alerts").update({ processing_at: null }).in("id", alerts.map((a) => a.id));
        console.error("[stock-alerts] Could not load products:", productsError);
        return NextResponse.json({ error: "Unable to load products" }, { status: 503 });
      } else {
        const productList = (products || []).filter(
          (p: { store_id: string; product_id: string; title?: string }) =>
            p.store_id,
        );
        for (const product of productList) {
          storeIdByProductId.set(product.product_id, product.store_id);
        }
        const storeIds = [
          ...new Set(productList.map((p) => p.store_id).filter(Boolean)),
        ] as string[];
        if (storeIds.length > 0) {
          const { data: stores, error: storesError } = await supabase
            .from("stores")
            .select("id_uuid,slug")
            .in("id_uuid", storeIds);

          if (storesError) {
            await supabase.from("stock_alerts").update({ processing_at: null }).in("id", alerts.map((a) => a.id));
            console.error("[stock-alerts] Could not load stores:", storesError);
            return NextResponse.json({ error: "Unable to load stores" }, { status: 503 });
          }
          const storesById = new Map(
            (stores || []).map((s: { id_uuid: string; slug: string }) => [
              s.id_uuid,
              s.slug,
            ]),
          );
          for (const p of productList) {
            const shopKey = storesById.get(p.store_id);
            if (shopKey) shopKeyByProductId.set(p.product_id, shopKey);
          }
          for (const product of productList) {
            if (product.title) {
              productNameById.set(product.product_id, product.title);
            }
          }
        }
      }
    }

    const storeIds = [...new Set([...storeIdByProductId.values()])];
    const featureChecks = await Promise.all(
      storeIds.map(async (storeId) => {
        const { data, error } = await supabase.rpc("store_has_feature", {
          p_store_id: storeId,
          p_feature_key: "stock_alerts",
        });
        return { storeId, enabled: data === true, error };
      }),
    );
    if (featureChecks.some((item) => item.error)) {
      await supabase.from("stock_alerts").update({ processing_at: null }).in("id", alerts.map((a) => a.id));
      console.error("[stock-alerts] Could not verify store entitlements:", featureChecks.find((item) => item.error)?.error);
      return NextResponse.json({ error: "Unable to verify stock alert entitlements" }, { status: 503 });
    }
    const enabledStoreIds = new Set(featureChecks.filter((item) => item.enabled).map((item) => item.storeId));
    const eligibleAlerts = alerts.filter((alert) => {
      const variant = alert.variant_id
        ? variantMap.get(alert.variant_id)
        : undefined;
      const storeId = variant ? storeIdByProductId.get(variant.product_id) : null;
      return Boolean(storeId && enabledStoreIds.has(storeId));
    });
    const skippedByPlan = alerts.length - eligibleAlerts.length;
    const skippedAlerts = alerts.filter((alert) => !eligibleAlerts.some((item) => item.id === alert.id));
    if (skippedAlerts.length > 0) {
      await supabase.from("stock_alerts").update({ processing_at: null }).in("id", skippedAlerts.map((a) => a.id));
    }

    let sent = 0;
    let failed = 0;
    let skipped = 0;
    let stateUpdateFailed = 0;

    for (const alert of eligibleAlerts) {
      const variant = alert.variant_id
        ? variantMap.get(alert.variant_id)
        : null;

      // Solo notificar si hay stock disponible
      if (!variant || !variant.stock || variant.stock <= 0) {
        skipped += 1;
        await supabase.from("stock_alerts").update({ processing_at: null }).eq("id", alert.id);
        continue;
      }

      try {
        const productId = variant?.product_id || alert.product_id;
        const shopKey = shopKeyByProductId.get(productId) || null;
        const productName =
          productNameById.get(productId) || variant.label || "producto";
        const productUrl = shopKey
          ? `${SITE_URL}/t/${encodeURIComponent(shopKey)}/producto/${encodeURIComponent(productId)}`
          : `${SITE_URL}/t/${encodeURIComponent(productId)}`;
        const variantLabel =
          variant.label && variant.label !== productName
            ? `<p>Opción: <strong>${escapeHtml(variant.label)}</strong></p>`
            : "";

        const res = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${resendKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            from: resendFrom,
            to: [alert.email],
            subject: "¡Ya hay stock disponible!",
            html: `<p>Hola,</p><p>El producto <strong>${escapeHtml(productName)}</strong> ya está disponible de nuevo.</p>${variantLabel}<p><a href="${escapeHtml(productUrl)}">Ver producto</a></p>`,
          }),
        });

        if (!res.ok) {
          const text = await res.text();
          throw new Error(`Resend error ${res.status}: ${text}`);
        }
        sent += 1;

        const { error: updateError } = await supabase
          .from("stock_alerts")
          .update({ notified_at: new Date().toISOString(), active: false, processing_at: null })
          .eq("id", alert.id);
        if (updateError) {
          console.error(
            "[stock-alerts] Email sent but alert state could not be updated:",
            updateError,
          );
          stateUpdateFailed += 1;
        }
      } catch (error) {
        console.error("[stock-alerts] Failed to send email:", error);
        await supabase.from("stock_alerts").update({ processing_at: null }).eq("id", alert.id);
        failed += 1;
      }
    }

    return NextResponse.json({
      checked: alerts.length,
      sent,
      failed,
      skipped: skipped + skippedByPlan,
      skippedByPlan,
      stateUpdateFailed,
    });
  } catch (error) {
    console.error("[stock-alerts] Processing failed:", error);
    return NextResponse.json(
      { error: "Unable to process stock alerts" },
      { status: 500 },
    );
  }
}
