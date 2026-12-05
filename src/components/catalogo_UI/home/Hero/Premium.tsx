"use client";
import React, { useContext } from "react";
import { MapPin, Star, ArrowRight } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";
import { RiVerifiedBadgeFill } from "react-icons/ri";
import { MyContext } from "@/context/MyContext";
import AppImage from "@/components/ui/AppImage";
import ExpandableText from "../../Specific/truncateText";
import { ScrollTo } from "@/functions/ScrollTo";
import { BannerApp, logoApp } from "@/lib/core/image";

export default function HeroPremium() {
  const { store } = useContext(MyContext);
  const total = store?.comentarios?.total ?? 0;
  const promedio = store?.comentarios?.promedio ?? 0;

  const location = [store?.municipality, store?.region?.region_name]
    .filter(Boolean)
    .join(", ");

  const waHref = store?.phone
    ? `https://wa.me/${store.phone}?text=${encodeURIComponent(
        "Hola! Estoy interesado en conocer más sobre tus productos.",
      )}`
    : null;

  return (
    <section
      aria-label="Perfil de la tienda"
      className="px-2 py-2 sm:px-6 sm:py-4 lg:px-8"
    >
      <div className="mx-auto grid max-w-7xl overflow-hidden rounded-2xl border border-border bg-card shadow-sm sm:rounded-3xl lg:grid-cols-[1.15fr_0.85fr]">
        {/* Banner más bajo en móvil: los CTA entran en el primer pantallazo */}
        <div className="relative h-auto min-h-52  overflow-hidden sm:h-88 lg:h-104">
          <AppImage
            src={store?.banner_url || BannerApp}
            alt={store?.name ? `Banner de ${store.name}` : "Banner"}
            className="aspect-square sm:aspect-auto w-full animate-[hero-zoom_600ms_cubic-bezier(0.23,1,0.32,1)] object-cover motion-reduce:animate-none "
            priority
            width={1200}
            height={600}
          />
          {store?.category_type && (
            <span className="absolute left-3 top-3 rounded-full bg-background/90 px-2.5 py-1 text-[11px] font-medium text-foreground shadow-sm sm:left-4 sm:top-4 sm:px-3 sm:py-1.5 sm:text-xs">
              {store.category_type}
            </span>
          )}
        </div>

        <div className="flex min-w-0 flex-col justify-center border-t border-border p-4 sm:p-8 lg:border-l lg:border-t-0 lg:p-9 xl:p-10">
          <div className="flex min-w-0 items-center gap-3 sm:gap-4">
            <div className="size-12 shrink-0 overflow-hidden rounded-full border border-border bg-muted shadow-sm sm:size-16">
              <AppImage
                src={store?.poster_url || logoApp}
                alt={store?.name ? `Logo de ${store.name}` : "Logo"}
                width={128}
                height={128}
                className="h-full w-full object-cover"
              />
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <h1 className="wrap-break-word font-serif text-xl font-semibold leading-tight tracking-tight text-foreground sm:text-3xl">
                  {store?.name || "Tienda"}
                </h1>
                {store?.verified ? (
                  <RiVerifiedBadgeFill
                    aria-label="Tienda verificada"
                    className="size-4 shrink-0 text-primary"
                  />
                ) : null}
              </div>

              <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-muted-foreground sm:mt-2">
                <span className="inline-flex items-center gap-1">
                  <Star
                    aria-hidden="true"
                    className="size-3 fill-amber-500 text-amber-500"
                  />
                  {total > 0
                    ? `${promedio.toFixed(1)} · ${total} reseñas`
                    : "Sin reseñas"}
                </span>
                {location && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin aria-hidden="true" className="size-3" />
                    {location}
                  </span>
                )}
              </div>
            </div>
          </div>

          {store?.description && (
            <ExpandableText
              text={store.description.replace(/\s*\n+\s*/g, " ")}
              lines={2}
              className="mt-3 max-w-[44ch] text-[13px] leading-relaxed text-muted-foreground sm:mt-5 sm:text-sm"
            />
          )}

          {/* Móvil: dos botones al 50%; desde sm: tamaño natural */}
          <div className="mt-4 grid grid-cols-2 gap-2 sm:mt-6 sm:flex sm:flex-wrap">
            <button
              type="button"
              onClick={() => ScrollTo("products")}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-primary px-4 text-sm font-medium text-primary-foreground transition hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 active:scale-[0.97]"
            >
              Ver productos
              <ArrowRight aria-hidden="true" className="size-4" />
            </button>
            {waHref ? (
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-border px-4 text-sm font-medium text-foreground transition hover:border-primary/50 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 active:scale-[0.97]"
              >
                <FaWhatsapp aria-hidden="true" className="size-4" />
                Contactar
              </a>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}
