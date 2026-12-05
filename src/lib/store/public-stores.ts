import "server-only";

/**
 * Vista `public_stores` (Supabase) — contrato usado por el frontend.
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

const STORE_ID_PATTERN =
  /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export function isValidStoreId(id: unknown): id is string {
  return typeof id === "string" && STORE_ID_PATTERN.test(id);
}

export function isPublicStoreActive(
  store:
    | Pick<PublicStoreRow, "active" | "plan_vence">
    | { active?: boolean | null; plan_vence?: string | null }
    | null
    | undefined,
  now = Date.now(),
) {
  return Boolean(
    store?.active &&
      (!store.plan_vence || new Date(store.plan_vence).getTime() > now),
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
  const UUID = str(raw.UUID);
  const sitioweb = str(raw.sitioweb);
  if (!UUID || !sitioweb) return null;
  return {
    UUID,
    name: str(raw.name),
    sitioweb,
    tipo: str(raw.tipo),
    municipio: str(raw.municipio),
    urlPoster: str(raw.urlPoster),
    banner: str(raw.banner),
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
    plan_vence: str(raw.plan_vence),
    region: str(raw.region),
    description: str(raw.description),
    visitas: typeof raw.visitas === "number" ? raw.visitas : null,
    domicilio: bool(raw.domicilio),
  };
}
