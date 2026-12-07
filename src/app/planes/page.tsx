import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { PageHero, CTASection } from "@/components/home_UI/General/public-site";
import { supabase } from "@/lib/core/supabase";
import { notFound } from "next/navigation";
import {
  formatCupAmount,
  formatUsdAmount,
  getPlanFeatureDescription,
  isPlanFeatureEnabled,
} from "@/components/home_UI/Home/helpers-functions";
import { planFeatures } from "@/components/home_UI/Home/plan-features";
import { buttonVariants } from "@/components/ui/button";
import { createPageMetadata } from "@/lib/seo/siteMeta";
import { fetchPublicPlanCatalog } from "@/lib/subscriptions/public-plan-catalog";
import { cn } from "cn";

export const metadata = createPageMetadata({
  title: "Planes para negocios en RouMenu",
  description:
    "Conoce las opciones de RouMenu para publicar y administrar la presencia digital de tu negocio. Compara herramientas y elige la alternativa adecuada para tu comercio.",
  path: "/planes",
  keywords: [
    "planes para negocios",
    "planes RouMenu",
    "publicar tienda online",
  ],
});

export const revalidate = 60;

export default async function PlansPage() {
  const { data: catalog, error } = await fetchPublicPlanCatalog(supabase);

  if (error || !catalog) {
    return notFound();
  }
  const { plans, usdToCupRate } = catalog;

  return (
    <>
      <PageHero
        eyebrow="Para negocios"
        title="Una presencia que crece contigo"
        description="Compara los precios y herramientas configurados para cada plan. Los importes se expresan en USD. El pago anual es único; la selección se registra para revisión y no procesa un cobro online."
      />
      <main className="mx-auto max-w-7xl px-5 py-16 lg:px-8">
        <p className="mb-5 text-xs text-slate-500">
          {usdToCupRate
            ? `Tasa configurada: 1 USD = ${usdToCupRate.toLocaleString("es-CU")} CUP`
            : "Los precios se muestran en USD hasta que se configure la tasa de conversión a CUP."}
        </p>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {plans.map((plan) => {
            const isPro = plan.id === "pro";

            return (
              <div
                key={plan.id}
                className={[
                  "flex flex-col rounded-2xl border p-5",
                  isPro
                    ? "border-slate-900 bg-slate-900 text-white shadow-xl"
                    : "border-slate-200 bg-white",
                ].join(" ")}
              >
                {/* NOMBRE */}
                <div className="flex items-center justify-between">
                  <span
                    className={[
                      "text-xs font-bold tracking-widest",
                      isPro ? "text-slate-600" : "text-slate-500",
                    ].join(" ")}
                  >
                    {plan.nombre.toUpperCase()}
                  </span>

                  {isPro && (
                    <span className="rounded-full bg-white/10 px-2 py-1 text-xs font-semibold">
                      MÁS COMPLETO
                    </span>
                  )}
                </div>

                {/* PRECIO */}
                <div
                  className={[
                    "my-4 border-y py-4",
                    isPro ? "border-slate-700" : "border-slate-200",
                  ].join(" ")}
                >
                  {plan.id === "trial" ? (
                    <>
                      <span className="font-serif text-3xl">Gratis</span>
                      <p className="mt-1 text-xs text-slate-600">
                        Prueba durante 7 días, a solicitar en RouAdmin
                      </p>
                    </>
                  ) : (
                    <>
                      <div>
                        <p
                          className={[
                            "text-xs font-semibold",
                            isPro ? "text-slate-300" : "text-slate-500",
                          ].join(" ")}
                        >
                          Mensual
                        </p>
                        <p className="mt-1 flex items-baseline gap-1.5">
                          <span className="font-serif text-3xl font-semibold tracking-tight">
                            {formatUsdAmount(plan.precio_mensual)}
                          </span>
                          <span className="text-xs opacity-70">USD / mes</span>
                        </p>
                      </div>
                      {usdToCupRate && (
                        <p className="mt-1 text-xs opacity-70">
                          ≈ {formatCupAmount(plan.precio_mensual * usdToCupRate)}
                        </p>
                      )}
                      <Link
                        href={`${process.env.NEXT_PUBLIC_ADMIN_DEPLOYMENT}/createAccount?plan=${encodeURIComponent(plan.id)}&billing_period=yearly`}
                        aria-label={`Elegir ${plan.nombre} anual por ${formatUsdAmount(plan.precio_anual)} USD, pago único`}
                        className={[
                          "mt-4 block rounded-lg px-2 py-2 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2",
                          isPro
                            ? "hover:bg-white/5 focus-visible:outline-white"
                            : "hover:bg-slate-50 focus-visible:outline-slate-900",
                        ].join(" ")}
                      >
                        <p className="text-sm font-semibold">
                          Anual: {formatUsdAmount(plan.precio_anual)}
                          <span className="ml-1 text-xs font-normal opacity-70">
                            USD / año · pago único
                          </span>
                        </p>
                        {plan.descuento_anual > 0 && (
                          <p
                            className={[
                              "mt-1 flex items-center gap-1 text-xs font-medium",
                              isPro ? "text-emerald-300" : "text-emerald-700",
                            ].join(" ")}
                          >
                            Ahorra {Math.round(plan.descuento_anual)} % frente
                            al pago mensual
                            <ArrowRight size={13} aria-hidden="true" />
                          </p>
                        )}
                        {usdToCupRate && (
                          <p className="mt-1 text-xs opacity-70">
                            ≈ {formatCupAmount(plan.precio_anual * usdToCupRate)}
                          </p>
                        )}
                      </Link>
                    </>
                  )}
                </div>

                {/* DESCRIPCIÓN */}
                <p
                  className={[
                    "min-h-12 text-sm leading-relaxed",
                    isPro ? "text-slate-300" : "text-slate-500",
                  ].join(" ")}
                >
                  {plan.descripcion}
                </p>

                {/* CARACTERÍSTICAS */}
                <div className="mt-5 flex-1 space-y-3">
                  {planFeatures.map((feature) => {
                    const enabled = isPlanFeatureEnabled(plan, feature.key);
                    const Icon = feature.icon;

                    return (
                      <div
                        key={feature.key}
                        className="flex items-start gap-2.5"
                      >
                        <div
                          className={[
                            "mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full",
                            enabled
                              ? isPro
                                ? "bg-white/10 text-white"
                                : "bg-slate-100 text-slate-700"
                              : "bg-slate-100 text-slate-300",
                          ].join(" ")}
                        >
                          {enabled ? <Check size={11} /> : <Icon size={10} />}
                        </div>

                        <div>
                          <p
                            className={[
                              "text-sm font-semibold",
                              enabled
                                ? isPro
                                  ? "text-white"
                                  : "text-slate-800"
                                : "text-slate-600",
                            ].join(" ")}
                          >
                            {feature.type === "limit"
                              ? feature.getDescription?.(plan)
                              : feature.label}
                          </p>

                          {feature.type !== "limit" &&
                            (enabled ||
                              feature.key === "rouai_sales" ||
                              feature.key === "rouai_guide") && (
                              <p
                                className={[
                                  "mt-0.5 text-xs leading-relaxed",
                                  enabled && isPro
                                    ? "text-slate-600"
                                    : "text-slate-500",
                                ].join(" ")}
                              >
                                {getPlanFeatureDescription(plan, feature.key) ??
                                  feature.description}
                              </p>
                            )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* CTA */}
                {plan.id === "trial" ? (
                  <Link
                    href={`${process.env.NEXT_PUBLIC_ADMIN_DEPLOYMENT}/createAccount?plan=trial&billing_period=trial`}
                    className={cn(
                      buttonVariants({
                        variant: isPro ? "secondary" : "outline",
                      }),
                      "mt-8 min-h-11 w-full rounded-full",
                    )}
                  >
                    Probar gratis
                    <ArrowRight size={14} className="ml-1" />
                  </Link>
                ) : (
                  <Link
                    href={`${process.env.NEXT_PUBLIC_ADMIN_DEPLOYMENT}/createAccount?plan=${encodeURIComponent(plan.id)}&billing_period=monthly`}
                    className={cn(
                      buttonVariants({
                        variant: isPro ? "secondary" : "outline",
                      }),
                      "mt-8 min-h-11 w-full rounded-full px-3",
                    )}
                  >
                    Elegir plan mensual
                    <ArrowRight size={14} />
                  </Link>
                )}
              </div>
            );
          })}
        </div>
      </main>
      <CTASection
        title="¿Quieres hacer visible tu negocio?"
        description="Conversemos sobre la mejor forma de comenzar en RouMenu."
        button="Registrar mi negocio"
      />
    </>
  );
}
