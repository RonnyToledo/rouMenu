"use client";

import React, { useContext, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Search, MoreHorizontal, ShoppingCart } from "lucide-react";
import { MyContext } from "@/context/MyContext";
import { useAuth } from "@/context/AppContext";
import { useDrawer } from "./DrawerComponent";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { logoUser } from "@/lib/core/image";
import { useDockMetrics } from "@/hooks/useNavMetrics";
import { useScrollHide } from "@/hooks/useHeaderBehavior";
import RouAIIcon from "@/assets/rouai.svg";
import { cn } from "@/lib/utils";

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
  },
  // B · Cápsula sólida invertida con etiqueta expandible
  dark: {
    surface: "border-transparent bg-foreground shadow-xl",
    item: "text-background/65 hover:text-background",
    active: "bg-background text-foreground hover:text-foreground",
    cart: "text-background",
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

  return [setRow, mode] as const;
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
  const [rowRef, mode] = useDockMode();
  const scrollHidden = useScrollHide();
  // Con foco de teclado dentro, el dock nunca queda fuera de pantalla
  const [keyboardFocus, setKeyboardFocus] = useState(false);
  const slotActive = mode !== "nav";
  const pathname = usePathname();
  const { store } = useContext(MyContext);
  const { user } = useAuth();
  const { open } = useDrawer();

  const base = `/t/${store?.slug || ""}`;
  const isSearch = Boolean(pathname?.includes("/search"));
  const isRouAi = Boolean(pathname?.includes("/rou-ai"));
  const isHome = pathname === base || pathname === `${base}/`;

  // /t/{sitio}/producto/{id}  (sin /coment): ahí la barra de compra vive dentro del dock
  const isProduct = /\/producto\/[^/]+\/?$/.test(pathname ?? "");

  const totalItems = useMemo(
    () =>
      store.products.reduce(
        (total, item) => total + (item.selected_variant?.Cant || 0),
        0,
      ),
    [store.products],
  );

  // En compra y RouAI siempre visible: son la acción principal de la pantalla
  const hidden =
    autoHide && scrollHidden && mode === "nav" && !isRouAi && !keyboardFocus;
  const dockRef = useDockMetrics(hidden);

  const theme = VARIANTS[variant];
  const navClass = (active: boolean) =>
    cn(itemClass, theme.item, active && theme.active);

  const sideButton = cn(
    "relative size-14 shrink-0 place-items-center rounded-full border outline-none",
    "transition-transform duration-200 ease-snap active:scale-[0.94] focus-visible:ring-2 focus-visible:ring-ring",
    slotActive && "size-12",
    theme.surface,
    theme.cart,
  );

  // En RouAI, Inicio y Carrito pasan a las esquinas de la tarjeta del agente:
  // así el campo de texto usa todo el ancho, incluso a 320px.
  const aiCorner =
    mode === "ai" &&
    "absolute top-1.5 z-10 size-10 border-0 bg-muted text-foreground shadow-none backdrop-blur-none";

  return (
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
        {/* En RouAI la navegación se sustituye por el composer: botón para volver */}
        {mode === "ai" && (
          <Link
            href={base}
            aria-label="Volver al catálogo"
            className={cn(sideButton, "grid", aiCorner, "left-1.5")}
          >
            <Home className="size-5" aria-hidden="true" />
          </Link>
        )}

        <div
          className={cn(
            "flex items-center gap-1 rounded-full border p-1.5 max-[359px]:p-1",
            theme.surface,
            slotActive && "min-w-0 flex-1",
            mode === "ai" && "rounded-[1.75rem]",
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

            <button
              type="button"
              onClick={open}
              aria-label="Más opciones"
              className={navClass(false)}
            >
              {user ? (
                <AvatarUi user={user} className="size-8" />
              ) : (
                <MoreHorizontal className="size-5" aria-hidden="true" />
              )}
            </button>
          </div>

          {/* Slot de compra: ProductDetailsPage se monta aquí con un portal */}
          {isProduct && (
            <div
              id="dock-buy-slot"
              className="dock-slot flex min-w-0 flex-1 items-center empty:hidden"
            />
          )}
          {/* Slot del composer: StoreSalesAgent se monta aquí con un portal */}
          {isRouAi && (
            <div
              id="dock-ai-slot"
              className="dock-slot flex min-w-0 flex-1 flex-col text-foreground empty:hidden"
            />
          )}
        </div>

        {/* Modo compra (slot lleno): la navegación se oculta, el menú pasa aquí */}
        {mode === "buy" && (
          <button
            type="button"
            onClick={open}
            aria-label="Menú desplegable"
            className={cn(sideButton, "grid")}
          >
            {user ? (
              <AvatarUi user={user} className="size-10" />
            ) : (
              <MoreHorizontal className="size-5" aria-hidden="true" />
            )}
          </button>
        )}

        <button
          type="button"
          onClick={onOpenCart}
          aria-label={`Carrito, ${totalItems} productos`}
          className={cn(
            sideButton,
            mode === "buy" ? "hidden" : "grid",
            aiCorner,
            mode === "ai" && "right-1.5",
          )}
        >
          <ShoppingCart className="size-5" aria-hidden="true" />
          {totalItems > 0 && (
            <Badge
              key={totalItems} // se remonta y rebota en cada cambio
              variant="destructive"
              className={cn(
                "absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center bg-foreground px-1 text-[10px] leading-none text-background ring-2 ring-background",
                pop,
              )}
            >
              {totalItems > 99 ? "99+" : totalItems}
            </Badge>
          )}
        </button>
      </div>
    </nav>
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
