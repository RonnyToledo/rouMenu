import { getSupabaseAdminClient } from "@/lib/server/supabase-admin";
import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import webpush, { type PushSubscription as WebPushSubscription } from "web-push";

export const runtime = "nodejs";
export const maxDuration = 60;

interface ClaimedReminder {
  id: string;
  endpoint: string;
  shop_key: string;
  item_count: number;
  last_activity_at: string;
  reminder_stage: 1 | 2;
}

interface PushSubscriptionRow {
  endpoint: string;
  p256dh: string;
  auth: string;
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isPushSubscriptionRow(value: unknown): value is PushSubscriptionRow {
  return (
    isObject(value) &&
    typeof value.endpoint === "string" &&
    typeof value.p256dh === "string" &&
    typeof value.auth === "string"
  );
}

function isClaimedReminder(value: unknown): value is ClaimedReminder {
  return (
    isObject(value) &&
    typeof value.id === "string" &&
    typeof value.endpoint === "string" &&
    typeof value.shop_key === "string" &&
    typeof value.item_count === "number" &&
    typeof value.last_activity_at === "string" &&
    (value.reminder_stage === 1 || value.reminder_stage === 2)
  );
}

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

async function completeReminder(
  supabase: ReturnType<typeof getSupabaseAdminClient>,
  reminder: ClaimedReminder,
  success: boolean,
) {
  const { error } = await supabase.rpc("complete_cart_push_reminder", {
    p_id: reminder.id,
    p_last_activity_at: reminder.last_activity_at,
    p_stage: reminder.reminder_stage,
    p_success: success,
  });

  if (error) {
    throw new Error(`Could not finalize cart reminder ${reminder.id}: ${error.message}`);
  }
}

export async function GET(request: NextRequest) {
  if (!hasCronAuthorization(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  if (!publicKey || !privateKey) {
    return NextResponse.json(
      { error: "Web Push server keys are not configured" },
      { status: 503 },
    );
  }

  webpush.setVapidDetails("mailto:noreply@roumenu.com", publicKey, privateKey);

  try {
    const supabase = getSupabaseAdminClient();
    const { data, error: claimError } = await supabase.rpc(
      "claim_due_cart_push_reminders",
      { p_limit: 100 },
    );

    if (claimError) {
      console.error("[cart-push-cron] Could not claim reminders:", claimError);
      return NextResponse.json(
        { error: "Unable to load due cart reminders" },
        { status: 503 },
      );
    }

    const reminders = Array.isArray(data) ? data.filter(isClaimedReminder) : [];
    if (reminders.length === 0) {
      return NextResponse.json({ claimed: 0, sent: 0, failed: 0 });
    }

    const endpoints = [...new Set(reminders.map((reminder) => reminder.endpoint))];
    const { data: subscriptionData, error: subscriptionsError } = await supabase
      .from("push_subscriptions")
      .select("endpoint,p256dh,auth")
      .in("endpoint", endpoints);

    if (subscriptionsError) {
      await Promise.all(
        reminders.map((reminder) => completeReminder(supabase, reminder, false)),
      );
      console.error("[cart-push-cron] Could not load subscriptions:", subscriptionsError);
      return NextResponse.json(
        { error: "Unable to load push subscriptions" },
        { status: 503 },
      );
    }

    const subscriptions = new Map(
      (Array.isArray(subscriptionData) ? subscriptionData : [])
        .filter(isPushSubscriptionRow)
        .map((subscription) => [subscription.endpoint, subscription]),
    );
    let sent = 0;
    let failed = 0;

    for (const reminder of reminders) {
      const subscription = subscriptions.get(reminder.endpoint);
      if (!subscription) {
        const { error: reminderError } = await supabase
          .from("cart_push_reminders")
          .delete()
          .eq("id", reminder.id);
        if (reminderError) {
          throw new Error(`Could not remove orphan reminder ${reminder.id}: ${reminderError.message}`);
        }
        continue;
      }

      const { data: currentReminder, error: currentReminderError } =
        await supabase
          .from("cart_push_reminders")
          .select("id")
          .eq("id", reminder.id)
          .eq("last_activity_at", reminder.last_activity_at)
          .maybeSingle();

      if (currentReminderError) {
        throw new Error(
          `Could not revalidate cart reminder ${reminder.id}: ${currentReminderError.message}`,
        );
      }
      if (!currentReminder) continue;

      const message =
        reminder.reminder_stage === 1
          ? "Tu carrito sigue esperando. Vuelve cuando quieras para completar tu pedido."
          : "Han pasado 24 horas desde tu última actividad. Tu carrito sigue disponible.";
      const payload = JSON.stringify({
        title: "Recordatorio de tu carrito",
        body: message,
        icon: "/icon-192x192.svg",
        badge: "/badge-72x72.svg",
        tag: `cart-reminder-${reminder.shop_key}-${reminder.reminder_stage}`,
        data: {
          type: "cart-reminder",
          shopKey: reminder.shop_key,
          link: `/t/${encodeURIComponent(reminder.shop_key)}/carrito`,
        },
      });

      try {
        const pushSubscription: WebPushSubscription = {
          endpoint: subscription.endpoint,
          keys: { p256dh: subscription.p256dh, auth: subscription.auth },
        };
        await webpush.sendNotification(pushSubscription, payload);
        await completeReminder(supabase, reminder, true);
        sent += 1;
      } catch (error) {
        const statusCode =
          isObject(error) && typeof error.statusCode === "number"
            ? error.statusCode
            : undefined;

        if (statusCode === 404 || statusCode === 410) {
          const { error: deleteSubscriptionError } = await supabase
            .from("push_subscriptions")
            .delete()
            .eq("endpoint", reminder.endpoint);
          const { error: deleteReminderError } = await supabase
            .from("cart_push_reminders")
            .delete()
            .eq("endpoint", reminder.endpoint);

          if (deleteSubscriptionError || deleteReminderError) {
            throw new Error("Could not remove an expired push subscription");
          }
        } else {
          await completeReminder(supabase, reminder, false);
          console.error("[cart-push-cron] Push delivery failed:", error);
        }
        failed += 1;
      }
    }

    return NextResponse.json({ claimed: reminders.length, sent, failed });
  } catch (error) {
    console.error("[cart-push-cron] Processing failed:", error);
    return NextResponse.json(
      { error: "Unable to process cart reminders" },
      { status: 500 },
    );
  }
}
