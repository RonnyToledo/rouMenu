"use client";

import React, { useContext, useState, useMemo, useCallback } from "react";
import { ArrowRight, X } from "lucide-react";
import {
  ResponsiveDrawer,
  ResponsiveDrawerContent,
} from "@/components/ui/responsive-drawer";
import {
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerClose,
  DrawerTrigger,
} from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { MyContext } from "@/context/MyContext";
import { useCart, useCurrency } from "@/context/domainContexts";
import { smartRound } from "@/functions/precios";
import { formatAmount } from "@/lib/pricing/currency";
import { Category, Product, ProductVariant } from "@/types/InitialStatus";
import { MdOutlineShoppingCart } from "react-icons/md";
import { usePathname, useRouter } from "next/navigation";
import { ScrollArea } from "@/components/ui/scroll-area";
import Image from "next/image";
import { getTotalFinal } from "@/functions/getTotalPedido";
import { toast } from "sonner";
import { ScrollTo } from "@/functions/ScrollTo";
import { logoApp, BannerApp } from "@/lib/core/image";
import { buildCartTitle } from "@/lib/cart/variantUtils";
import { getApplicableDiscount, discountLabel } from "@/lib/cart/discountUtils";
import { buildShareCartUrl } from "@/lib/cart/shareCart";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import { MoreHorizontal, Share2, Trash2 } from "lucide-react";
import { cartKey, isDefaultVariant } from "@/reducer/reducerGeneral";
import { useShareOrCopy } from "@/hooks/useShareOrCopy";
import FloatingDock from "@/components/cart/FloatingDock";
import { cn } from "@/lib/utils";
import { useIsMobile } from "@/hooks/use-mobile";

const EXCLUDED_ROUTE_SEGMENTS = ["/carrito"];

