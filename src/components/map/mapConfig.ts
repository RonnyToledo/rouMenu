export const MAP_STYLES = {
  light: "https://tiles.openfreemap.org/styles/positron",
  dark: "https://tiles.openfreemap.org/styles/dark",
} as const;

export const MAP_WORKER_URL = "/maplibre/maplibre-gl-worker.mjs";

export type MapTheme = keyof typeof MAP_STYLES;

export const DEFAULT_CENTER = {
  latitude: 21.8,
  longitude: -79.5,
};

export const DEFAULT_ZOOM = 5.5;

export const GEOCODER_URL = "https://photon.komoot.io/api/";
