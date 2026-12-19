import { PageHero, CTASection } from "@/components/home_UI/General/public-site";
import { createPublicSupabaseClient } from "@/lib/core/supabase-server";
import { notFound } from "next/navigation";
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

const supabase = createPublicSupabaseClient();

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
    return notFound();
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
