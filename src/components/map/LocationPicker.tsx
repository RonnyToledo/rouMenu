"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import Map, { Marker, type MapRef } from "react-map-gl/maplibre";
import "maplibre-gl/dist/maplibre-gl.css";
import { Loader2, LocateFixed, MapPin, Search, X } from "lucide-react";
import StorePin from "./StorePin";
import {
  DEFAULT_CENTER,
  DEFAULT_ZOOM,
  GEOCODER_URL,
  MAP_STYLES,
  MAP_WORKER_URL,
  type MapTheme,
} from "./mapConfig";

export type LocationValue = { latitude: number; longitude: number };
/** `label` es una dirección sugerida cuando el usuario elige un resultado de la búsqueda. */
export type LocationMeta = { label?: string };

type LocationPickerProps = {
  value: LocationValue | null;
  onChange: (value: LocationValue | null, meta?: LocationMeta) => void;
  height?: number;
  theme?: MapTheme;
  defaultCenter?: LocationValue;
  defaultZoom?: number;
  geocoderUrl?: string;
  className?: string;
};

/* ── Photon ── */

type PhotonFeature = {
  geometry: { coordinates: [number, number] };
  properties: {
    osm_id?: number;
    osm_type?: string;
    name?: string;
    street?: string;
    housenumber?: string;
    district?: string;
    city?: string;
    state?: string;
    country?: string;
  };
};

type SearchResult = {
  id: string;
  title: string;
  subtitle: string;
  label: string;
  lat: number;
  lng: number;
};

function toResult(f: PhotonFeature, i: number): SearchResult {
  const p = f.properties;
  const [lng, lat] = f.geometry.coordinates;
  const street = [p.street, p.housenumber].filter(Boolean).join(" ");
  const title = p.name || street || p.city || p.state || "Lugar";
  const parts = [street, p.district, p.city, p.state, p.country].filter(
    (v): v is string => Boolean(v) && v !== title,
  );
  const subtitle = Array.from(new Set(parts)).join(", ");
  return {
    id: `${p.osm_type ?? "x"}${p.osm_id ?? i}-${i}`,
    title,
    subtitle,
    label: [title, subtitle].filter(Boolean).join(", "),
    lat,
    lng,
  };
}

/* ── Componente ── */

