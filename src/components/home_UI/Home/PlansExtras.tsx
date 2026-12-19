import Link from "next/link";
import { ArrowRight, ChevronDown } from "lucide-react";
import { cn } from "cn";
import { buttonVariants } from "@/components/ui/button";
import type { HomePlan } from "@/components/home_UI/Home/Home";
import type { PlanFeatureCatalogItem } from "@/lib/subscriptions/public-plan-catalog";
import type { FeaturedStore } from "@/lib/subscriptions/featured-stores";
import {
  FeatureCell,
  HIGHLIGHTED_PLAN,
  PAID_PLAN_ORDER,
  PlansComparisonTable,
  isOn,
  levelOf,
  productLimitLabel,
} from "@/components/home_UI/Home/PlansShowcase";

// Ubicación sugerida: src/components/home_UI/Home/PlansExtras.tsx
// Sin hooks ni estado: todo Server Component (usa <details> nativo).

type Feature = PlanFeatureCatalogItem;

// ─────────────────────────────────────────────────────────────
// HERO: CTAs
// ─────────────────────────────────────────────────────────────
export function PlansHeroActions({ hasStores }: { hasStores: boolean }) {
  return (
    <div className="mb-12 flex flex-col gap-3 sm:flex-row">
      <Link
        href="#planes"
        className={cn(buttonVariants(), "min-h-11 rounded-full px-6")}
      >
        Elegir mi plan
        <ArrowRight size={14} className="ml-1" />
      </Link>
      {hasStores && (
        <Link
          href="#negocios"
          className={cn(
            buttonVariants({ variant: "outline" }),
            "min-h-11 rounded-full px-6",
          )}
        >
          Ver negocios en RouMenu
        </Link>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// COMPARACIÓN RÁPIDA (máx. 7 filas: productos + 6 funciones)
// ─────────────────────────────────────────────────────────────
// Claves de plan_feature_catalog a mostrar, en orden. Deben corresponder a las
// categorías de la guía (promociones, variantes, inventario, estadísticas,
// entrega, RouAI). Mientras esté vacío, se eligen automáticamente las
// funciones que MÁS cambian entre planes. Las claves que no existan en el
// catálogo se ignoran: nunca se muestra una asignación que no esté en los datos.
const QUICK_FEATURE_KEYS: string[] = [];
const QUICK_MAX_FEATURES = 6;

function stateOf(plan: HomePlan, feature: Feature) {
  if (!isOn(plan, feature.feature_key)) return "off";
  const level = feature.show_level ? levelOf(plan, feature.feature_key) : null;
  return level ?? "on";
}

function pickQuickFeatures(columns: HomePlan[], catalog: Feature[]) {
  const distinct = (feature: Feature) =>
    new Set(columns.map((plan) => stateOf(plan, feature))).size;

  if (QUICK_FEATURE_KEYS.length > 0) {
    return QUICK_FEATURE_KEYS.map((key) =>
      catalog.find((feature) => feature.feature_key === key),
    )
      .filter((feature): feature is Feature => Boolean(feature))
      .slice(0, QUICK_MAX_FEATURES);
  }

  const top = catalog
    .filter((feature) => distinct(feature) > 1)
    .sort((a, b) => distinct(b) - distinct(a))
    .slice(0, QUICK_MAX_FEATURES);
  const keys = new Set(top.map((feature) => feature.feature_key));
  return catalog.filter((feature) => keys.has(feature.feature_key));
}

export function PlansQuickComparison({
  plans,
  featureCatalog,
}: {
  plans: HomePlan[];
  featureCatalog: Feature[];
}) {
  const byId = new Map(plans.map((plan) => [plan.id, plan]));
  const columns = PAID_PLAN_ORDER.map((id) => byId.get(id)).filter(
    (plan): plan is HomePlan => Boolean(plan),
  );
  const features = pickQuickFeatures(columns, featureCatalog);

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <table className="w-full table-fixed border-collapse text-left">
        <caption className="sr-only">
          Diferencias principales entre los planes de pago de RouMenu
        </caption>
        <thead>
          <tr className="border-b border-slate-200">
            <th
              scope="col"
              className="w-[28%] px-2 py-3 text-xs font-semibold text-slate-500 sm:w-1/3 sm:p-4 sm:text-sm"
            >
              Característica
            </th>
            {columns.map((plan) => (
              <th
                key={plan.id}
                scope="col"
                className={cn(
                  "px-1 py-3 text-center text-[10px] font-semibold sm:p-4 sm:text-sm",
                  plan.id === HIGHLIGHTED_PLAN
                    ? "bg-slate-900 text-white"
                    : "text-slate-900",
                )}
              >
                {plan.nombre}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          <tr className="border-b border-slate-100">
            <th
              scope="row"
              className="px-2 py-3 text-xs font-medium text-slate-800 sm:p-4 sm:text-sm"
            >
              Productos
            </th>
            {columns.map((plan) => (
              <td
                key={plan.id}
                className="px-1 py-3 text-center text-[11px] font-semibold text-slate-700 sm:p-4 sm:text-sm"
              >
                {plan.max_productos < 0 ? (
                  <>
                    <span aria-hidden="true">∞</span>
                    <span className="sr-only">Ilimitados</span>
                  </>
                ) : (
                  plan.max_productos.toLocaleString("es-CU")
                )}
              </td>
            ))}
          </tr>
          {features.map((feature) => (
            <tr key={feature.feature_key} className="border-b border-slate-100">
              <th
                scope="row"
                className="px-2 py-3 text-xs font-medium text-slate-800 sm:p-4 sm:text-sm"
              >
                {feature.label}
              </th>
              {columns.map((plan) => (
                <td key={plan.id} className="px-1 py-3 text-center sm:p-4">
                  <FeatureCell plan={plan} feature={feature} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// COMPARACIÓN COMPLETA (desplegable; reutiliza la tabla existente)
// ─────────────────────────────────────────────────────────────
export function PlansFullComparison({
  plans,
  featureCatalog,
}: {
  plans: HomePlan[];
  featureCatalog: Feature[];
}) {
  return (
    <details
      id="comparacion-completa"
      className="group scroll-mt-24 rounded-2xl border border-slate-200 bg-white"
    >
      <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 rounded-2xl px-5 py-4 font-serif text-lg text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 [&::-webkit-details-marker]:hidden">
        Comparación completa de funciones
        <ChevronDown
          aria-hidden="true"
          size={18}
          className="shrink-0 transition-transform group-open:rotate-180"
        />
      </summary>
      <div className="border-t border-slate-200 p-3 sm:p-5">
        <p className="mb-4 max-w-xl text-sm leading-relaxed text-slate-600">
          Cada plan incluye todo lo del anterior. Aquí ves el detalle de lo que
          se desbloquea en cada nivel.
        </p>
        <PlansComparisonTable plans={plans} featureCatalog={featureCatalog} />
      </div>
    </details>
  );
}

// ─────────────────────────────────────────────────────────────
// PRUEBA SOCIAL (solo tiendas reales; si no hay, no se renderiza)
// ─────────────────────────────────────────────────────────────
export function PlansSocialProof({ stores }: { stores: FeaturedStore[] }) {
  if (stores.length === 0) return null;

  return (
    <section
      id="negocios"
      aria-labelledby="negocios-titulo"
      className="mt-20 scroll-mt-24"
    >
      <h2 id="negocios-titulo" className="font-serif text-3xl text-slate-900">
        Negocios que ya usan RouMenu
      </h2>
      <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-600">
        Visita sus catálogos y mira cómo se ve una tienda publicada.
      </p>
      <ul role="list" className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {stores.map((store) => (
          <li key={store.href}>
            <Link
              href={store.href}
              className="flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-5 transition-colors hover:border-slate-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
            >
              <span className="font-serif text-lg text-slate-900">
                {store.name}
              </span>
              {store.description && (
                <span className="mt-1 text-sm leading-relaxed text-slate-600">
                  {store.description}
                </span>
              )}
              <span className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-slate-900">
                Visitar tienda
                <ArrowRight size={14} aria-hidden="true" />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

// ─────────────────────────────────────────────────────────────
// PREGUNTAS FRECUENTES
// ─────────────────────────────────────────────────────────────
// Estas tres respuestas dependen de reglas comerciales que no aparecen en el
// código ni en los datos públicos del catálogo. Escríbelas con el
// comportamiento REAL actual; mientras estén vacías, la pregunta no se muestra
// (no se inventa ninguna condición).
const COMMERCIAL_ANSWERS = {
  changePlan: "", // ¿Puedo cambiar de plan posteriormente?
  trialEnd: "", // ¿Qué ocurre si termina mi periodo de prueba?
  rouAdmin: "", // ¿Puedo seguir utilizando RouAdmin?
};

const limitText = (plan: HomePlan) =>
  plan.max_productos < 0
    ? "productos ilimitados"
    : `hasta ${plan.max_productos.toLocaleString("es-CU")} productos`;

export function PlansFaq({ plans }: { plans: HomePlan[] }) {
  const byId = new Map(plans.map((plan) => [plan.id, plan]));
  const trial = byId.get("trial");
  const paid = PAID_PLAN_ORDER.map((id) => byId.get(id)).filter(
    (plan): plan is HomePlan => Boolean(plan),
  );

  const items: { question: string; answer: string | null }[] = [
    {
      question: "¿Qué incluye cada plan?",
      answer:
        "Cada plan incluye todo lo del anterior y añade nuevas herramientas. En la comparación completa de esta página ves, función por función, qué incluye cada uno.",
    },
    {
      question: "¿Puedo cambiar de plan posteriormente?",
      answer: COMMERCIAL_ANSWERS.changePlan || null,
    },
    {
      question: "¿Cómo funciona el pago anual?",
      answer:
        "Con el pago anual abonas el importe de todo el año en un único pago. Tu selección se registra para su revisión: en esta página no se procesa ningún cobro en línea.",
    },
    {
      question: "¿Cómo solicito la activación?",
      answer:
        "Pulsa «Elegir plan» en el plan que prefieras, mensual o anual, y completa el registro de tu negocio. Tu selección queda registrada para su revisión.",
    },
    {
      question: "¿Cómo funciona la prueba gratuita?",
      answer: trial
        ? `La prueba gratuita dura ${trial.duracion_dias} días e incluye ${limitText(trial)}. Puedes empezarla desde el botón «Probar gratis» de esta página.`
        : null,
    },
    {
      question: "¿Qué ocurre si termina mi periodo de prueba?",
      answer: COMMERCIAL_ANSWERS.trialEnd || null,
    },
    {
      question: "¿Puedo seguir utilizando RouAdmin?",
      answer: COMMERCIAL_ANSWERS.rouAdmin || null,
    },
    {
      question: "¿Los planes tienen límites de productos?",
      answer: paid.length
        ? `Sí. ${paid.map((plan) => `${plan.nombre}: ${limitText(plan)}`).join("; ")}.`
        : null,
    },
  ];

  const visible = items.filter(
    (item): item is { question: string; answer: string } =>
      Boolean(item.answer),
  );
  if (visible.length === 0) return null;

  return (
    <section
      id="preguntas"
      aria-labelledby="preguntas-titulo"
      className="mt-20 scroll-mt-24"
    >
      <h2 id="preguntas-titulo" className="font-serif text-3xl text-slate-900">
        Preguntas frecuentes
      </h2>
      <div className="mt-6 max-w-3xl divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white">
        {visible.map((item) => (
          <details key={item.question} className="group px-5">
            <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 py-4 text-left text-sm font-semibold text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 [&::-webkit-details-marker]:hidden">
              {item.question}
              <ChevronDown
                aria-hidden="true"
                size={16}
                className="shrink-0 transition-transform group-open:rotate-180"
              />
            </summary>
            <p className="pb-4 text-sm leading-relaxed text-slate-600">
              {item.answer}
            </p>
          </details>
        ))}
      </div>
    </section>
  );
}
