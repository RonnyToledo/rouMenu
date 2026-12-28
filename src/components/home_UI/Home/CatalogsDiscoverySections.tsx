"use client";

import Link from "next/link";
import Image from "next/image";
import { FaFire, FaMapMarkerAlt } from "react-icons/fa";
import { MdOutlineTrendingUp } from "react-icons/md";
import { RiVerifiedBadgeFill } from "react-icons/ri";
import type {
  TopMunicipioItem,
  TopSalesCatalogItem,
  TrendingCatalogItem,
} from "@/types/HomeContentInterface";

const CONTAINER = "max-w-2xl mx-auto px-3";

const nfmt = (n: number) =>
  n >= 1000 ? `${(n / 1000).toFixed(n % 1000 === 0 ? 0 : 1)}k` : `${n}`;

const growthPct = (curr: number, prev: number) => {
  if (!prev) return curr > 0 ? 100 : 0;
  return Math.round(((curr - prev) / prev) * 100);
};

/* ══════════════════════════════════════════════════════════
   TRENDING — trending_catalogs: crecimiento real de views_7d
   vs views_prev_7d
══════════════════════════════════════════════════════════ */

function TrendingStrip({ items }: { items: TrendingCatalogItem[] }) {
  if (items.length === 0) return null;
  const top = [...items]
    .sort((a, b) => b.trend_score - a.trend_score)
    .slice(0, 6);

  return (
    <section className="py-5 px-4 border-t border-[#E7E0D6]">
      <div className={`${CONTAINER} mb-4 flex items-center gap-2`}>
        <FaFire className="text-[16px] text-[#C84B31]" />
        <h2 className="font-serif text-xl font-bold text-[#1A1613]">
          Tendencia esta semana
        </h2>
      </div>
      <div className="mx-0 flex gap-1 overflow-x-auto px-5 pb-2 snap-x snap-mandatory scrollbar-none md:scrollbar-auto">
        {top.map((c) => {
          const growth = growthPct(c.views_7d, c.views_prev_7d);
          return (
            <Link
              key={c.UUID}
              href={`/t/${c.sitioweb}`}
              className="group relative w-40 shrink-0 snap-start overflow-hidden rounded-xl border border-[#E7E0D6] bg-white shadow-sm transition-shadow hover:shadow-md"
            >
              <div className="h-28 w-full overflow-hidden">
                {c.image && (
                  <Image
                    src={c.image}
                    alt={c.name}
                    width={200}
                    height={160}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                )}
              </div>
              <div className="p-3">
                <p
                  className="mb-1 flex items-center gap-1 text-xs font-bold text-[#1A1613]"
                  style={{
                    display: "-webkit-box",
                    WebkitLineClamp: 1,
                    WebkitBoxOrient: "vertical",
                    overflow: "hidden",
                  }}
                >
                  {c.name}
                  {c.verified && (
                    <RiVerifiedBadgeFill
                      aria-label="Negocio verificado"
                      className="shrink-0 text-blue-500"
                    />
                  )}
                </p>
                <p className="text-[10px] text-[#6B5F56]">
                  {nfmt(c.views_7d)} visitas
                </p>
                {growth > 0 && (
                  <span className="mt-1 inline-flex items-center gap-1 rounded bg-[#C84B31]/10 px-1.5 py-0.5 text-[10px] font-bold text-[#C84B31]">
                    <MdOutlineTrendingUp className="text-[11px]" />+{growth}%
                  </span>
                )}
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}

/* ══════════════════════════════════════════════════════════
   TOP VENTAS 30d — top_sales_catalogs (revenue_30d, units_sold_30d)
══════════════════════════════════════════════════════════ */

function TopSalesSection({ items }: { items: TopSalesCatalogItem[] }) {
  if (items.length === 0) return null;
  const top = items.slice(0, 5);

  return (
    <section className={`${CONTAINER} py-8 border-t border-[#E7E0D6]`}>
      <h2 className="mb-4 font-serif text-xl font-bold text-[#1A1613]">
        Más Actividad · últimos 30 días
      </h2>
      <div className="space-y-2">
        {top.map((c, i) => (
          <Link
            key={c.UUID}
            href={`/t/${c.sitioweb}`}
            className="flex items-center gap-3 rounded-xl border border-[#E7E0D6] bg-white p-3 transition-colors hover:border-[#C84B31]/30"
          >
            <span
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-extrabold ${
                i === 0
                  ? "bg-[#E8A838] text-[#4A3200]"
                  : "bg-[#F6F2EC] text-[#6B5F56]"
              }`}
            >
              {i + 1}
            </span>
            <div className="h-11 w-11 shrink-0 overflow-hidden rounded-lg">
              {c.image && (
                <Image
                  src={c.image}
                  alt={c.name}
                  width={44}
                  height={44}
                  className="h-full w-full object-cover"
                />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-1 truncate text-sm font-bold text-[#1A1613]">
                {c.name}
                {c.verified && (
                  <RiVerifiedBadgeFill
                    aria-label="Negocio verificado"
                    className="shrink-0 text-blue-500"
                  />
                )}
              </p>
              <p className="text-[11px] text-[#6B5F56]">
                {c.units_sold_30d} unidades
              </p>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}

/* ══════════════════════════════════════════════════════════
   PROVINCIAS — top_provinces (sitios_count, total_visitas,
   top_sites[])
══════════════════════════════════════════════════════════ */

function MunicipiosSection({ items }: { items: TopMunicipioItem[] }) {
  if (items.length === 0) return null;
  return (
    <section className="py-5 px-4 border-t border-[#E7E0D6]">
      <div className={`${CONTAINER} mb-4 flex items-center gap-2`}>
        <FaMapMarkerAlt className="text-[15px] text-[#C84B31]" />
        <h2 className="font-serif text-xl font-bold text-[#1A1613]">
          Explora por provincia
        </h2>
      </div>
      <div className="flex gap-3 overflow-x-auto px-5 pb-2 snap-x snap-mandatory scrollbar-hide">
        {items.map((p) => (
          <div
            key={p.municipio}
            className="group block w-52 shrink-0 snap-start rounded-xl border border-[#E7E0D6] bg-white p-4 transition-shadow hover:shadow-md"
          >
            <Link href={`/lugares/${encodeURIComponent(p.municipio)}`}>
              <p className="mb-1 text-sm font-bold text-[#1A1613]">
                {p.municipio}
              </p>
              <p className="mb-3 text-[11px] text-[#6B5F56]">
                {p.sitios_count} {p.sitios_count === 1 ? "negocio" : "negocios"}{" "}
                · {nfmt(p.total_visitas)} visitas
              </p>
            </Link>

            <div className="flex -space-x-2">
              {p.top_sites.slice(0, 4).map((s) => (
                <a
                  key={s.UUID}
                  href={`/t/${s.sitioweb}`}
                  className="relative h-9 w-9 overflow-hidden rounded-full border-2 border-white bg-[#F6F2EC]"
                  title={s.name}
                >
                  {s.image && (
                    <Image
                      src={s.image}
                      alt={s.name}
                      width={36}
                      height={36}
                      className="h-full w-full object-cover"
                    />
                  )}
                  {s.verified && (
                    <RiVerifiedBadgeFill
                      aria-label="Negocio verificado"
                      className="absolute bottom-0 right-0 rounded-full bg-white text-[10px] text-blue-500"
                    />
                  )}
                </a>
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

/* ══════════════════════════════════════════════════════════
   CATEGORÍAS — featured_catalogs + popularCatalogs +
   catalogsYouMightLike (los 3 son categorías de producto,
   no tiendas, aunque el campo se llame distinto)
══════════════════════════════════════════════════════════ */
export type CategoryChip = {
  id: string;
  name: string;
  image: string | null;
  visitas: number;
  store_id?: string;
  storeId?: string;
  store_sitioweb?: string;
  avg_product_star?: number;
  cat_score?: number;
  category_id?: string;
  category_name?: string;
};

function CategoryScroller({
  title,
  items,
  labelKey = "name",
  showStars = false,
}: {
  title: string;
  items: CategoryChip[];
  labelKey?: "name" | "category_name";
  showStars?: boolean;
}) {
  if (items.length === 0) return null;
  return (
    <div className="py-5 px-4 mb-2">
      <h3 className="mb-3 px-5 text-xs font-bold uppercase tracking-widest text-[#6B5F56]">
        {title}
      </h3>
      <div className="flex gap-3 overflow-x-auto px-5 pb-2 snap-x snap-mandatory scrollbar-hide">
        {items.map((c, i) => {
          const sitioweb = c.store_sitioweb;
          const name = c[labelKey] ?? c.name ?? c.category_name;
          return (
            <Link
              key={c.id ?? c.category_id ?? i}
              href={sitioweb ? `/t/${sitioweb}` : "/catalogs"}
              className="group w-28 shrink-0 snap-start text-center"
            >
              <div className="mb-2 h-24  overflow-hidden rounded-2xl border border-[#E7E0D6] bg-[#F6F2EC]">
                {c.image && (
                  <Image
                    src={c.image}
                    alt={name}
                    width={150}
                    height={150}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                )}
              </div>
              <p
                className="text-[11px] font-semibold text-[#1A1613]"
                style={{
                  display: "-webkit-box",
                  WebkitLineClamp: 2,
                  WebkitBoxOrient: "vertical",
                  overflow: "hidden",
                }}
              >
                {name}
              </p>
              {showStars &&
                c.avg_product_star !== undefined &&
                c.avg_product_star > 0 && (
                  <p className="text-[10px] text-[#9C6A16]">
                    ★ {c.avg_product_star.toFixed(1)}
                  </p>
                )}
            </Link>
          );
        })}
      </div>
    </div>
  );
}



export default function CatalogsDiscoverySections({
  trending,
  topSales,
  municipio,
  featuredCategories,
  popularCategories,
  suggestedCategories,
}: {
  trending: TrendingCatalogItem[];
  topSales: TopSalesCatalogItem[];
  municipio: TopMunicipioItem[];
  featuredCategories: CategoryChip[];
  popularCategories: CategoryChip[];
  suggestedCategories: CategoryChip[];
}) {
  return (
    <>
      <TrendingStrip items={trending} />
      <TopSalesSection items={topSales} />
      <MunicipiosSection items={municipio} />
      {(featuredCategories.length > 0 ||
        popularCategories.length > 0 ||
        suggestedCategories.length > 0) && (
        <section className="border-t border-[#E7E0D6] py-8">
          <CategoryScroller title="Categorías destacadas" items={featuredCategories} showStars />
          <CategoryScroller title="Categorías populares" items={popularCategories} />
          <CategoryScroller title="Quizás te interese" items={suggestedCategories} labelKey="category_name" />
        </section>
      )}
    </>
  );
}
