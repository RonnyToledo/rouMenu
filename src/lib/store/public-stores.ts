import "server-only";

/**
 * Vista `stores` (Supabase) — contrato usado por el frontend.
 *
 * Base real en tabla `stores`:
 * - id_uuid        -> UUID
 * - slug           -> sitioweb        (dominio: nunca null)
 * - name           -> name
 * - category_type  -> tipo
 * - municipality   -> municipio
 * - poster_url     -> urlPoster
 * - banner_url     -> banner
 * - plan_expires_at-> plan_vence
 * - region_code    -> region
 * - delivery_enabled -> domicilio
 * - verified       -> verified         (NOT NULL DEFAULT false)
 * - active         -> active
 *
 * La vista puede exponer columnas adicionales; aquí modelamos las que
 * consume el frontend y normalizamos nulls en frontera.
 */

export type PublicStoreRow = {
  UUID: string;
  name: string | null;
  sitioweb: string;
  tipo: string | null;
  municipio: string | null;
  urlPoster: string | null;
  banner: string | null;
  verified: boolean;
  active: boolean;
  plan_vence: string | null;
  region: string | null;
  description: string | null;
  visitas: number | null;
  domicilio: boolean;
};

export type PublicStoreListItem = Pick<
  PublicStoreRow,
  | "UUID"
  | "name"
  | "sitioweb"
  | "tipo"
  | "municipio"
  | "urlPoster"
  | "banner"
  | "verified"
>;

const STORE_ID_PATTERN = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export function isValidStoreId(id: unknown): id is string {
  return typeof id === "string" && STORE_ID_PATTERN.test(id);
}

export function isPublicStoreActive(
  store:
    | (Pick<PublicStoreRow, "active" | "plan_vence"> & {
        plan_expires_at?: string | null;
      })
    | {
        active?: boolean | null;
        plan_vence?: string | null;
        plan_expires_at?: string | null;
      }
    | null
    | undefined,
  now = Date.now(),
) {
  const planExpiry =
    (store as { plan_expires_at?: string | null } | null | undefined)
      ?.plan_expires_at ?? store?.plan_vence ?? null;

  return Boolean(
    store?.active && (!planExpiry || new Date(planExpiry).getTime() > now),
  );
}

type RawPublicStore = Record<string, unknown>;

function str(value: unknown): string | null {
  return typeof value === "string" ? value : null;
}

function bool(value: unknown, fallback = false): boolean {
  return typeof value === "boolean" ? value : fallback;
}

export function normalizePublicStoreListItem(
  raw: RawPublicStore,
): PublicStoreListItem | null {
  const UUID = str(raw.UUID) ?? str(raw.id_uuid);
  const sitioweb = str(raw.sitioweb) ?? str(raw.slug);
  if (!UUID || !sitioweb) return null;
  return {
    UUID,
    name: str(raw.name),
    sitioweb,
    tipo: str(raw.tipo) ?? str(raw.category_type),
    municipio: str(raw.municipio) ?? str(raw.municipality),
    urlPoster: str(raw.urlPoster) ?? str(raw.poster_url),
    banner: str(raw.banner) ?? str(raw.banner_url),
    verified: bool(raw.verified),
  };
}

export function normalizePublicStoreRow(
  raw: RawPublicStore,
): PublicStoreRow | null {
  const base = normalizePublicStoreListItem(raw);
  if (!base) return null;
  return {
    ...base,
    active: bool(raw.active, true),
    plan_vence: str(raw.plan_vence) ?? str(raw.plan_expires_at),
    region: str(raw.region) ?? str(raw.region_code),
    description: str(raw.description),
    visitas: typeof raw.visitas === "number" ? raw.visitas : null,
    domicilio: bool(raw.domicilio) || bool(raw.delivery_enabled),
  };
}