export default function LocationPicker({
  value,
  onChange,
  height = 360,
  theme = "light",
  defaultCenter = DEFAULT_CENTER,
  defaultZoom = DEFAULT_ZOOM,
  geocoderUrl = GEOCODER_URL,
  className = "",
}: LocationPickerProps) {
  const listId = useId();
  const mapRef = useRef<MapRef>(null);
  const centered = useRef(Boolean(value));

  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [settled, setSettled] = useState<{
    q: string;
    results: SearchResult[];
    error: boolean;
  }>({ q: "", results: [], error: false });
  const [locating, setLocating] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);

  // Estado derivado de la búsqueda (sin setState síncrono en efectos)
  const q = query.trim();
  const active = open && q.length >= 3;
  const loading = active && settled.q !== q;
  const results = active && settled.q === q ? settled.results : [];
  const searchError = active && settled.q === q && settled.error;

  // Búsqueda con debounce y cancelación
  useEffect(() => {
    if (!active) return;
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      try {
        const params = new URLSearchParams({ q, limit: "5" });
        const c = mapRef.current?.getCenter();
        if (c) {
          // sesga los resultados hacia la zona que se está viendo
          params.set("lat", String(c.lat));
          params.set("lon", String(c.lng));
        }
        const res = await fetch(`${geocoderUrl}?${params}`, {
          signal: ctrl.signal,
        });
        if (!res.ok) throw new Error(String(res.status));
        const data: { features?: PhotonFeature[] } = await res.json();
        setSettled({
          q,
          results: (data.features ?? []).map(toResult),
          error: false,
        });
      } catch {
        if (!ctrl.signal.aborted) setSettled({ q, results: [], error: true });
      }
    }, 400);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [active, q, geocoderUrl]);

  // Si el valor llega después de montar (carga asíncrona), centra una sola vez
  useEffect(() => {
    if (value && !centered.current && mapRef.current) {
      centered.current = true;
      mapRef.current.jumpTo({
        center: [value.longitude, value.latitude],
        zoom: 16,
      });
    }
  }, [value]);

  const place = useCallback(
    (v: LocationValue, opts?: { zoom?: number; label?: string }) => {
      centered.current = true;
      setNotice(null);
      onChange(v, opts?.label ? { label: opts.label } : undefined);
      const map = mapRef.current;
      if (map) {
        map.flyTo({
          center: [v.longitude, v.latitude],
          zoom: opts?.zoom ?? Math.max(map.getZoom(), 16),
          duration: 700,
        });
      }
    },
    [onChange],
  );

  const selectResult = (r: SearchResult) => {
    setQuery(r.label);
    setOpen(false);
    place({ latitude: r.lat, longitude: r.lng }, { label: r.label });
  };

  const locate = () => {
    if (!navigator.geolocation) {
      setNotice("Tu navegador no permite usar la ubicación");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        place(
          { latitude: pos.coords.latitude, longitude: pos.coords.longitude },
          { zoom: 17 },
        );
      },
      () => {
        setLocating(false);
        setNotice("No pudimos obtener tu ubicación");
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  const hint =
    notice ??
    (value
      ? "Arrastra el pin para ajustar"
      : "Toca el mapa para marcar la ubicación");

  return (
    <div className={className}>
      <div
        className="relative overflow-hidden rounded-2xl border border-border bg-card shadow-sm"
        style={{ height }}
      >
        <Map
          ref={mapRef}
          initialViewState={{
            latitude: value?.latitude ?? defaultCenter.latitude,
            longitude: value?.longitude ?? defaultCenter.longitude,
            zoom: value ? 16 : defaultZoom,
          }}
          mapStyle={MAP_STYLES[theme]}
          workerUrl={MAP_WORKER_URL}
          cursor="crosshair"
          dragRotate={false}
          attributionControl={{ compact: true }}
          style={{ width: "100%", height: "100%" }}
        >
          {value && (
            <Marker
              latitude={value.latitude}
              longitude={value.longitude}
              anchor="bottom"
              draggable
              style={{ cursor: "grab" }}
              onDragStart={() => setDragging(true)}
              onDragEnd={(e) => {
                setDragging(false);
                centered.current = true;
                onChange({ latitude: e.lngLat.lat, longitude: e.lngLat.lng });
              }}
            >
              <StorePin dragging={dragging} />
            </Marker>
          )}
        </Map>

        {/* Buscador */}
        <div className="absolute inset-x-3 top-3 z-10">
          <div className="flex h-11 items-center gap-2 rounded-full border border-border bg-card px-4 shadow-sm">
            <Search className="size-4 shrink-0 text-muted-foreground" />
            <input
              type="text"
              role="combobox"
              aria-expanded={active}
              aria-controls={listId}
              aria-autocomplete="list"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setOpen(true);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" && results[0]) {
                  e.preventDefault();
                  selectResult(results[0]);
                }
                if (e.key === "Escape") setOpen(false);
              }}
              placeholder="Busca un lugar o dirección…"
              className="min-w-0 flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
            />
            {loading ? (
              <Loader2 className="size-4 shrink-0 animate-spin text-muted-foreground" />
            ) : query ? (
              <button
                type="button"
                aria-label="Borrar búsqueda"
                onClick={() => {
                  setQuery("");
                  setOpen(false);
                }}
                className="grid size-6 shrink-0 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-accent/60 hover:text-foreground"
              >
                <X className="size-3.5" />
              </button>
            ) : null}
          </div>

          {active && (
            <ul
              id={listId}
              role="listbox"
              className="mt-2 max-h-64 overflow-y-auto rounded-2xl border border-border bg-card p-1.5 shadow-lg"
            >
              {loading ? (
                <li className="px-3 py-2 text-xs text-muted-foreground">
                  Buscando…
                </li>
              ) : searchError ? (
                <li className="px-3 py-2 text-xs text-muted-foreground">
                  No se pudo buscar ahora. Toca el mapa para marcar la
                  ubicación.
                </li>
              ) : results.length === 0 ? (
                <li className="px-3 py-2 text-xs text-muted-foreground">
                  Sin resultados. Prueba con otro nombre o marca el punto en el
                  mapa.
                </li>
              ) : (
                results.map((r) => (
                  <li key={r.id} role="option" aria-selected={false}>
                    <button
                      type="button"
                      onClick={() => selectResult(r)}
                      className="flex w-full items-center gap-3 rounded-xl px-2 py-1.5 text-left transition-colors hover:bg-accent/60"
                    >
                      <span className="grid size-8 shrink-0 place-items-center rounded-full border border-border bg-background text-muted-foreground">
                        <MapPin className="size-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium text-foreground">
                          {r.title}
                        </span>
                        {r.subtitle && (
                          <span className="block truncate text-xs text-muted-foreground">
                            {r.subtitle}
                          </span>
                        )}
                      </span>
                    </button>
                  </li>
                ))
              )}
            </ul>
          )}
        </div>

        {/* Pista */}
        <p className="pointer-events-none absolute bottom-3 left-3 z-10 max-w-[calc(100%-5rem)] truncate rounded-full border border-border bg-card/90 px-3 py-1.5 text-xs text-muted-foreground shadow-sm backdrop-blur-md">
          {hint}
        </p>

        {/* Usar mi ubicación */}
        <button
          type="button"
          onClick={locate}
          disabled={locating}
          aria-label="Usar mi ubicación"
          className="absolute bottom-8 right-3 z-10 grid size-11 place-items-center rounded-full border border-border bg-card text-foreground shadow-sm transition-colors hover:bg-accent/60 disabled:opacity-60"
        >
          {locating ? (
            <Loader2 className="size-5 animate-spin" />
          ) : (
            <LocateFixed className="size-5" />
          )}
        </button>
      </div>

      {/* Pie: coordenadas + quitar */}
      <div className="mt-2 flex items-center justify-between gap-2 px-1 text-xs text-muted-foreground">
        <span>
          {value
            ? `${value.latitude.toFixed(5)}, ${value.longitude.toFixed(5)}`
            : "Sin ubicación seleccionada"}
        </span>
        {value && (
          <button
            type="button"
            onClick={() => onChange(null)}
            className="rounded-full px-2 py-1 font-medium text-foreground transition-colors hover:bg-accent/60"
          >
            Quitar ubicación
          </button>
        )}
      </div>
    </div>
  );
}
