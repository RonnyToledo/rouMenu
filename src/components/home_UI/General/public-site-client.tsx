"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { ArrowRight, ChevronDown, Copy, Menu, Share2, X } from "lucide-react";

export function Header() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const links = [
    ["Lugares", "/lugares"],
    ["Negocios", "/#catalogos"],
    ["Productos", "/productos"],
    ["Blog", "/blog"],
    ["Cómo funciona", "/como-funciona"],
  ];

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/85 shadow-[0_8px_30px_rgba(15,23,42,0.05)] backdrop-blur-xl">
      <div className="mx-auto flex h-18 max-w-7xl items-center justify-between px-5 lg:px-8">
        <Link
          href="/"
          className="flex items-center gap-2.5 font-semibold tracking-[-0.06em] text-slate-950"
        >
          <span className="grid size-9 place-items-center rounded-xl bg-slate-950 font-serif text-lg text-white shadow-lg shadow-slate-900/15">
            R
          </span>
          <span className="text-xl">RouMenu</span>
        </Link>
        <nav className="hidden items-center gap-7 lg:flex">
          {links.map(([label, href]) => (
            <Link
              key={label}
              href={href}
              className={`text-sm font-medium transition-colors hover:text-slate-950 ${pathname === href ? "text-slate-950" : "text-slate-500"}`}
            >
              {label}
            </Link>
          ))}
        </nav>
        <div className="hidden items-center gap-3 lg:flex">
          <Link
            href="/ayuda"
            className="text-sm font-medium text-slate-500 hover:text-slate-950"
          >
            Ayuda
          </Link>
          {/* TODO: reemplazar "#" por la ruta real de login */}
          <Link
            href="/registrar-negocio"
            className="px-3 py-2 text-sm font-medium text-slate-600 hover:text-slate-950"
          >
            Registrar negocio
          </Link>
          <Link
            href="/registrar-negocio"
            className="inline-flex items-center gap-2 rounded-full bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
          >
            Registrar negocio <ArrowRight className="size-4" />
          </Link>
        </div>
        <button
          className="grid size-10 place-items-center rounded-xl border border-slate-200 text-slate-700 lg:hidden"
          aria-label={open ? "Cerrar menú" : "Abrir menú"}
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          {open ? <X /> : <Menu />}
        </button>
      </div>
      <div
        className={`absolute inset-x-0 top-full border-b border-slate-200 bg-white/95 p-5 shadow-xl backdrop-blur-xl transition-all duration-200 lg:hidden ${open ? "visible translate-y-0 opacity-100" : "invisible -translate-y-2 opacity-0"}`}
      >
        <nav className="flex flex-col gap-1">
          {links.map(([label, href]) => (
            <Link
              onClick={() => setOpen(false)}
              key={label}
              href={href}
              className="rounded-xl px-3 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-100"
            >
              {label}
            </Link>
          ))}
          <Link
            onClick={() => setOpen(false)}
            href="/ayuda"
            className="rounded-xl px-3 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-100"
          >
            Ayuda
          </Link>
          <div className="mt-3 flex gap-2 border-t border-slate-200 pt-4">
            <Link
              href="/registrar-negocio"
              className="flex-1 rounded-full border border-slate-200 px-4 py-3 text-center text-sm font-semibold text-slate-700"
            >
              Registrar negocio
            </Link>
            <Link
              onClick={() => setOpen(false)}
              href="/registrar-negocio"
              className="flex-1 rounded-full bg-slate-950 px-4 py-3 text-center text-sm font-semibold text-white"
            >
              Registrar negocio
            </Link>
          </div>
        </nav>
      </div>
    </header>
  );
}

export function CategoryChip({
  active,
  children,
  onClick,
}: {
  active?: boolean;
  children: React.ReactNode;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-full border px-4 py-2 text-sm font-medium transition ${active ? "border-slate-900 bg-slate-900 text-white" : "border-slate-200 bg-white text-slate-600 hover:border-slate-400 hover:text-slate-900"}`}
    >
      {children}
    </button>
  );
}

export function ShareActions({ title = "RouMenu" }: { title?: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  }

  return (
    <div className="flex gap-2">
      <button
        type="button"
        onClick={copy}
        className="inline-flex items-center gap-2 rounded-full border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
      >
        <Copy className="size-4" />
        {copied ? "Enlace copiado" : "Copiar enlace"}
      </button>
      <button
        type="button"
        onClick={() =>
          navigator
            .share?.({ title, url: window.location.href })
            .catch(() => {})
        }
        className="inline-flex items-center gap-2 rounded-full border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
      >
        <Share2 className="size-4" />
        Compartir
      </button>
    </div>
  );
}

export function Accordion({ items }: { items: [string, string][] }) {
  const [open, setOpen] = useState<number | null>(null);
  return (
    <div className="divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white">
      {items.map(([q, a], i) => (
        <div key={q}>
          <button
            type="button"
            aria-expanded={open === i}
            onClick={() => setOpen(open === i ? null : i)}
            className="flex w-full items-center justify-between gap-6 px-5 py-5 text-left text-sm font-semibold text-slate-900"
          >
            <span>{q}</span>
            <ChevronDown
              className={`size-4 shrink-0 transition-transform duration-300 ${open === i ? "rotate-180" : ""}`}
            />
          </button>
          <div
            className={`grid transition-all duration-300 ${open === i ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}
          >
            <div className="overflow-hidden">
              <p className="px-5 pb-5 text-sm leading-7 text-slate-600">{a}</p>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
