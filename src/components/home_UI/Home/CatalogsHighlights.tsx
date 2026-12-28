"use client";

import Link from "next/link";
import Image from "next/image";
import dynamic from "next/dynamic";
import DeferredViewport from "@/components/ui/DeferredViewport";
import { FaSearch } from "react-icons/fa";
import { RiVerifiedBadgeFill } from "react-icons/ri";
import { BannerApp } from "@/lib/core/image";
import type {
  ProductItem,
  SpotlightItem,
  TopPostItem,
  TopMunicipioItem,
  TopSalesCatalogItem,
  TrendingCatalogItem,
} from "@/types/HomeContentInterface";
import type { CategoryChip } from "./CatalogsDiscoverySections";

export type { CategoryChip } from "./CatalogsDiscoverySections";

const CatalogsDiscoverySections = dynamic(
  () => import("./CatalogsDiscoverySections"),
  { ssr: false, loading: () => null },
);

/* ─── tokens (tema white) ────────────────────────────────
   Paleta propia de esta página (coral/gold), llevada a claro.
──────────────────────────────────────────────────────────*/
const C = {
  primary: "#C84B31",
  primaryDark: "#A83A24",
  gold: "#E8A838",
  goldText: "#9C6A16",
  onSurface: "#1A1613",
  onSurfaceVariant: "#6B5F56",
  outlineVariant: "#E7E0D6",
  surfaceContainer: "#F6F2EC",
  surfaceContainerHigh: "#EFE8DE",
  background: "#FFFFFF",
};

const CONTAINER = "max-w-2xl mx-auto px-3";

/* ─── helpers ─────────────────────────────────────────── */
const fmt = (n: number | string | null | undefined) =>
  n === null || n === undefined ? "—" : `$${Number(n).toLocaleString()}`;


