// Módulo de servidor: los componentes con hooks o eventos viven en
// ./public-site-client y se reexportan desde aquí para no romper imports.
import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Clock3,
  Copy,
  Globe2,
  LayoutDashboard,
  MapPin,
  Package,
  Search,
  ShieldCheck,
  Share2,
  Sparkles,
  Store,
  Users,
} from "lucide-react";
import { logoApp } from "@/lib/core/image";
import type { PostSummary } from "@/lib/store/blog-data";
import { Header } from "./public-site-client";
import { RiVerifiedBadgeFill } from "react-icons/ri";

export {
  Header,
  Accordion,
  ShareActions,
  CategoryChip,
} from "./public-site-client";

const footerHref: Record<string, string> = {
  Lugares: "/lugares",
  Negocios: "/#catalogos",
  Productos: "/productos",
  Blog: "/blog",
  "Registrar negocio": "/registrar-negocio",
  Planes: "/planes",
  Funcionalidades: "/funcionalidades",
  "Centro de ayuda": "/ayuda",
  Contacto: "/contacto",
  Privacidad: "/privacidad",
  "Términos y condiciones": "/terminos",
};

export function Footer() {
  return (
    <footer className="bg-slate-950 text-slate-300">
      <div className="mx-auto grid max-w-7xl gap-12 px-5 py-16 sm:grid-cols-2 lg:grid-cols-[1.4fr_repeat(4,1fr)] lg:px-8">
        <div>
          <Link
            href="/"
            className="flex items-center gap-2 font-semibold tracking-[-0.05em] text-white"
          >
            <span className="grid size-8 place-items-center rounded-lg bg-white font-serif text-slate-950">
              R
            </span>
            RouMenu
          </Link>
          <p className="mt-5 max-w-xs text-sm leading-7 text-slate-400">
            La forma más simple de descubrir lugares y hacer visible tu negocio.
          </p>
        </div>
        {[
          ["Explorar", ["Lugares", "Negocios", "Productos", "Blog"]],
          ["Para negocios", ["Registrar negocio", "Planes", "Funcionalidades"]],
          ["Ayuda", ["Centro de ayuda", "Contacto"]],
          ["Legal", ["Privacidad", "Términos y condiciones"]],
        ].map(([title, items]) => (
          <div key={title as string}>
            <h3 className="text-xs font-semibold uppercase tracking-[.18em] text-slate-500">
              {title}
            </h3>
            <div className="mt-5 flex flex-col gap-3 text-sm">
              {(items as string[]).map((i) => (
                <Link
                  key={i}
                  href={footerHref[i] ?? "#"}
                  className="transition hover:text-white"
                >
                  {i}
                </Link>
              ))}
            </div>
          </div>
        ))}
      </div>
      <div className="mx-auto flex max-w-7xl flex-col gap-3 border-t border-white/10 px-5 py-6 text-xs text-slate-500 sm:flex-row sm:justify-between lg:px-8">
        <span>
          © {new Date().getFullYear()} RouMenu. Todos los derechos reservados.
        </span>
        <span>Hecho para descubrir lo local.</span>
      </div>
    </footer>
  );
}

export function SiteShell({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Header />
      {children}
      <Footer />
    </>
  );
}

export function PageHero({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string;
  title: string;
  description: string;
}) {
  return (
    <section className="relative overflow-hidden border-b border-slate-200 bg-slate-50">
      {/* Logo decorativo */}
      <div className="pointer-events-none absolute -right-1/2 top-1/2 block -translate-y-1/2 opacity-[0.2] lg:-right-28">
        <Image
          src={logoApp}
          alt=""
          width={200}
          height={200}
          className="h-105 w-105 object-contain lg:h-140 lg:w-140"
        />
      </div>

      <div className="relative z-10 mx-auto max-w-7xl px-5 py-20 lg:px-8 lg:py-28">
        <p className="text-xs font-bold uppercase tracking-[.2em] text-slate-500">
          {eyebrow}
        </p>

        <h1 className="mt-5 max-w-4xl text-4xl font-semibold tracking-[-.055em] text-slate-950 sm:text-6xl lg:text-7xl">
          {title}
        </h1>

        <p className="mt-6 max-w-2xl text-lg leading-8 text-slate-600">
          {description}
        </p>
      </div>
    </section>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  description,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
}) {
  return (
    <div className="max-w-2xl">
      {eyebrow && (
        <p className="text-xs font-bold uppercase tracking-[.2em] text-slate-500">
          {eyebrow}
        </p>
      )}
      <h2 className="mt-4 text-3xl font-semibold tracking-[-.04em] text-slate-950 sm:text-4xl">
        {title}
      </h2>
      {description && (
        <p className="mt-4 leading-7 text-slate-600">{description}</p>
      )}
    </div>
  );
}

