"use client";

import Map, { Marker } from "react-map-gl/maplibre";
import "maplibre-gl/dist/maplibre-gl.css";
import { Navigation } from "lucide-react";
import StorePin from "./StorePin";
import { MAP_STYLES, MAP_WORKER_URL, type MapTheme } from "./mapConfig";

type StoreMapProps = {
  latitude: number;
  longitude: number;
  height?: number;
  zoom?: number;
  theme?: MapTheme;
  /** Permite mover/zoom del mapa. Por defecto es solo lectura. */
  interactive?: boolean;
  /** Botón "Cómo llegar" (abre la app de mapas del dispositivo). */
  showDirections?: boolean;
  className?: string;
};

export default function StoreMap({
  latitude,
  longitude,
  height = 220,
  zoom = 16,
  theme = "light",
  interactive = false,
  showDirections = true,
  className = "",
}: StoreMapProps) {
  return (
    <div
      className={`relative overflow-hidden rounded-xl border border-border ${className}`}
      style={{ height }}
    >
      <Map
        key={`${latitude},${longitude}`}
        initialViewState={{ latitude, longitude, zoom }}
        mapStyle={MAP_STYLES[theme]}
        workerUrl={MAP_WORKER_URL}
        interactive={interactive}
        attributionControl={{ compact: true }}
        style={{ width: "100%", height: "100%" }}
      >
        <Marker latitude={latitude} longitude={longitude} anchor="bottom">
          <StorePin />
        </Marker>
      </Map>

      {showDirections && (
        <a
          href={`https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}`}
          target="_blank"
          rel="noopener noreferrer"
          className="absolute left-2 top-2 z-10 inline-flex items-center gap-1.5 rounded-full border border-border bg-card/90 px-3 py-1.5 text-xs font-medium text-foreground shadow-sm backdrop-blur-md transition-colors hover:bg-accent/60"
        >
          <Navigation className="size-3.5" />
          Cómo llegar
        </a>
      )}
    </div>
  );
}