/* ══════════════════════════════════════════════════════════
   HERO — pill con total real + buscador (placeholder dinámico
   usando random_title, para que nunca se vea vacío/genérico)
══════════════════════════════════════════════════════════ */
function HeroHeader({
  total,
  randomTitle,
  search,
  onSearch,
}: {
  total: number;
  randomTitle?: string;
  search: string;
  onSearch: (v: string) => void;
}) {
  return (
    <div className="relative overflow-hidden border-b border-[#E7E0D6] pt-14 pb-4 px-3">
      <div
        className="absolute inset-0 pointer-events-none opacity-[0.35]"
        style={{
          backgroundImage:
            "linear-gradient(#EFE8DE 1px, transparent 1px), linear-gradient(90deg, #EFE8DE 1px, transparent 1px)",
          backgroundSize: "56px 56px",
        }}
      />
      <div
        className="absolute pointer-events-none"
        style={{
          width: 520,
          height: 520,
          top: -240,
          left: "50%",
          transform: "translateX(-50%)",
          background:
            "radial-gradient(circle, rgba(200,75,49,0.12) 0%, transparent 70%)",
          filter: "blur(70px)",
        }}
      />

      <div className="relative z-10 max-w-2xl mx-auto">
        <div
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full mb-7"
          style={{
            background: "rgba(200,75,49,0.08)",
            border: "1px solid rgba(200,75,49,0.28)",
          }}
        >
          <span
            className="w-1.5 h-1.5 rounded-full animate-pulse"
            style={{
              background: C.primary,
              boxShadow: "0 0 7px rgba(200,75,49,0.6)",
            }}
          />
          <span
            className="text-[10px] font-bold tracking-[0.14em] uppercase"
            style={{ color: C.primary }}
          >
            {total > 0 ? `${total}+ catálogos activos` : "Catálogos activos"}
          </span>
        </div>

        <h1
          className="font-serif font-bold leading-[0.92] mb-5"
          style={{ fontSize: "clamp(3rem, 9vw, 5rem)", color: C.onSurface }}
        >
          Todos los
          <br />
          <span
            style={{
              background:
                "linear-gradient(135deg, #C84B31 0%, #E07840 45%, #E8A838 100%)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              backgroundClip: "text",
            }}
          >
            Catálogos
          </span>
        </h1>

        <p
          className="text-sm font-light leading-relaxed max-w-xs mb-6"
          style={{ color: C.onSurfaceVariant }}
        >
          Explora, filtra y descubre los mejores catálogos del mercado.
        </p>

        <div className="relative">
          <FaSearch
            className="absolute left-4 top-1/2 -translate-y-1/2 text-[13px]"
            style={{ color: C.onSurfaceVariant }}
          />
          <input
            value={search}
            onChange={(e) => onSearch(e.target.value)}
            placeholder={
              randomTitle
                ? `Buscar, ej: "${randomTitle}"`
                : "Buscar catálogos..."
            }
            className="w-full rounded-full border border-[#E7E0D6] bg-white py-3 pl-10 pr-4 text-sm text-[#1A1613] placeholder:text-[#6B5F56]/60 outline-none transition-colors focus:border-[#C84B31]/50"
          />
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════
   SPOTLIGHT — negocio destacado (plan pro), datos reales:
   products_count, cnt_comments, satisfaction_pct, rango precio
══════════════════════════════════════════════════════════ */

function SpotlightSection({ spotlight }: { spotlight: SpotlightItem[] }) {
  const item = spotlight[0];
  if (!item) return null;

  return (
    <section className={`${CONTAINER} py-5`}>
      <p className="mb-3 text-[10px] font-bold uppercase tracking-widest text-[#9C6A16]">
        ⭐ Catálogo destacado
      </p>
      <Link
        href={`/t/${item.sitioweb}`}
        className="group relative block h-64 overflow-hidden rounded-2xl border border-[#E7E0D6] shadow-sm transition-shadow hover:shadow-md"
      >
        {(item.banner || item.image) && (
          <Image
            src={item.banner || item.image || BannerApp}
            alt={item.name}
            width={700}
            height={500}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        )}
        <div className="absolute inset-0 flex flex-col justify-end bg-linear-to-t from-black/80 via-black/20 to-transparent p-5">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <span className="rounded bg-[#C84B31] px-2 py-1 text-[10px] font-bold uppercase text-white">
              {item.tipo}
            </span>
            {(item.plan === "pro" || item.plan === "business") && (
              <span className="rounded bg-[#E8A838] px-2 py-1 text-[10px] font-bold uppercase text-[#4A3200]">
                {item.plan === "business" ? "Business" : "⭐ Pro"}
              </span>
            )}
          </div>
          <h3 className="mb-1 flex items-center gap-2 font-serif text-2xl font-bold text-white">
            {item.name}
            {item.verified && (
              <RiVerifiedBadgeFill
                aria-label="Negocio verificado"
                className="shrink-0 text-blue-500"
              />
            )}
          </h3>
          <p className="mb-3 text-xs text-white/60">
            {item.provincia}
            {item.min_price !== undefined && item.max_price !== undefined
              ? ` · ${fmt(item.min_price)} - ${fmt(item.max_price)}`
              : ""}
          </p>
          <div className="flex flex-wrap gap-4 text-white">
            {item.products_count !== undefined && (
              <span className="text-[12px]">
                <b>{item.products_count}</b> productos
              </span>
            )}
            {item.cnt_comments !== undefined && (
              <span className="text-[12px]">
                <b>{item.cnt_comments}</b> reseñas
              </span>
            )}
            {item.satisfaction_pct !== undefined && (
              <span className="text-[12px]">
                <b>{item.satisfaction_pct}%</b> satisfacción
              </span>
            )}
          </div>
        </div>
      </Link>
    </section>
  );
}

/* ══════════════════════════════════════════════════════════
   PRODUCTOS POPULARES — top_posts (con fallback a products)
══════════════════════════════════════════════════════════ */

function TopProductsSection({
  items,
}: {
  items: TopPostItem[] | ProductItem[];
}) {
  if (items.length === 0) return null;
  const top = items.slice(0, 4);

  return (
    <section className={`${CONTAINER} py-5 px-4 border-t border-[#E7E0D6]`}>
      <h2 className="mb-4 font-serif text-xl font-bold text-[#1A1613]">
        Productos más populares
      </h2>
      <div className="grid grid-cols-2 gap-3">
        {top.map((p, i) => (
          <Link
            key={p.productId ?? i}
            href={`/t/${p.store_sitioweb ?? p.sitioweb}/producto/${p.productId}`}
            prefetch={false}
            className="group overflow-hidden rounded-xl border border-[#E7E0D6] bg-white shadow-sm transition-shadow hover:shadow-md"
          >
            <div className="relative aspect-square overflow-hidden bg-[#F6F2EC]">
              {p.image && (
                <Image
                  src={p.image}
                  alt={p.title}
                  width={300}
                  height={300}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              )}
              {p.has_available === false && (
                <span className="absolute left-2 top-2 rounded bg-[#1A1613]/80 px-1.5 py-0.5 text-[10px] font-bold uppercase text-white">
                  Agotado
                </span>
              )}
            </div>
            <div className="p-3">
              <p className="mb-0.5 flex items-center gap-1 text-[10px] uppercase tracking-wide text-[#6B5F56]">
                {p.store_name}
                {p.store_verified && (
                  <RiVerifiedBadgeFill
                    aria-label="Negocio verificado"
                    className="shrink-0 text-blue-500"
                  />
                )}
              </p>
              <p
                className="mb-1 text-xs font-bold text-[#1A1613]"
                style={{
                  display: "-webkit-box",
                  WebkitLineClamp: 2,
                  WebkitBoxOrient: "vertical",
                  overflow: "hidden",
                }}
              >
                {p.title}
              </p>
              <div className="flex items-center justify-between">
                <span className="text-sm font-extrabold text-[#C84B31]">
                  {fmt(p.price)}
                </span>
                {p.avg_star > 0 && (
                  <span className="text-[10px] text-[#9C6A16]">
                    ★ {p.avg_star.toFixed(1)}
                  </span>
                )}
              </div>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}

/* ══════════════════════════════════════════════════════════
   GRID PRINCIPAL — all_catalogs, con filtro por tipo
   (catalog_types), búsqueda y orden
══════════════════════════════════════════════════════════ */

/* ══════════════════════════════════════════════════════════
   ROOT PAGE
══════════════════════════════════════════════════════════ */

function DiscoverySectionsSkeleton() {
  return (
    <div
      aria-busy="true"
      className="space-y-5 border-t border-[#E7E0D6] px-4 py-6"
    >
      <span role="status" className="sr-only">
        Cargando secciones de descubrimiento…
      </span>
      <div aria-hidden="true" className="mx-auto max-w-2xl space-y-4">
        <div className="h-5 w-48 animate-pulse rounded bg-[#EFE8DE]" />
        <div className="flex gap-3 overflow-hidden">
          {Array.from({ length: 4 }, (_, index) => (
            <div
              key={index}
              className="h-28 w-36 shrink-0 animate-pulse rounded-xl bg-[#F6F2EC]"
            />
          ))}
        </div>
        <div className="h-5 w-40 animate-pulse rounded bg-[#EFE8DE]" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {Array.from({ length: 3 }, (_, index) => (
            <div
              key={index}
              className="h-20 animate-pulse rounded-xl bg-[#F6F2EC]"
            />
          ))}
        </div>
      </div>
    </div>
  );
}

export interface CatalogsHighlightsProps {
  total: number;
  randomTitle?: string;
  search: string;
  onSearch: (value: string) => void;
  spotlight: SpotlightItem[];
  trending: TrendingCatalogItem[];
  topSales: TopSalesCatalogItem[];
  municipio: TopMunicipioItem[];
  featuredCategories: CategoryChip[];
  popularCategories: CategoryChip[];
  suggestedCategories: CategoryChip[];
  topPosts: TopPostItem[];
  products: ProductItem[];
}

export function CatalogsHighlights({
  total,
  randomTitle,
  search,
  onSearch,
  spotlight,
  trending,
  topSales,
  municipio,
  featuredCategories,
  popularCategories,
  suggestedCategories,
  topPosts,
  products,
}: CatalogsHighlightsProps) {
  return (
    <>
      <HeroHeader total={total} randomTitle={randomTitle} search={search} onSearch={onSearch} />
      <SpotlightSection spotlight={spotlight} />
      {(trending.length > 0 ||
        topSales.length > 0 ||
        municipio.length > 0 ||
        featuredCategories.length > 0 ||
        popularCategories.length > 0 ||
        suggestedCategories.length > 0) && (
        <DeferredViewport
          rootMargin="500px 0px"
          fallback={<DiscoverySectionsSkeleton />}
        >
          <CatalogsDiscoverySections
            trending={trending}
            topSales={topSales}
            municipio={municipio}
            featuredCategories={featuredCategories}
            popularCategories={popularCategories}
            suggestedCategories={suggestedCategories}
          />
        </DeferredViewport>
      )}
      <TopProductsSection items={topPosts.length > 0 ? topPosts : products} />
    </>
  );
}
