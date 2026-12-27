"use client";
// MyContextProvider.tsx
import React, {
  createContext,
  useReducer,
  ReactNode,
  Dispatch,
  useMemo,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { reducerStore, AppAction } from "@/reducer/reducerGeneral";
import { AppState, initialState, Product } from "../types/InitialStatus";
import SitioRealtime from "@/components/catalogo_UI/General/RealTime";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { loadCartFromIDB } from "@/lib/cart/indexedDBCart";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { DrawerProvider } from "@/components/catalogo_UI/General/DrawerComponent";
import Header from "@/components/catalogo_UI/General/Header";
import CatalogDock from "@/components/catalogo_UI/General/CatalogDock";
import DrawerCart from "@/components/catalogo_UI/General/DrawerCart";
import { getSalesAgentTier } from "@/lib/agent/sales-agent";
import { supabase } from "@/lib/core/supabase";
import { decodeShareCart } from "@/lib/cart/shareCart";
import { DomainContextsProvider } from "@/context/domainContexts";

interface ContextType {
  store: AppState;
  dispatchStore: Dispatch<AppAction>;
  cartHydrated: boolean;
  cartHydrationError: string | null;
}

export const MyContext = createContext<ContextType>({
  store: initialState,
  dispatchStore: () => null,
  cartHydrated: false,
  cartHydrationError: null,
});

interface MyProviderProps {
  children: ReactNode;
  storeSSD: AppState;
  color: string;
}

export default function MyProvider({
  children,
  storeSSD,
  color,
}: MyProviderProps) {
  const storeArreglado = storeSSD ?? initialState;
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const afiliate = searchParams.get("afiliate");
  const raw = searchParams.get("cart");
  const generalRef = useRef<HTMLDivElement>(null);
  const [hydratedShop, setHydratedShop] = useState<string | null>(null);
  const [cartHydrationError, setCartHydrationError] = useState<string | null>(
    null,
  );

  const afiliateProcessedRef = useRef(false);

  const [store, dispatchStore] = useReducer(reducerStore, {
    ...(storeArreglado || initialState),
    afiliate: getAfiliate(storeSSD.slug || ""),
  });

  useEffect(() => {
    // El color de énfasis de la tienda ya viene predefinido desde el admin
    // (Sitios.color). RouMenu no vuelve a extraerlo de las imágenes.
    const initialColor = color || store.color;
    if (initialColor) {
      document.documentElement.style.setProperty("--primary", initialColor);
    }
  }, [color, store.color]);

  useEffect(() => {
    dispatchStore({ type: "Add", payload: storeSSD });
  }, [storeSSD]);

  useEffect(() => {
    if (!mounted) return;
    if (!store.slug) return;

    if (!raw) return;

    const items = decodeShareCart(raw);
    if (!items || items.length === 0) return;

    // Construir un array de Product "parciales" que mergeCartDataWithProducts
    // sabrá fusionar con el catálogo real del store.
    // Solo necesitamos productId, variantId (en selected_variant.id) y Cant.
    const sharedProducts = items.map((item) => ({
      productId: item.id,
      selected_variant: item.vid
        ? { id: item.vid, Cant: item.qty }
        : { Cant: item.qty },
    }));

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    dispatchStore({ type: "HydrateCart", payload: sharedProducts as any });

    // Limpiar el parámetro de la URL sin recargar la página
    const url = new URL(window.location.href);
    url.searchParams.delete("cart");
    window.history.replaceState({}, "", url.toString());
  }, [mounted, raw, store.slug, storeSSD]); // ← NO incluir searchParams en deps para que corra solo una vez

  useEffect(() => {
    if (!mounted) return;
    if (!afiliate || afiliateProcessedRef.current || !storeSSD?.slug) return;

    const timer = setTimeout(() => {
      const codeFound = storeSSD.discount_codes.find(
        (code) => code.code === afiliate,
      );

      if (!codeFound) {
        toast.error("Error", {
          description: "Error con el código de afiliado",
        });
        return;
      }

      afiliateProcessedRef.current = true;

      const cartKey = `afiliate_${storeSSD.slug}`;
      window.localStorage.setItem(cartKey, afiliate);

      dispatchStore({ type: "SetAfiliate", payload: afiliate });

      toast.success("Código de afiliado aplicado con éxito");

      PostViewCode(codeFound.id);
    }, 2000);

    return () => clearTimeout(timer);
  }, [mounted, afiliate, storeSSD?.slug, storeSSD?.discount_codes]);

  useEffect(() => {
    if (!store.slug) {
      setHydratedShop(null);
      setCartHydrationError(null);
      return;
    }

    let cancelled = false;
    setCartHydrationError(null);

    (async () => {
      try {
        const res = await loadCartFromIDB(store.slug || "");
        if (!res || cancelled) return;

        const { products, purchaseUuid } = res;

        if (products?.length > 0) {
          dispatchStore({
            type: "HydrateCart",
            payload: products as unknown as Product[],
          });
        }

        if (purchaseUuid) {
          dispatchStore({ type: "SetPurchaseUuid", payload: purchaseUuid });
        }
      } catch (err) {
        if (!cancelled) {
          console.error("Error cargando carrito desde IDB:", err);
          setCartHydrationError(
            "No se pudo restaurar el carrito guardado. Vuelve a cargar la página para intentarlo de nuevo.",
          );
        }
      } finally {
        if (!cancelled) {
          setHydratedShop(store.slug || null);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [store.slug]);

  const contextValue = useMemo(
    () => ({
      store,
      dispatchStore,
      cartHydrated: !!store.slug && hydratedShop === store.slug,
      cartHydrationError,
    }),
    [store, hydratedShop, cartHydrationError],
  );

  const [cartOpen, setCartOpen] = useState(false);
  const agentTier = getSalesAgentTier(store.plan_id, store.plan_expires_at);
  const isCartPage = pathname?.includes("/carrito");
  const isProductPage = pathname?.includes("/producto/");
  // Search tiene su propio header sticky (input + volver), no duplicamos barra
  const isSearchPage = pathname?.includes("/search");
  const showDock = !isCartPage;

  return (
    <MyContext.Provider value={contextValue}>
      <DomainContextsProvider
        store={store}
        dispatchStore={dispatchStore}
        cartHydrated={!!store.slug && hydratedShop === store.slug}
        cartHydrationError={cartHydrationError}
        cartOpen={cartOpen}
        setCartOpen={setCartOpen}
      >
      <div ref={generalRef}>
        <DrawerProvider>
          {!isSearchPage && <Header />}
          <SitioRealtime uuid={store.store_id || ""} />

          {/* Espacio para que el dock no tape el final del contenido */}
          {children}

          {showDock ? (
            <>
              <CatalogDock
                onOpenCart={() => setCartOpen(true)}
                canUseRouAI={Boolean(agentTier)}
              />

              <DrawerCart
                open={cartOpen}
                onOpenChange={setCartOpen}
                hideTrigger
              />
            </>
          ) : null}

          {store.compraUUID ? (
            <div
              className={
                showDock ? (isProductPage ? "contents" : "") : undefined
              }
            >
              <EditPurchaseDialog
                dispatchStore={dispatchStore}
                router={router}
                offsetClass={
                  showDock
                    ? isProductPage
                      ? "bottom-44"
                      : "bottom-24"
                    : "bottom-16"
                }
              />
            </div>
          ) : null}
        </DrawerProvider>
      </div>
      </DomainContextsProvider>
    </MyContext.Provider>
  );
}

function EditPurchaseDialog({
  dispatchStore,
  router,
  offsetClass = "bottom-16",
}: {
  dispatchStore: Dispatch<AppAction>;
  router: ReturnType<typeof useRouter>;
  offsetClass?: string;
}) {
  return (
    <AlertDialog>
      <AlertDialogTrigger>
        <Button
          size="icon"
          className={`fixed ${offsetClass} size-10 right-4 z-50 rounded-full`}
        >
          <Pencil />
          <span className="sr-only">Edicion</span>
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Edicion de Compras?</AlertDialogTitle>
          <AlertDialogDescription>
            Esta seguro que desea salir de la edicion de compras?. Los cambios
            efectuados se perderan.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={() => {
              dispatchStore({ type: "SetPurchaseUuid", payload: "" });
              dispatchStore({ type: "Clean" });
              router.push("/user");
            }}
          >
            Continue
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function getAfiliate(shopName: string): string {
  if (typeof window === "undefined" || !shopName) return "";
  try {
    return window.localStorage.getItem(`afiliate_${shopName}`) ?? "";
  } catch (error) {
    console.error("Error loading afiliate from localStorage:", error);
    return "";
  }
}

async function PostViewCode(id: number) {
  try {
    const { error } = await supabase.rpc("rpc_increment_visit_by_id", {
      _id: id,
    });
    if (error) {
      console.error("Error registrando vista de codigo de afiliado:", error);
    }
  } catch (error) {
    console.error("Error registrando vista de codigo de afiliado:", error);
  }
}