export function ArticleCard({
  post,
  basePath = "/blog",
}: {
  post: PostSummary;
  basePath?: string;
}) {
  return (
    <Link
      href={`${basePath}/${post.slug}`}
      className="group overflow-hidden rounded-2xl border border-slate-200 bg-white transition duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-slate-900/8"
    >
      <div className="relative h-48 bg-slate-100">
        <Image
          src={post.image || logoApp}
          alt=""
          fill
          sizes="(min-width:1024px) 33vw, (min-width:640px) 50vw, 100vw"
          className="object-cover"
        />
      </div>
      <div className="p-6">
        <div className="flex justify-between text-xs text-slate-500">
          <span>{post.date}</span>
          <span>{post.minutes} min de lectura</span>
        </div>
        {post.store && (
          <p className="mt-4 flex items-center gap-1 text-xs font-semibold uppercase tracking-[.16em] text-slate-400">
            {post.store}
            {post.storeVerified && (
              <RiVerifiedBadgeFill
                aria-label="Negocio verificado"
                className="shrink-0 text-blue-500"
              />
            )}
          </p>
        )}
        <h3 className="mt-2 text-xl font-semibold tracking-tight text-slate-900 group-hover:text-slate-700">
          {post.title}
        </h3>
        {post.abstract && (
          <p className="mt-3 line-clamp-2 text-sm leading-6 text-slate-600">
            {post.abstract}
          </p>
        )}
        <span className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-slate-900">
          Leer artículo{" "}
          <ArrowRight className="size-4 transition group-hover:translate-x-1" />
        </span>
      </div>
    </Link>
  );
}

export function IconTile({
  icon,
  title,
  description,
}: {
  icon: string | typeof Search;
  title: string;
  description: string;
}) {
  const Icon =
    typeof icon === "string"
      ? ((
          {
            Search,
            MapPin,
            Sparkles,
            Store,
            Users,
            Package,
            ShieldCheck,
            BookOpen,
            LayoutDashboard,
            Globe2,
          } as Record<string, typeof Search>
        )[icon] ?? Search)
      : icon;
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 transition hover:-translate-y-1 hover:shadow-lg hover:shadow-slate-900/5">
      <div className="grid size-11 place-items-center rounded-xl bg-slate-100 text-slate-700">
        <Icon className="size-5" />
      </div>
      <h3 className="mt-5 font-semibold text-slate-900">{title}</h3>
      <p className="mt-2 text-sm leading-6 text-slate-600">{description}</p>
    </div>
  );
}

export function CTASection({
  title,
  description,
  button = "Registrar mi negocio",
  href = button === "Contactar con RouMenu"
    ? "/contacto"
    : "/registrar-negocio",
}: {
  title: string;
  description: string;
  button?: string;
  href?: string;
}) {
  return (
    <section className="mx-auto max-w-7xl px-5 py-20 lg:px-8">
      <div className="flex flex-col justify-between gap-8 rounded-3xl bg-slate-900 p-8 text-white sm:p-12 lg:flex-row lg:items-end">
        <div>
          <p className="text-xs font-bold uppercase tracking-[.2em] text-slate-400">
            RouMenu
          </p>
          <h2 className="mt-4 max-w-2xl text-3xl font-semibold tracking-tight sm:text-4xl">
            {title}
          </h2>
          <p className="mt-4 max-w-xl leading-7 text-slate-300">
            {description}
          </p>
        </div>
        <Link
          href={href}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-white px-5 py-3 text-sm font-semibold text-slate-900 transition hover:bg-slate-200"
        >
          {button}
          <ArrowRight className="size-4" />
        </Link>
      </div>
    </section>
  );
}

export const icons = {
  Search,
  MapPin,
  Sparkles,
  BarChart3,
  Store,
  Users,
  Package,
  Clock3,
  ShieldCheck,
  BookOpen,
  LayoutDashboard,
  Globe2,
  Share2,
  Copy,
};

export function SearchBox({
  placeholder = "Buscar en RouMenu...",
}: {
  placeholder?: string;
}) {
  return (
    <label className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-sm focus-within:border-slate-500 focus-within:ring-4 focus-within:ring-slate-100">
      <Search className="size-5 text-slate-400" />
      <span className="sr-only">Buscar</span>
      <input
        placeholder={placeholder}
        className="w-full bg-transparent text-sm text-slate-900 outline-none placeholder:text-slate-400"
      />
    </label>
  );
}
