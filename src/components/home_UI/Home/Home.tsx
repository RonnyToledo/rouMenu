"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  BarChart3,
  Check,
  ChevronDown,
  CircleCheck,
  MapPin,
  Package,
  Palette,
  QrCode,
  ShoppingBag,
  Sparkles,
  Store,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { CubaMap } from "@/components/home_UI/Home/CubaMap";
import type { MapPoint } from "@/types/HomeContentInterface";
import { logoApp } from "@/lib/core/image";
import AppImage from "@/components/ui/AppImage";
import { GiCoffeeCup, GiLipstick } from "react-icons/gi";
import { FaMoneyBillTransfer } from "react-icons/fa6";
import { IoHomeSharp } from "react-icons/io5";
import { RiVerifiedBadgeFill } from "react-icons/ri";
import { getPlanPriceLabel, isPlanFeatureEnabled } from "./helpers-functions";
import { planFeatures } from "./plan-features";
export { planFeatures } from "./plan-features";

const subscribeToLocation = () => () => {};
const getLocationOrigin = () => window.location.origin;
const getServerLocationOrigin = () => "";

// ─────────────────────────────────────────────────────────────
// Tipos de las props que llegan desde page.tsx (ya resueltas
// con datos reales de Supabase — nada fijo/hardcodeado aquí).
// ─────────────────────────────────────────────────────────────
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
  max_productos: number;
  duracion_dias: number;
  descripcion: string | null;

  marketing?: boolean;
  stocks?: boolean;
  domicilio?: boolean;
  carrito?: boolean;
  soporte_prioritario?: boolean;

  analitycs?: boolean;
  theme?: boolean;
};

