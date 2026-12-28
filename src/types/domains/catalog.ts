import type { ComentGeneral } from "./reviews";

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
  product_count?: number;

  visitas?: number;
  created_at?: string | null;
}