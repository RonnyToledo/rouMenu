"use client";

import { useContext } from "react";
import { CompareContext } from "@/context/domainContexts";

/**
 * Selección de comparación persistente por tienda.
 * No se filtra contra el catálogo cargado: una selección sigue viva mientras
 * una ruta independiente pagina o hidrata los productos comparables.
 */
export function useCompare() {
  return useContext(CompareContext);
}
