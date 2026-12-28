"use client";

import React, { useContext, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Home,
  Search,
  MoreHorizontal,
  ShoppingCart,
  CircleDollarSign,
} from "lucide-react";
import { MyContext } from "@/context/MyContext";
import { useCart, useCurrency } from "@/context/domainContexts";
import { useAuth } from "@/context/AppContext";
import { useDrawer } from "./DrawerComponent";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { logoUser } from "@/lib/core/image";
import { useDockMetrics } from "@/hooks/useNavMetrics";
import { useScrollHide } from "@/hooks/useHeaderBehavior";
import RouAIIcon from "@/assets/rouai.svg";
import { cn } from "@/lib/utils";
import { useCompare } from "@/hooks/useCompare";
import {
  CompareDrawer,
  CompareStrip,
} from "@/components/catalogo_UI/compare/CompareDock";

function getInitials(name?: string | null) {
  const trimmed = name?.trim();
  if (!trimmed) return null;
  const tokens = trimmed.split(/\s+/).filter(Boolean);
  if (tokens.length >= 2)
    return (tokens[0][0] + tokens[tokens.length - 1][0]).toUpperCase();
  return (tokens[0]?.[0] ?? "U").toUpperCase();
}

const pop = "motion-safe:animate-dock-pop";

const itemClass = cn(
  "relative flex h-11 min-w-11 shrink-0 items-center justify-center rounded-full px-3",
  "outline-none transition-[background-color,color,transform] duration-200 ease-snap",
  "active:scale-[0.94] focus-visible:ring-2 focus-visible:ring-ring",
);

/** Dos direcciones visuales para comparar: <CatalogDock variant="dark" /> */
const VARIANTS = {
  // A · Vidrio claro estilo iOS
  glass: {
    surface:
      "border-white/60 bg-background/70 shadow-[inset_0_1px_0_rgb(255_255_255/0.7),0_10px_30px_-10px_rgb(0_0_0/0.3)] backdrop-blur-xl backdrop-saturate-150 dark:border-white/10 dark:shadow-[inset_0_1px_0_rgb(255_255_255/0.08),0_10px_30px_-10px_rgb(0_0_0/0.6)]",
    item: "text-muted-foreground hover:text-foreground",
    active: "bg-foreground/8 text-foreground hover:text-foreground",
    cart: "text-foreground",
    badge: "bg-foreground text-background ring-background",
  },
  // B · Cápsula sólida invertida con etiqueta expandible
  dark: {
    surface: "border-transparent bg-foreground shadow-xl",
    item: "text-background/65 hover:text-background",
    active: "bg-background text-foreground hover:text-foreground",
    cart: "text-background",
    badge: "bg-background text-foreground ring-foreground",
  },
} as const;

function Label({
  show,
  children,
}: {
  show: boolean;
  children: React.ReactNode;
}) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "grid transition-[grid-template-columns,opacity] duration-300 ease-snap motion-reduce:transition-none",
        show ? "grid-cols-[1fr] opacity-100" : "grid-cols-[0fr] opacity-0",
        "max-[359px]:hidden",
      )}
    >
      <span className="overflow-hidden whitespace-nowrap text-xs font-semibold">
        <span className="block pl-2">{children}</span>
      </span>
    </span>
  );
}
type DockMode = "nav" | "buy" | "ai";

/**
 * Detecta qué slot tiene contenido. Se hace con MutationObserver y no con :has():
 * algunos motores no recalculan estilos al insertar contenido por portal.
 */
