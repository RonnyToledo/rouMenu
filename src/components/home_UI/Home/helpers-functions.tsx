//HELPERS Export Functions
import { HomePlan } from "./Home";

export function formatPrice(price: number) {
  return price > 0 ? `$${price.toLocaleString("es-CU")}` : "Gratis";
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
  if (plan.precio_mensual === 0) {
    return "Gratis";
  }

  return (
    <>
      {formatPrice(plan.precio_mensual)}
      <span className="ml-1 text-xs text-slate-500">
        USD
      </span>
      <span className="ml-1 text-xs text-slate-500">
        /{getPlanPeriod(plan.duracion_dias)}
      </span>
    </>
  );
}
export function isPlanFeatureEnabled(plan: HomePlan, key: string): boolean {
  if (key === "max_productos") {
    return plan.max_productos > 0 || plan.max_productos === -1;
  }
  return Boolean(plan.features[key]);
}

export function getPlanFeatureDescription(plan: HomePlan, key: string) {
  if (key === "rouai_sales") {
    const salesTier = {
      starter: "Básico",
      growth: "Estándar",
      pro: "Alto",
      business: "Superior",
    }[plan.id];
    return salesTier ? `RouAI Sales: nivel ${salesTier.toLowerCase()}.` : null;
  }
  if (key === "rouai_guide") {
    return plan.id === "pro" || plan.id === "business"
      ? "RouAI Guide avanzado para asistir al propietario y al equipo."
      : "RouAI Guide informativo para asistir al propietario y al equipo.";
  }

  return null;
}
