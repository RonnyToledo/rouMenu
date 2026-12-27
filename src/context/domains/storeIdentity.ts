import { createContext } from "react";

export interface StoreIdentityValue {
  storeId: string;
  slug: string;
  name: string | null;
  active: boolean;
  verified: boolean;
}

export const StoreIdentityContext = createContext<StoreIdentityValue>({
  storeId: "",
  slug: "",
  name: "",
  active: false,
  verified: false,
});