export default function DrawerCart({
  open: controlledOpen,
  onOpenChange: controlledOnOpenChange,
  hideTrigger = false,
}: {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  hideTrigger?: boolean;
} = {}) {
  const { store } = useContext(MyContext);
  const cart = useCart();
  const { selectedCurrency } = useCurrency();
  const [internalOpen, setInternalOpen] = useState(false);
  const openDrawer = controlledOpen ?? internalOpen;
  const setOpenDrawer = controlledOnOpenChange ?? setInternalOpen;
  const router = useRouter();
  const pathname = usePathname();
  const { share } = useShareOrCopy();
  const isMobile = useIsMobile();

  const handleToCart = useCallback(
    (productToCart: Product) => {
      cart.setQuantity(
        productToCart.product_id,
        productToCart.selected_variant?.id ?? null,
        productToCart.selected_variant?.Cant ?? 0,
        productToCart,
      );
    },
    [cart.setQuantity],
  );

  const totalItems = cart.totalItems;

  // FIX: derivar contentCart directo del store con useMemo en lugar de
  // useState+useEffect. El problema anterior: el componente no montaba cuando
  // contentCart era 0, asi el useEffect nunca corria al hidratar desde IDB,
  // y el drawer permanecia oculto aunque hubiera productos en el carrito.
  const contentCart = useMemo(
    () =>
      cart.lines.reduce((total, item) => {
        const effectivePrice = item.selected_variant?.price ?? 0;
        const productLine =
          (effectivePrice + (item.selected_variant?.packaging ?? 0)) *
          (item.selected_variant?.Cant ?? 0);
        return total + productLine;
      }, 0),
    [cart.lines],
  );

  const cartTotal = useMemo(
    () => getTotalFinal(store, cart.lines),
    [store, cart.lines],
  );
  const cartCurrency = selectedCurrency?.nombre || store.monedas[0]?.nombre || "";
  const formattedCartTotal = `$${formatAmount(cartTotal)}${cartCurrency ? ` ${cartCurrency}` : ""}`;

  const redirectToProductOrCategory = useCallback(
    (id: string, categoria: string) => {
      if (DetectCategoria(categoria, store.categories)) {
        if (pathname.includes("/category/")) ScrollTo(id, 70);
        else router.push(`/t/${store.slug}/category/${categoria}#${id}`);
      } else {
        if (!pathname.includes("/category/")) ScrollTo(id, 70);
        else router.push(`/t/${store.slug}#${id}`);
      }
      setOpenDrawer(false);
    },
    [store.categories, store.slug, setOpenDrawer, pathname, router],
  );

  const goToCart = useCallback(() => {
    if (contentCart < (store.limit_value || 0)) {
      toast.info(`Esta tienda tiene un mínimo de compra de ${store.limite}`);
      return;
    }
    setOpenDrawer(false);
    router.push(`/t/${store.slug}/carrito`);
  }, [
    contentCart,
    store.limit_value,
    store.slug,
    store.limite,
    setOpenDrawer,
    router,
  ]);

  const handleShareCart = useCallback(() => {
    const items = cart.lines
      .filter((p) => (p.selected_variant?.Cant ?? 0) > 0)
      .map((p) => ({
        id: p.product_id,
        ...(p.selected_variant?.id && !isDefaultVariant(p.selected_variant)
          ? { vid: p.selected_variant.id }
          : {}),
        qty: p.selected_variant?.Cant ?? 1,
      }));

    const url = buildShareCartUrl(store.slug || "", items);
    share({ title: "Mi carrito", url });
  }, [cart.lines, store.slug, share]);

  const isExcludedRoute = EXCLUDED_ROUTE_SEGMENTS.some((segment) =>
    pathname.includes(segment),
  );
  // debajo de formattedCartTotal
  const discountTotal = Math.max(contentCart - cartTotal, 0);
  const fmt = (n: number) =>
    `$${formatAmount(n)}${cartCurrency ? ` ${cartCurrency}` : ""}`;
  const minimumNotMet = contentCart < (store.limit_value || 0);
  const remainingForMinimum = Math.max(
    (store.limit_value || 0) - contentCart,
    0,
  );
  const isEmpty = contentCart === 0;
  const hideForRoute = isExcludedRoute;
  if (hideTrigger && hideForRoute) return null;
  if (!hideTrigger && (isEmpty || hideForRoute)) return null;

  return (
    <ResponsiveDrawer open={openDrawer} onOpenChange={setOpenDrawer}>
      {!hideTrigger && !isEmpty && !hideForRoute && (
        <FloatingDock>
          <DrawerTrigger asChild>
            <button
              type="button"
              className="w-full flex items-center justify-between gap-3 rounded-full bg-background/90 backdrop-blur-lg border border-border shadow-lg px-3 py-2 active:scale-[0.98] transition-transform"
            >
              <div className="flex items-center gap-3 flex-1 min-w-0">
                <div className="relative shrink-0">
                  <div className="w-9 h-9 rounded-full bg-secondary border border-border flex items-center justify-center">
                    <Shop />
                  </div>
                  <Badge className="absolute -top-1 -right-1 h-5 w-5 flex items-center justify-center p-0 text-[10px]">
                    {totalItems}
                  </Badge>
                </div>
                <div className="text-left min-w-0">
                  <p className="text-sm font-medium text-foreground truncate">
                    {totalItems} {totalItems === 1 ? "producto" : "productos"}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Total: {formattedCartTotal}
                  </p>
                </div>
              </div>
              <span className="flex items-center gap-1.5 shrink-0 h-9 px-4 rounded-full bg-primary text-background text-xs font-semibold">
                <MdOutlineShoppingCart className="size-4" />
                Ver Pedido
              </span>
            </button>
          </DrawerTrigger>
        </FloatingDock>
      )}

      <ResponsiveDrawerContent
        desktopHeight="content"
        className={cn(
          "flex flex-col bg-secondary/95 backdrop-blur-lg border-border p-3 transition-colors duration-300",
          isMobile ? "pb-[calc(env(safe-area-inset-bottom)+0.75rem)]" : "p-4",
        )}
      >
        <DrawerHeader className="shrink-0 px-4 py-2">
          <DrawerTitle>
            <div className="hidden md:flex items-center justify-between py-2">
              <DrawerClose asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-9 w-9 rounded-full"
                >
                  <X className="size-4" />
                  <span className="sr-only">Cerrar</span>
                </Button>
              </DrawerClose>
              <h2 className="text-base font-semibold">Mi carrito</h2>
              <DropdownMenu>
                <DropdownMenuTrigger>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-9 w-9 rounded-full"
                  >
                    <MoreHorizontal className="size-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
                  <DropdownMenuItem
                    onClick={handleShareCart}
                    className="gap-2 cursor-pointer"
                  >
                    <Share2 className="w-4 h-4" /> Compartir carrito
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </DrawerTitle>
        </DrawerHeader>
        <div className="min-h-0 flex-1 overflow-hidden">
          {isEmpty ? (
            <div className="flex h-full min-h-40 flex-col items-center justify-center gap-2 px-6 py-10 text-center">
              <p className="text-sm font-medium text-foreground">
                Tu carrito está vacío
              </p>
              <p className="text-xs text-muted-foreground">
                Añade productos desde el catálogo para verlos aquí.
              </p>
            </div>
          ) : (
            <ScrollArea className="h-full max-h-none">
              <div className="md:space-y-3 md:px-4 md:py-2">
                {cart.lines.map((item) => (
                  <div key={cartKey(item)}>
                    {item.selected_variant?.Cant !== 0 && (
                      <ListCard
                        product_id={item.product_id || ""}
                        caja={item.category_id || ""}
                        default_moneda={item.default_currency_id || 0}
                        RedirectLink={redirectToProductOrCategory}
                        title={buildCartTitle(
                          item.title || "Producto",
                          item.selected_variant,
                        )}
                        image={
                          item.selected_variant?.image ||
                          store.poster_url ||
                          BannerApp ||
                          logoApp
                        }
                        cantidad={item.selected_variant?.Cant || 0}
                        embalaje={item.selected_variant?.packaging || 0}
                        price={smartRound(item.selected_variant?.price ?? 0)}
                        discountLabelText={
                          getApplicableDiscount(
                            item.selected_variant,
                            item.selected_variant?.Cant || 0,
                          )
                            ? discountLabel(
                                getApplicableDiscount(
                                  item.selected_variant,
                                  item.selected_variant?.Cant || 0,
                                )!,
                              )
                            : ""
                        }
                        handleToCart={() =>
                          handleToCart({
                            ...item,
                            selected_variant: {
                              ...item.selected_variant,
                              Cant: 0,
                            } as ProductVariant,
                          })
                        }
                      />
                    )}
                  </div>
                ))}
              </div>
            </ScrollArea>
          )}
        </div>
        <DrawerFooter className="shrink-0 rounded-lg border-t border-border bg-background px-4 pt-3 pb-[calc(env(safe-area-inset-bottom)+1rem)]">
          {isEmpty ? (
            <Button
              onClick={() => setOpenDrawer(false)}
              variant="outline"
              className="h-12 w-full rounded-full font-semibold"
            >
              Seguir explorando
            </Button>
          ) : (
            <>
              {/* Mobile: total simple */}
              <div className="flex items-center justify-between mb-1 md:hidden">
                <span className="text-sm font-semibold text-foreground">
                  Total:
                </span>
                <span className="font-bold text-lg text-foreground">
                  {formattedCartTotal}
                </span>
              </div>

              {/* Desktop: detalle de precios */}
              <div className="hidden md:block mb-2 space-y-1.5">
                <p className="text-sm font-semibold text-foreground mb-2">
                  Detalle del pedido
                </p>
                <div className="flex justify-between text-sm text-muted-foreground">
                  <span>Total productos</span>
                  <span>{fmt(contentCart)}</span>
                </div>
                {discountTotal > 0 && (
                  <div className="flex justify-between text-sm text-emerald-600 dark:text-emerald-400">
                    <span>Descuentos</span>
                    <span>-{fmt(discountTotal)}</span>
                  </div>
                )}
                <div className="flex justify-between items-center border-t border-border pt-3 mt-2">
                  <span className="text-sm font-semibold text-foreground">
                    Total del pedido
                  </span>
                  <span className="text-lg font-bold text-foreground">
                    {formattedCartTotal}
                  </span>
                </div>
              </div>
              {minimumNotMet && (
                <p className="text-center text-xs leading-relaxed text-muted-foreground">
                  El mínimo de compra es {fmt(store.limit_value || 0)}. Añade{" "}
                  {fmt(remainingForMinimum)} más para continuar.
                </p>
              )}
              <Button
                onClick={goToCart}
                disabled={minimumNotMet}
                className="h-12 w-full gap-2 rounded-full font-semibold transition-colors active:scale-[0.98]"
              >
                Continuar al pedido
                <ArrowRight aria-hidden="true" className="size-4" />
              </Button>
            </>
          )}
        </DrawerFooter>
      </ResponsiveDrawerContent>
    </ResponsiveDrawer>
  );
}

