import Link from "next/link";
import { ArrowRight, Check, Minus } from "lucide-react";
import { cn } from "cn";
import { buttonVariants } from "@/components/ui/button";
import type { HomePlan } from "@/components/home_UI/Home/Home";
import type { PlanFeatureCatalogItem } from "@/lib/subscriptions/public-plan-catalog";
import {
  formatCupAmount,
  formatUsdAmount,
} from "@/components/home_UI/Home/helpers-functions";

// Ubicación sugerida: src/components/home_UI/Home/PlansShowcase.tsx
// Sin hooks ni estado: funciona como Server Component (/planes) y dentro de
// <Home /> (client). Todo el contenido sale de plan_features + plan_feature_catalog.

export const ADMIN_URL = process.env.NEXT_PUBLIC_ADMIN_DEPLOYMENT;
export const PAID_PLAN_ORDER = [
  "starter",
  "growth",
  "pro",
  "business",
] as const;
export const TABLE_PLAN_ORDER = ["trial", ...PAID_PLAN_ORDER] as const;
export const HIGHLIGHTED_PLAN = "pro";

const LEVEL_LABELS: Record<string, string> = {
  standard: "estándar",
  high: "alto",
  superior: "superior",
};

type Plan = HomePlan;
type Feature = PlanFeatureCatalogItem;

export const isOn = (plan: Plan | undefined, key: string) =>
  plan?.features[key] === true;

export const levelOf = (plan: Plan | undefined, key: string) =>
  plan?.levels?.[key] ?? null;

export function featureLabel(plan: Plan, feature: Feature) {
  const level = feature.show_level ? levelOf(plan, feature.feature_key) : null;
  const levelText = level ? LEVEL_LABELS[level] : undefined;
  return levelText ? `${feature.label}: nivel ${levelText}` : feature.label;
}

/** Funciones que este plan añade respecto al anterior (o cuyo nivel mejora). */
export function unlockedFeatures(
  plan: Plan,
  previous: Plan | undefined,
  catalog: Feature[],
) {
  return catalog.filter((feature) => {
    if (!isOn(plan, feature.feature_key)) return false;
    if (!isOn(previous, feature.feature_key)) return true;
    return (
      feature.show_level &&
      levelOf(plan, feature.feature_key) !==
        levelOf(previous, feature.feature_key)
    );
  });
}

export function productLimitLabel(plan: Plan) {
  return plan.max_productos < 0
    ? "Productos ilimitados"
    : `Hasta ${plan.max_productos.toLocaleString("es-CU")} productos`;
}

// ─────────────────────────────────────────────────────────────
// TARJETAS
// ─────────────────────────────────────────────────────────────
type PlanCardsProps = {
  plans: Plan[];
  featureCatalog: Feature[];
  usdToCupRate: number | null;
  ctaLabel?: string;
};

export function PlanCards({
  plans,
  featureCatalog,
  usdToCupRate,
  ctaLabel = "Elegir plan mensual",
}: PlanCardsProps) {
  const byId = new Map(plans.map((plan) => [plan.id, plan]));
  const trial = byId.get("trial");
  const paidPlans = PAID_PLAN_ORDER.map((id) => byId.get(id)).filter(
    (plan): plan is Plan => Boolean(plan),
  );

  return (
    <div>
      <ul
        role="list"
        className="grid items-stretch gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        {paidPlans.map((plan, index) => {
          // El primer plan de pago se compara contra la prueba gratuita.
          const previous = index === 0 ? trial : paidPlans[index - 1];
          return (
            <li key={plan.id} className="flex">
              <PlanCard
                plan={plan}
                previous={previous}
                introducesFromTrial={index === 0}
                featureCatalog={featureCatalog}
                usdToCupRate={usdToCupRate}
                ctaLabel={ctaLabel}
              />
            </li>
          );
        })}
      </ul>

      {trial && (
        <div className="mt-4 flex flex-col gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="font-serif text-xl text-slate-900">
              Prueba gratuita de {trial.duracion_dias} días
            </h3>
            <p className="mt-1 max-w-xl text-sm leading-relaxed text-slate-600">
              {trial.descripcion}
            </p>
          </div>
          <Link
            href={`${ADMIN_URL}/createAccount?plan=trial&billing_period=trial`}
            className={cn(
              buttonVariants({ variant: "outline" }),
              "min-h-11 shrink-0 rounded-full px-5",
            )}
          >
            Probar gratis
            <ArrowRight size={14} className="ml-1" />
          </Link>
        </div>
      )}
    </div>
  );
}

