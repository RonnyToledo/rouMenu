"use client";

import { useMemo, useState } from "react";
import cubaPaths from "@/lib/map/cuba-paths.json";
import { normalizeName, toSpanish } from "@/lib/map/cuba-data";
import Image from "next/image";
import { logoApp } from "@/lib/core/image";
import { MapPoint } from "@/types/HomeContentInterface";

// cuba-paths.json se genera OFFLINE con scripts/generate-cuba-paths.mjs
// (ver ese archivo). Aquí no hay d3, no hay react-simple-maps: solo
// strings de <path> ya proyectados. Por eso no hay problema de
// compatibilidad con React 19 ni demora de carga.

type Placed = MapPoint & { coordinates: [number, number] };

const {
  width: WIDTH,
  height: HEIGHT,
  provinces,
} = cubaPaths as {
  width: number;
  height: number;
  provinces: { shapeName: string; d: string; centroid: [number, number] }[];
};

interface CubaMapProps {
  // Opcional: si se pasa, tiene prioridad sobre generalData.map_points
  // del AppContext. Así page.tsx puede pedir estos puntos directamente
  // por Supabase (sin pasar por el RPC/context global) y dárselos al
  // mapa ya resueltos.
  points?: MapPoint[];
}

export function CubaMap({ points: pointsProp }: CubaMapProps = {}) {
  const [active, setActive] = useState<Placed | null>(null);
  const [cursor, setCursor] = useState<{ x: number; y: number }>({
    x: 0,
    y: 0,
  });
  // Centroide de cada provincia (por nombre normalizado, ES e EN),
  // ya viene calculado en el JSON pre-generado.
  const centroids = useMemo(() => {
    const map = new Map<string, [number, number]>();
    for (const p of provinces) {
      map.set(normalizeName(p.shapeName), p.centroid);
      map.set(normalizeName(toSpanish(p.shapeName)), p.centroid);
    }
    return map;
  }, []);

  // Ubica cada punto en su provincia (con offset si comparten provincia).
  const placed = useMemo(() => {
    const points = pointsProp ?? [];
    const byProvince = new Map<string, number>();
    const result: Placed[] = [];
    for (const p of points) {
      const key = normalizeName(p.provincia);
      const base = centroids.get(key);
      if (!base) continue;
      const idx = byProvince.get(key) ?? 0;
      byProvince.set(key, idx + 1);
      const angle = idx * (Math.PI / 3);
      const radius = idx === 0 ? 0 : 0.18 + idx * 0.05;
      result.push({
        ...p,
        coordinates: [
          base[0] + Math.cos(angle) * radius * 20,
          base[1] + Math.sin(angle) * radius * 20,
        ],
      });
    }
    return result;
  }, [pointsProp, centroids]);

  return (
    <div
      className="relative w-full border border-none "
      onMouseMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        const scale = WIDTH / rect.width;
        setCursor({
          x: (e.clientX - rect.left) * scale,
          y: (e.clientY - rect.top) * scale,
        });
      }}
    >
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        className="w-full h-auto rounded-2xl"
        role="img"
        aria-label="Mapa de Cuba"
      >
        {provinces.map((p) => (
          <path
            key={p.shapeName}
            d={p.d}
            fill="#E2E8F0"
            stroke="#94A3B8"
            strokeWidth={0.75}
            className="transition-colors duration-150 hover:fill-slate-300 hover:stroke-slate-500"
          />
        ))}

        {placed.map((p) => {
          const [x, y] = p.coordinates;
          const isActive = active?.id === p.id;
          return (
            <g
              key={p.id}
              transform={`translate(${x}, ${y}) scale(${isActive ? 1.15 : 1})`}
              className="cursor-pointer transition-transform duration-150"
              onMouseEnter={() => setActive(p)}
              onMouseLeave={() => setActive(null)}
            >
              <defs>
                <clipPath id={`clip-${p.id}`}>
                  <circle cx={0} cy={-26} r={13} />
                </clipPath>
              </defs>
              <path d="M -6 -14 L 6 -14 L 0 -1 Z" fill="#334155" />
              <circle cx={0} cy={-26} r={15} fill="#334155" />
              <image
                href={p.foto}
                x={-13}
                y={-39}
                width={26}
                height={26}
                preserveAspectRatio="xMidYMid slice"
                clipPath={`url(#clip-${p.id})`}
                className="rounded-full"
              />
            </g>
          );
        })}
      </svg>

      {active ? (
        <div
          role="tooltip"
          className="pointer-events-none absolute z-10 w-40 -translate-x-1/2 rounded-xl border border-slate-200 bg-white p-2 shadow-2xl"
          style={{
            left: `${(Math.min(Math.max(cursor.x, 120), WIDTH - 120) / WIDTH) * 100}%`,
            top: `${(Math.min(cursor.y + 24, HEIGHT - 40) / HEIGHT) * 100}%`,
          }}
        >
          <div className="rounded-lg">
            <Image
              src={active.foto || logoApp}
              alt={active.titulo}
              className="h-20 w-full object-cover rounded-md"
              width={200}
              height={200}
            />
          </div>
          <div className="mt-0.5">
            <h3 className="text-[10px] font-semibold text-slate-900 text-balance">
              {active.titulo}
            </h3>
            {active.descripcion ? (
              <p className="mt-0.5 text-[10px] leading-relaxed text-slate-500 line-clamp-2">
                {active.descripcion}
              </p>
            ) : null}
            {active.datos && active.datos.length > 0 ? (
              <dl className="mt-1 space-y-1 border-t border-slate-200 pt-1">
                {active.datos.some((store) => store.visitas !== undefined) && (
                  <div className="flex justify-between gap-2 text-[10px]">
                    <dt className="text-slate-500">Visitas</dt>
                    <dd className="font-medium text-slate-900">
                      {active.datos.reduce(
                        (sum, store) => sum + (store.visitas ?? 0),
                        0,
                      )}
                    </dd>
                  </div>
                )}
                <div className="flex justify-between gap-2 text-[10px]">
                  <dt className="text-slate-500">Capital</dt>
                  <dd className="font-medium text-slate-900">
                    {active.capital}
                  </dd>
                </div>
              </dl>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
