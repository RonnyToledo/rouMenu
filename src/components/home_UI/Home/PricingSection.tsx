"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { cn } from "cn";
import { buttonVariants } from "@/components/ui/button";
import type { HomePlan } from "@/components/home_UI/Home/Home";
import type { PlanFeatureCatalogItem } from "@/lib/subscriptions/public-plan-catalog";
import {
  formatCupAmount,
  formatUsdAmount,
} from "@/components/home_UI/Home/helpers-functions";
import {
  ADMIN_URL,
  FeatureLine,
  HIGHLIGHTED_PLAN,
  PAID_PLAN_ORDER,
  featureLabel,
  productLimitLabel,
  unlockedFeatures,
} from "@/components/home_UI/Home/PlansShowcase";

// Ubicación sugerida: src/components/home_UI/Home/PricingSection.tsx
// Precios, límites y funciones salen SIEMPRE de `plans` (Supabase, vía
// fetchPublicPlanCatalog). Aquí solo hay presentación y aritmética derivada.

type Billing = "monthly" | "yearly";

// Textos comerciales de la guía (§3, sección 2). Son copy de presentación:
// no asignan funciones. Si un plan no está aquí se usa plan.descripcion.
const PLAN_PITCH: Record<string, string> = {
  starter:
    "Para comenzar con un catálogo profesional y gestionar los pedidos de tu negocio.",
  growth:
    "Para negocios que necesitan más herramientas de promoción, organización y crecimiento.",
  pro: "Para negocios que necesitan mayor control de inventario, ventas y operaciones.",
  business:
    "Para negocios que necesitan aprovechar las herramientas más completas de RouMenu.",
};

const MAX_BENEFITS = 4; // + la línea de límite de productos = 5 como máximo

const toCents = (n: number) => Math.round(n * 100) / 100;

/** Equivalencia mensual y ahorro real del pago anual, con los precios reales. */
function yearlyBreakdown(plan: HomePlan) {
  const twelveMonths = toCents(plan.precio_mensual * 12);
  const savings = toCents(twelveMonths - plan.precio_anual);
  return {
    perMonth: toCents(plan.precio_anual / 12),
    savings: savings > 0 ? savings : 0,
    percent:
      savings > 0 && twelveMonths > 0
        ? Math.round((savings / twelveMonths) * 100)
        : 0,
  };
}

type PricingSectionProps = {
  plans: HomePlan[];
  featureCatalog: PlanFeatureCatalogItem[];
  usdToCupRate: number | null;
};

export function PricingSection({
  plans,
  featureCatalog,
  usdToCupRate,
}: PricingSectionProps) {
  const [billing, setBilling] = useState<Billing>("monthly");

  const byId = new Map(plans.map((plan) => [plan.id, plan]));
  const trial = byId.get("trial");
  const paidPlans = PAID_PLAN_ORDER.map((id) => byId.get(id)).filter(
    (plan): plan is HomePlan => Boolean(plan),
  );
  const maxPercent = Math.max(
    0,
    ...paidPlans.map((plan) => yearlyBreakdown(plan).percent),
  );

  return (
    <section
      id="planes"
      aria-labelledby="planes-titulo"
      className="scroll-mt-24"
    >
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 id="planes-titulo" className="font-serif text-3xl text-slate-900">
            Elige el plan de tu negocio
          </h2>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-600">
            Cambia entre pago mensual y anual para ver el importe real de cada
            plan.
          </p>
        </div>
        <div className="flex flex-col items-start gap-2 sm:items-end">
          <BillingToggle value={billing} onChange={setBilling} />
          {maxPercent > 0 && (
            <p className="text-xs font-medium text-emerald-700">
              Ahorra hasta un {maxPercent} % con el pago anual
            </p>
          )}
        </div>
      </div>

      <p className="mt-4 text-xs leading-relaxed text-slate-500">
        Los importes se expresan en USD. El pago anual es un único pago. La
        selección se registra para su revisión y no procesa un cobro en línea.{" "}
        {usdToCupRate
          ? `Tasa configurada: 1 USD = ${usdToCupRate.toLocaleString("es-CU")} CUP.`
          : "Los precios se muestran en USD hasta que se configure la tasa de conversión a CUP."}
      </p>
      <p className="sr-only" aria-live="polite">
        {billing === "yearly"
          ? "Mostrando precios con pago anual"
          : "Mostrando precios con pago mensual"}
      </p>

      <ul
        role="list"
        className="mt-6 grid items-stretch gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        {paidPlans.map((plan, index) => (
          <li key={plan.id} className="flex">
            <PricingCard
              plan={plan}
              previous={index === 0 ? trial : paidPlans[index - 1]}
              introducesFromTrial={index === 0}
              featureCatalog={featureCatalog}
              usdToCupRate={usdToCupRate}
              billing={billing}
            />
          </li>
        ))}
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
    </section>
  );
}

