import { getSupabaseAdminClient } from "@/lib/server/supabase-admin";
import {
  isSameOriginRequest,
  isValidPushEndpoint,
} from "@/lib/push/validation";
import { NextRequest, NextResponse } from "next/server";

interface CartActivityRequest {
  endpoint?: unknown;
  shopKey?: unknown;
  itemCount?: unknown;
}

export async function POST(request: NextRequest) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json(
      { error: "Invalid request origin" },
      { status: 403 },
    );
  }

  let body: CartActivityRequest;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const endpoint =
    typeof body.endpoint === "string" ? body.endpoint.trim() : "";
  const shopKey = typeof body.shopKey === "string" ? body.shopKey.trim() : "";
  const itemCount = body.itemCount;

  if (
    !isValidPushEndpoint(endpoint) ||
    !shopKey ||
    shopKey.length > 180 ||
    /[/?#]/.test(shopKey) ||
    typeof itemCount !== "number" ||
    !Number.isInteger(itemCount) ||
    itemCount < 0 ||
    itemCount > 500
  ) {
    return NextResponse.json(
      { error: "Invalid cart activity" },
      { status: 400 },
    );
  }

  try {
    const supabase = getSupabaseAdminClient();
    const { data: store, error: storeError } = await supabase
      .from("stores")
      .select("sitioweb")
      .eq("sitioweb", shopKey)
      .maybeSingle();

    if (storeError) {
      console.error("[cart-push-activity] Store lookup failed:", storeError);
      return NextResponse.json(
        { error: "Unable to verify store" },
        { status: 503 },
      );
    }
    if (!store) {
      return NextResponse.json({ error: "Store not found" }, { status: 404 });
    }

    const { data: subscription, error: subscriptionError } = await supabase
      .from("push_subscriptions")
      .select("endpoint")
      .eq("endpoint", endpoint)
      .maybeSingle();

    if (subscriptionError) {
      console.error(
        "[cart-push-activity] Subscription lookup failed:",
        subscriptionError,
      );
      return NextResponse.json(
        { error: "Unable to verify push subscription" },
        { status: 503 },
      );
    }

    if (!subscription) {
      return NextResponse.json({ scheduled: false }, { status: 200 });
    }

    if (itemCount === 0) {
      const { error } = await supabase
        .from("cart_push_reminders")
        .delete()
        .eq("endpoint", endpoint)
        .eq("shop_key", shopKey);

      if (error) {
        console.error(
          "[cart-push-activity] Failed to cancel reminders:",
          error,
        );
        return NextResponse.json(
          { error: "Unable to cancel cart reminders" },
          { status: 503 },
        );
      }

      return NextResponse.json({ scheduled: false }, { status: 200 });
    }

    const { error } = await supabase.from("cart_push_reminders").upsert(
      {
        endpoint,
        shop_key: shopKey,
        item_count: itemCount,
        last_activity_at: new Date().toISOString(),
        reminder_1_sent_at: null,
        reminder_24_sent_at: null,
        processing_until: null,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "endpoint,shop_key" },
    );

    if (error) {
      console.error(
        "[cart-push-activity] Failed to schedule reminders:",
        error,
      );
      return NextResponse.json(
        { error: "Unable to schedule cart reminders" },
        { status: 503 },
      );
    }

    return NextResponse.json({ scheduled: true }, { status: 200 });
  } catch (error) {
    console.error("[cart-push-activity] Request failed:", error);
    return NextResponse.json(
      { error: "Cart reminders are unavailable" },
      { status: 503 },
    );
  }
}
