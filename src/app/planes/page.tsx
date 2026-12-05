import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { PageHero, CTASection } from "@/components/home_UI/General/public-site";
import { supabase } from "@/lib/core/supabase";
import { notFound } from "next/navigation";
import {
  getPlanFeatureDescription,
  getPlanPriceLabel,
  isPlanFeatureEnabled,
} from "@/components/home_UI/Home/helpers-functions";
import { planFeatures } from "@/components/home_UI/Home/plan-features";
import { Button } from "@/components/ui/button";
import { createPageMetadata } from "@/lib/seo/siteMeta";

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
  const { data: plans, error } = await supabase
    .from("public_subscription_plans")
    .select("*")
    .order("sort_order", { ascending: true });

  if (error) {
    return notFound();
  }

  return (
    <>
      <PageHero
        eyebrow="Para negocios"
        title="Una presencia que crece contigo"
        description="Compara los precios y herramientas configurados para cada plan. Las funciones disponibles dependen del plan y de la configuración de cada negocio."
      />
      <main className="mx-auto max-w-7xl px-5 py-16 lg:px-8">
        <p className="mb-5 text-xs text-slate-500">
          {Number(plans[0]?.usd_to_cup_rate) > 0
            ? `Tasa configurada: 1 USD = ${Number(plans[0].usd_to_cup_rate).toLocaleString("es-CU")} CUP`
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
                  <span className="font-serif text-3xl">
                    {getPlanPriceLabel(plan)}
                  </span>

                  {Number(plan.precio_mensual_cup) > 0 && (
                    <p className="mt-1 text-xs text-slate-500">
                      ≈ {Number(plan.precio_mensual_cup).toLocaleString("es-CU", { maximumFractionDigits: 0 })} CUP/mes
                    </p>
                  )}
                  {Number(plan.precio_anual) > 0 && (
                    <p className="mt-1 text-xs text-slate-500">
                      Pago único anual: ${Number(plan.precio_anual).toFixed(2)} · ahorra aproximadamente 20%
                      {Number(plan.precio_anual_cup) > 0 ? " · ≈ " + Number(plan.precio_anual_cup).toLocaleString("es-CU", { maximumFractionDigits: 0 }) + " CUP" : ""}
                    </p>
                  )}

                  {plan.duracion_dias === 7 && (
                    <p className="mt-1 text-xs text-slate-600">
                      Prueba durante 7 días
                    </p>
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
                            (enabled || feature.key === "sales_agent") && (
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
                  <Button>
                    <Link
                      href={`${process.env.NEXT_PUBLIC_ADMIN_DEPLOYMENT}/createAccount?plan=trial`}
                      className="mt-6 w-full rounded-full"
                    >
                      Probar gratis
                      <ArrowRight size={14} className="ml-1" />
                    </Link>
                  </Button>
                ) : (
                  <div className="mt-6 grid gap-2">
                    <Button>
                      <Link
                        href={`${process.env.NEXT_PUBLIC_ADMIN_DEPLOYMENT}/createAccount?plan=${encodeURIComponent(plan.id)}&billing_period=monthly`}
                        className="w-full rounded-full"
                      >
                        Contratar mensual
                        <ArrowRight size={14} className="ml-1" />
                      </Link>
                    </Button>
                    {Number(plan.precio_anual) > 0 && (
                      <Button variant="outline">
                        <Link
                          href={`${process.env.NEXT_PUBLIC_ADMIN_DEPLOYMENT}/createAccount?plan=${encodeURIComponent(plan.id)}&billing_period=yearly`}
                          className="w-full rounded-full"
                        >
                          Pago anual · ahorra 20%
                        </Link>
                      </Button>
                    )}
                  </div>
                )}              </div>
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
