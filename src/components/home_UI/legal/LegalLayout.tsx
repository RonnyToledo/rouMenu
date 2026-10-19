import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowUpRight, CalendarDays, type LucideIcon } from "lucide-react";

export type LegalSection = {
  id: string;
  title: string;
  icon: LucideIcon;
  body: ReactNode;
};

type LegalLayoutProps = {
  eyebrow: string;
  title: string;
  intro: string;
  updatedAt: string;
  sections: LegalSection[];
  related: { href: string; label: string };
};

/* Helpers de texto para mantener el contenido limpio en cada página */
export function P({ children }: { children: ReactNode }) {
  return <p>{children}</p>;
}

export function Ul({ items }: { items: ReactNode[] }) {
  return (
    <ul className="list-disc space-y-1.5 pl-5 marker:text-slate-400">
      {items.map((item, i) => (
        <li key={i}>{item}</li>
      ))}
    </ul>
  );
}

export default function LegalLayout({
  eyebrow,
  title,
  intro,
  updatedAt,
  sections,
  related,
}: LegalLayoutProps) {
  return (
    <main className="min-h-screen bg-slate-50">
      {/* Hero */}
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 md:py-16">
          <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium uppercase tracking-wide text-slate-600">
            {eyebrow}
          </span>
          <h1 className="mt-4 text-3xl font-semibold tracking-tight text-slate-900 md:text-4xl">
            {title}
          </h1>
          <p className="mt-3 max-w-2xl text-base leading-relaxed text-slate-600">
            {intro}
          </p>
          <p className="mt-5 inline-flex items-center gap-2 text-sm text-slate-500">
            <CalendarDays className="h-4 w-4" />
            Última actualización: {updatedAt}
          </p>
        </div>
      </section>

      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:px-6 lg:grid-cols-[240px_1fr] lg:py-14">
        {/* Índice (solo desktop) */}
        <aside className="hidden lg:block">
          <nav
            aria-label="Contenido"
            className="sticky top-24 rounded-2xl border border-slate-200 bg-white p-4"
          >
            <p className="mb-3 px-2 text-xs font-medium uppercase tracking-wide text-slate-500">
              Contenido
            </p>
            <ol className="space-y-0.5">
              {sections.map((s, i) => (
                <li key={s.id}>
                  <a
                    href={`#${s.id}`}
                    className="flex items-baseline gap-2 rounded-lg px-2 py-1.5 text-sm text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
                  >
                    <span className="w-5 shrink-0 text-xs tabular-nums text-slate-400">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <span className="leading-snug">{s.title}</span>
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        </aside>

        {/* Secciones */}
        <div className="space-y-4">
          {sections.map((s, i) => {
            const Icon = s.icon;
            return (
              <section
                key={s.id}
                id={s.id}
                className="scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-6 md:p-8"
              >
                <header className="mb-4 flex items-center gap-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-700">
                    <Icon className="h-4 w-4" />
                  </span>
                  <h2 className="text-lg font-semibold text-slate-900">
                    <span className="mr-2 text-slate-400 tabular-nums">
                      {i + 1}.
                    </span>
                    {s.title}
                  </h2>
                </header>
                <div className="space-y-3 text-sm leading-relaxed text-slate-600 md:text-[15px]">
                  {s.body}
                </div>
              </section>
            );
          })}

          {/* Contacto + enlace a la otra página legal */}
          <div className="rounded-2xl bg-slate-900 p-6 text-white md:p-8">
            <h2 className="text-lg font-semibold">¿Tienes dudas?</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">
              Si algo de este documento no te queda claro, escríbenos y te
              ayudamos.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link
                href="/contacto"
                className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-sm font-medium text-slate-900 transition-colors hover:bg-slate-100"
              >
                Contactar
                <ArrowUpRight className="h-4 w-4" />
              </Link>
              <Link
                href={related.href}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 px-4 py-2 text-sm font-medium text-slate-200 transition-colors hover:bg-slate-800"
              >
                {related.label}
              </Link>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
