import { createContext } from "react";
import type { Dispatch, SetStateAction } from "react";

export interface StoreUiValue {
  cartOpen: boolean;
  setCartOpen: Dispatch<SetStateAction<boolean>>;
}

export const StoreUiContext = createContext<StoreUiValue>({
  cartOpen: false,
  setCartOpen: () => undefined,
});
