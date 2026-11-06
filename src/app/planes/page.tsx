import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { PageHero, CTASection } from "@/components/home_UI/General/public-site";
import { supabase } from "@/lib/core/supabase";
import { notFound } from "next/navigation";
import {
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

export default async function PlansPage() {
  const { data: plans, error } = await supabase
    .from("plan_config")
    .select("*")
    .order("precio_mensual", { ascending: true });

  if (error) {
    return notFound();
  }

  return (
    <div>
      <PageHero
        eyebrow="Para negocios"
        title="Una presencia que crece contigo"
        description="Explora opciones preparadas para distintas etapas. La información y precios definitivos se configurarán desde la plataforma."
      />
      <main className="mx-auto max-w-7xl px-5 py-16 lg:px-8">
        <div className="mt-10 grid gap-4 ">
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
                      "text-[10px] font-bold tracking-widest",
                      isPro ? "text-slate-400" : "text-slate-500",
                    ].join(" ")}
                  >
                    {plan.nombre.toUpperCase()}
                  </span>

                  {isPro && (
                    <span className="rounded-full bg-white/10 px-2 py-1 text-[9px] font-semibold">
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

                  {plan.duracion_dias === 7 && (
                    <p className="mt-1 text-[9px] text-slate-400">
                      Prueba durante 7 días
                    </p>
                  )}
                </div>

                {/* DESCRIPCIÓN */}
                <p
                  className={[
                    "min-h-12 text-[11px] leading-relaxed",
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
                              "text-[11px] font-semibold",
                              enabled
                                ? isPro
                                  ? "text-white"
                                  : "text-slate-800"
                                : "text-slate-400",
                            ].join(" ")}
                          >
                            {feature.type === "limit"
                              ? feature.getDescription?.(plan)
                              : feature.label}
                          </p>

                          {feature.type !== "limit" && enabled && (
                            <p
                              className={[
                                "mt-0.5 text-[9px] leading-relaxed",
                                isPro ? "text-slate-400" : "text-slate-500",
                              ].join(" ")}
                            >
                              {feature.description}
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* CTA */}
                <Button
                  asChild
                  variant={isPro ? "secondary" : "outline"}
                  className="mt-6 w-full rounded-full"
                >
                  <Link
                    href={`${process.env.NEXT_PUBLIC_ADMIN_DEPLOYMENT}/createAccount?plan=${encodeURIComponent(plan.id)}`}
                  >
                    {plan.id === "trial" ? "Probar gratis" : "Crear mi RouMenu"}
                    <ArrowRight size={14} className="ml-1" />
                  </Link>
                </Button>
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
    </div>
  );
}
