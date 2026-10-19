"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Search, Menu, X, ArrowLeft } from "lucide-react";
import Link from "next/link";
import type { IconType } from "react-icons/lib";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import Image from "next/image";
import { logoApp } from "@/lib/core/image";
import { useApp } from "@/context/AppContext";
import {
  Drawer,
  DrawerContent,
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

type StoreHeaderProps = {
  /**
   * Fuerza el modo búsqueda manualmente. Si no se pasa, se auto-detecta
   * según la ruta actual (/buscar).
   */
  searchMode?: boolean;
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

  // --- Detección de ruta para activar el modo búsqueda ---
  const isSearchRoute = pathname?.startsWith("/buscar") ?? false;
  const searchMode = searchModeProp ?? isSearchRoute;

  // --- Scroll-hide (tomado de Header) ---
  const hidden = useScrollHide();
  const lastScroll = useRef(0);

  useEffect(() => {
    if (pathname !== "/buscar") return;
    const id = setTimeout(() => {
      const url = `/buscar${search ? `?buscar=${encodeURIComponent(search)}` : ""}`;
      router.replace(url);
    }, 300);
    return () => clearTimeout(id);
  }, [search, pathname, router]);

  useEffect(() => {
    const onScroll = () => {
      const cur = window.pageYOffset;
      const last = lastScroll.current;
      const delta = cur - last;

      // ignorar micro-movimientos (evita jitter)
      if (Math.abs(delta) < 5) return;

      lastScroll.current = cur;
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Autofocus el input cuando entramos a /buscar (o cuando se fuerza searchMode)
  useEffect(() => {
    if (searchMode) inputRef.current?.focus();
  }, [searchMode]);

  // No esconder el header mientras el menú desplegable está abierto,
  // para no llevarnos el panel con él.
  const translateHidden = hidden && !menuOpen;

  const loadProgress = useRouteLoadingProgress(pathname);
  const pageInfo = useMemo(
    () => getPageInfo(pathname, data.random_title),
    [pathname, data.random_title],
  );

  return (
    <>
      {!pathname.includes("/t/") ? (
        <header
          className="sticky top-0 z-50 w-full bg-background/80 px-2 py-1 backdrop-blur-md transition-transform duration-300"
          style={{
            transform: translateHidden ? "translateY(-100%)" : "translateY(0)",
          }}
        >
          {/* La burbuja */}
          <div className="relative mx-auto flex h-12 max-w-2xl items-center gap-1 overflow-hidden rounded-full border border-border bg-card px-1 shadow-sm transition-colors hover:bg-accent/60">
            {/* Relleno de "carga de página" — simula la barra del navegador
                pero contenido dentro de la forma de la burbuja. */}
            <div
              aria-hidden
              className="pointer-events-none absolute inset-y-0 left-0 z-0 rounded-full bg-accent/70 transition-[width] duration-300 ease-out"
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
                  className=" size-9 transition-none"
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
                    className="size-11 rounded-full object-cover"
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
                    onChange={(e) => setSearch(e.target.value)}
                    value={search}
                    placeholder={`Buscar ${data.random_title ?? "productos"}...`}
                    className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground border-0 focus:ring-0 focus-visible:ring-0"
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

              {/* Derecha: botón de menú */}

              <Drawer open={menuOpen} onOpenChange={setMenuOpen}>
                <DrawerTrigger asChild>
                  <Button
                    type="button"
                    variant={"ghost"}
                    onClick={() => setMenuOpen((v) => !v)}
                    aria-label={menuOpen ? "Cerrar menú" : "Abrir menú"}
                    aria-expanded={menuOpen}
                    className="size-11"
                  >
                    {menuOpen ? (
                      <X className="size-5" />
                    ) : (
                      <Menu className="size-5" />
                    )}
                  </Button>
                </DrawerTrigger>
                <DrawerContent className="mx-auto w-full max-w-md bg-white p-0">
                  <DrawerHeader className="border-b border-slate-100 px-5 pb-4 pt-6 text-left">
                    <DrawerTitle className="text-lg font-semibold text-slate-900">
                      Navegación RouMenu
                    </DrawerTitle>
                    <DrawerDescription className="text-sm text-slate-500">
                      Accede a las secciones y páginas del proyecto.
                    </DrawerDescription>
                  </DrawerHeader>

                  <div className="max-h-[70vh] overflow-y-auto px-5 py-5">
                    <Link
                      href="/buscar"
                      onClick={() => setMenuOpen(false)}
                      className="mb-5 flex items-center gap-3 rounded-xl bg-slate-100 px-4 py-3 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-200"
                    >
                      <FaSearch className="size-4" />
                      Buscar en RouMenu
                    </Link>

                    <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-slate-400">
                      Más páginas
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      {otherPages.map((link) => (
                        <Link
                          key={link.href}
                          href={link.href}
                          onClick={() => setMenuOpen(false)}
                          className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2.5 text-xs font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50"
                        >
                          <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-slate-100 text-slate-600">
                            <link.icon className="size-3.5" />
                          </span>
                          {link.label}
                        </Link>
                      ))}
                    </div>
                  </div>

                  <DrawerFooter className="border-t border-slate-100 bg-slate-50 text-sm text-slate-600">
                    <div className="flex items-center justify-between">
                      <span>¿Necesitas soporte?</span>
                      <Link
                        href="/contacto"
                        onClick={() => setMenuOpen(false)}
                        className="font-semibold text-slate-900 underline underline-offset-2"
                      >
                        Contáctanos
                      </Link>
                    </div>
                  </DrawerFooter>
                </DrawerContent>
              </Drawer>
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
