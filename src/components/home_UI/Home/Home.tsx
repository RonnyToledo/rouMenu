"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Check,
  ChevronDown,
  CircleCheck,
  HomeIcon,
  MapPin,
  Package,
  Palette,
  QrCode,
  Search,
  Settings,
  Share2,
  ShoppingBag,
  Sparkles,
  Store,
  Tag,
  Users,
  Star,
  CheckCircle2,
  XCircle,
  Clock,
} from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "cn";
import { CubaMap } from "@/components/home_UI/Home/CubaMap";
import type { MapPoint } from "@/types/HomeContentInterface";
import { logoApp, BannerApp } from "@/lib/core/image";
import AppImage from "@/components/ui/AppImage";
import { formatPrice } from "@/services/format-fuse";
import type { HomeProductHighlights } from "@/services/home-products";
import type { ProductOffer } from "@/types/fuse-product";
import { GiCoffeeCup, GiLipstick } from "react-icons/gi";
import { FaMoneyBillTransfer } from "react-icons/fa6";
import { FaWhatsapp, FaFacebookF, FaInstagram } from "react-icons/fa";
import { IoHomeSharp } from "react-icons/io5";
import { RiVerifiedBadgeFill } from "react-icons/ri";
import {
  formatCupAmount,
  formatUsdAmount,
  getPlanFeatureDescription,
  isPlanFeatureEnabled,
} from "./helpers-functions";
import { planFeatures } from "./plan-features";
export { planFeatures } from "./plan-features";

const subscribeToLocation = () => () => {};
const getLocationOrigin = () => window.location.origin;
const getServerLocationOrigin = () => "";

// ─────────────────────────────────────────────────────────────
// Tipos de las props que llegan desde page.tsx (ya resueltas
// con datos reales de Supabase — nada fijo/hardcodeado aquí).
// ─────────────────────────────────────────────────────────────
// Datos provenientes de la vista `public_stores` (Supabase).
// Base real (stores): id_uuid, slug, name, category_type, municipality,
// poster_url, banner_url, verified, active, plan_expires_at.
// La vista expone alias usados aquí: slug->sitioweb, poster_url->urlPoster,
// banner_url->banner, municipality->municipio, category_type->tipo,
// plan_expires_at->plan_vence, id_uuid->UUID.
export type HomeCatalogPreview = {
  UUID: string;
  name: string;
  sitioweb: string;
  tipo: string | null;
  municipio: string | null;
  urlPoster: string | null;
  banner: string | null;
  verified: boolean;
};

export type HomePlan = {
  id: string;
  nombre: string;
  precio_mensual: number;
  precio_anual: number;
  descuento_anual: number;
  max_productos: number;
  duracion_dias: number;
  descripcion: string | null;
  prices: Partial<
    Record<
      "monthly" | "yearly" | "trial",
      {
        amount: number;
        currency_code: string;
        duration_days: number;
        discount_percent: number;
      }
    >
  >;
  features: Record<string, boolean>;
  marketing?: boolean;
  stocks?: boolean;
  domicilio?: boolean;
  carrito?: boolean;
  soporte_prioritario?: boolean;

  analitycs?: boolean;
  theme?: boolean;
  precio_anual?: number | null;
  precio_mensual_cup?: number | null;
  precio_anual_cup?: number | null;
  usd_to_cup_rate?: number | null;
  currency_code?: string;
  sales_agent?: boolean;
  rouai_guide?: boolean;
  rouai_sales_level?: string | null;
  rouai_guide_level?: string | null;
  analytics_advanced?: boolean;
  theme_basic?: boolean;
  theme_advanced?: boolean;
  plan_type?: string;
  sort_order?: number;
};

interface HomeProps {
  catalogs: HomeCatalogPreview[];
  plans: HomePlan[];
  totalCatalogs: number;
  mapPoints: MapPoint[];
  totalTypes: string[];
  usdToCupRate: number | null;
  /**
   * Destacados reales de productos (lo que ya pinta <HomeProducts /> en el
   * server component). Se reutilizan en el mock del teléfono del hero para no
   * mostrar datos inventados.
   */
  highlights?: HomeProductHighlights;
  /**
   * Sección de productos destacados, ya renderizada en el servidor
   * (<HomeProducts highlights={...} />). Se pinta entre los catálogos
   * y la sección de compartir.
   */
  productsSlot?: React.ReactNode;
}

const features = [
  {
    icon: Package,
    title: "Muestra lo que vendes",
    text: "Organiza productos, categorías, variantes, precios e imágenes en un catálogo que tus clientes puedan consultar fácilmente.",
  },
  {
    icon: ShoppingBag,
    title: "Recibe pedidos",
    text: "Permite que tus clientes descubran tus productos y contacten contigo directamente para hacer sus pedidos.",
  },
  {
    icon: Store,
    title: "Presenta tu negocio",
    text: "Comparte horarios, ubicación, contacto, redes sociales y toda la información importante desde un mismo lugar.",
  },
  {
    icon: BarChart3,
    title: "Administra y crece",
    text: "Controla productos, disponibilidad, estadísticas, usuarios y permisos desde un panel diseñado para tu negocio.",
  },
];

const steps: [string, string, string][] = [
  [
    "01",
    "Crea tu cuenta",
    "Registra tu negocio y comienza con una configuración lista para empezar.",
  ],
  [
    "02",
    "Carga tu catálogo",
    "Añade productos, categorías, variantes, precios e imágenes.",
  ],
  [
    "03",
    "Personaliza tu espacio",
    "Adapta la apariencia y la información para que tu catálogo se sienta como tu negocio.",
  ],
  [
    "04",
    "Publícalo y compártelo",
    "Obtén tu enlace y compártelo por WhatsApp, redes sociales o código QR.",
  ],
];

