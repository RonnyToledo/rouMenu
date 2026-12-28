"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import type { AllCatalogItem } from "@/types/HomeContentInterface";
import {
  FaFire,
  FaMapMarkerAlt,
  FaComment,
  FaTools,
} from "react-icons/fa";
import {
  MdLocalShipping,
  MdDevices,
  MdOutlineCoffeeMaker,
  MdOutlineRestaurantMenu,
  MdMonetizationOn,
} from "react-icons/md";
import { RiVerifiedBadgeFill } from "react-icons/ri";
import { IoColorPaletteOutline } from "react-icons/io5";
import { FaMedrt, FaMoneyBillTransfer } from "react-icons/fa6";
import { GiClothes } from "react-icons/gi";
import { BannerApp } from "@/lib/core/image";

const CONTAINER = "max-w-2xl mx-auto px-3";

const fmt = (n: number | string | null | undefined) =>
  n === null || n === undefined ? "—" : `$${Number(n).toLocaleString()}`;

const isRecent = (createdAt?: string, days = 14) => {
  if (!createdAt) return false;
  const diffMs = Date.now() - new Date(createdAt).getTime();
  const diffDays = diffMs / (1000 * 60 * 60 * 24);
  return diffDays >= 0 && diffDays <= days;
};

const TIPO_ICON: Record<string, React.ElementType> = {
  Maquillaje: IoColorPaletteOutline,
  Cafetería: MdOutlineCoffeeMaker,
  Restaurante: MdOutlineRestaurantMenu,
  Farmacia: FaMedrt,
  Ferretería: FaTools,
  Remesas: FaMoneyBillTransfer,
  Ropa: GiClothes,
  Tecnología: MdDevices,
};
const iconFor = (tipo?: string) =>
  TIPO_ICON[tipo ?? ""] ?? MdMonetizationOn;

type SortKey = "relevance" | "sales" | "recent" | "rating";
const SORTS: { key: SortKey; label: string }[] = [
  { key: "relevance", label: "Relevancia" },
  { key: "sales", label: "Más Actividad" },
  { key: "recent", label: "Más recientes" },
  { key: "rating", label: "Mejor valorados" },
];