function useDockMode() {
  const [row, setRow] = useState<HTMLElement | null>(null);
  const [mode, setMode] = useState<DockMode>("nav");

  useEffect(() => {
    if (!row) return;
    const read = () => {
      const filled = (id: string) =>
        Boolean(row.querySelector(`#${id}`)?.firstElementChild);
      setMode(
        filled("dock-ai-slot") ? "ai" : filled("dock-buy-slot") ? "buy" : "nav",
      );
    };
    read();
    const observer = new MutationObserver(read);
    observer.observe(row, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [row]);

  // Alto real del dock (cambia entre navegación y compra): lo sigue la píldora
  const [height, setHeight] = useState(0);
  useEffect(() => {
    const nav = row?.closest("nav");
    if (!nav) return;
    const observer = new ResizeObserver(() => setHeight(nav.offsetHeight));
    observer.observe(nav);
    return () => observer.disconnect();
  }, [row]);

  return [setRow, mode, height] as const;
}

type Props = {
  onOpenCart: () => void;
  canUseRouAI: boolean;
  variant?: keyof typeof VARIANTS;
  /** Ocultar al hacer scroll, igual que el header. */
  autoHide?: boolean;
};

export default function CatalogDock({
  onOpenCart,
  canUseRouAI,
  variant = "glass",
  autoHide = true,
}: Props) {
  const [rowRef, mode, dockHeight] = useDockMode();
  const scrollHidden = useScrollHide();
  // Con foco de teclado dentro, el dock nunca queda fuera de pantalla
  const [keyboardFocus, setKeyboardFocus] = useState(false);
  const slotActive = mode !== "nav";
  const pathname = usePathname();
  const { store } = useContext(MyContext);
  const { totalItems } = useCart();
  const { selectedCurrency } = useCurrency();
  const { user } = useAuth();
  const { open, openToView } = useDrawer();
  // cubre /compare y /comparar
  const isCompare = /\/compar(e|ar)(\/|$)/.test(pathname ?? "");
  const currency = selectedCurrency ?? store.monedas?.find((m) => m.defecto) ?? store.monedas?.[0];
  const { ids: compareIds } = useCompare();
  const [compareOpen, setCompareOpen] = useState(false);

  const base = `/t/${store?.slug || ""}`;
  const isSearch = Boolean(pathname?.includes("/search"));
  const isRouAi = Boolean(pathname?.includes("/rou-ai"));
  const isHome = pathname === base || pathname === `${base}/`;

  // /t/{sitio}/producto/{id}  (sin /coment): ahí la barra de compra vive dentro del dock
  const isProduct = /\/producto\/[^/]+\/?$/.test(pathname ?? "");



  // En /compare la comparación ya está en pantalla; en RouAI manda el composer
  const showStrip = compareIds.length > 0 && !isCompare && mode !== "ai";

  // En compra y RouAI siempre visible: son la acción principal de la pantalla
  const hidden =
    autoHide && scrollHidden && mode === "nav" && !isRouAi && !keyboardFocus;
  const dockRef = useDockMetrics(hidden);

  const theme = VARIANTS[variant];
  const navClass = (active: boolean) =>
    cn(itemClass, theme.item, active && theme.active);

  // Carrito junto al campo de texto en RouAI, con la misma altura
  const sideButton = cn(
    "relative shrink-0 place-items-center rounded-full border outline-none",
    "transition-transform duration-200 ease-snap active:scale-[0.94] focus-visible:ring-2 focus-visible:ring-ring",
    "size-13.5",
    theme.surface,
    theme.cart,
  );

  const cartBadge = (tone: string) =>
    totalItems > 0 && (
      <Badge
        key={totalItems} // se remonta y rebota en cada cambio
        variant="destructive"
        className={cn(
          "absolute right-0.5 top-0.5 flex h-5 min-w-5 items-center justify-center px-1 text-[10px] leading-none ring-2",
          tone,
          pop,
        )}
      >
        {totalItems > 99 ? "99+" : totalItems}
      </Badge>
    );

  return (
    <>
      <nav
        ref={dockRef}
        aria-label="Navegación del catálogo"
        onFocus={(event) =>
          setKeyboardFocus(event.target.matches(":focus-visible"))
        }
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget))
            setKeyboardFocus(false);
        }}
        style={{ transform: hidden ? "translateY(100%)" : "translateY(0)" }}
        className="nav-motion pointer-events-none fixed transition-transform duration-300 ease-snap motion-reduce:transition-none inset-x-0 bottom-(--kb-inset) z-40 px-3 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] max-[359px]:px-2"
      >
        <div
          ref={rowRef}
          className={cn(
            "relative mx-auto flex max-w-md items-end justify-center gap-2 max-[359px]:gap-1.5",
            mode === "ai" && "max-w-2xl",
            hidden ? "pointer-events-none" : "pointer-events-auto",
          )}
        >
          <div
            className={cn(
              "flex items-center gap-1 rounded-full border p-1.5 max-[359px]:p-1",
              theme.surface,
              slotActive && "min-w-0 flex-1",
              mode === "ai" &&
                "rounded-[1.75rem] focus-within:ring-2 focus-within:ring-ring/40",
              // Con un slot activo se usa siempre la superficie clara
              slotActive && variant === "dark" && "border-border bg-background",
            )}
          >
            {/* Navegación normal */}
            <div className={slotActive ? "hidden" : "contents"}>
              <Link
                href={base}
                aria-label="Inicio"
                aria-current={isHome ? "page" : undefined}
                className={navClass(isHome)}
              >
                <Home
                  className={cn("size-5", isHome && pop)}
                  aria-hidden="true"
                />
                <Label show={isHome}>Inicio</Label>
              </Link>

              <Link
                href={`${base}/search`}
                aria-label="Buscar"
                aria-current={isSearch ? "page" : undefined}
                className={navClass(isSearch)}
              >
                <Search
                  className={cn("size-5", isSearch && pop)}
                  aria-hidden="true"
                />
                <Label show={isSearch}>Buscar</Label>
              </Link>

              {canUseRouAI ? (
                <Link
                  href={`${base}/rou-ai`}
                  aria-label="RouAI"
                  aria-current={isRouAi ? "page" : undefined}
                  className={navClass(isRouAi)}
                >
                  <RouAIIcon
                    className={cn("size-5 fill-current", isRouAi && pop)}
                    aria-hidden="true"
                  />
                  <Label show={isRouAi}>RouAI</Label>
                </Link>
              ) : null}
              {(store.monedas?.length ?? 0) > 1 && (
                <button
                  type="button"
                  onClick={() => openToView("coins")}
                  aria-label={`Cambiar moneda, actual: ${currency?.nombre ?? ""}`}
                  className={navClass(false)}
                >
                  <CircleDollarSign className="size-5" aria-hidden="true" />
                  <Badge
                    key={currency?.id} // rebota al cambiar de moneda
                    className={cn(
                      "absolute right-0 top-0.5 h-4 px-1 text-[9px] uppercase leading-none ring-2",
                      theme.badge,
                      pop,
                    )}
                  >
                    {currency?.nombre?.slice(0, 4)}
                  </Badge>
                </button>
              )}
              <button
                type="button"
                onClick={onOpenCart}
                aria-label={`Carrito, ${totalItems} productos`}
                className={navClass(false)}
              >
                <ShoppingCart className="size-5" aria-hidden="true" />
                {cartBadge(theme.badge)}
              </button>
            </div>

            {/* Slot de compra: ProductDetailsPage se monta aquí con un portal */}
            {isProduct && (
              <div
                id="dock-buy-slot"
                className="dock-slot flex min-w-0 flex-1 items-center empty:hidden"
              />
            )}

            {/* Modo compra (slot lleno): el menú queda dentro de la misma píldora */}
            {mode === "buy" && (
              <button
                type="button"
                onClick={open}
                aria-label="Menú desplegable"
                className={cn(
                  itemClass,
                  "text-muted-foreground hover:text-foreground",
                )}
              >
                {user ? (
                  <AvatarUi user={user} className="size-8" />
                ) : (
                  <MoreHorizontal className="size-5" aria-hidden="true" />
                )}
              </button>
            )}

            {/* Slot del composer: StoreSalesAgent se monta aquí con un portal */}
            {isRouAi && (
              <div
                id="dock-ai-slot"
                className="dock-slot flex min-w-0 flex-1 flex-col text-foreground empty:hidden"
              />
            )}
          </div>

          {/* RouAI: carrito al lado de la píldora, fuera del campo de texto */}
          {mode === "ai" && (
            <button
              type="button"
              onClick={onOpenCart}
              aria-label={`Carrito, ${totalItems} productos`}
              className={cn(sideButton, "grid")}
            >
              <ShoppingCart className="size-5" aria-hidden="true" />
              {cartBadge(VARIANTS.glass.badge)}
            </button>
          )}
        </div>
      </nav>
      {/* Igual que la barra de categorías con el header, pero desde abajo:
          capa propia que sigue al dock con la misma duración */}
      <div
        inert={!showStrip}
        // bottom fijo; solo se anima transform, igual que el dock
        style={{
          bottom: `calc(var(--kb-inset, 0px) + ${dockHeight}px)`,
          transform: hidden
            ? `translateY(calc(var(--kb-inset, 0px) + ${dockHeight}px - max(0.5rem, env(safe-area-inset-bottom))))`
            : "translateY(0)",
        }}
        className={cn(
          "nav-motion pointer-events-none fixed inset-x-0 z-40 flex justify-center px-3",
          "transition-[transform,translate,opacity] duration-300 ease-snap motion-reduce:transition-none",
          showStrip ? "translate-y-0 opacity-100" : "translate-y-2 opacity-0",
        )}
      >
        {showStrip && (
          <CompareStrip
            onOpen={() => setCompareOpen(true)}
            className={cn("pointer-events-auto", VARIANTS.glass.surface)}
          />
        )}
      </div>
      {compareOpen ? (
        <CompareDrawer open={compareOpen} onOpenChange={setCompareOpen} />
      ) : null}
    </>
  );
}

type AvatarUser = {
  user_metadata?: {
    picture?: string | null;
    avatar_url?: string | null;
    full_name?: string | null;
  } | null;
};

function AvatarUi({
  user,
  className,
}: {
  user: AvatarUser;
  className?: string;
}) {
  return (
    <Avatar className={cn("size-6 border border-border", className)}>
      <AvatarImage
        src={
          user?.user_metadata?.picture ||
          user?.user_metadata?.avatar_url ||
          logoUser
        }
        alt={user?.user_metadata?.full_name || "Usuario"}
      />
      <AvatarFallback className="text-[9px]">
        {getInitials(user?.user_metadata?.full_name) || "U"}
      </AvatarFallback>
    </Avatar>
  );
}
