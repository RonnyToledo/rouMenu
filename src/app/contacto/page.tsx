import Link from "next/link";
import {
  ArrowRight,
  BriefcaseBusiness,
  Clock3,
  Handshake,
  Mail,
  MessageCircle,
  Wrench,
} from "lucide-react";
import { PageHero } from "@/components/home_UI/General/public-site";
import { ContactForm } from "@/components/home_UI/Contacto/ContactForm";
import { createPageMetadata } from "@/lib/seo/siteMeta";

export const metadata = createPageMetadata({
  title: "Contacta con RouMenu",
  description:
    "Contacta al equipo de RouMenu para recibir ayuda con tu negocio, conocer la plataforma, resolver dudas o conversar sobre colaboraciones.",
  path: "/contacto",
  keywords: ["contacto RouMenu", "soporte RouMenu", "colaborar con RouMenu"],
});

const contactEmail = "ronnytoledo87@proton.me";

const reasons = [
  {
    title: "General",
    description: "Preguntas generales sobre RouMenu.",
    icon: MessageCircle,
  },
  {
    title: "Para negocios",
    description: "Información sobre registrar y administrar un negocio.",
    icon: BriefcaseBusiness,
  },
  {
    title: "Soporte",
    description: "Problemas con tu cuenta o con la plataforma.",
    icon: Wrench,
  },
  {
    title: "Colaboraciones",
    description: "Propuestas, alianzas y proyectos.",
    icon: Handshake,
  },
];

const helpLinks = [
  ["Centro de ayuda", "/ayuda"],
  ["Cómo funciona", "/como-funciona"],
  ["Registrar mi negocio", "/registrar-negocio"],
];

export default function ContactPage() {
  return (
    <>
      <PageHero
        eyebrow="Contacto"
        title="Estamos aquí para ayudarte"
        description="¿Tienes una pregunta, una idea o quieres hablar sobre tu negocio? Escríbenos y cuéntanos qué necesitas."
      />
      <main>
        <section className="mx-auto grid max-w-7xl gap-12 px-5 py-16 lg:grid-cols-[.72fr_1.28fr] lg:gap-20 lg:px-8 lg:py-24">
          <div>
            <p className="text-xs font-bold uppercase tracking-[.2em] text-slate-500">
              ¿Cómo podemos ayudarte?
            </p>
            <h2 className="mt-4 text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl">
              Cuéntanos qué necesitas.
            </h2>
            <p className="mt-5 max-w-md leading-7 text-slate-600">
              Estamos disponibles para responder preguntas sobre RouMenu,
              negocios, cuentas, funcionalidades y colaboraciones.
            </p>
            <a
              href={`mailto:${contactEmail}`}
              className="mt-8 inline-flex items-center gap-3 text-sm font-semibold text-slate-900 transition hover:text-slate-600"
            >
              <Mail className="size-4 text-slate-500" />
              {contactEmail}
            </a>
            <div className="mt-12 border-t border-slate-200 pt-8">
              <div className="grid gap-6">
                {reasons.map(({ title, description, icon: Icon }) => (
                  <div key={title} className="flex gap-3">
                    <div className="mt-0.5 text-slate-500">
                      <Icon className="size-4" />
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900">
                        {title}
                      </h3>
                      <p className="mt-1 text-sm leading-6 text-slate-600">
                        {description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="mt-10 flex gap-3 border-t border-slate-200 pt-7">
              <Clock3 className="mt-0.5 size-4 shrink-0 text-slate-500" />
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  Respondemos lo antes posible.
                </h3>
                <p className="mt-1 text-sm leading-6 text-slate-600">
                  Revisaremos tu mensaje y te responderemos al correo que nos
                  indiques.
                </p>
              </div>
            </div>
          </div>
          <div>
            <ContactForm />
            <div className="mt-10 rounded-2xl border border-slate-200 bg-slate-50 p-6">
              <p className="text-xs font-bold uppercase tracking-[.2em] text-slate-500">
                Antes de escribirnos
              </p>
              <h2 className="mt-3 text-xl font-semibold text-slate-950">
                Quizás ya tenemos la respuesta
              </h2>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                Si tu pregunta es sobre cómo funciona RouMenu, registrar un
                negocio o administrar tu presencia, puedes encontrar información
                en nuestro centro de ayuda.
              </p>
              <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                {helpLinks.map(([label, href]) => (
                  <Link
                    key={href}
                    href={href}
                    className="group inline-flex items-center gap-2 text-sm font-semibold text-slate-800 hover:text-slate-950"
                  >
                    {label}
                    <ArrowRight className="size-4 transition group-hover:translate-x-1" />
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="bg-slate-950">
          <div className="mx-auto flex max-w-7xl flex-col gap-7 px-5 py-16 text-white sm:px-8 lg:flex-row lg:items-center lg:justify-between lg:py-20">
            <div>
              <p className="text-xs font-bold uppercase tracking-[.2em] text-slate-400">
                Para negocios
              </p>
              <h2 className="mt-4 max-w-2xl text-3xl font-semibold tracking-tight sm:text-4xl">
                ¿Quieres que tu negocio forme parte de RouMenu?
              </h2>
              <p className="mt-4 max-w-xl leading-7 text-slate-300">
                Crea una presencia pública para que las personas puedan
                descubrir tu negocio, tus productos y la información que
                necesitan.
              </p>
            </div>
            <Link
              href="/registrar-negocio"
              className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-slate-200"
            >
              Registrar mi negocio <ArrowRight className="size-4" />
            </Link>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-5 py-20 text-center sm:px-8 lg:py-28">
          <h2 className="text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl">
            ¿Tienes algo que contarnos?
          </h2>
          <p className="mx-auto mt-4 max-w-xl leading-7 text-slate-600">
            Una pregunta, una idea o una oportunidad puede ser el comienzo de
            algo interesante.
          </p>
          {/* El scroll suave lo aplica `html { scroll-behavior: smooth }` en globals.css */}
          <a
            href="#contact-form"
            className="mt-7 inline-flex items-center gap-2 rounded-xl bg-slate-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
          >
            Escribirnos <ArrowRight className="size-4" />
          </a>
        </section>
      </main>
    </>
  );
}
