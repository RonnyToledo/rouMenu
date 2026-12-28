import type {
  Product, Category, Current, DiscountCode, Blog, StoreEvent, StoreComments,
  ScheduleEntry, EstadoHorario, RegionInterface, LocationInterface, SocialLink,
  Contact, Sends, EditInterface, ShippingConfig, OrderConfig,
} from "./domains";

export * from "./domains";

export interface AppState {
  /* Identificación */
  id: number;
  store_id: string;
  slug: string;
  name: string | null;

  /* Información general */
  description: string | null;
  category_type: string | null;
  color: string | null;
  poster_url: string | null;
  banner_url: string | null;

  /* Ubicación */
  region: RegionInterface;
  region_code: string | null;
  municipality: string | null;
  address: string | null;
  location?: LocationInterface | null;

  /* Contacto */
  phone: number | null;
  email: string | null;
  social_links: SocialLink[];
  contacts: Contact[];

  /* Configuración */
  edit: EditInterface;
  shipping_config: ShippingConfig;
  accept_orders_when_closed: boolean;

  /* Catálogo */
  products: Product[];
  categories: Category[];
  discount_codes: DiscountCode[];
  blogs: Blog[];
  monedas: Current[];

  /* Comentarios */
  comentarios: StoreComments;
  events: StoreEvent[];

  /* Horarios */
  horario: ScheduleEntry[];
  estadoHorario: EstadoHorario;

  /* Funciones y estado de la tienda */
  active: boolean;
  verified: boolean;
  visitas: number;
  productEnStock: boolean;

  /* Opciones comerciales */
  cart_enabled: boolean;
  delivery_enabled: boolean;
  stock_enabled: boolean;
  marketing: boolean;
  login_enabled: boolean;
  local_enabled: boolean;
  code_promo_enabled: boolean;
  envios: Sends[];
  /* Plan */
  plan_id: string;
  plan_expires_at: string | null;
  limit_value: number | null;

  /* Monedas */
  api_monedas: string | null;
  order_config: OrderConfig;
  /* Fechas */
  created_at: string | null;
  updated_at: string | null;

  /* Datos calculados o exclusivos del frontend */
  isPremiumMember?: boolean;
  cartActivityVersion?: number;
  afiliate?: string | null;
  history?: string | null;
  font?: string;
  reservas?: boolean;
  top?: boolean;
  compraUUID?: string;
  Editor?: string;
  CodePromo?: boolean;
  limite?: number;
}

/* ─────────────────────────────────────────────
   ESTADO INICIAL
───────────────────────────────────────────── */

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
