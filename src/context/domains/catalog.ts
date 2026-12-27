import { createContext } from "react";
import type { AppState, Product } from "@/types/InitialStatus";

export interface CatalogPageData {
  products: Product[];
  totalCount: number;
  page: number;
  pageSize: number;
  hasMore: boolean;
}

export interface CatalogValue {
  /** Productos normalizados en la moneda seleccionada, para renderizado. */
  products: Product[];
  /** Datos originales sin conversión, fuente para mutaciones del carrito. */
  sourceProducts: Product[];
  categories: AppState["categories"];
  totalCount: number;
  hasMore: boolean;
  loadingMore: boolean;
  loadMore: () => Promise<void>;
  searchCatalog: (query: string, categoryId: string | null, onlyAvailable: boolean) => Promise<void>;
}

export const CatalogContext = createContext<CatalogValue>({
  products: [],
  sourceProducts: [],
  categories: [],
  totalCount: 0,
  hasMore: false,
  loadingMore: false,
  loadMore: async () => undefined,
  searchCatalog: async () => undefined,
});
