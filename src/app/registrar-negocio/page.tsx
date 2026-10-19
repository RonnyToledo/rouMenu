import { ArrowRight } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import {
  SectionHeading,
  Accordion,
  CTASection,
} from "@/components/home_UI/General/public-site";
import { helpCategories, faqs } from "@/lib/product-data";
import Registro from "@/components/home_UI/Registro/Registro";
import { createPageMetadata } from "@/lib/seo/siteMeta";

export const metadata = createPageMetadata({
  title: "Registra tu negocio en RouMenu",
  description:
    "Crea una presencia digital para tu negocio en RouMenu. Publica tu catálogo, presenta tus productos y servicios y ayuda a tus clientes a encontrarte.",
  path: "/registrar-negocio",
  keywords: [
    "registrar negocio",
    "publicar catálogo",
    "tienda digital para negocios",
  ],
});

export default function HelpPage() {
  return (
    <main>
      <section className="bg-slate-950 text-white">
        <div className="mx-auto max-w-7xl px-5 py-20 lg:px-8 lg:py-28">
          <p className="text-xs font-bold uppercase tracking-[.2em] text-slate-400">
            Centro de ayuda
          </p>
          <h1 className="mt-5 text-5xl font-semibold tracking-[-.055em] sm:text-6xl">
            ¿En qué podemos ayudarte?
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-8 text-slate-300">
            Encuentra respuestas sobre RouMenu, negocios, cuentas y
            funcionalidades.
          </p>
          <Registro />
        </div>
      </section>
      <section className="mx-auto max-w-7xl px-5 py-20 lg:px-8 lg:py-24">
        <SectionHeading
          eyebrow="Encuentra una guía"
          title="¿Qué necesitas resolver?"
        />
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {helpCategories.map(([title, desc, Icon]) => (
            <div
              key={title}
              className="group rounded-2xl border border-slate-200 bg-white p-6 transition hover:-translate-y-1 hover:shadow-lg hover:shadow-slate-900/5"
            >
              <div className="grid size-11 place-items-center rounded-xl bg-slate-100 text-slate-700">
                {(() => {
                  const CategoryIcon = Icon as unknown as LucideIcon;
                  return <CategoryIcon className="size-5" />;
                })()}
              </div>
              <h3 className="mt-5 font-semibold text-slate-900">{title}</h3>
              <p className="mt-2 text-sm leading-6 text-slate-600">{desc}</p>
              <span className="mt-5 inline-flex items-center gap-2 text-xs font-bold text-slate-500 group-hover:text-slate-950">
                Ver guías <ArrowRight className="size-3" />
              </span>
            </div>
          ))}
        </div>
      </section>
      <section className="bg-slate-50">
        <div className="mx-auto max-w-3xl px-5 py-20 lg:py-24">
          <SectionHeading
            eyebrow="Respuestas rápidas"
            title="Preguntas frecuentes"
          />
          <div className="mt-8">
            <Accordion
              items={faqs.map(({ question, answer }) => [question, answer])}
            />
          </div>
        </div>
      </section>
      <CTASection
        title="¿No encontraste lo que buscabas?"
        description="Nuestro equipo puede ayudarte a encontrar una respuesta."
        button="Contactar con RouMenu"
      />
    </main>
  );
}
