// Helpers de presentación del catálogo de planes.
import { HomePlan } from "./Home";

export function formatPrice(price: number) {
  return price > 0
    ? new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(price)
    : "Gratis";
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
      {formatPrice(Number(plan.precio_mensual))}
      <span className="ml-1 text-[10px] text-slate-400">/mes</span>
    </>
  );
}

export function isPlanFeatureEnabled(plan: HomePlan, key: string): boolean {
  if (key === "max_productos") return plan.max_productos > 0;
  if (key === "sales_agent") return Boolean(plan.sales_agent);
  if (key === "rouai_guide") return Boolean(plan.rouai_guide);
  return Boolean(plan[key as keyof HomePlan]);
}

export function getPlanFeatureDescription(plan: HomePlan, key: string) {
  const labels: Record<string, string> = {
    basic: "capacidad reducida",
    standard: "capacidad estándar",
    high: "capacidad alta",
    superior: "capacidad superior",
  };
  if (key === "sales_agent") {
    return `RouAI Sales: ${labels[plan.rouai_sales_level ?? ""] ?? "asistencia para clientes"}.`;
  }
  if (key === "rouai_guide") {
    return `RouAI Guide: ${labels[plan.rouai_guide_level ?? ""] ?? "asistencia para el equipo"}.`;
  }
  return null;
}
