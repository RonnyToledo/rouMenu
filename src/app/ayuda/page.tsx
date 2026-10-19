import Link from "next/link";
import { ArrowRight, Compass, Search, Store, UserRound } from "lucide-react";
import {
  SectionHeading,
  Accordion,
  CTASection,
} from "@/components/home_UI/General/public-site";
import { HelpSearchHero } from "@/components/home_UI/Help/HelpSearch";
import { faqs } from "@/lib/product-data";
import { createPageMetadata } from "@/lib/seo/siteMeta";

export const dynamic = "force-static";

export const metadata = createPageMetadata({
  title: "Centro de ayuda de RouMenu",
  description:
    "Resuelve dudas sobre cómo explorar negocios y productos en RouMenu, crear una cuenta y administrar la presencia digital de tu negocio.",
  path: "/ayuda",
  keywords: ["ayuda RouMenu", "soporte para negocios", "cómo usar RouMenu"],
});

const helpPaths = [
  {
    title: "Explorar RouMenu",
    description:
      "Aprende a descubrir lugares, negocios, productos y servicios.",
    icon: Compass,
  },
  {
    title: "Buscar productos y servicios",
    description:
      "Encuentra lo que necesitas y descubre qué negocios lo ofrecen.",
    icon: Search,
  },
  {
    title: "Administrar un negocio",
    description: "Gestiona tu presencia, catálogo, horarios e información.",
    icon: Store,
  },
  {
    title: "Cuenta y configuración",
    description: "Resuelve dudas sobre tu cuenta, acceso y configuración.",
    icon: UserRound,
  },
];

const quickLinks = [
  ["Explorar lugares", "Recorre países, regiones y ciudades.", "/lugares"],
  ["Descubrir negocios", "Encuentra negocios y servicios.", "/#catalogos"],
  [
    "Buscar productos y servicios",
    "Compara opciones cerca de ti.",
    "/productos",
  ],
  ["Cómo funciona", "Conoce el ecosistema RouMenu.", "/como-funciona"],
];

