export type ProductOffer = {
  product_id: string;
  title: string;
  group_key: string;
  store_id: string;
  store_name: string;
  store_url: string | null;
  municipio: string | null;
  region_code: string | null;
  region_name: string | null;
  country_code: string | null;
  variant_id: string | null;
  variant_label: string | null;
  variant_attributes: Record<string, unknown> | null;
  variant_image: string | null;
  price: number | null;
  old_price: number | null;
  currency: string | null;
  /** Precio convertido a la moneda de comparación (null si el negocio no tiene esa moneda). */
  price_cmp: number | null;
  /** Precio comparable más bajo entre las ofertas del mismo grupo. */
  group_min_price: number | null;
  is_premium: boolean | null;
  available: boolean;
  domicilio: boolean | null;
  envios: string | null;
  /** 0 mismo municipio · 1 misma provincia · 2 mismo país · 3 otro · null sin ubicación. */
  proximity: number | null;
  distance_km: number | null;
  rating: number | null;
  rating_count: number;
  store_count: number;
  sim: number;
  rank_score: number;
};

export type SearchFilters = {
  q?: string;
  country?: string;
  /** Filtro estricto. */
  region?: string;
  municipio?: string;
  /** Ubicación del usuario: solo prioriza, no excluye. */
  nearRegion?: string;
  nearMunicipio?: string;
  domicilio?: boolean;
  includeSoldOut?: boolean;
  currency?: string;
  minSim?: number;
};

export type OfferSort = "relevancia" | "precio" | "cercania";

export type StoreLocation = {
  country_code: string | null;
  region_code: string;
  region_name: string;
  municipio: string;
  stores: number;
};

export type SavedLocation = { region?: string; municipio?: string };

export type RawParams = Record<string, string | string[] | undefined>;
export type Params = Record<string, string | undefined>;
