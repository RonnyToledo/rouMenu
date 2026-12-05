"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useState, useTransition, type FormEvent } from "react";
import {
  List,
  LocateFixed,
  Map as MapIcon,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { locateUser, saveLocation } from "@/services/actions";
import {
  municipiosOf,
  productExamples,
  slugify,
  uniqueRegions,
} from "@/services/format-fuse";
import type {
  OfferSort,
  SavedLocation,
  StoreLocation,
} from "@/types/fuse-product";

const selectClass =
  "w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-slate-400 disabled:opacity-50";

/** Estado de filtros en la URL: compartible, con historial y sin useState. */
function useUrlState() {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();
  const [pending, start] = useTransition();

  const set = useCallback(
    (patch: Record<string, string | null>) => {
      const next = new URLSearchParams(sp.toString());
      for (const [k, v] of Object.entries(patch)) {
        if (v) next.set(k, v);
        else next.delete(k);
      }
      const qs = next.toString();
      start(() => {
        router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
      });
    },
    [sp, pathname, router],
  );

  return { sp, set, pending };
}

/* ------------------------------------------------------------------ */
/* Buscador                                                            */
/* ------------------------------------------------------------------ */

export function ProductSearch({
  initialQuery = "",
}: {
  initialQuery?: string;
}) {
  const router = useRouter();
  const sp = useSearchParams();
  const [query, setQuery] = useState(initialQuery);

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const next = new URLSearchParams();
    const q = query.trim();
    if (q) next.set("q", q);
    for (const key of ["region", "municipio", "domicilio"]) {
      const v = sp.get(key);
      if (v) next.set(key, v);
    }
    const qs = next.toString();
    router.push(qs ? `/productos?${qs}` : "/productos");
  }

  return (
    <form
      onSubmit={onSubmit}
      className="grid gap-3 rounded-3xl border border-slate-200 bg-white p-3 shadow-xl shadow-slate-900/5 md:grid-cols-[1fr_auto]"
    >
      <label className="flex items-center gap-3 rounded-2xl bg-slate-50 px-4 py-3">
        <Search className="size-5 text-slate-500" />
        <span className="sr-only">Producto</span>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="¿Qué estás buscando?"
          className="w-full bg-transparent text-sm text-slate-900 outline-none placeholder:text-slate-400"
        />
      </label>
      <button
        type="submit"
        className="rounded-2xl bg-slate-950 px-6 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
      >
        Buscar
      </button>
      {initialQuery && (
        <div className="flex flex-wrap gap-2 px-2 pb-1 md:col-span-2">
          {productExamples.map((item) => (
            <Link
              key={item}
              href={`/productos/${slugify(item)}`}
              className="rounded-full border border-slate-200 px-3 py-1.5 text-xs text-slate-600 hover:border-slate-500"
            >
              {item}
            </Link>
          ))}
        </div>
      )}
    </form>
  );
}

/* ------------------------------------------------------------------ */
/* "Cerca de": ubicación del usuario (prioriza, no excluye)            */
/* ------------------------------------------------------------------ */

