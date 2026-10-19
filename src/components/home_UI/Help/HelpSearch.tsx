"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";

export type Faq = { question: string; answer: string; category: string };

export function HelpSearchHero({ faqs }: { faqs: Faq[] }) {
  const [query, setQuery] = useState("");
  const normalizedQuery = query.trim().toLocaleLowerCase();

  const results = useMemo(
    () =>
      normalizedQuery
        ? faqs.filter((faq) =>
            `${faq.question} ${faq.answer} ${faq.category}`
              .toLocaleLowerCase()
              .includes(normalizedQuery),
          )
        : [],
    [normalizedQuery, faqs],
  );

  return (
    <section className="bg-slate-950 text-white">
      <div className="mx-auto max-w-7xl px-5 py-20 lg:px-8 lg:py-28">
        <p className="text-xs font-bold uppercase tracking-[.2em] text-slate-400">
          Centro de ayuda
        </p>
        <h1 className="mt-5 max-w-3xl font-sans text-5xl font-semibold tracking-[-.06em] text-white! sm:text-6xl lg:text-7xl">
          ¿En qué podemos ayudarte?
        </h1>
        <p className="mt-6 max-w-2xl text-lg leading-8 text-slate-300">
          Encuentra respuestas sobre RouMenu, descubre cómo utilizar la
          plataforma o encuentra ayuda para administrar tu negocio.
        </p>
        <div className="relative mt-10 max-w-3xl">
          <label className="flex items-center gap-3 rounded-2xl bg-white px-5 py-4 text-slate-950 shadow-2xl shadow-black/20 ring-1 ring-white/10 focus-within:ring-4 focus-within:ring-slate-400/30">
            <Search
              aria-hidden="true"
              className="size-5 shrink-0 text-slate-500"
            />
            <span className="sr-only">Buscar en el centro de ayuda</span>
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Busca una pregunta, tema o palabra clave..."
              className="w-full bg-transparent text-sm outline-none placeholder:text-slate-400"
            />
          </label>
          {query && (
            <div
              role="status"
              className="mt-3 rounded-2xl border border-white/10 bg-slate-900 p-2 text-sm text-slate-300"
            >
              {results.length > 0 ? (
                <div>
                  {results.map((faq) => (
                    <div
                      key={faq.question}
                      className="border-b border-white/10 p-4 last:border-0"
                    >
                      <div className="flex items-center justify-between gap-4">
                        <p className="font-semibold text-white">
                          {faq.question}
                        </p>
                        <span className="shrink-0 text-xs text-slate-500">
                          {faq.category}
                        </span>
                      </div>
                      <p className="mt-2 text-sm leading-6 text-slate-400">
                        {faq.answer}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-4">
                  <p className="font-semibold text-white">
                    No encontramos una respuesta para tu búsqueda.
                  </p>
                  <p className="mt-1 text-slate-400">
                    Prueba con otras palabras o{" "}
                    <Link
                      href="/contacto"
                      className="font-semibold text-white underline underline-offset-4"
                    >
                      contacta con RouMenu
                    </Link>
                    .
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
