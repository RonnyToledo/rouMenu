import type { HomePlan } from "@/components/home_UI/Home/Home";
import type { SupabaseClient } from "@supabase/supabase-js";

let warnedMissingPublicRateView = false;

export async function fetchPublicPlanCatalog(supabase: SupabaseClient) {
  const [plansResult, pricesResult, featuresResult, rateResult] =
    await Promise.all([
      supabase
        .from("public_subscription_plans")
        .select("id, nombre, descripcion, max_productos"),
      supabase
        .from("plan_prices")
        .select(
          "plan_id, billing_period, currency_code, amount, duration_days, discount_percent, is_active",
        )
        .eq("currency_code", "USD")
        .eq("is_active", true),
      supabase
        .from("plan_features")
        .select("plan_id, feature_key, enabled"),
      supabase
        .from("public_platform_pricing_settings")
        .select("usd_to_cup_rate")
        .maybeSingle(),
    ]);

  const error = plansResult.error ?? pricesResult.error ?? featuresResult.error;
  if (error) return { data: null, error };

  let usdToCupRate: number | null = null;
  if (rateResult.error) {
    if (
      rateResult.error.code === "42P01" ||
      rateResult.error.code === "PGRST205"
    ) {
      if (!warnedMissingPublicRateView) {
        console.warn(
          "[plan-catalog] La vista de tasa USD/CUP no existe todavía; se mostrarán solo importes USD.",
        );
        warnedMissingPublicRateView = true;
      }
    } else {
      return { data: null, error: rateResult.error };
    }
  } else {
    const rate = rateResult.data?.usd_to_cup_rate;
    usdToCupRate =
      typeof rate === "number" && Number.isFinite(rate) && rate > 0
        ? rate
        : null;
  }

  const pricesByPlan = new Map<string, Record<string, PlanPrice>>();
  for (const row of pricesResult.data ?? []) {
    const planPrices = pricesByPlan.get(row.plan_id) ?? {};
    planPrices[row.billing_period] = {
      amount: Number(row.amount),
      currency_code: row.currency_code,
      duration_days: Number(row.duration_days),
      discount_percent: Number(row.discount_percent),
    };
    pricesByPlan.set(row.plan_id, planPrices);
  }

  const featuresByPlan = new Map<string, Record<string, boolean>>();
  for (const row of featuresResult.data ?? []) {
    const features = featuresByPlan.get(row.plan_id) ?? {};
    features[row.feature_key] = Boolean(row.enabled);
    featuresByPlan.set(row.plan_id, features);
  }

  const publicPlans = new Map(
    (plansResult.data ?? []).map((plan) => [plan.id, plan]),
  );
  const planOrder = ["starter", "growth", "pro", "business", "trial"];
  const plans: HomePlan[] = [];

  for (const id of planOrder) {
    const publicPlan = publicPlans.get(id);
    if (!publicPlan) {
      return {
        data: null,
        error: new Error(`No está configurado el plan público «${id}».`),
      };
    }

    const prices = pricesByPlan.get(id) ?? {};
    const currentPrice = id === "trial" ? prices.trial : prices.monthly;
    if (!currentPrice || (id !== "trial" && !prices.yearly)) {
      return {
        data: null,
        error: new Error(`Faltan precios USD activos para el plan «${id}».`),
      };
    }

    plans.push({
      id,
      nombre: publicPlan.nombre,
      descripcion: publicPlan.descripcion,
      max_productos: Number(publicPlan.max_productos),
      duracion_dias: currentPrice.duration_days,
      precio_mensual: id === "trial" ? 0 : currentPrice.amount,
      precio_anual: prices.yearly?.amount ?? 0,
      descuento_anual: prices.yearly?.discount_percent ?? 0,
      prices,
      features: featuresByPlan.get(id) ?? {},
    });
  }

  return {
    data: {
      plans,
      usdToCupRate,
    },
    error: null,
  };
}

type PlanPrice = {
  amount: number;
  currency_code: string;
  duration_days: number;
  discount_percent: number;
};
