import { createContext } from "react";
import type { Product } from "@/types/domains/catalog";

export interface CartValue {
  lines: Product[];
  sourceLines: Product[];
  totalItems: number;
  hydrated: boolean;
  hydrationError: string | null;
  purchaseUuid: string;
  add: (product: Product) => void;
  setQuantity: (productId: string, variantId: string | null, quantity: number, sourceProduct?: Product) => void;
  getQuantity: (productId: string, variantId?: string | null) => number;
  clear: () => void;
  setPurchaseUuid: (uuid: string) => void;
}

export const CartContext = createContext<CartValue>({
  lines: [],
  sourceLines: [],
  totalItems: 0,
  hydrated: false,
  hydrationError: null,
  purchaseUuid: "",
  add: () => undefined,
  setQuantity: () => undefined,
  getQuantity: () => 0,
  clear: () => undefined,
  setPurchaseUuid: () => undefined,
});