const faqs: [string, string][] = [
  [
    "¿Qué es RouMenu?",
    "RouMenu es una plataforma para crear, personalizar y administrar la presencia digital de tu negocio mediante un catálogo que puedes compartir con tus clientes.",
  ],
  [
    "¿Necesito saber de diseño o programación?",
    "No. Puedes crear y administrar tu catálogo desde el panel sin conocimientos técnicos ni programación.",
  ],
  [
    "¿Puedo cambiar mi catálogo después de publicarlo?",
    "Sí. Puedes actualizar productos, categorías, precios, imágenes, disponibilidad y otra información cuando lo necesites.",
  ],
  [
    "¿Cómo reciben mis clientes el catálogo?",
    "Puedes compartir tu enlace directamente, enviarlo por WhatsApp, publicarlo en tus redes o utilizar un código QR.",
  ],
  [
    "¿Puedo empezar gratis?",
    "Sí. RouMenu ofrece una prueba gratuita para que puedas conocer la plataforma antes de elegir un plan.",
  ],
  [
    "¿Puedo pasar de un plan a otro?",
    "Sí. Puedes comenzar con un plan básico y pasar a un plan con más herramientas cuando tu negocio lo necesite.",
  ],
  [
    "¿RouMenu sirve solo para restaurantes?",
    "No. Aunque funciona muy bien para restaurantes y cafeterías, también puedes utilizarlo para tiendas, boutiques, servicios y otros tipos de negocios.",
  ],
];

