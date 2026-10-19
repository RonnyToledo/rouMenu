"use client";

import React from "react";
import { Search } from "lucide-react";
import { useMemo, useState } from "react";
import { faqs } from "@/lib/product-data";

export default function Registro() {
  const [query, setQuery] = useState("");
  const results = useMemo(
    () =>
      query
        ? faqs.filter(({ question, answer }) =>
            (question + answer).toLowerCase().includes(query.toLowerCase()),
          )
        : [],
    [query],
  );
  return (
    <div>
      <label className="mt-10 flex max-w-2xl items-center gap-3 rounded-2xl bg-white px-5 py-4 text-slate-900 shadow-2xl">
        <Search className="size-5 text-slate-400" />
        <span className="sr-only">Buscar en el centro de ayuda</span>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Busca en el centro de ayuda..."
          className="w-full bg-transparent text-sm outline-none placeholder:text-slate-400"
        />
      </label>
      {results.length > 0 && (
        <div className="mt-3 max-w-2xl overflow-hidden rounded-2xl border border-white/10 bg-slate-900">
          {results.map(({ question, answer }) => (
            <div
              key={question}
              className="border-b border-white/10 p-4 last:border-0"
            >
              <p className="text-sm font-semibold">{question}</p>
              <p className="mt-1 text-xs text-slate-400">{answer}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
