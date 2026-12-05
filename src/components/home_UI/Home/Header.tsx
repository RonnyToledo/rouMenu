"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Search, Menu, X, ArrowLeft, ArrowRight } from "lucide-react";
import Link from "next/link";
import type { IconType } from "react-icons/lib";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import Image from "next/image";
import { logoApp } from "@/lib/core/image";
import { useApp } from "@/context/AppContext";
import {
  ResponsiveDrawer,
  ResponsiveDrawerContent,
} from "@/components/ui/responsive-drawer";
import {
  DrawerDescription,
  DrawerHeader,
  DrawerTrigger,
  DrawerTitle,
  DrawerFooter,
} from "@/components/ui/drawer";
import { FaSearch } from "react-icons/fa";
import {
  FaBook,
  FaInfo,
  FaLocationPin,
  FaServicestack,
  FaShop,
  FaUsers,
} from "react-icons/fa6";
import {
  useRouteLoadingProgress,
  useScrollHide,
} from "@/hooks/useHeaderBehavior";
import { useHeaderMetrics } from "@/hooks/useNavMetrics";
import { cn } from "@/lib/utils";
import { useIsMobile } from "@/hooks/use-mobile";

type StoreHeaderProps = {
  /**
   * Fuerza el modo búsqueda manualmente. Si no se pasa, se auto-detecta
   * según la ruta actual (/buscar).
   */
  searchMode?: boolean;
  /** query/onQueryChange no se usan; se mantienen por compatibilidad. */
  query?: string;
  onQueryChange?: (value: string) => void;
  children: React.ReactNode;
};

// Páginas reales del sitio, con rutas existentes en src/app.
const otherPages = [
  {
    href: "/funcionalidades",
    label: "Funcionalidades",
    icon: FaServicestack,
  },
  {
    href: "/como-funciona",
    label: "Cómo funciona",
    icon: FaInfo,
  },
  { href: "/lugares", label: "Lugares", icon: FaLocationPin },
  {
    href: "/registrar-negocio",
    label: "Registrar negocio",
    icon: FaUsers,
  },
  { href: "/blog", label: "Blog", icon: FaBook },
  { href: "/ayuda", label: "Ayuda", icon: FaInfo },
];

// Rutas "reales" (sin contar los anclas #... de la home) para las que
// mostramos un título/subtítulo de contexto en la burbuja, en vez del
// botón genérico de "Buscar en Roumenu...".
const routeInfo = otherPages;

const primaryLinks = [
  { href: "/lugares", label: "Lugares" },
  { href: "/productos", label: "Productos" },
  { href: "/planes", label: "Planes" },
  { href: "/registrar-negocio", label: "Para negocios" },
];

// "Más páginas" sin repetir lo que ya está en "Explorar"
const secondaryPages = otherPages.filter(
  (page) => !primaryLinks.some((link) => link.href === page.href),
);

type PageInfo = { icon: IconType; title: string; subtitle: string };

function getPageInfo(pathname: string, randomTitle?: string): PageInfo {
  if (pathname === "/" || pathname === "") {
    // Home = explorador de catálogos: el subtítulo muestra un negocio
    // de ejemplo (mismo random_title que usa el placeholder de búsqueda)
    // para que la burbuja siempre diga "dónde estás".
    return {
      icon: FaShop,
      title: "Catálogos",
      subtitle: randomTitle || "Explora negocios",
    };
  }
  const primary = primaryLinks.find((l) => pathname.startsWith(l.href));
  if (primary && !routeInfo.some((l) => l.href === primary.href))
    return { icon: FaShop, title: primary.label, subtitle: "RouMenu" };
  const match = routeInfo.find((l) => pathname.startsWith(l.href));
  if (match)
    return { icon: match.icon, title: match.label, subtitle: "RouMenu" };
  return { icon: FaShop, title: "RouMenu", subtitle: "Catálogos digitales" };
}

// Simula la barra de carga que el navegador pinta arriba, pero rellenando
// la burbuja del header (que es global, vive en el layout). No mide la
// carga real de datos: al cambiar de ruta anima un progreso hasta 100%
// y se desvanece, igual que un indicador de "página cambiando".