interface HomeProps {
  catalogs: HomeCatalogPreview[];
  plans: HomePlan[];
  totalCatalogs: number;
  mapPoints: MapPoint[];
  totalTypes: string[];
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
function CatalogPhoneMock() {
  return (
    <div className="relative">
      <div className="w-64 rounded-[2.5rem] border-8 border-slate-900 bg-slate-900 p-1.5 shadow-2xl shadow-slate-400/40 rotate-3 aspect-9/16">
        <div className="overflow-hidden rounded-[2rem] bg-slate-50 w-full h-full">
          <div className="flex h-10 items-center justify-between bg-slate-800 p-1 px-3">
            <Image
              src={logoApp}
              alt="Producto"
              width={100}
              height={100}
              className="rounded-md h-8 w-8 aspect-square object-cover "
            />
            <div>
              <p className="text-[10px] font-semibold text-slate-200">
                Casa Alba
              </p>
              <p className="text-[8px] text-slate-400">Panadería &amp; café</p>
            </div>
            <div></div>
          </div>
          <div className="flex items-center gap-2 px-3 py-3">
            <span className="grid w-full aspect-square place-items-center rounded-lg bg-slate-200 text-[9px] font-bold text-slate-600"></span>
          </div>
          <div className="space-y-2 px-3 pb-4">
            <div className="flex gap-2 rounded-xl border border-slate-200 bg-white p-2">
              <div className="h-14 w-14 shrink-0 rounded-lg bg-slate-200" />
              <div className="min-w-0">
                <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[7px] font-bold text-slate-500">
                  NUEVO
                </span>
                <p className="mt-1 truncate text-[10px] font-semibold text-slate-800">
                  Latte de casa
                </p>
                <p className="text-[10px] font-bold text-slate-600">$ 65.00</p>
              </div>
            </div>
            <div className="flex gap-2 rounded-xl border border-slate-200 bg-white p-2">
              <div className="h-14 w-14 shrink-0 rounded-lg bg-slate-100" />
              <div className="min-w-0">
                <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[7px] font-bold text-slate-500">
                  POPULAR
                </span>
                <p className="mt-1 truncate text-[10px] font-semibold text-slate-800">
                  Toast de temporada
                </p>
                <p className="text-[10px] font-bold text-slate-600">$ 110.00</p>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="absolute -right-2 top-16 flex items-center gap-2 rounded-xl bg-white px-3 py-2 text-[10px] font-medium text-slate-600 shadow-lg shadow-slate-300/50 sm:-right-8">
        <BarChart3 size={13} className="text-slate-500" />
        <span>
          <b className="text-slate-900">24</b> visitas hoy
        </span>
      </div>
      <div className="absolute -left-2 top-60 flex items-center gap-2 rounded-xl bg-white px-3 py-2 text-[10px] font-medium text-slate-600 shadow-lg shadow-slate-300/50 sm:-left-10">
        <span className="text-[13px] text-emerald-600">◔</span> WhatsApp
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

function AdminMock() {
  const sidebarLinks = [
    { icon: BarChart3, label: "Resumen" },
    { icon: Package, label: "Productos" },
    { icon: ShoppingBag, label: "Pedidos" },
    { icon: Store, label: "Mi negocio" },
    { icon: Palette, label: "Apariencia" },
  ];
  const stats: [string, string, string][] = [
    ["VISITAS ESTE MES", "2,846", "+18%"],
    ["PRODUCTOS VISTOS", "1,204", "+8%"],
    ["PEDIDOS", "186", "+12%"],
  ];
  const chartLabels = ["01 Jun", "08 Jun", "15 Jun", "22 Jun", "30 Jun"];

  return (
    <div className="grid grid-cols-4  overflow-hidden rounded-lg border border-slate-200 bg-white shadow-xl shadow-slate-300/40">
      <div className=" flex-col gap-0 bg-slate-900 p-2 text-[10px] text-slate-300 flex">
        <div className="mb-6 flex items-center gap-1.5 text-xs font-bold text-white text-[7px]">
          <span className="grid h-5 w-5 place-items-center rounded-md bg-slate-700">
            R
          </span>{" "}
          RouMenu
        </div>
        {sidebarLinks.map(({ icon: Icon, label }, i) => (
          <div
            key={label}
            className={`text-[6px] flex items-center gap-2 rounded-md p-1 ${i === 0 ? "bg-slate-700 text-white" : ""}`}
          >
            <Icon size={13} /> {label}
          </div>
        ))}
        <div className="flex-1" />
        <div className="text-[6px] rounded-md p-1">⚙ Configuración</div>
      </div>
      <div className="col-span-3 flex-1 p-3">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[6px] uppercase tracking-wide text-slate-400">
              Mi negocio / Resumen
            </p>
            <h3 className="mt-1 font-serif text-xs text-slate-800">
              Buenos días, Casa Alba <span className="text-slate-400">✦</span>
            </h3>
          </div>
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-slate-200 text-[9px] font-bold text-slate-600">
            CA
          </span>
        </div>
        <div className="mt-5 grid grid-cols-3 gap-1">
          {stats.map(([l, v, growth]) => (
            <div
              key={l}
              className="rounded-lg border border-slate-100 bg-slate-50 p-2.5"
            >
              <p className="text-[6px] uppercase tracking-wide text-slate-400">
                {l}
              </p>
              <p className="mt-1.5 text-xs font-bold text-slate-800">
                {v}{" "}
                <em className="ml-0.5 text-[7px] not-italic font-semibold text-emerald-600">
                  {growth}
                </em>
              </p>
            </div>
          ))}
        </div>
        <div className="mt-2 rounded-lg border border-slate-100 p-2">
          <div className="flex items-center justify-between text-[10px]">
            <b className="text-slate-700">Visitas al catálogo</b>
            <span className="text-slate-400">Últimos 30 días ⌄</span>
          </div>
          <div className="mt-2 flex h-24 items-end gap-1.5">
            {[30, 55, 40, 70, 50, 85, 60, 95, 78].map((h, i) => (
              <div
                key={i}
                className="flex-1 rounded-t bg-slate-300"
                style={{ height: `${h}%` }}
              />
            ))}
          </div>
          <div className="mt-1 flex justify-between text-[8px] text-slate-400">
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
  productsSlot,
}: HomeProps) {
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const url = useSyncExternalStore(
    subscribeToLocation,
    getLocationOrigin,
    getServerLocationOrigin,
  );

  return (
    <main className="bg-white text-slate-900">
      {/* HERO */}
      <section className="relative overflow-hidden px-4 pb-10 pt-10">
        <div className="pointer-events-none absolute -right-32 -top-32 h-80 w-80 rounded-full bg-slate-100 blur-3xl" />
        <div className="relative mx-auto max-w-2xl text-center">
          <span className="text-[10px] font-bold tracking-widest text-slate-600">
            {totalCatalogs > 0
              ? `${totalCatalogs}+ NEGOCIOS EN ROUMENU`
              : "TU NEGOCIO, TAMBIÉN ONLINE"}
          </span>

          <h1 className="font-serif text-4xl leading-[0.95] tracking-tight text-slate-900 sm:text-6xl">
            Lleva tu negocio
            <br />
            <span className="italic text-slate-500">
              a donde están tus clientes.
            </span>
          </h1>

          <p className="mx-auto mt-5 max-w-sm text-sm leading-relaxed text-slate-500">
            Crea un catálogo profesional, muestra tus productos, recibe pedidos
            y comparte tu negocio desde un solo lugar.
          </p>
          <div className="mt-7 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
            <Button
              asChild
              className="rounded-full bg-slate-900 px-6 hover:bg-slate-800"
            >
              <Link href="#planes">
                Crear mi RouMenu <ArrowRight size={16} className="ml-1" />
              </Link>
            </Button>
            <Link href="#catalogos">Explorar RouMenu ↗</Link>
          </div>
          <div className="mt-10 flex justify-center">
            <CatalogPhoneMock />
          </div>
        </div>
      </section>

      {/* PROBLEMA */}
      <section className="border-t border-slate-100 bg-slate-50 px-4 py-14">
        <div className="mx-auto max-w-2xl">
          <span className="text-[10px] font-bold tracking-widest text-slate-500">
            TU NEGOCIO ESTÁ EN MOVIMIENTO
          </span>
          <h2 className="mt-2 font-serif text-3xl leading-tight text-slate-900">
            Tu negocio cambia.
            <br />
            <em className="text-slate-500  font-normal italic">
              Tu catálogo también debería hacerlo.
            </em>
          </h2>
          <div className="mt-8 space-y-4 border-t border-slate-200 pt-4">
            {[
              [
                "Precios que cambian",
                "Actualiza precios, productos y disponibilidad sin tener que rehacer todo tu catálogo.",
              ],
              [
                "Clientes que necesitan información",
                "Deja horarios, productos, ubicación y formas de contacto disponibles cuando los necesiten.",
              ],
              [
                "Tu negocio en muchos lugares",
                "Usa un solo catálogo para compartirlo por WhatsApp, redes sociales, enlaces y códigos QR.",
              ],
            ].map(([t, d], i) => (
              <div key={t} className="border-b border-slate-200 pb-4">
                <span className="text-[11px] font-semibold text-slate-400">
                  0{i + 1}
                </span>
                <p className="text-sm font-bold text-slate-800">{t}</p>
                <p className="mt-1 text-xs text-slate-500">{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FUNCIONES */}
      <section id="funciones" className="px-4 py-14">
        <div className="mx-auto max-w-2xl">
          <span className="text-[10px] font-bold tracking-widest text-slate-500">
            TODO LO QUE NECESITAS PARA MOSTRAR TU NEGOCIO
          </span>
          <h2 className="mt-2 font-serif text-3xl text-slate-900">
            Mucho más que un catálogo.{" "}
            <em className="italic">Una presencia para tu negocio.</em>
          </h2>
          <div className="mt-8 grid grid-cols-2 gap-3">
            {features.map(({ icon: Icon, title, text }) => (
              <div
                key={title}
                className="rounded-xl border border-slate-200 bg-white p-4"
              >
                <Icon size={18} className="text-slate-500" />
                <h3 className="mt-3 font-serif text-lg text-slate-900">
                  {title}
                </h3>
                <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
                  {text}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* PRODUCTOS DESTACADOS — renderizado en el servidor (HomeProducts) */}
      {productsSlot}
      {/* ADMIN */}
      <section className="border-t border-slate-100 bg-slate-50 px-4 py-14">
        <div className="mx-auto max-w-2xl">
          <span className="text-[10px] font-bold tracking-widest text-slate-500">
            ADMINISTRA DESDE UN SOLO LUGAR
          </span>
          <h2 className="mt-2 font-serif text-3xl text-slate-900">
            Tu negocio <em className="italic">siempre bajo control.</em>
          </h2>
          <div className="mt-5 space-y-2.5 text-xs text-slate-600">
            {[
              "Actualiza tu catálogo desde cualquier dispositivo",
              "Controla productos y disponibilidad sin complicaciones",
              "Consulta las visitas y el comportamiento de tu catálogo",
            ].map((t) => (
              <div key={t} className="flex items-center gap-2">
                <Check
                  size={13}
                  className="rounded-full bg-slate-200 p-0.5 text-slate-700"
                />{" "}
                {t}
              </div>
            ))}
          </div>
          <div className="mt-6">
            <AdminMock />
          </div>
        </div>
      </section>

      {/* MAPA DE CUBA — datos reales via CubaMap */}
      <section id="cuba" className="bg-slate-900 px-4 py-14 text-white">
        <div className="mx-auto max-w-2xl">
          <span className="text-[10px] font-bold tracking-widest text-slate-400">
            NEGOCIOS QUE YA ESTÁN EN ROUMENU
          </span>
          <h2 className="mt-2 font-serif text-3xl">
            Cada vez más negocios
            <br />
            <em className="italic text-slate-300">
              están pasando a lo digital.
            </em>
          </h2>
          <div className="mt-8  rounded-2xl bg-slate-50 p-3">
            <CubaMap points={mapPoints} />
          </div>
        </div>
      </section>

      {/* CATÁLOGOS REALES */}
      {catalogs.length > 0 && (
        <section id="catalogos" className="bg-slate-50 px-4 py-14">
          <div className="mx-auto max-w-2xl">
            <span className="text-[10px] font-bold tracking-widest text-slate-500">
              NEGOCIOS QUE YA ESTÁN AQUÍ
            </span>
            <h2 className="mt-2 font-serif text-3xl text-slate-900">
              Conoce algunos negocios <em className="italic">en RouMenu.</em>
            </h2>
            <div className="mt-8 flex gap-4 overflow-x-auto pb-2 ">
              {catalogs.map((c) => (
                <Link
                  key={c.UUID}
                  href={`/t/${c.sitioweb}`}
                  className=" aspect-square shrink-0 snap-start overflow-hidden   bg-white transition-shadow hover:shadow-md"
                >
                  <div className="relative h-32 rounded-md w-full bg-slate-200">
                    {(c.banner || c.urlPoster) && (
                      <AppImage
                        src={c.banner || c.urlPoster || ""}
                        alt={c.name}
                        width={50}
                        height={50}
                        className="rounded-md object-cover aspect-video w-full h-full"
                      />
                    )}
                  </div>
                  <div className="p-4">
                    <div className="flex items-center gap-1.5">
                      <h3 className="truncate text-sm font-bold text-slate-900">
                        {c.name}
                      </h3>
                      {c.verified && (
                        <RiVerifiedBadgeFill
                          aria-label="Negocio verificado"
                          className="shrink-0 text-blue-500"
                        />
                      )}
                    </div>
                    <p className="mt-1 flex items-center gap-1 text-[11px] text-slate-500">
                      <MapPin size={11} /> {c.municipio ?? "Cuba"}
                    </p>
                    {c.tipo && (
                      <span className="mt-2 inline-block rounded bg-slate-100 px-2 py-0.5 text-[10px] text-slate-600">
                        {c.tipo}
                      </span>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* COMPARTIR */}
      <section className="bg-slate-900 px-4 py-14 text-white">
        <div className="mx-auto flex max-w-2xl flex-col items-center text-center">
          <span className="text-[10px] font-bold tracking-widest text-slate-400">
            HAZLO FÁCIL DE ENCONTRAR
          </span>
          <h2 className="mt-2 font-serif text-3xl">
            Un catálogo.
            <br />
            <em className="italic text-slate-300">
              Muchas formas de compartirlo.
            </em>
          </h2>

          <p className="mt-4 max-w-xs text-xs text-slate-400">
            Pon tu RouMenu en WhatsApp, Instagram, Facebook, Google, tarjetas,
            mostradores o dondequiera que tus clientes puedan encontrarte.
          </p>

          <div className="relative mt-10 flex h-85 w-full max-w-xs items-center justify-center">
            {/* Teléfono con la pantalla de "compartir" */}
            <div className="absolute  top-0 w-60 -rotate-3 overflow-hidden rounded-[1.75rem] border-4 border-slate-700 bg-slate-50 shadow-2xl aspect-9/16">
              <div className="bg-slate-200 p-1 text-[9px] font-bold text-slate-800">
                Casa Alba
                <small className="mt-0.5 block text-[7px] font-normal text-slate-500">
                  {url}
                </small>
              </div>
              <div className="p-4 text-slate-900">
                <span className="text-[7px] text-slate-500">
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
                  {["◔", "f", "◎", "↗"].map((s) => (
                    <span
                      key={s}
                      className="grid h-5 w-5 place-items-center rounded-full bg-slate-200 text-[9px] text-slate-600"
                    >
                      {s}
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
      <section id="como-funciona" className="px-4 py-14">
        <div className="mx-auto max-w-2xl text-center">
          <span className="text-[10px] font-bold tracking-widest text-slate-500">
            DE LA IDEA A TU NEGOCIO ONLINE
          </span>

          <h2 className="mt-2 font-serif text-3xl text-slate-900">
            Empieza en minutos.
            <br />
            <em className="italic">Crece a tu ritmo.</em>
          </h2>
          <div className="mt-8 grid gap-3 sm:grid-cols-2">
            {steps.map(([num, title, text], i) => (
              <div
                key={num}
                className={`rounded-xl border p-5 text-left ${i === 3 ? "border-slate-900 bg-slate-900 text-white" : "border-slate-200 bg-white"}`}
              >
                <span
                  className={`text-[11px] font-semibold ${i === 3 ? "text-slate-400" : "text-slate-400"}`}
                >
                  {num}
                </span>
                <div
                  className={`my-3 grid h-9 w-9 place-items-center rounded-lg ${i === 3 ? "bg-slate-700" : "bg-slate-100 text-slate-600"}`}
                >
                  {i === 0 ? (
                    <Users size={16} />
                  ) : i === 1 ? (
                    <Package size={16} />
                  ) : i === 2 ? (
                    <Palette size={16} />
                  ) : (
                    <QrCode size={16} />
                  )}
                </div>
                <h3 className="font-serif text-lg">{title}</h3>
                <p
                  className={`mt-1 text-[11px] ${i === 3 ? "text-slate-300" : "text-slate-500"}`}
                >
                  {text}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* TIPOS DE NEGOCIO */}
      <section className="bg-slate-50 px-4 py-14">
        <div className="mx-auto max-w-2xl">
          <span className="text-[10px] font-bold tracking-widest text-slate-500">
            HECHO PARA DISTINTOS NEGOCIOS
          </span>

          <h2 className="mt-2 font-serif text-3xl text-slate-900">
            Una plataforma que se adapta
            <br />
            <em className="italic">a lo que haces.</em>
          </h2>
          <div className="mt-8 flex  overflow-x-auto gap-3">
            {totalTypes.map((tipo: string) => (
              <div
                key={tipo}
                className="flex flex-col justify-between items-center rounded-xl border border-slate-200 bg-white p-4 space-y-2"
              >
                <BusinessTypesIcon tipos={tipo} />
                <strong className="font-serif text-sm font-normal text-slate-900">
                  {tipo}
                </strong>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* PRECIOS — reales desde plan_config */}
      <section id="planes" className="px-4 py-14">
        <div className="mx-auto max-w-5xl">
          <div className="mx-auto max-w-2xl text-center">
            <span className="text-[10px] font-bold tracking-widest text-slate-500">
              PLANES PARA CADA ETAPA
            </span>

            <h2 className="mt-2 font-serif text-3xl text-slate-900 sm:text-4xl">
              Empieza donde estás.
              <br />
              <em className="italic text-slate-500">
                Crece cuando lo necesites.
              </em>
            </h2>

            <p className="mx-auto mt-3 max-w-md text-xs leading-relaxed text-slate-500">
              Comienza con las herramientas esenciales y desbloquea más
              posibilidades a medida que tu negocio crece.
            </p>
          </div>

          <div className="mt-10 grid gap-4 ">
            {plans.map((plan) => {
              const isPro = plan.id === "pro";

              return (
                <div
                  key={plan.id}
                  className={[
                    "flex flex-col rounded-2xl border p-5",
                    isPro
                      ? "border-slate-900 bg-slate-900 text-white shadow-xl"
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
                      <span className="rounded-full bg-white/10 px-2 py-1 text-[9px] font-semibold">
                        MÁS COMPLETO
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
                    <span className="font-serif text-3xl">
                      {getPlanPriceLabel(plan)}
                    </span>

                    {plan.duracion_dias === 7 && (
                      <p className="mt-1 text-[9px] text-slate-400">
                        Prueba durante 7 días
                      </p>
                    )}
                  </div>

                  {/* DESCRIPCIÓN */}
                  <p
                    className={[
                      "min-h-12 text-[11px] leading-relaxed",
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
                                : "bg-slate-100 text-slate-300",
                            ].join(" ")}
                          >
                            {enabled ? <Check size={11} /> : <Icon size={10} />}
                          </div>

                          <div>
                            <p
                              className={[
                                "text-[11px] font-semibold",
                                enabled
                                  ? isPro
                                    ? "text-white"
                                    : "text-slate-800"
                                  : "text-slate-400",
                              ].join(" ")}
                            >
                              {feature.type === "limit"
                                ? feature.getDescription?.(plan)
                                : feature.label}
                            </p>

                            {feature.type !== "limit" && enabled && (
                              <p
                                className={[
                                  "mt-0.5 text-[9px] leading-relaxed",
                                  isPro ? "text-slate-400" : "text-slate-500",
                                ].join(" ")}
                              >
                                {feature.description}
                              </p>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* CTA */}
                  <Button
                    asChild
                    variant={isPro ? "secondary" : "outline"}
                    className="mt-6 w-full rounded-full"
                  >
                    <Link
                      href={`${process.env.NEXT_PUBLIC_ADMIN_DEPLOYMENT}/createAccount?plan=${encodeURIComponent(plan.id)}`}
                    >
                      {plan.id === "trial"
                        ? "Probar gratis"
                        : "Crear mi RouMenu"}
                      <ArrowRight size={14} className="ml-1" />
                    </Link>
                  </Button>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="bg-slate-50 px-4 py-14">
        <div className="mx-auto max-w-2xl">
          <span className="text-[10px] font-bold tracking-widest text-slate-500">
            PREGUNTAS FRECUENTES
          </span>
          <h2 className="mt-2 font-serif text-3xl text-slate-900">
            Lo que necesitas <em className="italic">saber.</em>
          </h2>
          <div className="mt-6 border-t border-slate-200">
            {faqs.map(([q, a], i) => (
              <div key={q} className="border-b border-slate-200">
                <button
                  onClick={() => setOpenFaq(openFaq === i ? null : i)}
                  className="flex w-full items-center justify-between py-4 text-left text-sm font-semibold text-slate-800"
                >
                  {q}
                  <ChevronDown
                    size={16}
                    className={`text-slate-400 transition-transform ${openFaq === i ? "rotate-180" : ""}`}
                  />
                </button>
                {openFaq === i && (
                  <p className="pb-4 text-xs leading-relaxed text-slate-500">
                    {a}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA FINAL */}
      <section className="relative overflow-hidden bg-slate-800 px-4 py-20 text-center text-white">
        <div className="pointer-events-none absolute -left-52 -top-32 h-125 w-125 rounded-full border border-white/20" />
        <div className="pointer-events-none absolute -right-52 -top-32 h-125 w-125 rounded-full border border-white/20" />
        <div className="relative mx-auto max-w-md">
          <div className="mb-6 text-2xl">✦</div>
          <span className="text-[10px] font-bold tracking-widest text-slate-300">
            TU NEGOCIO TIENE MUCHO MÁS QUE MOSTRAR
          </span>

          <h2 className="mt-2 font-serif text-3xl leading-tight sm:text-4xl">
            Haz que sea fácil
            <br />
            <em className="italic">encontrarte.</em>
          </h2>

          <p className="mt-4 text-sm text-slate-300">
            Crea tu RouMenu, organiza tu catálogo y empieza a construir tu
            presencia digital.
          </p>
          <div className="mt-7 flex flex-col items-center justify-center gap-4 sm:flex-row">
            <Button
              asChild
              className="rounded-full bg-white text-slate-900 hover:bg-slate-100"
            >
              <Link href="#planes">
                Crear mi RouMenu <ArrowRight size={16} className="ml-1" />
              </Link>
            </Button>
            <Link
              href="#como-funciona"
              className="text-xs font-semibold text-white"
            >
              Ver cómo funciona ↗
            </Link>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="bg-slate-950 px-4 py-14 text-white">
        <div className="mx-auto grid max-w-2xl gap-10 sm:grid-cols-[2fr_1fr_1fr_1fr]">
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
            <p className="mt-10 text-[10px] text-slate-600">
              © {new Date().getFullYear()} RouMenu. Hecho para crecer.
            </p>
          </div>
          <div className="flex flex-col gap-3 text-xs text-slate-400">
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
          <div className="flex flex-col gap-3 text-xs text-slate-400">
            <b className="text-[11px] text-white">Ayuda</b>
            <Link href="#faq" className="hover:text-white">
              Preguntas frecuentes
            </Link>
            <Link href="mailto:hola@roumenu.com" className="hover:text-white">
              Contacto
            </Link>
          </div>
          <div className="flex flex-col gap-3 text-xs text-slate-400">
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
                aria-label="Instagram"
                className="grid h-7 w-7 place-items-center rounded-full border border-slate-700"
              >
                ◎
              </a>
              <a
                href="/ayuda"
                aria-label="Facebook"
                className="grid h-7 w-7 place-items-center rounded-full border border-slate-700"
              >
                f
              </a>
            </div>
          </div>
        </div>
      </footer>
    </main>
  );
}
