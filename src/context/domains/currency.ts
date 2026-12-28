import { createContext } from "react";
import type { Product, ProductVariant } from "@/types/domains/catalog";
import type { Current } from "@/types/domains/pricing";

export interface CurrencyValue {
  currencies: Current[];
  selectedCurrencyId: number | null;
  selectedCurrency: Current | null;
  selectCurrency: (id: number) => void;
  convertProduct: (product: Product) => Product;
  convertVariant: (variant: ProductVariant, sourceCurrencyId: number | null) => ProductVariant;
}

export const CurrencyContext = createContext<CurrencyValue>({
  currencies: [],
  selectedCurrencyId: null,
  selectedCurrency: null,
  selectCurrency: () => undefined,
  convertProduct: (product) => product,
  convertVariant: (variant) => variant,
});