type PlanCardProps = {
  plan: Plan;
  previous: Plan | undefined;
  introducesFromTrial: boolean;
  featureCatalog: Feature[];
  usdToCupRate: number | null;
  ctaLabel: string;
};

export function PlanCard({
  plan,
  previous,
  introducesFromTrial,
  featureCatalog,
  usdToCupRate,
  ctaLabel,
}: PlanCardProps) {
  const dark = plan.id === HIGHLIGHTED_PLAN;
  const unlocked = unlockedFeatures(plan, previous, featureCatalog);
  const intro =
    introducesFromTrial || !previous
      ? "Incluye:"
      : `Todo lo de ${previous.nombre}, y además:`;

  return (
    <article
      className={cn(
        "flex w-full flex-col rounded-2xl border p-5",
        dark
          ? "border-slate-900 bg-slate-900 text-white shadow-xl"
          : "border-slate-200 bg-white text-slate-900",
      )}
    >
      <header className="flex items-center justify-between gap-2">
        <h3 className="font-serif text-xl">{plan.nombre}</h3>
        {dark && (
          <span className="rounded-full bg-white/10 px-2 py-1 text-xs font-semibold">
            Recomendado
          </span>
        )}
      </header>

      <p
        className={cn(
          "mt-2 min-h-12 text-sm leading-relaxed",
          dark ? "text-slate-300" : "text-slate-600",
        )}
      >
        {plan.descripcion}
      </p>

      <div
        className={cn(
          "my-4 border-y py-4",
          dark ? "border-slate-700" : "border-slate-200",
        )}
      >
        <p className="flex items-baseline gap-1.5">
          <span className="font-serif text-3xl font-semibold tracking-tight">
            {formatUsdAmount(plan.precio_mensual)}
          </span>
          <span className="text-xs opacity-70">USD / mes</span>
        </p>
        {usdToCupRate && (
          <p className="mt-1 text-xs opacity-70">
            ≈ {formatCupAmount(plan.precio_mensual * usdToCupRate)}
          </p>
        )}
        <Link
          href={`${ADMIN_URL}/createAccount?plan=${encodeURIComponent(plan.id)}&billing_period=yearly`}
          aria-label={`Elegir ${plan.nombre} anual por ${formatUsdAmount(plan.precio_anual)} USD, pago único`}
          className={cn(
            "mt-3 block rounded-lg px-2 py-2 -mx-2 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2",
            dark
              ? "hover:bg-white/5 focus-visible:outline-white"
              : "hover:bg-slate-50 focus-visible:outline-slate-900",
          )}
        >
          <span className="block text-sm font-semibold">
            Anual: {formatUsdAmount(plan.precio_anual)}
            <span className="ml-1 text-xs font-normal opacity-70">
              USD / año, pago único
            </span>
          </span>
          {plan.descuento_anual > 0 && (
            <span
              className={cn(
                "mt-1 flex items-center gap-1 text-xs font-medium",
                dark ? "text-emerald-300" : "text-emerald-700",
              )}
            >
              Ahorras {Math.round(plan.descuento_anual)} % frente al pago
              mensual
              <ArrowRight size={13} aria-hidden="true" />
            </span>
          )}
        </Link>
      </div>

      <p className="text-sm font-semibold">{intro}</p>
      <ul role="list" className="mt-3 flex-1 space-y-2.5">
        <FeatureLine dark={dark} strong>
          {productLimitLabel(plan)}
        </FeatureLine>
        {unlocked.map((feature) => (
          <FeatureLine key={feature.feature_key} dark={dark}>
            {featureLabel(plan, feature)}
          </FeatureLine>
        ))}
      </ul>

      <Link
        href={`${ADMIN_URL}/createAccount?plan=${encodeURIComponent(plan.id)}&billing_period=monthly`}
        className={cn(
          buttonVariants({ variant: dark ? "secondary" : "outline" }),
          "mt-6 min-h-11 w-full rounded-full px-3",
        )}
      >
        {ctaLabel}
        <ArrowRight size={14} className="ml-1" />
      </Link>
    </article>
  );
}

export function FeatureLine({
  children,
  dark,
  strong = false,
}: {
  children: React.ReactNode;
  dark: boolean;
  strong?: boolean;
}) {
  return (
    <li className="flex items-start gap-2.5 text-sm">
      <span
        aria-hidden="true"
        className={cn(
          "mt-0.5 grid size-5 shrink-0 place-items-center rounded-full",
          dark ? "bg-white/10 text-white" : "bg-slate-100 text-slate-700",
        )}
      >
        <Check size={11} />
      </span>
      <span
        className={cn(
          strong && "font-semibold",
          !strong && (dark ? "text-slate-200" : "text-slate-700"),
        )}
      >
        {children}
      </span>
    </li>
  );
}

