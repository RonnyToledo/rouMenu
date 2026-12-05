"use client";

import React from "react";
import { usePathname } from "next/navigation";

/**
 * Contenedor del contenido del catálogo. Reserva el espacio del Dock en un solo
 * sitio. Las pantallas de alto completo (RouAI) calculan su propio alto.
 */
export function CatalogMain({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isFullScreen = /\/rou-ai\/?$/.test(pathname ?? "");

  return (
    <div className={isFullScreen ? undefined : "min-h-[80vh]"}>{children}</div>
  );
}
