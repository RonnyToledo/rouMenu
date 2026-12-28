import { createContext } from "react";
import type { Product } from "@/types/domains/catalog";

export interface CompareValue {
  ids: string[];
  products: Product[];
  toggle: (productId: string) => void;
  setSlot: (index: 0 | 1, productId: string | null) => void;
  swap: () => void;
  clear: () => void;
}

export const CompareContext = createContext<CompareValue>({
  ids: [],
  products: [],
  toggle: () => undefined,
  setSlot: () => undefined,
  swap: () => undefined,
  clear: () => undefined,
});