// ─────────────────────────────────────────────────────────────
// TABLA COMPARATIVA
// ─────────────────────────────────────────────────────────────
export type PlansComparisonTableProps = {
  plans: Plan[];
  featureCatalog: Feature[];
};

export function PlansComparisonTable({
  plans,
  featureCatalog,
}: PlansComparisonTableProps) {
  const byId = new Map(plans.map((plan) => [plan.id, plan]));
  const columns = TABLE_PLAN_ORDER.map((id) => byId.get(id)).filter(
    (plan): plan is Plan => Boolean(plan),
  );

  // El catálogo llega ordenado por group_order y sort_order.
  const groups: { key: string; label: string; items: Feature[] }[] = [];
  for (const feature of featureCatalog) {
    let group = groups.find((g) => g.key === feature.group_key);
    if (!group) {
      group = { key: feature.group_key, label: feature.group_label, items: [] };
      groups.push(group);
    }
    group.items.push(feature);
  }

  return (
    <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
      <table className="w-full min-w-3xl border-collapse text-left text-sm">
        <caption className="sr-only">
          Comparación de funciones incluidas en cada plan de RouMenu
        </caption>
        <thead>
          <tr className="border-b border-slate-200">
            <th
              scope="col"
              className="sticky left-0 z-10 w-64 bg-white p-4 font-semibold text-slate-500"
            >
              Función
            </th>
            {columns.map((plan) => (
              <th
                key={plan.id}
                scope="col"
                className={cn(
                  "p-4 text-center align-bottom font-semibold",
                  plan.id === HIGHLIGHTED_PLAN
                    ? "bg-slate-900 text-white"
                    : "text-slate-900",
                )}
              >
                <span className="block font-serif text-base">
                  {plan.nombre}
                </span>
                <span className="mt-0.5 block text-xs font-normal opacity-70">
                  {plan.id === "trial"
                    ? "Gratis"
                    : `${formatUsdAmount(plan.precio_mensual)} / mes`}
                </span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          <tr className="border-b border-slate-100">
            <th
              scope="row"
              className="sticky left-0 z-10 bg-white p-4 font-medium text-slate-800"
            >
              Productos
            </th>
            {columns.map((plan) => (
              <td
                key={plan.id}
                className="p-4 text-center text-xs font-semibold text-slate-700"
              >
                {plan.max_productos < 0
                  ? "Ilimitados"
                  : plan.max_productos.toLocaleString("es-CU")}
              </td>
            ))}
          </tr>

          {groups.map((group) => (
            <GroupRows key={group.key} group={group} columns={columns} />
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function GroupRows({
  group,
  columns,
}: {
  group: { key: string; label: string; items: Feature[] };
  columns: Plan[];
}) {
  return (
    <>
      <tr>
        <th
          scope="colgroup"
          colSpan={columns.length + 1}
          className="bg-slate-50 px-4 py-2.5 font-serif text-base font-normal text-slate-900"
        >
          {group.label}
        </th>
      </tr>
      {group.items.map((feature) => (
        <tr key={feature.feature_key} className="border-b border-slate-100">
          <th
            scope="row"
            className="sticky left-0 z-10 bg-white p-4 font-medium text-slate-800"
          >
            {feature.label}
            {feature.description && (
              <span className="mt-0.5 block text-xs font-normal leading-snug text-slate-500">
                {feature.description}
              </span>
            )}
          </th>
          {columns.map((plan) => (
            <td key={plan.id} className="p-4 text-center">
              <FeatureCell plan={plan} feature={feature} />
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}

export function FeatureCell({
  plan,
  feature,
}: {
  plan: Plan;
  feature: Feature;
}) {
  if (!isOn(plan, feature.feature_key)) {
    return (
      <>
        <Minus aria-hidden="true" className="mx-auto size-4 text-slate-300" />
        <span className="sr-only">No incluido</span>
      </>
    );
  }

  const level = feature.show_level ? levelOf(plan, feature.feature_key) : null;
  const levelText = level ? LEVEL_LABELS[level] : undefined;
  if (levelText) {
    return (
      <span className="text-xs font-semibold capitalize text-slate-700">
        {levelText}
      </span>
    );
  }

  return (
    <>
      <Check aria-hidden="true" className="mx-auto size-4 text-slate-900" />
      <span className="sr-only">Incluido</span>
    </>
  );
}
