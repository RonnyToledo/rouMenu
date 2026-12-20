"use client";

import React, { useContext, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { MyContext } from "@/context/MyContext";
import { useApp } from "@/context/AppContext";
import { useParams, usePathname } from "next/navigation";
import { NextChange, StoreState } from "./Hours-TIme";
import { useHeaderMetrics } from "@/hooks/useNavMetrics";
import {
  useRouteLoadingProgress,
  useScrollHide,
} from "@/hooks/useHeaderBehavior";
import { RiVerifiedBadgeFill } from "react-icons/ri";
import { ChevronLeft, MoreHorizontal } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { BannerApp, logoApp, logoUser } from "@/lib/core/image";
import { useDrawer } from "./DrawerComponent";
import {
  DEFAULT_STORE_TIME_ZONE,
  resolveStoreTimeZone,
} from "@/lib/time";

// ─── Helpers ──────────────────────────────────────────────────────────────────

function getGreeting(
  date = new Date(),
  timeZone = DEFAULT_STORE_TIME_ZONE,
) {
  const h = Number(
    new Intl.DateTimeFormat("en-US", {
      timeZone: resolveStoreTimeZone(timeZone).timeZone,
      hour: "2-digit",
      hourCycle: "h23",
    }).format(date),
  );
  if (h < 12) return "Buenos días";
  if (h < 19) return "Buenas tardes";
  return "Buenas noches";
}

const roundAction =
  "grid size-10 shrink-0 place-items-center rounded-full text-foreground outline-none transition-[background-color,transform] hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring active:scale-90";

// ─── Header ───────────────────────────────────────────────────────────────────

export default function Header() {
  const { user } = useApp();
  const { store, dispatchStore } = useContext(MyContext);
  const pathname = usePathname();
  const params = useParams();
  const { open: openDrawer } = useDrawer();
  const base = `/t/${store?.slug}`;
  const isCatalogHome = pathname === base || pathname === `${base}/`;

  const hidden = useScrollHide();
  const loadProgress = useRouteLoadingProgress(pathname);
  const headerRef = useHeaderMetrics(hidden);

  // "Atrás" sube un nivel (no depende del historial: sirve con enlaces directos)
  const backHref =
    pathname.includes("/coment") && params?.id
      ? `${base}/producto/${params.id}`
      : base;

  return (
    <header
      ref={headerRef}
      className="nav-motion sticky top-0 z-50 w-full bg-linear-to-b from-background from-40% to-transparent px-2 pb-1 pt-[max(0.375rem,env(safe-area-inset-top))] transition-transform duration-300 ease-snap motion-reduce:transition-none"
      style={{ transform: hidden ? "translateY(-100%)" : "translateY(0)" }}
    >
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

        {!isCatalogHome && (
          <Link href={backHref} aria-label="Volver" className={roundAction}>
            <ChevronLeft className="size-5" aria-hidden="true" />
          </Link>
        )}

        {/* Identidad de la tienda */}
        <Link
          href={base}
          className="flex min-w-0 flex-1 items-center gap-2.5 rounded-full text-left outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Image
            alt={`${store?.name || "Rou-Menu"} logo`}
            width={40}
            height={40}
            className="size-10 shrink-0 rounded-full border border-border object-cover"
            src={store?.poster_url || BannerApp || logoApp}
            onError={() =>
              dispatchStore({
                type: "Add",
                payload: { ...store, poster_url: "" },
              })
            }
          />
          <div className="min-w-0 flex-1">
            {isCatalogHome ? <HomeInfo /> : <HeaderInfo />}
          </div>
        </Link>

        {/* Acciones del home: saludo e información de la tienda */}
        {isCatalogHome && (
          <>
            {user && (
              <Greeting
                name={user.user_metadata?.full_name || user.user_metadata?.name}
                serverNow={store?.server_now ?? undefined}
                timeZone={store?.timezone_name ?? undefined}
              />
            )}
            <button
              type="button"
              onClick={openDrawer}
              aria-label="Menú desplegable"
              className={roundAction}
            >
              {user ? (
                <Avatar className="size-8 border border-border">
                  <AvatarImage
                    src={
                      user.user_metadata?.picture ||
                      user.user_metadata?.avatar_url ||
                      logoUser
                    }
                    alt={user.user_metadata?.full_name || "Usuario"}
                  />
                  <AvatarFallback className="text-[9px]">
                    {(user.user_metadata?.full_name?.[0] ?? "U").toUpperCase()}
                  </AvatarFallback>
                </Avatar>
              ) : (
                <MoreHorizontal className="size-5" aria-hidden="true" />
              )}
            </button>
          </>
        )}
      </div>
    </header>
  );
}

// ─── Greeting ─────────────────────────────────────────────────────────────────

const Greeting = ({
  name,
  serverNow,
  timeZone = DEFAULT_STORE_TIME_ZONE,
}: {
  name?: string;
  serverNow?: string;
  timeZone?: string;
}) => {
  // Se ancla al instante UTC del shell, no al reloj civil del dispositivo.
  const serverNowMs = Date.parse(serverNow ?? "");
  const [greeting, setGreeting] = useState("");
  useEffect(() => {
    const serverOffsetMs = Number.isFinite(serverNowMs)
      ? serverNowMs - Date.now()
      : 0;
    const update = () =>
      setGreeting(
        getGreeting(new Date(Date.now() + serverOffsetMs), timeZone),
      );
    update();
    const id = window.setInterval(update, 60_000);
    return () => window.clearInterval(id);
  }, [serverNowMs, timeZone]);

  if (!greeting) return null;
  const firstName = name?.trim().split(/\s+/)[0];

  return (
    <p className="max-w-28 shrink-0 text-right text-[10px] leading-tight text-muted-foreground max-[379px]:hidden">
      <span className="block truncate">{greeting}</span>
      {firstName && (
        <span className="block truncate font-semibold text-foreground">
          {firstName}
        </span>
      )}
    </p>
  );
};

// ─── HomeInfo ─────────────────────────────────────────────────────────────────

const HomeInfo = () => {
  const { store } = useContext(MyContext);

  return (
    <div className="flex min-w-0 flex-col items-start gap-0.5">
      <div className="flex max-w-full items-center gap-1">
        <p className="m-0 truncate text-sm font-semibold leading-tight tracking-tight text-foreground">
          {store?.name || "Rou-Menu"}
        </p>
        {store?.verified ? (
          <RiVerifiedBadgeFill
            aria-label="Tienda verificada"
            className="size-3.5 shrink-0 text-primary"
          />
        ) : null}
      </div>
      <div className="flex min-h-3.5 max-w-full items-center gap-1 overflow-hidden whitespace-nowrap text-[11px] text-muted-foreground">
        <StoreState schedule={store.horario} timeZone={store.timezone_name} serverNow={store.server_now} />
        <NextChange schedule={store.horario} timeZone={store.timezone_name} serverNow={store.server_now} />
      </div>
    </div>
  );
};

// ─── HeaderInfo (sin cambios) ─────────────────────────────────────────────────

const HeaderInfo = () => {
  const params = useParams();
  const pathname = usePathname();
  const { store } = useContext(MyContext);

  const currentProduct = useMemo(
    () => store.products.find((p) => p.product_id === params?.id),
    [store.products, params?.id],
  );

  const currentCategory = useMemo(
    () =>
      store.categories.find(
        (c) => c.id === (params?.uid || currentProduct?.category_id),
      ),
    [store.categories, params?.uid, currentProduct?.category_id],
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
      <div className="flex max-w-full items-center gap-1">
        <p
          className="m-0 truncate text-sm font-semibold leading-tight tracking-tight text-foreground"
          title={mainTitle ?? undefined}
        >
          {mainTitle}
        </p>
        {isHome && store.verified ? (
          <RiVerifiedBadgeFill className="text-primary size-3" />
        ) : null}
      </div>
      <div className="flex min-h-3.5 max-w-full items-center justify-start gap-1 overflow-hidden whitespace-nowrap text-[11px] text-muted-foreground">
        {isHome ? (
          <>
            <StoreState schedule={store.horario} timeZone={store.timezone_name} serverNow={store.server_now} />
            <NextChange schedule={store.horario} timeZone={store.timezone_name} serverNow={store.server_now} />
          </>
        ) : subtitle ? (
          <span
            className="max-w-full truncate text-[11px] leading-none text-muted-foreground"
            title={subtitle ?? undefined}
          >
            {subtitle}
          </span>
        ) : null}
      </div>
    </div>
  );
};
