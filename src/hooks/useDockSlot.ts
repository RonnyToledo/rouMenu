"use client";

import { useEffect, useState } from "react";

/**
 * Busca un slot del Dock para montar contenido con un portal.
 * El Dock puede montarse después que la página, por eso se observa el DOM.
 * `undefined` = buscando, `null` = no hay slot (renderizar en línea).
 */
export function useDockSlot(id: string) {
  const [slot, setSlot] = useState<HTMLElement | null | undefined>(undefined);

  useEffect(() => {
    const find = () => setSlot(document.getElementById(id));
    find();
    const observer = new MutationObserver(find);
    observer.observe(document.body, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [id]);

  return slot;
}
