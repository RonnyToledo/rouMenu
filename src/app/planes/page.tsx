import { PageHero, CTASection } from "@/components/home_UI/General/public-site";
import { supabase } from "@/lib/core/supabase";
import Link from "next/link";
import { PricingSection } from "@/components/home_UI/Home/PricingSection";
import {
  PlansFaq,
  PlansFullComparison,
  PlansHeroActions,
  PlansQuickComparison,
  PlansSocialProof,
} from "@/components/home_UI/Home/PlansExtras";
import { createPageMetadata } from "@/lib/seo/siteMeta";
import { fetchPublicPlanCatalog } from "@/lib/subscriptions/public-plan-catalog";
import { FEATURED_STORES } from "@/lib/subscriptions/featured-stores";

// Ubicación sugerida: la misma de tu página actual de /planes (page.tsx)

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
    console.error("[planes] Public plan catalog unavailable:", error);

    return (
      <>
        <PageHero
          eyebrow="Para negocios"
          title="Haz crecer tu negocio con RouMenu."
          description="Desde un catálogo digital profesional hasta herramientas para gestionar productos, pedidos, ventas y clientes. Conoce las herramientas de RouMenu para tu negocio."
        />
        <main className="mx-auto max-w-7xl px-5 py-12 sm:py-16 lg:px-8">
          <section
            role="status"
            aria-live="polite"
            aria-labelledby="plans-unavailable-title"
            className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"
          >
            <p className="text-xs font-bold uppercase tracking-[.2em] text-slate-500">
              Planes RouMenu
            </p>
            <h2
              id="plans-unavailable-title"
              className="mt-3 text-2xl font-semibold tracking-tight text-slate-950"
            >
              Los planes no están disponibles temporalmente.
            </h2>
            <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-600">
              No pudimos consultar el catálogo de precios. Para evitar mostrar
              importes o condiciones desactualizados, vuelve a intentarlo más
              tarde o contacta con nuestro equipo.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href="/contacto"
                className="inline-flex min-h-11 items-center justify-center rounded-full bg-slate-950 px-5 text-sm font-semibold text-white transition hover:bg-slate-800"
              >
                Contactar con RouMenu
              </Link>
              <Link
                href="/funcionalidades"
                className="inline-flex min-h-11 items-center justify-center rounded-full border border-slate-300 px-5 text-sm font-semibold text-slate-800 transition hover:bg-slate-50"
              >
                Ver funcionalidades
              </Link>
            </div>
          </section>
        </main>
      </>
    );
  }
  const { plans, usdToCupRate, featureCatalog } = catalog;

  return (
    <>
      {/* 1. Hero */}
      <PageHero
        eyebrow="Para negocios"
        title="Haz crecer tu negocio con RouMenu."
        description="Desde un catálogo digital profesional hasta herramientas para gestionar productos, pedidos, ventas y clientes. Elige las herramientas que tu negocio necesita para crecer."
      />
      <main className="mx-auto max-w-7xl px-5 py-12 sm:py-16 lg:px-8">
        <PlansHeroActions hasStores={FEATURED_STORES.length > 0} />

        {/* 2, 3 y 4. Tarjetas, plan recomendado y selector mensual/anual */}
        <PricingSection
          plans={plans}
          featureCatalog={featureCatalog}
          usdToCupRate={usdToCupRate}
        />

        {/* 5. Comparación rápida */}
        <section
          id="diferencias"
          aria-labelledby="diferencias-titulo"
          className="mt-16 scroll-mt-24 sm:mt-20"
        >
          <h2
            id="diferencias-titulo"
            className="font-serif text-3xl text-slate-900"
          >
            Lo que cambia de un plan a otro
          </h2>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-600">
            Las diferencias principales de un vistazo.
          </p>
          <div className="mt-6">
            <PlansQuickComparison
              plans={plans}
              featureCatalog={featureCatalog}
            />
          </div>
        </section>

        {/* 6. Comparación completa (desplegable) */}
        <section className="mt-6">
          <PlansFullComparison plans={plans} featureCatalog={featureCatalog} />
        </section>

        {/* 7. Prueba social (solo si hay tiendas reales cargadas) */}
        <PlansSocialProof stores={FEATURED_STORES} />

        {/* 8. Preguntas frecuentes */}
        <PlansFaq plans={plans} />
      </main>

      {/* 9. CTA final (reutiliza el CTASection y su flujo existente) */}
      <CTASection
        title="Tu negocio puede empezar a crecer hoy."
        description="Elige el plan que mejor se adapte a tu negocio y comienza a aprovechar las herramientas de RouMenu."
        button="Comenzar con RouMenu"
      />
    </>
  );
}
