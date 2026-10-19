"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";

interface TableOfContentsProps {
  headings: { id: string; text: string; level: number }[];
}

export function TableOfContents({ headings }: TableOfContentsProps) {
  const [isOpen, setIsOpen] = useState(false);

  if (headings.length === 0) return null;

  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>, id: string) => {
    e.preventDefault();
    const element = document.getElementById(id);
    if (element) {
      const offset = 96; // espacio para el header fijo
      const offsetPosition =
        element.getBoundingClientRect().top + window.scrollY - offset;

      window.scrollTo({ top: offsetPosition, behavior: "smooth" });

      // Actualiza la URL sin recargar la página
      window.history.pushState(null, "", `#${id}`);
    }
  };

  return (
    <div className="my-8 rounded-2xl border border-slate-200 bg-slate-50">
      <button
        type="button"
        aria-expanded={isOpen}
        className="flex w-full items-center justify-between p-5 text-left text-sm font-semibold text-slate-950"
        onClick={() => setIsOpen(!isOpen)}
      >
        Tabla de contenidos
        <ChevronDown
          className={`size-5 text-slate-500 transition-transform ${isOpen ? "rotate-180" : ""}`}
        />
      </button>
      {isOpen ? (
        <div className="px-5 pb-5">
          <ul className="space-y-1">
            {headings.map((heading, i) => (
              <li
                key={`${heading.id}-${i}`}
                style={{ paddingLeft: `${(heading.level - 2) * 1}rem` }}
              >
                <a
                  href={`#${heading.id}`}
                  onClick={(e) => handleClick(e, heading.id)}
                  className="block py-1 text-sm text-slate-500 transition-colors hover:text-slate-950"
                >
                  {heading.text}
                </a>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