interface ListCardInterface {
  RedirectLink: (id: string, caja: string) => void;
  product_id: string;
  caja: string;
  image: string;
  default_moneda: number;
  title: string;
  price: number;
  embalaje: number;
  cantidad: number;
  discountLabelText?: string;
  handleToCart: () => void;
}

export function ListCard({
  RedirectLink,
  product_id,
  caja,
  image,
  title,
  price,
  default_moneda,
  embalaje,
  cantidad,
  discountLabelText,
  handleToCart,
}: ListCardInterface) {
  const { store } = useContext(MyContext);
  const { selectedCurrency } = useCurrency();
  const lineTotal = (price + embalaje) * cantidad;
  const currency = selectedCurrency?.nombre || store.monedas.find((m) => m.id == default_moneda)?.nombre || "";
  return (
    <div className="border-b border-border last:border-0 md:relative md:rounded-2xl md:border md:bg-secondary/60 md:shadow-sm md:last:border">
      <div className="flex justify-between items-center px-3 py-2 gap-2 md:p-3">
        <Button
          variant="ghost"
          onClick={() => RedirectLink(product_id, caja || "")}
          className="h-auto p-0 justify-start gap-3 flex-1 min-w-0 animate-in slide-in-from-bottom-2 duration-300 hover:bg-transparent"
        >
          <div className="relative shrink-0">
            <Image
              src={image}
              alt={title}
              width={64}
              height={64}
              className="w-10 h-10 md:w-16 md:h-16 object-cover rounded-xl border border-border bg-background"
            />
            <Badge className="absolute -bottom-1.5 -right-1.5 h-4 w-4 flex items-center justify-center p-0 text-[10px] md:hidden">
              {cantidad}
            </Badge>
          </div>
          <div className="flex flex-col items-start min-w-0">
            <p className="text-xs md:text-sm font-medium text-foreground truncate w-[45vw] md:w-auto md:max-w-50 text-start">
              {title}
            </p>
            <p className="text-[10px] md:text-xs text-muted-foreground">
              ${price}
              {embalaje > 0 ? ` + ${embalaje} emb.` : ""} {" · "}
              {currency}
            </p>
            <p className="hidden md:block text-xs text-muted-foreground">
              Cant: {cantidad}
            </p>
            {discountLabelText ? (
              <p className="text-[10px] md:text-xs text-emerald-600 dark:text-emerald-400">
                {discountLabelText}
              </p>
            ) : null}
            <p className="hidden md:block mt-0.5 text-sm font-semibold text-foreground">
              ${formatAmount(lineTotal)}
            </p>
          </div>
        </Button>
        <Button
          size="sm"
          variant="ghost"
          onClick={handleToCart}
          className="h-11 w-11 p-0 rounded-full hover:bg-red-500/10 shrink-0 md:absolute md:top-2 md:right-2 md:h-9 md:w-9 md:hover:bg-background"
        >
          <Trash2 className="w-3.5 h-3.5 text-red-500 md:hidden" />
          <X className="hidden md:block size-3.5 text-muted-foreground" />
        </Button>
      </div>
    </div>
  );
}

export function DetectCategoria(
  categoria: string,
  allCAtegorias: Category[],
): boolean {
  return (
    allCAtegorias.find((cat) => cat.id === categoria)?.is_substore || false
  );
}

function Shop() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth={1.5}
      stroke="currentColor"
      className="w-5 h-5"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M15.75 10.5V6a3.75 3.75 0 1 0-7.5 0v4.5m11.356-1.993 1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 0 1-1.12-1.243l1.264-12A1.125 1.125 0 0 1 5.513 7.5h12.974c.576 0 1.059.435 1.119 1.007ZM8.625 10.5a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm7.5 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Z"
      />
    </svg>
  );
}