// ─────────────────────────────────────────────────────────────
// Mockups decorativos (ilustran producto, no son datos reales)
// ─────────────────────────────────────────────────────────────
function BusinessTypesIcon({
  tipos,
  className = "size-8 text-slate-700",
}: {
  tipos: string;
  className?: string;
}) {
  switch (tipos) {
    case "Maquillaje":
      return <GiLipstick className={className} />;
    case "Cafetería":
      return <GiCoffeeCup className={className} />;
    case "Remesas":
      return <FaMoneyBillTransfer className={className} />;
    default:
      return <IoHomeSharp className={className} />;
  }
}
function CatalogPhoneMock({
  store,
  products,
}: {
  store?: HomeCatalogPreview | null;
  products?: ProductOffer[];
}) {
  const shopName = store?.name ?? "Tu negocio";
  const shopType = store?.tipo ?? "";
  const productRows = (products ?? []).slice(0, 2);

  return (
    <div className="relative">
      <div className="w-64 rounded-[2.5rem] border-8 border-slate-900 bg-slate-900 p-1.5 shadow-2xl shadow-slate-400/40 aspect-9/16">
        <div className="overflow-hidden rounded-[2rem] bg-slate-50 w-full h-full">
          <div className="flex h-10 items-center justify-between bg-slate-800 p-1 px-3">
            <Image
              src={logoApp}
              alt={shopName}
              width={100}
              height={100}
              className="rounded-md h-8 w-8 aspect-square object-cover "
            />
            <div>
              <p className="text-[10px] font-semibold text-slate-200">
                {shopName}
              </p>
              <p className="text-[10px] text-slate-400">{shopType}</p>
            </div>
            <div></div>
          </div>
          <div className="flex items-center gap-2 px-3 py-3">
            <span className="grid w-full aspect-square place-items-center rounded-lg bg-slate-200 text-[10px] font-bold text-slate-600"></span>
          </div>
          <div className="space-y-2 px-3 pb-4">
            {productRows.length > 0 ? (
              productRows.map((p, i) => (
                <div
                  key={p.group_key}
                  className="flex gap-2 rounded-xl border border-slate-200 bg-white p-2"
                >
                  <div className="h-14 w-14 shrink-0 rounded-lg bg-slate-200" />
                  <div className="min-w-0">
                    <span className="flex items-center gap-1 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-600">
                      {i === 0 ? (
                        <>
                          <Star className="size-3.5 fill-amber-500" />
                          <span>POPULAR</span>
                        </>
                      ) : p.available ? (
                        <>
                          <CheckCircle2 className="size-3.5 text-emerald-600" />
                          <span>DISPONIBLE</span>
                        </>
                      ) : (
                        <>
                          <XCircle className="size-3.5 text-red-500" />
                          <span>AGOTADO</span>
                        </>
                      )}
                    </span>
                    <p className="mt-1 truncate text-[10px] font-semibold text-slate-800">
                      {p.title}
                    </p>
                    <p className="text-[10px] font-bold text-slate-600">
                      {formatPrice(p.price, p.currency)}
                    </p>
                  </div>
                </div>
              ))
            ) : (
              <div className="flex gap-2 rounded-xl border border-slate-200 bg-white p-2">
                <div className="h-14 w-14 shrink-0 rounded-lg bg-slate-200" />
                <div className="min-w-0">
                  <span className="flex items-center gap-1 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-600">
                    <Star className="size-3.5 fill-amber-500" /> NUEVO
                  </span>
                  <p className="mt-1 truncate text-[10px] font-semibold text-slate-800">
                    Tu primer producto
                  </p>
                  <p className="text-[10px] font-bold text-slate-600">
                    Consultar precio
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
      <div className="absolute -left-2 top-60 flex items-center gap-2 rounded-xl bg-white px-3 py-2 text-[10px] font-medium text-slate-600 shadow-lg shadow-slate-300/50 sm:-left-10">
        <FaWhatsapp
          aria-hidden="true"
          className="size-3.5 shrink-0 text-emerald-600"
        />{" "}
        WhatsApp
      </div>
      <div className="absolute -bottom-4 -right-1 flex items-center gap-2 rounded-xl bg-white px-3 py-2 text-[10px] font-medium text-slate-600 shadow-lg shadow-slate-300/50 sm:-right-6">
        <CircleCheck size={13} className="text-slate-500" /> Disponible
      </div>
      <div className="absolute -top-3 right-2 flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1.5 text-[10px] font-semibold text-slate-600 shadow-sm rotate-3">
        <Sparkles size={12} /> Fácil de actualizar
      </div>
    </div>
  );
}

function AdminMock({ store }: { store?: HomeCatalogPreview | null }) {
  const ownerName = store?.name ?? "tu negocio";
  const initials = ownerName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w.charAt(0).toUpperCase())
    .join("");
  const sidebarLinks = [
    { icon: BarChart3, label: "Resumen" },
    { icon: Package, label: "Productos" },
    { icon: ShoppingBag, label: "Pedidos" },
    { icon: Store, label: "Mi negocio" },
    { icon: Palette, label: "Apariencia" },
  ];
  const stats: [string, string][] = [
    ["PRODUCTOS", "24"],
    ["PEDIDOS", "8"],
    ["VISITAS", "126"],
  ];
  const chartLabels = ["01 Jun", "08 Jun", "15 Jun", "22 Jun", "30 Jun"];

  return (
    <div className="grid grid-cols-4  overflow-hidden rounded-lg border border-slate-200 bg-white shadow-xl shadow-slate-300/40">
      <div className=" flex-col gap-0 bg-slate-900 p-2 text-[10px] text-slate-300 flex">
        <div className="mb-6 flex items-center gap-1.5 text-xs font-bold text-white text-[10px]">
          <span className="grid h-5 w-5 place-items-center rounded-md bg-slate-700">
            R
          </span>{" "}
          RouMenu
        </div>
        {sidebarLinks.map(({ icon: Icon, label }, i) => (
          <div
            key={label}
            className={`text-[10px] flex items-center gap-2 rounded-md p-1 ${i === 0 ? "bg-slate-700 text-white" : ""}`}
          >
            <Icon size={13} /> {label}
          </div>
        ))}
        <div className="flex-1" />
        <div className="flex items-center gap-2 rounded-md p-1">
          <Settings aria-hidden="true" size={13} /> Configuración
        </div>
      </div>
      <div className="col-span-3 flex-1 p-3">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[10px] uppercase tracking-wide text-slate-600">
              Mi negocio / Resumen
            </p>
            <h3 className="mt-1 font-serif text-xs text-slate-800">
              Buenos días, {ownerName}{" "}
              <Sparkles
                aria-hidden="true"
                size={10}
                className="inline text-slate-400"
              />
            </h3>
          </div>
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-slate-200 text-[10px] font-bold text-slate-600">
            {initials || "TU"}
          </span>
        </div>
        <div className="mt-5 grid grid-cols-3 gap-1">
          {stats.map(([l, v]) => (
            <div
              key={l}
              className="rounded-lg border border-slate-100 bg-slate-50 p-2.5"
            >
              <p className="text-[10px] uppercase tracking-wide text-slate-600">
                {l}
              </p>
              <p className="mt-1.5 text-xs font-bold text-slate-800 tabular-nums">
                {v}
              </p>
            </div>
          ))}
        </div>
        <div className="mt-2 rounded-lg border border-slate-100 p-2">
          <div className="flex items-center justify-between text-[10px]">
            <b className="text-slate-700">Visitas al catálogo</b>
            <span className="text-slate-500">Últimos 30 días ⌄</span>
          </div>
          <div aria-hidden="true" className="mt-2 flex h-24 items-end gap-1.5">
            {[30, 55, 40, 70, 50, 85, 60, 95, 78].map((h, i) => (
              <div
                key={i}
                className="flex-1 rounded-t bg-slate-300"
                style={{ height: `${h}%` }}
              />
            ))}
          </div>
          <div className="mt-1 flex justify-between text-[10px] text-slate-500">
            {chartLabels.map((l) => (
              <span key={l}>{l}</span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
export default function Home({
  catalogs,
  plans,
  totalCatalogs,
  mapPoints,
  totalTypes,
  usdToCupRate,
  highlights,
  productsSlot,
}: HomeProps) {
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const url = useSyncExternalStore(
    subscribeToLocation,
    getLocationOrigin,
    getServerLocationOrigin,
  );
  const freePlan = plans.find((plan) => plan.id === "trial");
  const displayPlans = plans
    .filter((plan) => plan.id !== "trial")
    .sort((a, b) => Number(b.id === "pro") - Number(a.id === "pro"));
  const activeRegions = mapPoints.filter(
    (point) => (point.datos?.length ?? 0) > 0,
  ).length;

  return (
    <main className="bg-white text-slate-900">
      {/* HERO */}
      <section className="relative overflow-hidden px-4 pb-12 pt-12 sm:pt-16">
        <div className="pointer-events-none absolute -right-32 -top-32 h-80 w-80 rounded-full bg-slate-100 blur-3xl" />
        <div className="pointer-events-none absolute -left-40 top-40 h-72 w-72 rounded-full bg-slate-50 blur-3xl" />
        <div className="relative mx-auto max-w-3xl text-center">
          <span className="text-[11px] font-bold tracking-[0.18em] text-slate-600">
            {totalCatalogs > 0
              ? `${totalCatalogs} NEGOCIOS · ${totalTypes.length} CATEGORÍAS`
              : "TU NEGOCIO, TAMBIÉN ONLINE"}
          </span>

          <h1 className="mt-3 font-serif text-4xl leading-[0.95] tracking-tight text-slate-900 sm:text-6xl">
            Lleva tu negocio
            <br />
            <span className="italic text-slate-500">
              a donde están tus clientes.
            </span>
          </h1>

          <p className="mx-auto mt-5 max-w-md text-base leading-relaxed text-slate-600">
            Busca un producto o negocio en RouMenu, o crea tu catálogo y
            compártelo por WhatsApp, redes sociales y QR.
          </p>

          <form
            action="/buscar"
            role="search"
            className="mx-auto mt-7 flex w-full max-w-xl items-center gap-2 rounded-2xl border border-slate-200 bg-white p-1.5 pl-4 shadow-sm transition focus-within:border-slate-400 focus-within:ring-2 focus-within:ring-slate-200"
          >
            <Search
              aria-hidden="true"
              className="size-4 shrink-0 text-slate-500"
            />
            <label htmlFor="home-search" className="sr-only">
              Buscar productos, negocios o categorías
            </label>
            <input
              id="home-search"
              name="buscar"
              type="search"
              autoComplete="off"
              placeholder="Producto, negocio o categoría…"
              className="min-h-10 min-w-0 flex-1 bg-transparent text-sm text-slate-900 outline-none placeholder:text-slate-500"
            />
            <button
              type="submit"
              className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-xl bg-slate-900 px-4 text-sm font-semibold text-white transition-colors hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-500 focus-visible:ring-offset-2"
            >
              Buscar
              <ArrowRight aria-hidden="true" className="size-4" />
            </button>
          </form>

          {totalTypes.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              <span className="text-xs text-slate-500">Explora:</span>
              {totalTypes.slice(0, 5).map((tipo) => (
                <Link
                  key={tipo}
                  href={`/lugares?tipo=${encodeURIComponent(tipo)}`}
                  className="inline-flex min-h-10 items-center rounded-full border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 transition-colors hover:border-slate-400 hover:text-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-500"
                >
                  {tipo}
                </Link>
              ))}
              <Link
                href="/lugares"
                className="inline-flex min-h-10 items-center gap-1 rounded-full px-2 text-xs font-semibold text-slate-700 underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-500"
              >
                Ver todo
                <ArrowUpRight aria-hidden="true" className="size-3.5" />
              </Link>
            </div>
          )}

          <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
            <Button className="min-h-11 rounded-full bg-slate-900 px-6 hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-500">
              <Link
                href="#planes"
                className="flex items-center justify-center gap-1 text-sm font-semibold"
              >
                Crear mi RouMenu <ArrowRight size={16} className="ml-1" />
              </Link>
            </Button>
            <Link
              href="#catalogos"
              className="inline-flex min-h-11 items-center gap-1 rounded-full px-2 text-sm font-semibold text-slate-700 underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-500"
            >
              Explorar negocios
              <ArrowUpRight aria-hidden="true" className="size-4" />
            </Link>
          </div>

          <p className="mt-5 text-xs text-slate-500">
            {activeRegions > 0
              ? `Presencia en ${activeRegions} ${activeRegions === 1 ? "provincia" : "provincias"} de Cuba`
              : "Hecho para negocios locales de Cuba"}
          </p>

          <div className="mt-10 flex justify-center" aria-hidden="true">
            <CatalogPhoneMock
              store={catalogs[0] ?? null}
              products={highlights?.popular}
            />
          </div>
        </div>
      </section>
      {/* PROBLEMA */}
      <section className="border-t border-slate-100 bg-slate-50 px-4 py-16">
        <div className="mx-auto max-w-6xl">
          <div className="max-w-2xl">
            <span className="text-[10px] font-bold tracking-widest text-slate-500">
              TU NEGOCIO ESTÁ EN MOVIMIENTO
            </span>
            <h2 className="mt-2 font-serif text-3xl leading-tight text-slate-900 sm:text-4xl">
              Tu negocio cambia.{" "}
              <em className="font-normal italic text-slate-500">
                Tu catálogo también debería hacerlo.
              </em>
            </h2>
          </div>
          <div className="mt-10 grid gap-4 sm:grid-cols-3">
            {[
              {
                icon: Tag,
                title: "Precios que cambian",
                text: "Actualiza precios, productos y disponibilidad sin tener que rehacer todo tu catálogo.",
              },
              {
                icon: Clock,
                title: "Clientes que necesitan información",
                text: "Deja horarios, productos, ubicación y formas de contacto disponibles cuando los necesiten.",
              },
              {
                icon: Share2,
                title: "Tu negocio en muchos lugares",
                text: "Usa un solo catálogo para compartirlo por WhatsApp, redes sociales, enlaces y códigos QR.",
              },
            ].map(({ icon: Icon, title, text }) => (
              <div
                key={title}
                className="rounded-2xl border border-slate-200 bg-white p-5"
              >
                <span className="grid size-10 place-items-center rounded-xl bg-slate-100 text-slate-700">
                  <Icon aria-hidden="true" className="size-5" />
                </span>
                <h3 className="mt-4 font-serif text-xl text-slate-900">
                  {title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {text}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
      {/* FUNCIONES */}
      <section id="funciones" className="scroll-mt-24 px-4 py-16">
        <div className="mx-auto max-w-6xl">
          <div className="max-w-2xl">
            <span className="text-[10px] font-bold tracking-widest text-slate-500">
              TODO LO QUE NECESITAS PARA MOSTRAR TU NEGOCIO
            </span>
            <h2 className="mt-2 font-serif text-3xl text-slate-900 sm:text-4xl">
              Mucho más que un catálogo.{" "}
              <em className="italic">Una presencia para tu negocio.</em>
            </h2>
          </div>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {features.map(({ icon: Icon, title, text }) => (
              <div
                key={title}
                className="rounded-2xl border border-slate-200 bg-white p-5 transition duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-sm"
              >
                <span className="grid size-10 place-items-center rounded-xl bg-slate-100 text-slate-700">
                  <Icon aria-hidden="true" className="size-5" />
                </span>
                <h3 className="mt-4 font-serif text-xl text-slate-900">
                  {title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {text}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
      {/* PRODUCTOS DESTACADOS — una sola sección, renderizada en el servidor */}
      {productsSlot}
      {/* ADMIN */}
      <section className="border-t border-slate-100 bg-slate-50 px-4 py-16">
        <div className="mx-auto grid max-w-6xl items-center gap-10 lg:grid-cols-[0.85fr_1.15fr]">
          <div>
            <span className="text-[10px] font-bold tracking-widest text-slate-500">
              ADMINISTRA DESDE UN SOLO LUGAR
            </span>
            <h2 className="mt-2 font-serif text-3xl text-slate-900 sm:text-4xl">
              Tu negocio <em className="italic">siempre bajo control.</em>
            </h2>
            <ul className="mt-6 space-y-3 text-sm text-slate-700">
              {[
                "Actualiza tu catálogo desde cualquier dispositivo",
                "Controla productos y disponibilidad sin complicaciones",
                "Consulta las visitas y el comportamiento de tu catálogo",
              ].map((t) => (
                <li key={t} className="flex items-start gap-2.5">
                  <Check
                    aria-hidden="true"
                    size={15}
                    className="mt-0.5 shrink-0 rounded-full bg-slate-200 p-0.5 text-slate-700"
                  />
                  {t}
                </li>
              ))}
            </ul>
            <p className="mt-6 inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-600">
              <span className="size-1.5 rounded-full bg-slate-400" />
              Vista de ejemplo del panel · datos de muestra
            </p>
          </div>
          <div aria-hidden="true">
            <AdminMock store={catalogs[0] ?? null} />
          </div>
        </div>
      </section>
      {/* EMPTY STATE - first run / sin catálogos */}
      {totalCatalogs === 0 && (
        <section className="px-4 py-12 text-center">
          <div className="max-w-xl mx-auto">
            <div className="w-20 h-20 rounded-2xl border border-slate-200 bg-slate-100 flex items-center justify-center mx-auto mb-4">
              <HomeIcon className="size-8 text-slate-400" />
            </div>
            <h2 className="font-serif text-2xl text-slate-900 mb-2">
              Todavía no tienes catálogos publicados
            </h2>
            <p className="text-slate-600 mb-6">
              Comparte tu negocio con un catálogo digital en pocos minutos.
            </p>
            <Button className="inline-flex items-center gap-2">
              <Link
                href="#planes"
                className="flex items-center justify-center gap-1 text-sm font-semibold"
              >
                Crear mi RouMenu <ArrowRight size={16} className="size-4" />
              </Link>
            </Button>
          </div>
        </section>
      )}
      {/* MAPA DE CUBA — datos reales via CubaMap */}
      <section
        id="cuba"
        className="scroll-mt-24 bg-slate-900 px-4 py-16 text-white"
      >
        <div className="mx-auto grid max-w-6xl items-center gap-10 lg:grid-cols-[0.8fr_1.2fr]">
          <div>
            <span className="text-[10px] font-bold tracking-widest text-slate-400">
              NEGOCIOS QUE YA ESTÁN EN ROUMENU
            </span>
            <h2 className="mt-2 font-serif text-3xl sm:text-4xl">
              Cada vez más negocios{" "}
              <em className="italic text-slate-300">
                están pasando a lo digital.
              </em>
            </h2>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-slate-300">
              Explora por provincia y descubre qué negocios y catálogos están
              disponibles cerca de ti.
            </p>
            <Link
              href="/lugares"
              className="mt-6 inline-flex min-h-11 items-center gap-1.5 rounded-full bg-white px-5 text-sm font-semibold text-slate-900 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900"
            >
              Ver todos los lugares
              <ArrowUpRight aria-hidden="true" className="size-4" />
            </Link>
          </div>
          <div className="rounded-2xl bg-slate-50 p-3">
            <CubaMap points={mapPoints} />
          </div>
        </div>
      </section>
      {/* CATÁLOGOS REALES */}
      {catalogs.length > 0 && (
        <section id="catalogos" className="scroll-mt-24 bg-slate-50 px-4 py-16">
          <div className="mx-auto max-w-6xl">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <span className="text-[10px] font-bold tracking-widest text-slate-600">
                  NEGOCIOS QUE YA ESTÁN AQUÍ
                </span>
                <h2 className="mt-2 font-serif text-3xl tracking-tight text-slate-900 sm:text-4xl">
                  Conoce algunos negocios{" "}
                  <em className="italic">en RouMenu.</em>
                </h2>
              </div>
              <Link
                href="/lugares"
                className="inline-flex min-h-11 shrink-0 items-center gap-1.5 text-sm font-semibold text-slate-700 underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-500"
              >
                Ver todos los negocios
                <ArrowUpRight aria-hidden="true" className="size-4" />
              </Link>
            </div>
            <ul
              role="list"
              className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
            >
              {catalogs.map((c, i) => (
                <li
                  key={c.UUID}
                  className="motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2 motion-reduce:animate-none"
                  style={{
                    animationDelay: `${Math.min(i, 6) * 60}ms`,
                    animationFillMode: "both",
                  }}
                >
                  <Link
                    href={c.sitioweb ? `/t/${c.sitioweb}` : "/lugares"}
                    title={c.name ?? "Negocio"}
                    className="group block overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                  >
                    <div className="relative aspect-4/3 overflow-hidden bg-slate-200">
                      <AppImage
                        src={c.banner || c.urlPoster || BannerApp}
                        alt={c.name ?? "Negocio"}
                        width={320}
                        height={240}
                        className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03] motion-reduce:transition-none"
                      />
                    </div>
                    <div className="p-4">
                      <div className="flex min-w-0 items-center gap-1.5">
                        <h3
                          className="truncate text-sm font-bold text-slate-900"
                          title={c.name ?? "Negocio"}
                        >
                          {c.name ?? "Negocio"}
                        </h3>
                        {c.verified && (
                          <RiVerifiedBadgeFill
                            aria-label="Negocio verificado"
                            className="shrink-0 text-blue-500"
                          />
                        )}
                      </div>
                      <p className="mt-1 flex min-w-0 items-center gap-1 text-[11px] text-slate-500">
                        <MapPin size={11} className="shrink-0" />{" "}
                        <span className="truncate">
                          {c.municipio ?? "Cuba"}
                        </span>
                      </p>
                      {c.tipo && (
                        <span className="mt-2 inline-block rounded bg-slate-100 px-2 py-0.5 text-[10px] text-slate-600">
                          {c.tipo}
                        </span>
                      )}
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
      {/* COMPARTIR */}
      <section className="bg-slate-900 px-4 py-16 text-white">
        <div className="mx-auto grid max-w-6xl items-center gap-10 lg:grid-cols-[1fr_0.9fr]">
          <div className="text-center lg:text-left">
            <span className="text-[10px] font-bold tracking-widest text-slate-400">
              HAZLO FÁCIL DE ENCONTRAR
            </span>
            <h2 className="mt-2 font-serif text-3xl sm:text-4xl">
              Un catálogo.{" "}
              <em className="italic text-slate-300">
                Muchas formas de compartirlo.
              </em>
            </h2>

            <p className="mx-auto mt-4 max-w-sm text-sm leading-relaxed text-slate-300 lg:mx-0">
              Pon tu RouMenu en WhatsApp, Instagram, Facebook, Google, tarjetas,
              mostradores o dondequiera que tus clientes puedan encontrarte.
            </p>
          </div>

          <div
            aria-hidden="true"
            className="relative mx-auto flex h-85 w-full max-w-xs items-center justify-center"
          >
            {/* Teléfono con la pantalla de "compartir" */}
            <div className="absolute  top-0 w-60 -rotate-3 overflow-hidden rounded-[1.75rem] border-4 border-slate-700 bg-slate-50 shadow-2xl aspect-9/16">
              <div className="bg-slate-200 p-1 text-[10px] font-bold text-slate-800">
                Casa Alba
                <small className="mt-0.5 block text-[10px] font-normal text-slate-600">
                  {url}
                </small>
              </div>
              <div className="p-4 text-slate-900">
                <span className="text-[10px] text-slate-500">
                  Comparte tu catálogo
                </span>
                <p className="mt-2 font-serif text-base leading-tight">
                  Un enlace.
                  <br />
                  Tu negocio
                  <br />
                  <em className="italic text-slate-500">siempre disponible.</em>
                </p>
                <div className="mt-6 flex gap-1.5">
                  {[
                    { Icon: FaWhatsapp, label: "WhatsApp" },
                    { Icon: FaFacebookF, label: "Facebook" },
                    { Icon: FaInstagram, label: "Instagram" },
                    { Icon: ArrowUpRight, label: "Enlace" },
                  ].map(({ Icon, label }) => (
                    <span
                      key={label}
                      className="grid size-6 place-items-center rounded-full bg-slate-200 text-slate-700"
                    >
                      <Icon aria-hidden="true" className="size-3" />
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Tarjeta QR */}
            <div className="absolute  bottom-4 z-10 grid -rotate-6 place-items-center rounded-xl bg-white p-5 text-slate-900 shadow-2xl">
              <QrCode size={90} />
            </div>
          </div>
        </div>
      </section>
      {/* CÓMO FUNCIONA */}
      <section id="como-funciona" className="scroll-mt-24 px-4 py-16">
        <div className="mx-auto max-w-6xl text-center">
          <span className="text-[10px] font-bold tracking-widest text-slate-500">
            DE LA IDEA A TU NEGOCIO ONLINE
          </span>

          <h2 className="mt-2 font-serif text-3xl text-slate-900 sm:text-4xl">
            Empieza en minutos. <em className="italic">Crece a tu ritmo.</em>
          </h2>
          <div className="mt-10 grid gap-4 text-left sm:grid-cols-2 lg:grid-cols-4">
            {steps.map(([num, title, text], i) => (
              <div
                key={num}
                className={`rounded-2xl border p-5 ${
                  i === 3
                    ? "border-slate-900 bg-slate-900 text-white"
                    : "border-slate-200 bg-white"
                }`}
              >
                <span
                  className={`text-[11px] font-semibold ${
                    i === 3 ? "text-slate-400" : "text-slate-600"
                  }`}
                >
                  {num}
                </span>
                <div
                  className={`my-3 grid size-10 place-items-center rounded-xl ${
                    i === 3
                      ? "bg-slate-700 text-white"
                      : "bg-slate-100 text-slate-700"
                  }`}
                >
                  {i === 0 ? (
                    <Users aria-hidden="true" size={18} />
                  ) : i === 1 ? (
                    <Package aria-hidden="true" size={18} />
                  ) : i === 2 ? (
                    <Palette aria-hidden="true" size={18} />
                  ) : (
                    <QrCode aria-hidden="true" size={18} />
                  )}
                </div>
                <h3 className="font-serif text-xl">{title}</h3>
                <p
                  className={`mt-1.5 text-sm leading-relaxed ${
                    i === 3 ? "text-slate-300" : "text-slate-600"
                  }`}
                >
                  {text}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
      {/* TIPOS DE NEGOCIO */}
      <section id="categorias" className="scroll-mt-24 bg-slate-50 px-4 py-16">
        <div className="mx-auto max-w-6xl">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl">
              <span className="text-[10px] font-bold tracking-widest text-slate-500">
                HECHO PARA DISTINTOS NEGOCIOS
              </span>
              <h2 className="mt-2 font-serif text-3xl text-slate-900 sm:text-4xl">
                Una plataforma que se adapta{" "}
                <em className="italic">a lo que haces.</em>
              </h2>
            </div>
            <Link
              href="/lugares"
              className="inline-flex min-h-11 shrink-0 items-center gap-1.5 text-sm font-semibold text-slate-700 underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-500"
            >
              Explorar por categoría
              <ArrowUpRight aria-hidden="true" className="size-4" />
            </Link>
          </div>
          <div className="mt-10 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {totalTypes.map((tipo: string) => (
              <Link
                key={tipo}
                href={`/lugares?tipo=${encodeURIComponent(tipo)}`}
                className="group flex min-h-28 flex-col items-start justify-between rounded-2xl border border-slate-200 bg-white p-5 transition duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-500"
              >
                <span className="grid size-11 place-items-center rounded-xl bg-slate-100 text-slate-700 transition-colors group-hover:bg-slate-900 group-hover:text-white">
                  <BusinessTypesIcon tipos={tipo} className="size-6" />
                </span>
                <span className="mt-4 flex w-full items-center justify-between gap-2">
                  <strong className="font-serif text-lg font-normal text-slate-900">
                    {tipo}
                  </strong>
                  <ArrowUpRight
                    aria-hidden="true"
                    className="size-4 text-slate-400 transition group-hover:text-slate-900"
                  />
                </span>
              </Link>
            ))}
            {totalTypes.length === 0 && (
              <p className="col-span-full text-sm text-slate-600">
                Aún no hay categorías publicadas.
              </p>
            )}
          </div>
        </div>
      </section>
      {/* PRECIOS — catálogo comercial normalizado */}
      <section id="planes" className="scroll-mt-24 px-4 py-16">
        <div className="mx-auto max-w-6xl">
          <div className="mx-auto max-w-2xl text-center">
            <span className="text-[10px] font-bold tracking-widest text-slate-500">
              PLANES PARA CADA ETAPA
            </span>

            <h2 className="mt-2 font-serif text-3xl text-slate-900 sm:text-4xl">
              Empieza donde estás.{" "}
              <em className="italic text-slate-500">
                Crece cuando lo necesites.
              </em>
            </h2>

            <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-slate-600">
              Comienza con las herramientas esenciales y desbloquea más
              posibilidades a medida que tu negocio crece.
            </p>
          </div>

          <div className="mt-10 grid items-stretch gap-5 md:grid-cols-2 lg:grid-cols-3">
            {displayPlans.map((plan) => {
              const isPro = plan.id === "pro";

              return (
                <div
                  key={plan.id}
                  className={[
                    "relative flex h-full flex-col rounded-2xl border p-5 sm:p-6",
                    isPro
                      ? "border-2 border-slate-900 bg-slate-900 text-white shadow-xl ring-2 ring-slate-900/10 ring-offset-4 md:-translate-y-1"
                      : "border-slate-200 bg-white",
                  ].join(" ")}
                >
                  {/* NOMBRE */}
                  <div className="flex items-center justify-between">
                    <span
                      className={[
                        "text-[10px] font-bold tracking-widest",
                        isPro ? "text-slate-400" : "text-slate-500",
                      ].join(" ")}
                    >
                      {plan.nombre.toUpperCase()}
                    </span>

                    {isPro && (
                      <span className="rounded-full bg-white/10 px-2 py-1 text-xs font-semibold">
                        RECOMENDADO
                      </span>
                    )}
                  </div>

                  {/* PRECIO */}
                  <div
                    className={[
                      "my-4 border-y py-4",
                      isPro ? "border-slate-700" : "border-slate-200",
                    ].join(" ")}
                  >
                    {plan.id === "trial" ? (
                      <>
                        <span className="font-serif text-3xl">Gratis</span>
                        <p className="mt-1 text-xs text-slate-600">
                          Prueba durante 7 días
                        </p>
                      </>
                    ) : (
                      <>
                        <div>
                          <p
                            className={[
                              "text-xs font-semibold",
                              isPro ? "text-slate-300" : "text-slate-500",
                            ].join(" ")}
                          >
                            Mensual
                          </p>
                          <p className="mt-1 flex items-baseline gap-1.5">
                            <span className="font-serif text-3xl font-semibold tracking-tight">
                              {formatUsdAmount(plan.precio_mensual)}
                            </span>
                            <span className="text-xs opacity-70">
                              USD / mes
                            </span>
                          </p>
                          {usdToCupRate && (
                            <p className="mt-1 text-xs opacity-70">
                              ≈{" "}
                              {formatCupAmount(
                                plan.precio_mensual * usdToCupRate,
                              )}
                            </p>
                          )}
                        </div>
                        <Link
                          href={`${process.env.NEXT_PUBLIC_ADMIN_DEPLOYMENT}/createAccount?plan=${encodeURIComponent(plan.id)}&billing_period=yearly`}
                          aria-label={`Elegir ${plan.nombre} anual por ${formatUsdAmount(plan.precio_anual)} USD, pago único`}
                          className={[
                            "mt-4 block rounded-lg px-2 py-2 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2",
                            isPro
                              ? "hover:bg-white/5 focus-visible:outline-white"
                              : "hover:bg-slate-50 focus-visible:outline-slate-900",
                          ].join(" ")}
                        >
                          <p className="text-sm font-semibold">
                            Anual: {formatUsdAmount(plan.precio_anual)}
                            <span className="ml-1 text-xs font-normal opacity-70">
                              USD / año · pago único
                            </span>
                          </p>
                          {plan.descuento_anual > 0 && (
                            <p
                              className={[
                                "mt-1 flex items-center gap-1 text-xs font-medium",
                                isPro ? "text-emerald-300" : "text-emerald-700",
                              ].join(" ")}
                            >
                              Ahorra {Math.round(plan.descuento_anual)} % frente
                              al pago mensual
                              <ArrowUpRight size={13} aria-hidden="true" />
                            </p>
                          )}
                          {usdToCupRate && (
                            <p className="mt-1 text-xs opacity-70">
                              ≈{" "}
                              {formatCupAmount(
                                plan.precio_anual * usdToCupRate,
                              )}
                            </p>
                          )}
                        </Link>
                      </>
                    )}
                  </div>

                  {/* DESCRIPCIÓN */}
                  <p
                    className={[
                      "min-h-12 text-sm leading-relaxed",
                      isPro ? "text-slate-300" : "text-slate-500",
                    ].join(" ")}
                  >
                    {plan.descripcion}
                  </p>

                  {/* CARACTERÍSTICAS */}
                  <div className="mt-5 flex-1 space-y-3">
                    {planFeatures.map((feature) => {
                      const enabled = isPlanFeatureEnabled(plan, feature.key);
                      const Icon = feature.icon;

                      return (
                        <div
                          key={feature.key}
                          className="flex items-start gap-2.5"
                        >
                          <div
                            className={[
                              "mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full",
                              enabled
                                ? isPro
                                  ? "bg-white/10 text-white"
                                  : "bg-slate-100 text-slate-700"
                                : isPro
                                  ? "bg-white/10 text-slate-300"
                                  : "bg-slate-100 text-slate-600",
                            ].join(" ")}
                          >
                            {enabled ? <Check size={11} /> : <Icon size={10} />}
                          </div>

                          <div>
                            <p
                              className={[
                                "text-sm font-semibold",
                                enabled
                                  ? isPro
                                    ? "text-white"
                                    : "text-slate-800"
                                  : isPro
                                    ? "text-slate-300"
                                    : "text-slate-600",
                              ].join(" ")}
                            >
                              {feature.type === "limit"
                                ? feature.getDescription?.(plan)
                                : feature.label}
                            </p>

                            {feature.type !== "limit" &&
                              (enabled ||
                                feature.key === "rouai_sales" ||
                                feature.key === "rouai_guide") && (
                                <p
                                  className={[
                                    "mt-0.5 text-xs leading-relaxed",
                                    isPro ? "text-slate-300" : "text-slate-600",
                                  ].join(" ")}
                                >
                                  {getPlanFeatureDescription(
                                    plan,
                                    feature.key,
                                  ) ?? feature.description}
                                </p>
                              )}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* CTA */}
                  <Link
                    href={`${process.env.NEXT_PUBLIC_ADMIN_DEPLOYMENT}/createAccount?plan=${encodeURIComponent(plan.id)}&billing_period=monthly`}
                    className={cn(
                      buttonVariants({ variant: isPro ? "secondary" : "outline" }),
                      "mt-8 min-h-11 w-full rounded-full px-3",
                    )}
                  >
                    Crear mi RouMenu
                    <ArrowRight size={14} />
                  </Link>
                </div>
              );
            })}
          </div>
          {freePlan && (
            <div className="mt-4 flex justify-end">
              <Link
                href={`${process.env.NEXT_PUBLIC_ADMIN_DEPLOYMENT}/createAccount?plan=${encodeURIComponent(freePlan.id)}&billing_period=trial`}
                className={cn(
                  buttonVariants({ variant: "ghost" }),
                  "min-h-11 rounded-full px-4 text-slate-600 hover:bg-slate-100 hover:text-slate-900",
                )}
              >
                Probar gratis
                <ArrowRight size={14} className="ml-1" />
              </Link>
            </div>
          )}
        </div>
      </section>
      {/* FAQ */}
      <section id="faq" className="scroll-mt-24 bg-slate-50 px-4 py-16">
        <div className="mx-auto max-w-3xl">
          <span className="text-[10px] font-bold tracking-widest text-slate-500">
            PREGUNTAS FRECUENTES
          </span>
          <h2 className="mt-2 font-serif text-3xl text-slate-900 sm:text-4xl">
            Lo que necesitas <em className="italic">saber.</em>
          </h2>
          <div className="mt-6 border-t border-slate-200">
            {faqs.map(([q, a], i) => (
              <div key={q} className="border-b border-slate-200">
                <button
                  type="button"
                  id={`faq-trigger-${i}`}
                  aria-expanded={openFaq === i}
                  aria-controls={`faq-panel-${i}`}
                  onClick={() => setOpenFaq(openFaq === i ? null : i)}
                  className="flex min-h-12 w-full items-center justify-between gap-4 py-4 text-left text-sm font-semibold text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-500"
                >
                  {q}
                  <ChevronDown
                    aria-hidden="true"
                    size={16}
                    className={`shrink-0 text-slate-500 transition-transform ${
                      openFaq === i ? "rotate-180" : ""
                    }`}
                  />
                </button>
                {openFaq === i && (
                  <div
                    id={`faq-panel-${i}`}
                    role="region"
                    aria-labelledby={`faq-trigger-${i}`}
                  >
                    <p className="pb-4 text-sm leading-relaxed text-slate-600">
                      {a}
                    </p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>
      {/* CTA FINAL */}
      <section className="relative overflow-hidden bg-slate-800 px-4 py-20 text-center text-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-52 -top-32 h-125 w-125 rounded-full border border-white/20"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-52 -top-32 h-125 w-125 rounded-full border border-white/20"
        />
        <div className="relative mx-auto max-w-2xl">
          <Sparkles
            aria-hidden="true"
            className="mx-auto mb-6 size-7 text-slate-300"
          />
          <span className="text-[10px] font-bold tracking-widest text-slate-300">
            TU NEGOCIO TIENE MUCHO MÁS QUE MOSTRAR
          </span>

          <h2 className="mt-2 font-serif text-3xl leading-tight sm:text-4xl">
            Haz que sea fácil <em className="italic">encontrarte.</em>
          </h2>

          <p className="mx-auto mt-4 max-w-md text-sm text-slate-300">
            Crea tu RouMenu, organiza tu catálogo y empieza a construir tu
            presencia digital.
          </p>
          <div className="mt-7 flex flex-col items-center justify-center gap-4 sm:flex-row">
            <Button className="min-h-11 rounded-full bg-white px-6 text-slate-900 hover:bg-slate-100">
              <Link
                href="#planes"
                className="flex items-center justify-center gap-1 text-sm font-semibold"
              >
                Crear mi RouMenu <ArrowRight size={16} className="ml-1" />
              </Link>
            </Button>
            <Link
              href="#como-funciona"
              className="inline-flex min-h-11 items-center gap-1 rounded-full px-2 text-sm font-semibold text-white underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              Ver cómo funciona
              <ArrowUpRight aria-hidden="true" className="size-4" />
            </Link>
          </div>
        </div>
      </section>
      {/* FOOTER */}
      <footer className="bg-slate-950 px-4 py-14 text-white">
        <div className="mx-auto grid max-w-6xl gap-10 sm:grid-cols-[2fr_1fr_1fr_1fr]">
          <div>
            <div className="flex items-center gap-2 text-lg font-extrabold tracking-tight">
              <span className="grid h-7 w-7 place-items-center rounded-lg bg-slate-700 font-serif text-base font-normal">
                R
              </span>
              RouMenu
            </div>
            <p className="mt-4 text-xs text-slate-400">
              La presencia digital de tu negocio.
            </p>
            <p className="mt-10 text-[10px] text-slate-400">
              © {new Date().getFullYear()} RouMenu. Hecho para crecer.
            </p>
          </div>
          <div className="flex flex-col gap-3 text-xs text-slate-400 [&_a]:py-1">
            <b className="text-[11px] text-white">Producto</b>
            <Link href="#funciones" className="hover:text-white">
              Funciones
            </Link>
            <Link href="#planes" className="hover:text-white">
              Planes
            </Link>
            <Link href="#como-funciona" className="hover:text-white">
              Cómo funciona
            </Link>
          </div>
          <div className="flex flex-col gap-3 text-xs text-slate-400 [&_a]:py-1">
            <b className="text-[11px] text-white">Ayuda</b>
            <Link href="#faq" className="hover:text-white">
              Preguntas frecuentes
            </Link>
            <Link href="mailto:hola@roumenu.com" className="hover:text-white">
              Contacto
            </Link>
          </div>
          <div className="flex flex-col gap-3 text-xs text-slate-400 [&_a]:py-1">
            <b className="text-[11px] text-white">Legal</b>
            <Link href="/privacidad" className="hover:text-white">
              Privacidad
            </Link>
            <Link href="/terminos" className="hover:text-white">
              Términos y condiciones
            </Link>
            <div className="mt-1 flex gap-2">
              <a
                href="/contacto"
                className="rounded-full border border-slate-700 px-3 py-1 text-xs transition-colors hover:border-slate-500 hover:text-white"
              >
                Contacto
              </a>
              <a
                href="/ayuda"
                className="rounded-full border border-slate-700 px-3 py-1 text-xs transition-colors hover:border-slate-500 hover:text-white"
              >
                Ayuda
              </a>
            </div>
          </div>
        </div>
      </footer>
    </main>
  );
}
