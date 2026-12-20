"use server";

import { cookies } from "next/headers";
// ⚠️ Ajusta al helper SSR de tu proyecto.
import { createPublicSupabaseClient } from "@/lib/core/supabase-server";
import { LOCATION_COOKIES } from "./location";

const MAX_AGE = 60 * 60 * 24 * 180; // 180 días

function clean(v?: string | null) {
  const s = v?.trim();
  return s && s.length <= 80 ? s : undefined;
}

/** Guarda (o borra, si no hay provincia) la ubicación preferida del usuario. */
export async function saveLocation(loc: {
  region?: string | null;
  municipio?: string | null;
}) {
  const jar = await cookies();
  const region = clean(loc.region);
  const municipio = clean(loc.municipio);
  const opts = { path: "/", maxAge: MAX_AGE, sameSite: "lax" as const };

  if (!region) {
    jar.delete(LOCATION_COOKIES.region);
    jar.delete(LOCATION_COOKIES.municipio);
    return;
  }
  jar.set(LOCATION_COOKIES.region, region, opts);
  if (municipio) jar.set(LOCATION_COOKIES.municipio, municipio, opts);
  else jar.delete(LOCATION_COOKIES.municipio);
}

/**
 * Convierte coordenadas en la provincia más cercana y la guarda.
 * Las coordenadas se usan solo en esta llamada: no se almacenan.
 */
export async function locateUser(lat: number, lng: number) {
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  if (Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;

  const supabase = createPublicSupabaseClient();
  const { data, error } = await supabase.rpc("nearest_region", {
    p_lat: lat,
    p_lng: lng,
  });
  if (error || !data?.length) return null;

  const row = data[0] as {
    region_code: string;
    name: string;
    country_code: string;
    distance_km: number;
  };
  await saveLocation({ region: row.region_code });
  return row;
}