export default function CatalogsGridSection({
  catalogs,
  types,
  total,
  search,
}: {
  catalogs: AllCatalogItem[];
  types: { tipo: string; count: number }[];
  total: number;
  search: string;
}) {
  const [activeType, setActiveType] = useState<string>("Todos");
  const [sort, setSort] = useState<SortKey>("relevance");
  const filtered = useMemo(() => {
    let list = catalogs;
    if (activeType !== "Todos")
      list = list.filter((c) => c.tipo === activeType);
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter((c) => c.name.toLowerCase().includes(q));
    }
    const sorted = [...list];
    switch (sort) {
      case "sales":
        sorted.sort((a, b) => (b.revenue_30d ?? 0) - (a.revenue_30d ?? 0));
        break;
      case "recent":
        sorted.sort(
          (a, b) =>
            new Date(b.created_at ?? 0).getTime() -
            new Date(a.created_at ?? 0).getTime(),
        );
        break;
      case "rating":
        sorted.sort((a, b) => (b.avg_star ?? 0) - (a.avg_star ?? 0));
        break;
      default:
        sorted.sort((a, b) => (b.score ?? 0) - (a.score ?? 0));
    }
    return sorted;
  }, [catalogs, activeType, search, sort]);

  return (
    <section className={`${CONTAINER} py-5 px-4 border-t border-[#E7E0D6]`}>
      <div className="mb-4 flex items-center justify-between">
        <h2 className="font-serif text-xl font-bold text-[#1A1613]">
          Todos los catálogos{" "}
          {total > 0 && <span className="text-[#6B5F56]">({total})</span>}
        </h2>
      </div>

      {/* pills de tipo */}
      <div className="mb-3 flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
        <button
          onClick={() => setActiveType("Todos")}
          className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
            activeType === "Todos"
              ? "border-[#C84B31] bg-[#C84B31] text-white"
              : "border-[#E7E0D6] bg-white text-[#6B5F56] hover:border-[#C84B31]/40"
          }`}
        >
          Todos ({total})
        </button>
        {types.map((t) => {
          const Icon = iconFor(t.tipo) as React.ElementType;
          return (
            <button
              key={t.tipo}
              onClick={() => setActiveType(t.tipo)}
              className={`shrink-0 flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                activeType === t.tipo
                  ? "border-[#C84B31] bg-[#C84B31] text-white"
                  : "border-[#E7E0D6] bg-white text-[#6B5F56] hover:border-[#C84B31]/40"
              }`}
            >
              <Icon
                className="material-symbols-outlined text-[14px]"
                style={{ fontSize: 14 }}
              />
              {t.tipo} ({t.count})
            </button>
          );
        })}
      </div>

      {/* orden */}
      <div className="mb-5 flex items-center gap-2">
        <span className="text-[11px] text-[#6B5F56]">Ordenar:</span>
        <div className="flex flex-wrap gap-1.5">
          {SORTS.map((s) => (
            <button
              key={s.key}
              onClick={() => setSort(s.key)}
              className={`rounded-md px-2 py-1 text-[11px] font-medium transition-colors ${
                sort === s.key
                  ? "bg-[#F6F2EC] text-[#C84B31]"
                  : "text-[#6B5F56] hover:bg-[#F6F2EC]"
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <p className="py-10 text-center text-sm text-[#6B5F56]">
          No encontramos catálogos con esos filtros.
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {filtered.map((c) => (
            <Link
              key={c.UUID}
              href={`/t/${c.sitioweb}`}
              className="group overflow-hidden rounded-2xl border border-[#E7E0D6] bg-white shadow-sm transition-shadow hover:shadow-md"
            >
              <div className="relative h-36 w-full overflow-hidden bg-[#F6F2EC]">
                {(c.banner || c.image) && (
                  <Image
                    src={c.banner || c.image || BannerApp}
                    alt={c.name}
                    width={400}
                    height={280}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                )}
                <div className="absolute left-2 top-2 flex flex-wrap gap-1">
                  {c.plan_badge && (
                    <span className="rounded bg-white/90 px-1.5 py-0.5 text-[10px] font-bold text-[#9C6A16] shadow-sm">
                      {c.plan_badge}
                    </span>
                  )}
                  {isRecent(c.created_at) && (
                    <span className="rounded bg-[#C84B31] px-1.5 py-0.5 text-[10px] font-bold uppercase text-white">
                      Nuevo
                    </span>
                  )}
                </div>
                {(c.trend_score ?? 0) > 15 && (
                  <span className="absolute right-2 top-2 flex items-center gap-1 rounded bg-white/90 px-1.5 py-0.5 text-[10px] font-bold text-[#C84B31] shadow-sm">
                    <FaFire className="text-[10px]" /> Trending
                  </span>
                )}
              </div>
              <div className="p-3.5">
                <div className="mb-1 flex items-center gap-1.5">
                  <p className="truncate text-sm font-bold text-[#1A1613]">
                    {c.name}
                  </p>
                  {c.verified && (
                    <RiVerifiedBadgeFill
                      aria-label="Negocio verificado"
                      className="shrink-0 text-blue-500"
                    />
                  )}
                </div>
                <p className="mb-2 flex items-center gap-1 text-[11px] text-[#6B5F56]">
                  <FaMapMarkerAlt className="text-[10px]" />
                  {c.municipio ? `${c.municipio}, ${c.provincia}` : c.provincia}
                  {c.domicilio && (
                    <MdLocalShipping className="ml-1 text-[12px] text-[#6B5F56]" />
                  )}
                </p>
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-bold text-[#C84B31]">
                    {c.min_price !== undefined && c.max_price !== undefined
                      ? `${fmt(c.min_price)} - ${fmt(c.max_price)}`
                      : ""}
                  </span>
                  {c.avg_star > 0 && (
                    <span className="text-[11px] text-[#9C6A16]">
                      ★ {c.avg_star.toFixed(1)} ({c.cnt_comments})
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-3 border-t border-[#F0EBE3] pt-2 text-[10px] text-[#6B5F56]">
                  <span>{c.products_count} productos</span>
                  {c.orders_7d > 0 && <span>🔥 {c.orders_7d} pedidos/sem</span>}
                  {c.cnt_comments > 0 && (
                    <span className="flex items-center gap-0.5">
                      <FaComment className="text-[10px]" /> {c.cnt_comments}
                    </span>
                  )}
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}
