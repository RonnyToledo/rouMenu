export interface LocationInterface {
  latitude?: number;
  longitude?: number;
  [key: string]: unknown;
}

export interface RegionInterface {
  region: string;
  region_name: string;
  municipality: string | null;
  country: string | null;
  country_name: string | null;
}

export interface SocialLink {
  tipo: "insta" | "face" | "twitter" | "linkedin" | string;
  url: string;
  user?: string;
}

export interface Contact {
  tipo: "wa" | "cell" | "mail" | string;
  url: string;
}
export interface Sends {
  lugar: string;
  precio: number;
}

/* ─────────────────────────────────────────────
   CONFIGURACIÓN DE LA TIENDA
───────────────────────────────────────────── */

export interface EditInterface {
  catalog_layout: string;
  category_hidden: boolean;
  color_automatic: boolean;
  minimalista: boolean;
  view_news: boolean;
}
export type StoreEvent = {
  id: string;
  store_id: string;
  title: string;
  slug: string;
  description: string | null;
  cover_image: string | null;
  location: string | null;
  event_url: string | null;
  starts_at: string;
  ends_at: string | null;
  status: "published";
  created_at: string;
  updated_at: string;
};
export interface OrderConfig {
  mode: "quick" | "detailed";
}

/**
 * shipping_config se almacena actualmente como TEXT
 * en public.stores. Puede contener JSON serializado.
 */
export type ShippingConfig = string | null;