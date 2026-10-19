import { cookies } from "next/headers";
import type { SavedLocation } from "@/types/fuse-product";

export const LOCATION_COOKIES = {
  region: "rm_region",
  municipio: "rm_mun",
} as const;

/**
 * Ubicación que el usuario eligió (o detectó) para priorizar resultados.
 * Solo guarda provincia y municipio, nunca coordenadas.
 * Leer cookies vuelve dinámica la página que lo use.
 */
export async function getSavedLocation(): Promise<SavedLocation> {
  const jar = await cookies();
  const region = jar.get(LOCATION_COOKIES.region)?.value;
  const municipio = jar.get(LOCATION_COOKIES.municipio)?.value;
  return {
    region: region || undefined,
    municipio: region && municipio ? municipio : undefined,
  };
}