export default function Header({
  searchMode: searchModeProp,

  children,
}: StoreHeaderProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const data = useApp()?.generalData ?? {};
  const [search, setSearch] = useState("");
  const isMobile = useIsMobile();

  // --- Detección de ruta para activar el modo búsqueda ---
  const isSearchRoute = pathname?.startsWith("/buscar") ?? false;
  const searchMode = searchModeProp ?? isSearchRoute;

  // --- Scroll-hide ---
  const hidden = useScrollHide();
  // Solo se navega cuando el usuario escribe; así no se borra ?buscar= al entrar
  const typedRef = useRef(false);

  // Sincroniza el input con la URL (enlace directo, atrás/adelante).
  // Se usa window.location para no exigir <Suspense> como useSearchParams.
  useEffect(() => {
    typedRef.current = false;
    if (pathname !== "/buscar") return;
    const sync = () => {
      typedRef.current = false;
      setSearch(
        new URLSearchParams(window.location.search).get("buscar") ?? "",
      );
    };
    sync();
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  }, [pathname]);

  useEffect(() => {
    if (pathname !== "/buscar" || !typedRef.current) return;
    const id = setTimeout(() => {
      const query = new URLSearchParams(window.location.search);
      if (search) query.set("buscar", search);
      else query.delete("buscar");
      const qs = query.toString();
      router.replace(`/buscar${qs ? `?${qs}` : ""}`, { scroll: false });
    }, 300);
    return () => clearTimeout(id);
  }, [search, pathname, router]);

  // Autofocus el input cuando entramos a /buscar (o cuando se fuerza searchMode)
  useEffect(() => {
    if (searchMode) inputRef.current?.focus();
  }, [searchMode]);

  // No esconder el header mientras el menú desplegable está abierto,
  // para no llevarnos el panel con él.
  const translateHidden = hidden && !menuOpen;
  const headerRef = useHeaderMetrics(translateHidden);

  const loadProgress = useRouteLoadingProgress(pathname);
  const pageInfo = useMemo(
    () => getPageInfo(pathname, data.random_title),
    [pathname, data.random_title],
  );

  return (
    <>
      {!pathname.includes("/t/") ? (
        <header
          ref={headerRef}
          className="nav-motion sticky top-0 z-50 w-full px-2 pb-1 pt-[max(0.375rem,env(safe-area-inset-top))] transition-transform duration-300"
          style={{
            transform: translateHidden ? "translateY(-100%)" : "translateY(0)",
          }}
        >
          {/* La burbuja */}
          <div className="relative mx-auto flex h-13 max-w-7xl items-center gap-1 overflow-hidden rounded-full border border-border/70 bg-card/80 px-1.5 shadow-[0_6px_24px_-12px_rgb(0_0_0/0.3)] backdrop-blur-xl backdrop-saturate-150">
            {/* Progreso de "carga de página" como línea inferior */}
            <div
              aria-hidden
              className="pointer-events-none absolute bottom-0 left-0 h-0.5 bg-primary transition-[width] duration-300 ease-out"
              style={{
                width: `${loadProgress}%`,
                opacity: loadProgress > 0 ? 1 : 0,
              }}
            />

            <div className="relative z-10 flex w-full items-center gap-1">
              {/* Izquierda: logo + nombre */}
              {searchMode ? (
                <Button
                  type="button"
                  variant={"ghost"}
                  onClick={() => router.push("/")}
                  aria-label="Volver"
                  className="size-10 shrink-0 rounded-full"
                >
                  <ArrowLeft className="size-5" />
                </Button>
              ) : (
                <Link
                  href="/"
                  className="flex shrink-0 items-center gap-2"
                  aria-label="Inicio"
                >
                  <Image
                    src={logoApp}
                    alt="RouMenu"
                    width={40}
                    height={40}
                    className="size-10 rounded-full object-cover"
                  />
                </Link>
              )}

              {/* Centro: info del sitio (dónde estás) tocable / input de búsqueda */}
              {searchMode ? (
                <div className="flex flex-1 items-center gap-2 pl-1">
                  <Input
                    ref={inputRef}
                    type="text"
                    inputMode="search"
                    onChange={(e) => {
                      typedRef.current = true;
                      setSearch(e.target.value);
                    }}
                    aria-label="Buscar"
                    value={search}
                    placeholder={`Buscar ${data.random_title ?? "productos"}...`}
                    className="h-10 w-full rounded-full border-0 bg-muted/70 px-4 text-base shadow-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring md:text-sm"
                  />
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => router.push("/buscar")}
                  aria-label="Buscar productos"
                  className="flex w-full min-w-0 flex-1 items-center gap-2 rounded-full py-1.5 pl-1.5 pr-1.5 text-left transition-colors hover:bg-accent/60"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold leading-tight text-foreground">
                      {pageInfo.title}
                    </span>
                    <span className="block truncate text-xs leading-tight text-muted-foreground">
                      {pageInfo.subtitle}
                    </span>
                  </span>
                  <span className="grid size-9 shrink-0 place-items-center rounded-full text-muted-foreground">
                    <Search className="size-4" />
                  </span>
                </button>
              )}

              <nav
                aria-label="Navegación principal"
                className="hidden shrink-0 items-center gap-1 lg:flex"
              >
                {primaryLinks.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    aria-current={pathname === link.href ? "page" : undefined}
                    className={cn(
                      "rounded-full px-3 py-2 text-sm font-medium outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring",
                      pathname === link.href
                        ? "bg-primary/10 text-primary hover:text-primary"
                        : "text-muted-foreground",
                    )}
                  >
                    {link.label}
                  </Link>
                ))}
              </nav>

              {/* Derecha: botón de menú */}

              <ResponsiveDrawer open={menuOpen} onOpenChange={setMenuOpen}>
                <DrawerTrigger asChild>
                  <Button
                    type="button"
                    variant={"ghost"}
                    aria-label={menuOpen ? "Cerrar menú" : "Abrir menú"}
                    aria-expanded={menuOpen}
                    className="size-10 shrink-0 rounded-full"
                  >
                    {menuOpen ? (
                      <X className="size-5" />
                    ) : (
                      <Menu className="size-5" />
                    )}
                  </Button>
                </DrawerTrigger>
                <ResponsiveDrawerContent
                  desktopHeight="full"
                  className={cn(
                    "flex flex-col bg-background/95 backdrop-blur-lg border-border p-3 transition-colors duration-300",
                    isMobile
                      ? "pb-[calc(env(safe-area-inset-bottom)+0.75rem)]"
                      : "p-4",
                  )}
                >
                  <DrawerHeader className="border-b border-border px-5 pb-4 pt-6 text-left">
                    <DrawerTitle className="text-lg font-semibold text-foreground">
                      Navegación RouMenu
                    </DrawerTitle>
                    <DrawerDescription className="text-sm text-muted-foreground">
                      Accede a las secciones y páginas del proyecto.
                    </DrawerDescription>
                  </DrawerHeader>

                  <div className="max-h-[70vh] overflow-y-auto px-5 py-5">
                    <Link
                      href="/buscar"
                      onClick={() => setMenuOpen(false)}
                      className="mb-5 flex items-center gap-3 rounded-xl bg-muted px-4 py-3 text-sm font-semibold text-foreground transition-colors hover:bg-accent"
                    >
                      <FaSearch className="size-4" />
                      Buscar en RouMenu
                    </Link>

                    <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
                      Explorar
                    </p>
                    <div className="mb-5 grid grid-cols-2 gap-2 md:grid-cols-1">
                      {primaryLinks.map((link) => (
                        <Link
                          key={link.href}
                          href={link.href}
                          onClick={() => setMenuOpen(false)}
                          className="flex items-center justify-between rounded-xl border border-border bg-card px-3 py-2.5 text-xs font-medium text-foreground transition-colors hover:bg-accent"
                        >
                          {link.label}
                          <ArrowRight
                            aria-hidden="true"
                            className="size-3.5 text-muted-foreground"
                          />
                        </Link>
                      ))}
                    </div>

                    <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
                      Más páginas
                    </p>
                    <div className="grid grid-cols-2 md:grid-cols-1 gap-2">
                      {secondaryPages.map((link) => (
                        <Link
                          key={link.href}
                          href={link.href}
                          onClick={() => setMenuOpen(false)}
                          className="flex items-center gap-2 rounded-xl border border-border bg-card px-3 py-2.5 text-xs font-medium text-foreground transition-colors hover:bg-accent"
                        >
                          <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
                            <link.icon className="size-3.5" />
                          </span>
                          {link.label}
                        </Link>
                      ))}
                    </div>
                  </div>

                  <DrawerFooter className="border-t border-border text-sm text-muted-foreground">
                    <div className="flex items-center justify-between">
                      <span>¿Necesitas soporte?</span>
                      <Link
                        href="/contacto"
                        onClick={() => setMenuOpen(false)}
                        className="font-semibold text-foreground underline underline-offset-2"
                      >
                        Contáctanos
                      </Link>
                    </div>
                  </DrawerFooter>
                </ResponsiveDrawerContent>
              </ResponsiveDrawer>
            </div>
          </div>
        </header>
      ) : null}
      {children}
    </>
  );
}

interface CardDrawerInterface {
  name: string;
  descripcion: string;
  path: string;
  icon: IconType;
}

export function CardDrawerActive({
  card,
  onClick,
}: {
  card: CardDrawerInterface;
  onClick: () => void;
}) {
  return (
    <Link href={card.path} className=" p-3.5 rounded-xl" onClick={onClick}>
      <card.icon className="w-5 h-5 mb-2" />
      <h3 className="font-semibold text-xs">{card.name}</h3>
      <p className="text-[10px] opacity-90 mt-0.5">{card.descripcion}</p>
    </Link>
  );
}

export function CardDrawer({
  card,
  onClick,
}: {
  card: CardDrawerInterface;
  onClick: () => void;
}) {
  return (
    <Link
      href={card.path}
      className=" border border-border  p-3.5 rounded-xl hover:bg-muted transition-colors"
      onClick={onClick}
    >
      <card.icon className="w-5 h-5 mb-2 " />
      <h3 className="font-semibold text-xs ">{card.name}</h3>
      <p className="text-[10px]  mt-0.5">{card.descripcion}</p>
    </Link>
  );
}
