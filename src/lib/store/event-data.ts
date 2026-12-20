import "server-only";
import sanitizeHtml from "sanitize-html";
import { cache } from "react";
import { createPublicSupabaseClient } from "@/lib/core/supabase-server";
import type { StoreEvent } from "@/types/event";

const supabase = createPublicSupabaseClient();

export type EventStore = {
  id_uuid: string;
  name: string | null;
  slug: string;
  poster_url: string | null;
  verified: boolean | null;
  timezone_name: string;
};

export async function getEventStoreBySlug(
  shop: string,
): Promise<EventStore | null> {
  const { data, error } = await supabase
    .from("stores")
    .select("id_uuid,name,slug,poster_url,verified,timezone_name")
    .eq("slug", shop)
    .maybeSingle();

  if (error) {
    console.error("Error fetching store for events:", error.message);
    return null;
  }

  return (data as EventStore | null) ?? null;
}

export async function getEventsByStore(
  storeId: string,
): Promise<StoreEvent[]> {
  const { data, error } = await supabase
    .from("events")
    .select(
      "id,store_id,title,slug,description,cover_image,location,event_url,starts_at,ends_at,status,created_at,updated_at",
    )
    .eq("store_id", storeId)
    .eq("status", "published")
    .order("starts_at", { ascending: true })
    .limit(100);

  if (error) {
    console.error("Error fetching public store events:", error.message);
    return [];
  }

  return (data ?? []) as StoreEvent[];
}

export const getEventBySlug = cache(
  async (slug: string, storeId: string): Promise<StoreEvent | null> => {
    const { data, error } = await supabase
      .from("events")
      .select("*")
      .eq("store_id", storeId)
      .eq("slug", slug)
      .eq("status", "published")
      .maybeSingle();

    if (error) {
      console.error("Error fetching public event:", error.message);
      return null;
    }
    if (!data) return null;

    const { data: storeRow } = await supabase
      .from("stores")
      .select("id_uuid,name,slug,poster_url,verified,timezone_name")
      .eq("id_uuid", storeId)
      .maybeSingle();
    // El tipo generado del esquema puede ir por detrás de la columna ya aplicada.
    const store = storeRow as
      | (typeof storeRow & { timezone_name?: string | null })
      | null;

    // La descripción se escribe desde RouAdmin: se sanitiza antes de pintarla.
    const description = sanitizeHtml(data.description ?? "", {
      allowedTags: sanitizeHtml.defaults.allowedTags.concat(["img"]),
      allowedAttributes: {
        ...sanitizeHtml.defaults.allowedAttributes,
        img: ["src", "alt", "width", "height"],
        "*": ["class"],
      },
    });

    return {
      ...data,
      description,
      Sitios: store
        ? {
            UUID: store.id_uuid,
            name: store.name ?? "",
            sitioweb: store.slug ?? "",
            urlPoster: store.poster_url ?? null,
            verified: store.verified ?? false,
            timezone_name: store.timezone_name ?? "America/Havana",
          }
        : null,
    } as StoreEvent;
  },
);
