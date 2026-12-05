"use client";
import React, { useContext, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { MapPin, Star, ChevronRight } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";
import { RiVerifiedBadgeFill } from "react-icons/ri";
import { MyContext } from "@/context/MyContext";
import { Contact } from "@/types/InitialStatus";
import { Skeleton } from "@/components/ui/skeleton";
import AppImage from "@/components/ui/AppImage";
import ExpandableText from "../../Specific/truncateText";
import { BannerApp, logoApp } from "@/lib/core/image";

const STICKY_AFTER = 260; // px de scroll para mostrar la barra fija

export default function CatalogHero() {
  const { store } = useContext(MyContext);
  const parallaxRef = useRef<HTMLDivElement>(null);
  const [stuck, setStuck] = useState(false);

  // Parallax leve + barra sticky (los hooks van antes de cualquier return)
  useEffect(() => {
    const reduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    let raf = 0;

    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const y = window.scrollY;
        setStuck(y > STICKY_AFTER);
        if (!reduce && parallaxRef.current) {
          parallaxRef.current.style.transform = `translate3d(0, ${
            Math.min(y, 240) * 0.2
          }px, 0)`;
        }
      });
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);

  const s = store;
  if (!s) return <HeroSkeleton />;

  const waContact = s.contacts?.find((c: Contact) => c.tipo === "wa");
  const location = [s.municipality, s.region?.region_name]
    .filter(Boolean)
    .join(", ");

  const hasRating = (s.comentarios?.total ?? 0) > 0;

  return (
    <section
      className="relative sm:mx-auto sm:max-w-7xl sm:px-6 sm:pt-4 lg:px-8"
      aria-label="Store hero"
    >
      {/* Banner: ES el hero */}
      <div className="relative h-80 overflow-hidden rounded-b-3xl md:h-104 xl:h-128 sm:rounded-3xl">
        <div
          ref={parallaxRef}
          className="absolute inset-x-0 -inset-y-[20%] will-change-transform"
        >
          <AppImage
            src={s.banner_url || BannerApp}
            alt={s.name ? `Banner de ${s.name}` : "Banner"}
            className="h-full w-full object-cover aspect-square"
            priority
            width={1600}
            height={900}
          />
        </div>

        {/* Degradado solo para legibilidad del texto */}
        <div className="absolute inset-0 bg-linear-to-t from-black/65 via-black/5 to-transparent" />

        {/* Info superpuesta, pequeña y sobria */}
        <div className="absolute inset-x-0 bottom-0 flex items-end gap-3 p-4 pb-8 sm:p-6 sm:pb-10 lg:p-8 lg:pb-12">
          <div className="size-12 shrink-0 overflow-hidden rounded-full border-2 border-white/90 bg-white/10">
            <AppImage
              src={s.poster_url || logoApp}
              alt={s.name ? `Logo de ${s.name}` : "Logo"}
              width={96}
              height={96}
              className="h-full w-full object-cover aspect-square"
            />
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <h1 className="truncate text-lg font-medium leading-tight text-white">
                {s.name}
              </h1>
              {s.verified ? (
                <RiVerifiedBadgeFill className="size-4 shrink-0 text-white" />
              ) : null}
            </div>

            <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-white/85">
              {hasRating ? (
                <Link
                  href={`/t/${s.slug}/about/ratings`}
                  className="inline-flex items-center gap-1 hover:text-white"
                >
                  <Star className="size-3 fill-amber-400/80 text-amber-400/80" />
                  {s.comentarios.promedio.toFixed(1)} · {s.comentarios.total}{" "}
                  reseñas
                </Link>
              ) : (
                <span>Sin reseñas</span>
              )}
              {location && (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="size-3" />
                  {location}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Dock flotante pegado al borde inferior del banner */}
      <div className="relative z-10 -mt-5 flex px-4 sm:px-6">
        <div className="flex items-center gap-1 rounded-full border border-border bg-background/85 p-1 shadow-xs backdrop-blur-md">
          <CatalogAction />
          {waContact && <WaAction url={waContact.url} />}
        </div>
      </div>

      {/* Descripción + chips + meta (todo compacto) */}
      <div className="px-4 pt-4 sm:px-6">
        {s.description && (
          <ExpandableText
            text={s.description.replace(/\s*\n+\s*/g, " ")}
            lines={2}
            className="max-w-2xl text-sm leading-relaxed text-muted-foreground"
          />
        )}
      </div>
    </section>
  );
}

/* ─── Acciones reutilizables (dock y barra fija) ─────────────── */

function CatalogAction({ compact = false }: { compact?: boolean }) {
  return (
    <a
      href="#products"
      className={`relative inline-flex min-h-11 items-center gap-1 rounded-full bg-primary px-4 font-medium text-primary-foreground transition after:absolute after:-inset-1.5 hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 active:scale-[0.97] ${
        compact ? "text-xs" : "text-sm"
      }`}
    >
      Ver catálogo <ChevronRight className="size-3.5" />
    </a>
  );
}

function WaAction({
  url,
  compact = false,
}: {
  url: string;
  compact?: boolean;
}) {
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className={`relative inline-flex min-h-11 items-center gap-1.5 rounded-full px-4 font-medium text-foreground transition after:absolute after:-inset-1.5 hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 active:scale-[0.97] ${
        compact ? "text-xs" : "text-sm"
      }`}
    >
      <FaWhatsapp className="size-4" /> WhatsApp
    </a>
  );
}

/* ─── Skeleton ───────────────────────────────────────────────── */

function HeroSkeleton() {
  return (
    <section className="sm:mx-auto sm:max-w-7xl sm:px-6 sm:pt-4 lg:px-8">
      <Skeleton className="h-80 w-full rounded-b-3xl md:h-104 xl:h-128 sm:rounded-3xl" />
      <div className="px-4 pt-4 sm:px-6">
        <Skeleton className="-mt-9 h-9 w-52 rounded-full" />
        <Skeleton className="mt-4 h-4 w-2/3 rounded" />
        <Skeleton className="mt-2 h-4 w-1/2 rounded" />
        <div className="mt-3 flex gap-2">
          <Skeleton className="h-6 w-16 rounded-full" />
          <Skeleton className="h-6 w-20 rounded-full" />
          <Skeleton className="h-6 w-14 rounded-full" />
        </div>
      </div>
    </section>
  );
}