export function LocationSelector({
  saved,
  locations,
}: {
  saved: SavedLocation;
  locations: StoreLocation[];
}) {
  const router = useRouter();
  const [busy, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const regions = uniqueRegions(locations);
  const municipios = municipiosOf(locations, saved.region);
  const regionName = regions.find((r) => r.code === saved.region)?.name;

  function apply(loc: { region?: string | null; municipio?: string | null }) {
    setError(null);
    start(async () => {
      await saveLocation(loc);
      router.refresh();
    });
  }

  function detectLocation() {
    if (!("geolocation" in navigator)) {
      setError(
        "Tu navegador no permite usar la ubicación. Elige tu provincia.",
      );
      return;
    }
    setError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) =>
        start(async () => {
          const res = await locateUser(
            pos.coords.latitude,
            pos.coords.longitude,
          );
          if (!res) setError("No pudimos ubicarte. Elige tu provincia.");
          else router.refresh();
        }),
      () =>
        setError("No tenemos permiso para tu ubicación. Elige tu provincia."),
      { timeout: 8000, maximumAge: 10 * 60 * 1000 },
    );
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5">
      <p className="text-sm font-semibold text-slate-900">Cerca de</p>
      <div className="mt-4 flex flex-col gap-3 text-sm text-slate-600">
        <button
          type="button"
          onClick={detectLocation}
          disabled={busy}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-100 px-3 py-2 font-medium text-slate-900 hover:bg-slate-200 disabled:opacity-50"
        >
          <LocateFixed className="size-4" />
          {busy ? "Buscando…" : "Usar mi ubicación"}
        </button>

        <select
          aria-label="Mi provincia"
          value={saved.region ?? ""}
          onChange={(e) => apply({ region: e.target.value || null })}
          disabled={busy}
          className={selectClass}
        >
          <option value="">Elegir provincia</option>
          {regions.map((r) => (
            <option key={r.code} value={r.code}>
              {r.name}
            </option>
          ))}
        </select>

        <select
          aria-label="Mi municipio"
          value={saved.municipio ?? ""}
          onChange={(e) =>
            apply({ region: saved.region, municipio: e.target.value || null })
          }
          disabled={busy || !saved.region}
          className={selectClass}
        >
          <option value="">Todo el territorio</option>
          {municipios.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>

        {saved.region && (
          <button
            type="button"
            onClick={() => apply({ region: null })}
            disabled={busy}
            className="rounded-xl px-3 py-2 text-left hover:bg-slate-50"
          >
            Quitar ubicación
          </button>
        )}
      </div>

      {error && <p className="mt-3 text-xs text-red-600">{error}</p>}
      <p className="mt-4 text-xs leading-5 text-slate-500">
        {regionName
          ? `Mostramos primero lo que está cerca de ${saved.municipio ? `${saved.municipio}, ` : ""}${regionName}. No guardamos tu posición exacta.`
          : "Elige una ubicación para ver primero lo más cercano."}
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Filtros (restringen los resultados)                                 */
/* ------------------------------------------------------------------ */

export function ProductFilters({
  locations,
  isCompare,
  onClose,
}: {
  locations: StoreLocation[];
  /** En la comparación los agotados se muestran por defecto. */
  isCompare: boolean;
  onClose?: () => void;
}) {
  const { sp, set } = useUrlState();
  const region = sp.get("region") ?? "";
  const regions = uniqueRegions(locations);
  const municipios = municipiosOf(locations, region);
  const soldOut = isCompare
    ? sp.get("agotados") !== "0"
    : sp.get("agotados") === "1";
  const hasFilters = ["region", "municipio", "domicilio", "agotados"].some(
    (k) => sp.get(k),
  );

  return (
    <div className="flex flex-col gap-6 rounded-2xl border border-slate-200 bg-white p-5">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-slate-900">Filtros</h3>
        {onClose && (
          <button type="button" onClick={onClose} aria-label="Cerrar filtros">
            <X className="size-4" />
          </button>
        )}
      </div>

      <fieldset>
        <legend className="text-sm font-semibold text-slate-700">
          Ubicación
        </legend>
        <div className="mt-3 flex flex-col gap-2">
          <select
            aria-label="Provincia"
            value={region}
            onChange={(e) =>
              set({ region: e.target.value || null, municipio: null })
            }
            className={selectClass}
          >
            <option value="">Todas las provincias</option>
            {regions.map((r) => (
              <option key={r.code} value={r.code}>
                {r.name}
              </option>
            ))}
          </select>
          <select
            aria-label="Municipio"
            value={sp.get("municipio") ?? ""}
            onChange={(e) => set({ municipio: e.target.value || null })}
            disabled={!region}
            className={selectClass}
          >
            <option value="">Todos los municipios</option>
            {municipios.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </div>
      </fieldset>

      <fieldset>
        <legend className="text-sm font-semibold text-slate-700">
          Opciones
        </legend>
        <div className="mt-3 flex flex-col gap-2">
          <label className="flex items-center gap-2 text-sm text-slate-600">
            <input
              type="checkbox"
              className="accent-slate-700"
              checked={sp.get("domicilio") === "1"}
              onChange={(e) =>
                set({ domicilio: e.target.checked ? "1" : null })
              }
            />
            Con domicilio
          </label>
          <label className="flex items-center gap-2 text-sm text-slate-600">
            <input
              type="checkbox"
              className="accent-slate-700"
              checked={soldOut}
              onChange={(e) =>
                set({
                  agotados: isCompare
                    ? e.target.checked
                      ? null
                      : "0"
                    : e.target.checked
                      ? "1"
                      : null,
                })
              }
            />
            Incluir agotados
          </label>
        </div>
      </fieldset>

      {hasFilters && (
        <button
          type="button"
          onClick={() =>
            set({
              region: null,
              municipio: null,
              domicilio: null,
              agotados: null,
            })
          }
          className="self-start text-sm font-medium text-slate-700 underline underline-offset-4"
        >
          Limpiar filtros
        </button>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Barra de resultados: total, orden, vista y panel móvil              */
/* ------------------------------------------------------------------ */

export function ResultsToolbar({
  total,
  noun,
  showSort,
  defaultSort,
  canSortByPrice,
  hasLocation,
  isCompare,
  locations,
  saved,
}: {
  total: number;
  noun: string;
  showSort: boolean;
  defaultSort: OfferSort;
  canSortByPrice: boolean;
  hasLocation: boolean;
  isCompare: boolean;
  locations: StoreLocation[];
  saved: SavedLocation;
}) {
  const { sp, set } = useUrlState();
  const [panelOpen, setPanelOpen] = useState(false);
  const requestedSort = (sp.get("orden") as OfferSort | null) ?? defaultSort;
  const sort =
    !canSortByPrice && requestedSort === "precio"
      ? "relevancia"
      : requestedSort;
  const view = sp.get("vista") === "mapa" ? "mapa" : "lista";

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-slate-900">
            {total
              ? `${total} ${noun}${hasLocation ? ", priorizando tu zona" : ""}`
              : "No encontramos resultados"}
          </p>
          {showSort && (
            <p className="mt-1 text-xs text-slate-500">
              Ordenar por{" "}
              <select
                value={sort}
                onChange={(e) =>
                  set({
                    orden:
                      e.target.value === defaultSort ? null : e.target.value,
                  })
                }
                className="bg-transparent font-medium text-slate-700"
              >
                {canSortByPrice && (
                  <option value="precio">Precio menor</option>
                )}
                <option value="cercania">Más cercanos</option>
                <option value="relevancia">Relevancia</option>
              </select>
            </p>
          )}
          {showSort && isCompare && total > 0 && !canSortByPrice && (
            <p className="mt-1 max-w-sm text-xs text-slate-500">
              Cada negocio muestra su precio en la moneda configurada, sin
              conversión.
            </p>
          )}
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setPanelOpen(true)}
            className="inline-flex items-center gap-2 rounded-full border border-slate-200 px-4 py-2 text-sm font-medium lg:hidden"
          >
            <SlidersHorizontal className="size-4" />
            Filtros
          </button>
          <div className="flex rounded-full border border-slate-200 p-1">
            <button
              type="button"
              onClick={() => set({ vista: null })}
              className={`rounded-full p-2 ${view === "lista" ? "bg-slate-900 text-white" : ""}`}
              aria-label="Vista de lista"
              aria-pressed={view === "lista"}
            >
              <List className="size-4" />
            </button>
            <button
              type="button"
              onClick={() => set({ vista: "mapa" })}
              className={`rounded-full p-2 ${view === "mapa" ? "bg-slate-900 text-white" : ""}`}
              aria-label="Vista de mapa"
              aria-pressed={view === "mapa"}
            >
              <MapIcon className="size-4" />
            </button>
          </div>
        </div>
      </div>

      {panelOpen && (
        <div className="fixed inset-0 z-60 flex bg-slate-950/30 p-5 lg:hidden">
          <div className="mt-auto flex max-h-full w-full flex-col gap-4 overflow-y-auto rounded-3xl bg-white p-4">
            <LocationSelector locations={locations} saved={saved} />
            <ProductFilters
              locations={locations}
              isCompare={isCompare}
              onClose={() => setPanelOpen(false)}
            />
          </div>
        </div>
      )}
    </>
  );
}
