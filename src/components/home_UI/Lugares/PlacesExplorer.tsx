"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRight,
  ChevronRight,
  MapPin,
  Package,
  Search,
  Store,
} from "lucide-react";
import { CubaMap } from "@/components/home_UI/Home/CubaMap";
import { logoApp } from "@/lib/core/image";
import type { MapPoint } from "@/types/HomeContentInterface";
import AppImage from "@/components/ui/AppImage";
import { RiVerifiedBadgeFill } from "react-icons/ri";

export type PlaceMunicipio = { name: string; count: number };

export type PlaceBusiness = {
  UUID: string;
  name: string;
  sitioweb: string;
  tipo: string | null;
  municipio: string | null;
  verified: boolean;
  image: string | null;
};

export type PlaceProduct = {
  productId: string;
  title: string;
  storeName: string;
  sitioweb: string;
  municipio: string | null;
  image: string | null;
  verified?: boolean;
  price: number | null;
  currency: string | null;
};

interface PlacesExplorerProps {
  municipios: PlaceMunicipio[];
  businesses: PlaceBusiness[];
  categories: string[];
  products: PlaceProduct[];
  mapPoints: MapPoint[];
  totalBusinesses: number;
  hasMore?: boolean;
}

function fmtPrice(n: number | null, currency: string | null) {
  return n && n > 0
    ? `$${n.toLocaleString()}${currency ? ` ${currency}` : ""}`
    : "Consultar precio";
}

function BusinessCard({ business }: { business: PlaceBusiness }) {
  const href = business.sitioweb ? `/t/${business.sitioweb}` : "/lugares";
  return (
    <Link
      href={href}
      className="group overflow-hidden rounded-2xl border border-slate-200 bg-white transition-shadow hover:shadow-md"
    >
      <div className="relative h-32 w-full bg-slate-100">
        {business.image && (
          <AppImage
            src={business.image}
            alt={business.name}
            width={100}
            height={100}
            className="object-cover w-full h-full transition-transform duration-500 group-hover:scale-105"
          />
        )}
      </div>
      <div className="p-4">
        <div className="flex items-center gap-1.5">
          <p className="truncate text-sm font-bold text-slate-900">
            {business.name}
          </p>
          {business.verified && (
            <RiVerifiedBadgeFill
              aria-label="Negocio verificado"
              className="shrink-0 text-blue-500"
            />
          )}
        </div>
        <p className="mt-1 flex items-center gap-1 text-[11px] text-slate-500">
          <MapPin size={11} /> {business.municipio ?? "Cuba"}
        </p>
        {business.tipo && (
          <span className="mt-2 inline-block rounded bg-slate-100 px-2 py-0.5 text-[10px] text-slate-600">
            {business.tipo}
          </span>
        )}
      </div>
    </Link>
  );
}

function ProductCard({ product }: { product: PlaceProduct }) {
  const href = product.sitioweb ? `/t/${product.sitioweb}` : "/productos";
  return (
    <Link
      href={href}
      className="group overflow-hidden rounded-2xl border border-slate-200 bg-white transition-shadow hover:shadow-md"
    >
      <div className="relative aspect-square w-full bg-slate-100">
        {product.image ? (
          <Image
            src={product.image}
            alt={product.title}
            fill
            className="object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="grid h-full place-items-center text-slate-300">
            <Package size={28} />
          </div>
        )}
      </div>
      <div className="p-3">
        <p className="flex items-center gap-1 truncate text-[10px] uppercase tracking-wide text-slate-400">
          <span className="truncate">{product.storeName}</span>
          {product.verified && (
            <RiVerifiedBadgeFill
              aria-label="Negocio verificado"
              className="shrink-0 text-blue-500"
            />
          )}
        </p>
        <p className="mt-0.5 truncate text-xs font-bold text-slate-900">
          {product.title}
        </p>
        <p className="mt-1 text-sm font-extrabold text-slate-700">
          {fmtPrice(product.price, product.currency)}
        </p>
      </div>
    </Link>
  );
}

