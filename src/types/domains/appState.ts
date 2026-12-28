import type { Product, Category } from "./catalog";
import type { Current } from "./pricing";
import type { DiscountCode } from "./discount";
import type { Blog } from "./content";
import type { StoreComments } from "./reviews";
import type { ScheduleEntry, EstadoHorario } from "./schedule";
import type {
  RegionInterface,
  LocationInterface,
  SocialLink,
  Contact,
  Sends,
  EditInterface,
  StoreEvent,
  ShippingConfig,
  OrderConfig,
} from "./store";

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
