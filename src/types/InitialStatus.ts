import type { AppState } from "./domains/appState";

export * from "./domains";
export type { AppState } from "./domains/appState";

export const initialState: AppState = {
  id: 0,
  store_id: "",
  slug: "",
  name: "",

  description: "",
  category_type: "",
  color: "oklch(27.8% 0.033 256.848)",
  poster_url: "",
  banner_url: "",

  region: {
    region: "",
    region_name: "",
    municipality: "",
    country: "",
    country_name: "",
  },
  events: [],
  region_code: "",
  municipality: "",
  address: "",
  location: null,

  phone: null,
  email: "",
  social_links: [],
  contacts: [],
  order_config: {
    mode: "detailed",
  },
  edit: {
    catalog_layout: "classic",
    category_hidden: true,
    color_automatic: true,
    minimalista: false,
    view_news: false,
  },

  shipping_config: null,
  accept_orders_when_closed: true,

  products: [],
  categories: [],
  discount_codes: [],
  blogs: [],
  monedas: [],

  comentarios: {
    promedio: 0,
    total: 0,
    data: [],
  },

  horario: [],
  estadoHorario: {
    abierto: false,
    es_24h: false,
    cierra_en_minutos: null,
    abre_en_minutos: null,
    proximo_cierre: null,
    proxima_apertura: null,
  },

  active: true,
  verified: false,
  visitas: 0,
  productEnStock: false,

  cart_enabled: true,
  delivery_enabled: false,
  stock_enabled: false,
  marketing: false,
  login_enabled: false,
  local_enabled: false,
  code_promo_enabled: false,
  envios: [],
  plan_id: "trial",
  plan_expires_at: null,
  limit_value: 0,

  api_monedas: null,

  created_at: new Date().toISOString(),
  updated_at: null,

  isPremiumMember: false,
  cartActivityVersion: 0,
  afiliate: null,
  history: "",
  font: "Inter",
  reservas: false,
  top: false,
  compraUUID: "",
  Editor: "",
  CodePromo: false,
  limite: 0,
};