function BillingToggle({
  value,
  onChange,
}: {
  value: Billing;
  onChange: (value: Billing) => void;
}) {
  const options: { id: Billing; label: string }[] = [
    { id: "monthly", label: "Mensual" },
    { id: "yearly", label: "Anual" },
  ];

  return (
    <div
      role="group"
      aria-label="Periodo de facturación"
      className="inline-flex rounded-full border border-slate-200 bg-slate-100 p-1"
    >
      {options.map((option) => {
        const active = value === option.id;
        return (
          <button
            key={option.id}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(option.id)}
            className={cn(
              "min-h-11 min-w-28 rounded-full px-5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900",
              active
                ? "bg-slate-900 text-white shadow-sm"
                : "text-slate-600 hover:text-slate-900",
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

type PricingCardProps = {
  plan: HomePlan;
  previous: HomePlan | undefined;
  introducesFromTrial: boolean;
  featureCatalog: PlanFeatureCatalogItem[];
  usdToCupRate: number | null;
  billing: Billing;
};

function PricingCard({
  plan,
  previous,
  introducesFromTrial,
  featureCatalog,
  usdToCupRate,
  billing,
}: PricingCardProps) {
  const featured = plan.id === HIGHLIGHTED_PLAN;
  const yearly = billing === "yearly";
  const { perMonth, savings, percent } = yearlyBreakdown(plan);
  const total = yearly ? plan.precio_anual : plan.precio_mensual;

  const unlocked = unlockedFeatures(plan, previous, featureCatalog);
  const shown = unlocked.slice(0, MAX_BENEFITS);
  const hidden = unlocked.length - shown.length;
  const intro =
    introducesFromTrial || !previous
      ? "Incluye:"
      : `Todo lo de ${previous.nombre}, y además:`;
  const ctaLabel = yearly ? "Elegir plan anual" : "Elegir plan mensual";

  return (
    <article
      className={cn(
        "flex w-full flex-col rounded-2xl border p-5",
        featured
          ? "border-slate-900 bg-slate-900 text-white shadow-xl ring-1 ring-slate-900"
          : "border-slate-200 bg-white text-slate-900",
      )}
    >
      <header className="flex items-center justify-between gap-2">
        <h3 className="font-serif text-xl">{plan.nombre}</h3>
        {featured && (
          <span className="rounded-full bg-white px-2.5 py-1 text-xs font-semibold text-slate-900">
            Recomendado
          </span>
        )}
      </header>

      <p
        className={cn(
          "mt-2 min-h-12 text-sm leading-relaxed",
          featured ? "text-slate-300" : "text-slate-600",
        )}
      >
        {PLAN_PITCH[plan.id] ?? plan.descripcion}
      </p>
      {featured && (
        <p className="mt-2 rounded-lg bg-white/10 px-3 py-2 text-xs leading-relaxed text-slate-200">
          Una buena elección si tu negocio necesita herramientas de gestión más
          avanzadas.
        </p>
      )}

      <div
        className={cn(
          "my-4 min-h-36 border-y py-4",
          featured ? "border-slate-700" : "border-slate-200",
        )}
      >
        <p className="flex items-baseline gap-1.5">
          <span className="font-serif text-3xl font-semibold tracking-tight tabular-nums">
            {formatUsdAmount(total)}
          </span>
          <span className="text-xs opacity-70">
            {yearly ? "USD / año" : "USD / mes"}
          </span>
        </p>
        {usdToCupRate && (
          <p className="mt-1 text-xs opacity-70">
            ≈ {formatCupAmount(total * usdToCupRate)}
            {yearly ? " al año" : " al mes"}
          </p>
        )}
        {yearly ? (
          <div className="mt-3 space-y-1 text-xs">
            <p className="font-semibold">Se paga en un único pago anual.</p>
            <p className="opacity-80">
              Equivale a {formatUsdAmount(perMonth)} USD al mes.
            </p>
            {savings > 0 && (
              <p
                className={cn(
                  "font-medium",
                  featured ? "text-emerald-300" : "text-emerald-700",
                )}
              >
                Ahorras {formatUsdAmount(savings)} USD frente a 12 mensualidades
                ({percent} %).
              </p>
            )}
          </div>
        ) : (
          <p className="mt-3 text-xs opacity-80">Se cobra cada mes.</p>
        )}
      </div>

      <p className="text-sm font-semibold">{intro}</p>
      <ul role="list" className="mt-3 flex-1 space-y-2.5">
        <FeatureLine dark={featured} strong>
          {productLimitLabel(plan)}
        </FeatureLine>
        {shown.map((feature) => (
          <FeatureLine key={feature.feature_key} dark={featured}>
            {featureLabel(plan, feature)}
          </FeatureLine>
        ))}
      </ul>
      {hidden > 0 && (
        <Link
          href="#comparacion-completa"
          className={cn(
            "mt-3 text-xs font-medium underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2",
            featured
              ? "text-slate-300 focus-visible:outline-white"
              : "text-slate-600 focus-visible:outline-slate-900",
          )}
        >
          y {hidden} {hidden === 1 ? "función más" : "funciones más"} en la
          comparación completa
        </Link>
      )}

      <Link
        href={`${ADMIN_URL}/createAccount?plan=${encodeURIComponent(plan.id)}&billing_period=${billing}`}
        aria-label={`${ctaLabel}: ${plan.nombre}`}
        className={cn(
          buttonVariants({ variant: featured ? "secondary" : "outline" }),
          "mt-6 min-h-11 w-full rounded-full px-3",
        )}
      >
        {ctaLabel}
        <ArrowRight size={14} className="ml-1" />
      </Link>
    </article>
  );
}
