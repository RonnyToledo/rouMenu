// Helpers de presentación del catálogo de planes.
import type { HomePlan } from "./Home";

export function formatPrice(price: number) {
  return price > 0
    ? new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(price)
    : "Gratis";
}

export function formatUsdAmount(amount: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatCupAmount(amount: number) {
  return `${Math.round(amount).toLocaleString("es-CU")} CUP`;
}

export function getPlanPeriod(days: number) {
  if (days >= 365) return "año";
  if (days >= 30) return "mes";
  return `${days} días`;
}

export function getPlanPriceLabel(plan: HomePlan) {
  if (plan.plan_type === "trial" || plan.precio_mensual === 0) return "Gratis";
  return (
    <>
      {formatPrice(plan.precio_mensual)}
      <span className="ml-1 text-xs text-slate-500">USD</span>
      <span className="ml-1 text-xs text-slate-500">
        /{getPlanPeriod(plan.duracion_dias)}
      </span>
    </>
  );
}

const legacyFeatureKeys: Partial<Record<string, keyof HomePlan>> = {
  cart: "carrito",
  promotions: "marketing",
  inventory: "stocks",
  stock_alerts: "stocks",
  delivery: "domicilio",
  analytics_basic: "analitycs",
  rouai_sales: "sales_agent",
  priority_support: "soporte_prioritario",
};

export function isPlanFeatureEnabled(plan: HomePlan, key: string): boolean {
  if (key === "max_productos") {
    return plan.max_productos > 0 || plan.max_productos === -1;
  }

  const configured = plan.features[key];
  if (typeof configured === "boolean") return configured;

  const legacyKey = legacyFeatureKeys[key];
  return legacyKey ? Boolean(plan[legacyKey]) : false;
}

export function getPlanFeatureDescription(plan: HomePlan, key: string) {
  if (key === "rouai_sales" || key === "sales_agent") {
    const salesTier = {
      starter: "Básico",
      growth: "Estándar",
      pro: "Alto",
      business: "Superior",
    }[plan.id];
    const level = salesTier ?? plan.rouai_sales_level;
    return level ? `RouAI Sales: nivel ${level.toLowerCase()}.` : null;
  }

  if (key === "rouai_guide") {
    const guideTier = plan.rouai_guide_level;
    if (guideTier) {
      return `RouAI Guide: nivel ${guideTier.toLowerCase()} para asistir al equipo.`;
    }

    return plan.id === "pro" || plan.id === "business"
      ? "RouAI Guide avanzado para asistir al propietario y al equipo."
      : "RouAI Guide informativo para asistir al propietario y al equipo.";
  }

  return null;
}
