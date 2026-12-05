"use client";
import Image from "next/image";
import Link from "next/link";
import React, { useContext } from "react";
import {
  Clock,
  Eye,
  MapPin,
  MessageCircle,
  Star,
  Store,
  Truck,
} from "lucide-react";
import { MyContext } from "@/context/MyContext";
import { Current } from "@/types/InitialStatus";
import { BannerApp } from "@/lib/core/image";

export default function StoreHero() {
  const { store } = useContext(MyContext);

  const monedaDefecto = store?.monedas?.find((m: Current) => m.defecto);

  const deliveryZones = (store?.envios || []).length;
  const horario = store?.estadoHorario;
  const isOpen = horario?.abierto === true;
  const is24h = horario?.es_24h === true;
  const hasHorario = Boolean(horario && (horario.abierto || horario.proxima_apertura || horario.proximo_cierre));
  const whatsapp = store?.contacts?.find((c) => c.tipo === "wa");

  return (
    <div className="bg-background">
      {/* Hero Image */}
      <div className="relative w-full aspect-square overflow-hidden rounded-b-3xl">
        <Image
          src={store?.banner_url || BannerApp}
          alt={store?.name || "Store"}
          fill
          className="object-cover"
          priority
        />
        <div className="absolute inset-0 bg-linear-to-t from-black/90 via-black/30 to-transparent" />

        {/* Overlay de nombre */}
        <div className="absolute bottom-0 left-0 right-0 px-4 pb-12 pointer-events-none">
          <p className="text-white/60 text-[10px] font-medium tracking-widest uppercase mb-0.5">
            {store?.category_type}
          </p>
          <h1 className="font-serif text-2xl md:text-4xl font-bold text-white leading-tight drop-shadow-sm">
            {store?.name}
          </h1>
        </div>
      </div>

      {/* Info card flotante */}
      <div className="px-4 -mt-6 relative z-10 pb-4">
        <div className="bg-background/85 backdrop-blur-lg border border-border rounded-2xl shadow-sm overflow-hidden">
          {/* Fila superior: ubicación + rating */}
          <div className="flex items-center justify-between gap-2 flex-wrap px-4 pt-3 pb-2 border-b border-border">
            <Link
              href={`/t/${store?.slug}/about#ubicacion`}
              className="flex items-center gap-1 text-muted-foreground hover:text-foreground transition-colors"
            >
              <MapPin className="w-3.5 h-3.5" />
              <span className="text-xs">
                {store?.municipality}, {store?.region.region_name}
              </span>
            </Link>

            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground">
                {monedaDefecto?.nombre}
              </span>
              <Link
                href={`/t/${store?.slug}/about/ratings`}
                className="inline-flex min-h-11 items-center gap-1 rounded-full border border-border bg-secondary px-3 py-2 transition-colors hover:bg-muted"
              >
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                <span className="text-xs font-semibold text-foreground">
                  {store?.comentarios?.promedio?.toFixed(1) ?? "—"}
                </span>
                <span className="text-xs text-muted-foreground">
                  ({store?.comentarios?.total ?? 0} reseñas)
                </span>
              </Link>
            </div>
          </div>

          {/* Descripción */}
          {store?.description && (
            <p className="px-4 py-1 text-xs leading-relaxed text-muted-foreground line-clamp-3">
              {store.description}
            </p>
          )}

          {/* Señales reales de confianza/operación */}
          <div className="flex flex-wrap gap-2 px-4 pb-3 pt-1">
            {hasHorario && (
              <span
                className={`inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3 text-[11px] font-medium ${
                  isOpen
                    ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                    : "border-slate-200 bg-slate-50 text-slate-700"
                }`}
              >
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                {is24h
                  ? "Abierto 24h"
                  : isOpen
                    ? horario?.proximo_cierre
                      ? `Abierto · cierra ${horario.proximo_cierre}`
                      : "Abierto ahora"
                    : horario?.proxima_apertura
                      ? `Cerrado · abre ${horario.proxima_apertura}`
                      : "Cerrado ahora"}
              </span>
            )}
            {store?.delivery_enabled && (
              <span className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-border bg-background px-3 text-[11px] font-medium text-foreground">
                <Truck className="h-3.5 w-3.5" aria-hidden="true" />
                {deliveryZones > 0
                  ? `Domicilio · ${deliveryZones} zona${deliveryZones > 1 ? "s" : ""}`
                  : "Domicilio disponible"}
              </span>
            )}
            {store?.local_enabled && (
              <span className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-border bg-background px-3 text-[11px] font-medium text-foreground">
                <Store className="h-3.5 w-3.5" aria-hidden="true" />
                Recogida local
              </span>
            )}
            {whatsapp?.url && (
              <a
                href={whatsapp.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-border bg-background px-3 text-[11px] font-medium text-foreground transition-colors hover:bg-muted"
              >
                <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                WhatsApp
              </a>
            )}
          </div>

          {/* Stats grid */}
          <div className="grid grid-cols-2  md:grid-cols-5">
            {[
              {
                icon: Eye,
                value: (store?.visitas ?? 0).toLocaleString(),
                label: "Visitas",
              },
              {
                icon: Star,
                value: store?.comentarios?.promedio?.toFixed(1) ?? "—",
                label: "Valoración",
              },
              {
                icon: MessageCircle,
                value: store?.comentarios?.total ?? 0,
                label: "Reseñas",
              },

              ...(store.delivery_enabled
                ? [
                    {
                      icon: Truck,
                      value: `${deliveryZones} zona${deliveryZones > 1 ? "s" : ""}`,
                      label: "Delivery",
                    },
                  ]
                : []),
            ]
              .filter(Boolean)
              .map(({ icon: Icon, value, label }) => (
                <div key={label} className="p-3 text-center">
                  <Icon className="w-4 h-4 text-muted-foreground mx-auto mb-1" />
                  <p className="text-xl font-light text-foreground">{value}</p>
                  <p className="text-[10px] uppercase tracking-wider text-muted-foreground mt-0.5">
                    {label}
                  </p>
                </div>
              ))}
          </div>
        </div>
      </div>
    </div>
  );
}
