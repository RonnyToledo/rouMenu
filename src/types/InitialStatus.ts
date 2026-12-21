export const DIA_NOMBRES = [
  "Domingo",
  "Lunes",
  "Martes",
  "Miercoles",
  "Jueves",
  "Viernes",
  "Sabado",
] as const;

export type DiaNombre = (typeof DIA_NOMBRES)[number];

export interface QuantityDiscount {
  id: number;
  min_qty: number;
  max_qty: number | null;
  type: "percentage" | "fixed" | "quantity";
  value: number;
}

/* ─────────────────────────────────────────────
   PRODUCTOS Y VARIANTES
───────────────────────────────────────────── */

export type ForcePriceMode = "default" | "fixed" | "disabled";

export interface ForcePriceConfig {
  mode: ForcePriceMode;
  value?: number;
}

export type ForcePriceMap = Record<string, ForcePriceConfig>;

export interface ProductVariant {
  id: string;
  product_id: string;
  label: string | null;
  attributes: Record<string, string | number | boolean>;

  price: number;
  old_price: number;
  purchase_price: number;
  basePrice: number;

  stock: number;
  image: string | null;
  color: string | null;

  default_variant: boolean;
  force_price?: ForcePriceMap;

  packaging: number | null;
  sold_out?: boolean | null;
  secondary_images?: string[] | null;

  created_at: string;
  updated_at: string;

  quantity_discounts?: QuantityDiscount[];

  /** Propiedad calculada exclusivamente en el cliente. */
  currencyDisabled?: boolean;

  Cant: number;
}

export interface Product {
  id: number;
  product_id: string;
  store_id: string | null;
  category_id: string | null;
  comparar: boolean;
  title: string;
  description: string | null;
  characteristics: string[];

  favorite: boolean | null;
  visible: boolean;
  for_sale: boolean | null;

  default_currency_id: number | null;

  sort_order: number | null;
  span: boolean | null;
  visitas: number;

  created_at: string;
  updated_at: string | null;
  publish_at: string | null;

  info_sections?: InfoSections[];

  variants: ProductVariant[];
  selected_variant: ProductVariant;

  variants_count?: number;
  combos?: CombosInterface[];
  coment: ComentGeneral;

  /** Propiedades de interfaz, no columnas de products. */
  Cant?: number;
}

export interface CombosInterface {
  category_id: string | null;
  image: string;
  price: number;
  stock: number;
  title: string;
  for_sale: boolean;
  old_price: number;
  product_id: string;
}

export interface InfoSections {
  content?: string;
  id?: string;
  label?: string;
  icon?: string;
  order?: number;
}

/* ─────────────────────────────────────────────
   CATEGORÍAS
───────────────────────────────────────────── */

export interface Category {
  id: string;
  store_id: string;

  name?: string | null;
  description?: string | null;

  sort_order?: number | null;
  image_url?: string | null;

  is_substore: boolean | null;
  active: boolean | null;
  premium: boolean | null;

  visitas?: number;
  created_at?: string | null;
}

/* ─────────────────────────────────────────────
   MONEDAS
───────────────────────────────────────────── */

export interface Current {
  id: number;
  valor: number;
  nombre: string;
  ui_store: string | null;
  defecto: boolean;
}

/* ─────────────────────────────────────────────
   DESCUENTOS
───────────────────────────────────────────── */

export interface DiscountCode {
  id: number;
  code: string | null;
  discount: number | null;
  expires_at: string;
  store_id: string | null;
  visits?: number | null;
}

/* ─────────────────────────────────────────────
   HORARIOS
───────────────────────────────────────────── */

export interface Turno {
  id: number;
  open: boolean;

  apertura: string; // "HH:MM:SS"
  cierre: string; // "HH:MM:SS"
  es_24h: boolean;
  cruza_medianoche: boolean;
}

export interface ScheduleEntry {
  dia: number;
  nombre: DiaNombre;
  fecha: string; // "YYYY-MM-DD"
  turnos: Turno[];
}

export interface EstadoHorario {
  abierto: boolean;
  es_24h: boolean;
  cierra_en_minutos: number | null;
  abre_en_minutos: number | null;
  proximo_cierre: string | null; // "HH:MM"
  proxima_apertura: string | null; // "HH:MM"
}

/* ─────────────────────────────────────────────
   COMENTARIOS
───────────────────────────────────────────── */

export interface StarDistribution {
  "0": number;
  "1": number;
  "2": number;
  "3": number;
  "4": number;
  "5": number;
}

export interface ComentGeneral {
  porEstrellas: StarDistribution;
  promedio: number;
  total: number;
}

export interface ProductComment {
  id: number;
  comment: string | null;
  rating: number | null;
  created_at: string;
  user_id: string | null;
}

export interface StoreComment {
  id: string;
  comment: string;
  rating: number;
  created_at: string;
  user_id: string;
  user_name: string | null;
  avatar_url: string | null;
}
export type Estrella = "0" | "1" | "2" | "3" | "4" | "5";
export type PorEstrellas = Record<Estrella, number>;
export interface StoreComments {
  promedio: number;
  total: number;
  data: StoreComment[];
  porEstrellas?: PorEstrellas;
}

/* ─────────────────────────────────────────────
   BLOGS
───────────────────────────────────────────── */

export interface Blog {
  id: number;
  ui_store: string;
  slug: string | null;
  title: string | null;
  image: string | null;
  description: string | null;
  abstract: string | null;
  created_at: string | null;
  published: boolean;
  publish_at: string | null;
  visits: number | null;
  next: string | null;
  former: string | null;
}

/* ─────────────────────────────────────────────
   UBICACIÓN Y CONTACTO
───────────────────────────────────────────── */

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

/* ─────────────────────────────────────────────
   ESTADO PRINCIPAL
───────────────────────────────────────────── */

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
  /** Zona IANA de la tienda; nunca depende de la zona del dispositivo. */
  timezone_name?: string | null;
  /** Instante UTC de referencia emitido por el servidor al cargar la tienda. */
  server_now?: string | null;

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
  feature_flags?: {
    stock_alerts: boolean;
    product_comparison: boolean;
  };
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
  timezone_name: "America/Havana",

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
  feature_flags: {
    stock_alerts: false,
    product_comparison: false,
  },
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