export default function HelpPage() {
  const accordionItems = faqs.map(
    (faq) => [faq.question, faq.answer] as [string, string],
  );

  return (
    <main>
      <HelpSearchHero faqs={faqs} />

      <section className="mx-auto max-w-7xl px-5 py-20 lg:px-8 lg:py-24">
        <SectionHeading
          eyebrow="Centro de ayuda"
          title="¿Qué necesitas hacer?"
          description="Empieza por el camino que mejor describe lo que estás buscando."
        />
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {helpPaths.map(({ title, description, icon: Icon }) => (
            <div
              key={title}
              className="group rounded-2xl border border-slate-200 bg-white p-6 transition duration-300 hover:-translate-y-1 hover:border-slate-300 hover:shadow-xl hover:shadow-slate-900/5"
            >
              <div className="grid size-11 place-items-center rounded-xl bg-slate-100 text-slate-700">
                <Icon aria-hidden="true" className="size-5" />
              </div>
              <h2 className="mt-5 font-semibold text-slate-950">{title}</h2>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                {description}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="border-y border-slate-200 bg-slate-50">
        <div className="mx-auto grid max-w-7xl gap-12 px-5 py-20 lg:grid-cols-2 lg:px-8 lg:py-24">
          <div>
            <p className="text-xs font-bold uppercase tracking-[.2em] text-slate-500">
              Para personas
            </p>
            <h2 className="mt-4 text-3xl font-semibold tracking-tight text-slate-950">
              Si estás buscando algo
            </h2>
            <p className="mt-4 max-w-lg leading-7 text-slate-600">
              Aprende a explorar RouMenu, encontrar negocios y buscar productos
              o servicios.
            </p>
            <ul className="mt-8 flex flex-col gap-3 text-sm text-slate-700">
              {[
                "Explorar por ubicación",
                "Buscar un negocio",
                "Buscar productos y servicios",
                "Consultar información de un negocio",
                "Encontrar formas de contacto",
              ].map((item) => (
                <li key={item} className="flex items-center gap-3">
                  <span className="size-1.5 rounded-full bg-slate-500" />
                  {item}
                </li>
              ))}
            </ul>
            <Link
              href="/como-funciona"
              className="group mt-8 inline-flex items-center gap-2 text-sm font-semibold text-slate-950"
            >
              Cómo funciona RouMenu{" "}
              <ArrowRight
                aria-hidden="true"
                className="size-4 transition group-hover:translate-x-1"
              />
            </Link>
          </div>
          <div className="rounded-3xl bg-slate-950 p-8 text-white sm:p-10">
            <p className="text-xs font-bold uppercase tracking-[.2em] text-slate-400">
              Para negocios
            </p>
            <h2 className="mt-4 text-3xl font-semibold tracking-tight">
              Si tienes un negocio
            </h2>
            <p className="mt-4 leading-7 text-slate-300">
              Encuentra información para crear y administrar tu presencia en
              RouMenu.
            </p>
            <ul className="mt-8 flex flex-col gap-3 text-sm text-slate-300">
              {[
                "Registrar tu negocio",
                "Configurar tu perfil",
                "Añadir productos y servicios",
                "Actualizar horarios",
                "Mantener tu información pública actualizada",
              ].map((item) => (
                <li key={item} className="flex items-center gap-3">
                  <span className="size-1.5 rounded-full bg-slate-500" />
                  {item}
                </li>
              ))}
            </ul>
            <Link
              href="/registrar-negocio"
              className="mt-8 inline-flex items-center gap-2 rounded-full bg-white px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-slate-200"
            >
              Registrar mi negocio{" "}
              <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-4xl px-5 py-20 lg:px-8 lg:py-24">
        <SectionHeading
          eyebrow="Respuestas rápidas"
          title="Preguntas frecuentes"
          description="Las respuestas a las dudas más comunes sobre RouMenu."
        />
        <div className="mt-10">
          <Accordion items={accordionItems} />
        </div>
      </section>

      <section className="border-y border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-5 py-20 lg:px-8 lg:py-24">
          <SectionHeading
            eyebrow="Accesos rápidos"
            title="También puedes explorar directamente"
          />
          <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {quickLinks.map(([title, description, href]) => (
              <Link
                key={href}
                href={href}
                className="group rounded-2xl border border-slate-200 p-5 transition hover:-translate-y-0.5 hover:border-slate-400 hover:shadow-lg hover:shadow-slate-900/5"
              >
                <h3 className="font-semibold text-slate-950">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-600">
                  {description}
                </p>
                <ArrowRight
                  aria-hidden="true"
                  className="mt-5 size-4 text-slate-500 transition group-hover:translate-x-1"
                />
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-20 lg:px-8 lg:py-24">
        <div className="grid gap-8 rounded-3xl bg-slate-50 p-8 sm:p-12 lg:grid-cols-[1fr_auto] lg:items-center">
          <div>
            <p className="text-xs font-bold uppercase tracking-[.2em] text-slate-500">
              Estamos para orientarte
            </p>
            <h2 className="mt-4 text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl">
              ¿Todavía tienes preguntas?
            </h2>
            <p className="mt-4 max-w-xl leading-7 text-slate-600">
              Si no encuentras la información que necesitas, puedes escribirnos
              directamente.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/contacto"
              className="inline-flex items-center gap-2 rounded-full bg-slate-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
            >
              Contactar con RouMenu{" "}
              <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
            <Link
              href="/como-funciona"
              className="inline-flex items-center rounded-full border border-slate-300 px-5 py-3 text-sm font-semibold text-slate-700 transition hover:border-slate-500 hover:text-slate-950"
            >
              Conoce cómo funciona
            </Link>
          </div>
        </div>
      </section>

      <CTASection
        title="¿Quieres que tu negocio forme parte de RouMenu?"
        description="Crea una presencia pública clara para que las personas puedan descubrir lo que haces."
        button="Registrar mi negocio"
      />
    </main>
  );
}
