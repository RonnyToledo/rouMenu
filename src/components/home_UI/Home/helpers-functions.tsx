//HELPERS Export Functions
import { HomePlan } from "./Home";

export function formatPrice(price: number) {
  return price > 0 ? `$${price.toLocaleString("es-CU")}` : "Gratis";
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
      <span className="ml-1 text-[10px] text-slate-400">
        /{getPlanPeriod(plan.duracion_dias)}
      </span>
    </>
  );
}
export function isPlanFeatureEnabled(plan: HomePlan, key: string): boolean {
  if (key === "max_productos") {
    return plan.max_productos > 0 || plan.max_productos === -1;
  }

  return Boolean(plan[key as keyof HomePlan]);
}
