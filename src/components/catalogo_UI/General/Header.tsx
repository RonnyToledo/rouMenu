"use client";

import React, { useContext, useEffect, useMemo, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MyContext } from "@/context/MyContext";
import { useApp } from "@/context/AppContext";
import { useSheet } from "./SheetComponent";
import { BannerApp, logoApp, logoUser } from "@/lib/core/image";
import { useParams, usePathname } from "next/navigation";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { NextChange, StoreState } from "./Hours-TIme";
import { BiMenuAltRight } from "react-icons/bi";
import {
  useRouteLoadingProgress,
  useScrollHide,
} from "@/hooks/useHeaderBehavior";
import { RiVerifiedBadgeFill } from "react-icons/ri";

// ─── Header ───────────────────────────────────────────────────────────────────

export default function Header() {
  const { user, smartBack, generalData } = useApp();
  const { open } = useSheet();
  const { store, dispatchStore } = useContext(MyContext);
  const params = useParams();
  const pathname = usePathname();
  const isHome = !params?.id && !params?.uid;

  const scrollHidden = useScrollHide();
  const hidden = Boolean(scrollHidden || generalData.top_hidden);
  const loadProgress = useRouteLoadingProgress(pathname);
  const headerRef = useRef<HTMLElement>(null);

  // Publica el espacio que ocupa el header para los elementos sticky de la página
  useEffect(() => {
    const h = headerRef.current?.offsetHeight ?? 56;
    document.documentElement.style.setProperty(
      "--header-offset",
      hidden ? "0px" : `${h}px`,
    );
  }, [hidden]);

  useEffect(() => {
    return () => {
      document.documentElement.style.removeProperty("--header-offset");
    };
  }, []);

  return (
    <header
      ref={headerRef}
      className="sticky top-0 z-50 w-full bg-background/80 px-2 py-1 backdrop-blur-md transition-transform duration-300"
      style={{
        transform: hidden ? "translateY(-100%)" : "translateY(0)",
      }}
    >
      {/* La burbuja: todo el componente toma el hover del antiguo botón de buscar */}
      <div className="relative mx-auto flex h-12 max-w-2xl items-center gap-1 overflow-hidden rounded-full border border-border bg-card px-1 shadow-sm transition-colors hover:bg-accent/60">
        {/* Relleno de "carga de página" */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-y-0 left-0 z-0 rounded-full bg-accent/70 transition-[width] duration-300 ease-out"
          style={{
            width: `${loadProgress}%`,
            opacity: loadProgress > 0 ? 1 : 0,
          }}
        />

        <div className="relative z-10 flex w-full items-center gap-1">
          {/* ── Izquierda: logo de la tienda / volver ── */}
          <Button
            variant="ghost"
            onClick={smartBack}
            size="icon"
            aria-label={isHome ? "Menú" : "Volver"}
            className="size-11 shrink-0 p-0! gap-0! text-foreground transition-all duration-300 rounded-full focus:outline-none"
          >
            {isHome ? (
              <Image
                alt={`${store?.name || "Rou-Menu"} logo`}
                width={40}
                height={40}
                className="size-10 rounded-full object-cover border border-border"
                src={store?.urlPoster || BannerApp || logoApp}
                onError={() =>
                  dispatchStore({
                    type: "Add",
                    payload: { ...store, urlPoster: "" },
                  })
                }
              />
            ) : (
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M19 12H5M12 19l-7-7 7-7" />
              </svg>
            )}
          </Button>

          {/* ── Centro: dónde estás (toca para buscar) ── */}
          <Link
            href={
              pathname == `/t/${store?.sitioweb}`
                ? `/t/${store?.sitioweb}/about`
                : `/t/${store?.sitioweb}`
            }
            aria-label="Buscar productos"
            className="flex min-w-0 flex-1 items-center gap-2 rounded-full py-1.5 pl-1.5 pr-1.5 text-left"
          >
            <div className="min-w-0 flex-1">
              <HeaderInfo />
            </div>
          </Link>

          {/* ── Derecha: avatar — abre el Sheet (hover propio) ── */}
          <div className="flex min-w-0 items-center gap-1 justify-end">
            <Link
              href={`/t/${store?.sitioweb}/search`}
              className="grid size-6 shrink-0 place-items-center rounded-full text-muted-foreground"
            >
              <Search className="size-4" />
            </Link>
            <Button
              variant="ghost"
              size="icon"
              onClick={open}
              aria-label="Perfil de usuario"
              className="size-11 shrink-0 p-1 text-foreground transition-all duration-300 rounded-full focus:outline-none"
            >
              {user ? (
                <Avatar className="w-8 h-8 border border-border">
                  <AvatarImage
                    src={
                      user?.user_metadata.picture ||
                      user?.user_metadata.avatar_url ||
                      logoUser
                    }
                    alt={user?.user_metadata.full_name || "Usuario"}
                  />
                  <AvatarFallback className="text-xs">
                    {user?.user_metadata.full_name?.split(" ")[0]?.[0] ?? "U"}
                  </AvatarFallback>
                </Avatar>
              ) : (
                <BiMenuAltRight className="size-5" />
              )}
            </Button>
          </div>
        </div>
      </div>
    </header>
  );
}

// ─── HeaderInfo (sin cambios) ─────────────────────────────────────────────────

const HeaderInfo = () => {
  const params = useParams();
  const pathname = usePathname();
  const { store } = useContext(MyContext);

  const currentProduct = useMemo(
    () => store.products.find((p) => p.productId === params?.id),
    [store.products, params?.id],
  );

  const currentCategory = useMemo(
    () =>
      store.categorias.find(
        (c) => c.id === (params?.uid || currentProduct?.caja),
      ),
    [store.categorias, params?.uid, currentProduct?.caja],
  );

  const isCommentPage = pathname.includes("/coment");
  const isHome = !params?.id && !params?.uid;

  const mainTitle = useMemo(() => {
    if (params?.id)
      return isCommentPage ? "Comentarios" : currentProduct?.title;
    if (params?.uid) return currentCategory?.name;
    return store?.name || "Rou-Menu";
  }, [
    params?.id,
    params?.uid,
    isCommentPage,
    currentProduct?.title,
    currentCategory?.name,
    store?.name,
  ]);

  const subtitle = params?.id
    ? isCommentPage
      ? (currentProduct?.title ?? null)
      : (currentCategory?.name ?? null)
    : params?.uid
      ? (store?.name ?? "Rou-Menu")
      : null;

  return (
    <div className="flex min-w-0 flex-col items-start gap-0.5">
      <div className="flex items-center gap-1.5">
        <p className="text-[13px] font-semibold tracking-tight text-foreground truncate max-w-[55vw] sm:max-w-xs leading-tight m-0">
          {mainTitle}
        </p>
        {isHome && store.verified ? (
          <RiVerifiedBadgeFill className="text-primary size-3" />
        ) : null}
      </div>
      <div className="flex items-center justify-start gap-1.5 min-h-3.5">
        {isHome ? (
          <>
            <StoreState schedule={store.horario} />
            <NextChange schedule={store.horario} />
          </>
        ) : subtitle ? (
          <span className="text-[11px] text-muted-foreground truncate max-w-40 leading-none">
            {subtitle}
          </span>
        ) : null}
      </div>
    </div>
  );
};