export default function PlacesExplorer({
  municipios,
  businesses,
  categories,
  products,
  mapPoints,
  totalBusinesses,
  hasMore = false,
}: PlacesExplorerProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const tipoParam = searchParams.get("tipo");

  // El tipo activo vive en la URL (?tipo=) para compartir/recargar.
  // El filtrado se hace en servidor para escalar con más negocios.
  const urlCategory =
    tipoParam && categories.includes(tipoParam) ? tipoParam : "Todos";
  const [activeCategory, setActiveCategory] = useState(urlCategory);

  useEffect(() => {
    setActiveCategory(urlCategory);
  }, [urlCategory]);

  const selectCategory = (category: string) => {
    setActiveCategory(category);
    const params = new URLSearchParams();
    if (category !== "Todos") params.set("tipo", category);
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  const filteredBusinesses = useMemo(() => {
    if (activeCategory === "Todos") return businesses;
    return businesses.filter((b) => b.tipo === activeCategory);
  }, [businesses, activeCategory]);

  return (
    <main className="min-h-screen bg-white text-slate-900">
      {/* HERO */}
      <section className="relative overflow-hidden border-b border-slate-100 px-4 pb-12 pt-12">
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-slate-100 blur-3xl" />
        <div className="relative mx-auto max-w-5xl">
          <p className="mb-4 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500">
            <MapPin size={13} /> Explorador geográfico de RouMenu
          </p>
          <h1 className="font-serif text-4xl leading-[0.95] tracking-tight text-slate-900 sm:text-5xl">
            Descubre negocios{" "}
            <span className="text-slate-400">donde estés.</span>
          </h1>
          <p className="mt-5 max-w-md text-sm text-slate-500">
            Explora negocios, catálogos y productos disponibles en RouMenu por
            municipio.
          </p>

          <Link
            href="/buscar"
            className="mt-7 flex max-w-xl items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-2 text-sm text-slate-400 shadow-sm transition-colors hover:border-slate-300"
          >
            <Search className="ml-1 size-4 shrink-0 text-slate-400 text-xs" />
            <span className="flex-1">Buscar un municipio o negocio...</span>
          </Link>

          <div className="mt-6 flex flex-wrap items-center gap-4 text-xs text-slate-500">
            <span className="flex items-center gap-1.5 font-semibold text-slate-700">
              {totalBusinesses}+ negocios activos
            </span>
            <span className="h-1 w-1 rounded-full bg-slate-300" />
            <span>{municipios.length}+ municipios con presencia</span>
          </div>
        </div>
      </section>

      {/* MAPA + LISTA DE MUNICIPIOS */}
      <section className="border-b border-slate-100 bg-slate-50 px-4 py-14">
        <div className="mx-auto max-w-5xl">
          <h2 className="mt-2 font-serif text-3xl text-slate-900">
            Encuentra tu próximo descubrimiento.
          </h2>

          <div className="mt-8 overflow-hidden rounded-2xl bg-white p-3 shadow-sm">
            <CubaMap points={mapPoints} />
          </div>

          {municipios.length > 0 && (
            <div className="mt-6 flex flex-col gap-2">
              {municipios.map((m) => (
                <Link
                  key={m.name}
                  href={`/lugares/${encodeURIComponent(m.name)}`}
                  className="group flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4 transition-colors hover:border-slate-300"
                >
                  <div className="flex items-center gap-3">
                    <span className="grid size-10 place-items-center rounded-lg bg-slate-100 text-slate-500">
                      <MapPin className="size-4" />
                    </span>
                    <div>
                      <p className="font-medium text-slate-900">{m.name}</p>
                      <p className="text-xs text-slate-500">
                        {m.count} {m.count === 1 ? "negocio" : "negocios"}
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="size-4 text-slate-300 transition group-hover:translate-x-1 group-hover:text-slate-500" />
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* NEGOCIOS DESTACADOS + FILTRO DE CATEGORÍAS */}
      {businesses.length > 0 && (
        <section className="px-4 py-14">
          <div className="mx-auto max-w-5xl">
            <h2 className="mt-2 font-serif text-3xl text-slate-900">
              Negocios que ya están en RouMenu
            </h2>

            {categories.length > 0 && (
              <div className="mt-6 flex flex-wrap gap-2">
                <button
                  type="button"
                  aria-pressed={activeCategory === "Todos"}
                  onClick={() => selectCategory("Todos")}
                  className={`min-h-10 rounded-full border px-4 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-500 ${
                    activeCategory === "Todos"
                      ? "border-slate-900 bg-slate-900 text-white"
                      : "border-slate-200 text-slate-600 hover:border-slate-400"
                  }`}
                >
                  Todos
                </button>
                {categories.map((c) => (
                  <button
                    key={c}
                    type="button"
                    aria-pressed={activeCategory === c}
                    onClick={() => selectCategory(c)}
                    className={`min-h-10 rounded-full border px-4 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-500 ${
                      activeCategory === c
                        ? "border-slate-900 bg-slate-900 text-white"
                        : "border-slate-200 text-slate-600 hover:border-slate-400"
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            )}

            {filteredBusinesses.length === 0 ? (
              <p className="mt-8 text-sm text-slate-600">
                No hay negocios de este tipo por ahora.{" "}
                <button
                  type="button"
                  onClick={() => selectCategory("Todos")}
                  className="font-semibold text-slate-900 underline underline-offset-4"
                >
                  Ver todos
                </button>
              </p>
            ) : (
              <>
                <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {filteredBusinesses.map((b) => (
                    <BusinessCard key={b.UUID} business={b} />
                  ))}
                </div>
                {hasMore && (
                  <div className="mt-8 flex justify-center">
                    <button
                      type="button"
                      onClick={() => {
                        const currentLimit = Math.min(
                          120,
                          Math.max(
                            24,
                            Number(searchParams.get("limit") || "24") || 24,
                          ),
                        );
                        const nextLimit = Math.min(120, currentLimit + 24);
                        const params = new URLSearchParams(searchParams.toString());
                        params.set("limit", String(nextLimit));
                        router.replace(`${pathname}?${params.toString()}`, {
                          scroll: false,
                        });
                      }}
                      className="inline-flex min-h-11 items-center justify-center rounded-full border border-slate-300 bg-white px-5 text-sm font-semibold text-slate-900 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-500"
                    >
                      Cargar más negocios
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </section>
      )}

      {/* PRODUCTOS */}
      {products.length > 0 && (
        <section className="border-t border-slate-100 bg-slate-50 px-4 py-14">
          <div className="mx-auto max-w-5xl">
            <h2 className="mt-2 font-serif text-3xl text-slate-900">
              También puedes descubrir productos.
            </h2>
            <p className="mt-3 max-w-sm text-sm text-slate-500">
              Una muestra de lo que puedes encontrar dentro de cada catálogo.
            </p>
            <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {products.map((p) => (
                <ProductCard key={p.productId} product={p} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* CTA */}
      <section className="border-t border-slate-100 px-4 py-14 text-center">
        <div className="mx-auto max-w-md">
          <Image
            src={logoApp}
            alt="RouMenu"
            width={44}
            height={44}
            className="mx-auto rounded-full"
          />
          <h2 className="mt-4 font-serif text-2xl text-slate-900">
            ¿Tu negocio todavía no está aquí?
          </h2>
          <p className="mt-2 text-sm text-slate-500">
            Súmate a RouMenu y aparece en este explorador junto a los demás
            negocios.
          </p>
          <Link
            href="/#planes"
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-slate-900 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-slate-800"
          >
            <Store size={15} /> Crear mi RouMenu <ArrowRight size={15} />
          </Link>
        </div>
      </section>
    </main>
  );
}
