// lib/getStoreComments.ts
import { supabase } from "../core/supabase";
import { getPublicProfile, loadPublicProfiles } from "./publicProfiles";

export interface StoreComment {
  id: number;
  cmt: string | null;
  star: number;
  created_at: string;
  user: {
    id: string;
    name: string | null;
    image: string | null;
  } | null;
}

/** Devuelve únicamente reseñas aprobadas; nunca opiniones pendientes. */
export async function getStoreComments(
  storeUUID: string,
): Promise<StoreComment[]> {
  const { data, error } = await supabase
    .from("store_comments")
    .select("id,comment,rating,created_at,user_id")
    .eq("store_id", storeUUID)
    .eq("status", "published")
    .gte("rating", 1)
    .lte("rating", 5)
    .order("created_at", { ascending: false })
    .limit(10);

  if (error) {
    console.error("Error fetching published store comments:", error.message);
    return [];
  }
  if (!data?.length) return [];

  const profiles = await loadPublicProfiles(
    data.map((comment) => comment.user_id),
  );

  return data.map((comment) => ({
    id: comment.id,
    cmt: comment.comment,
    star: comment.rating ?? 0,
    created_at: comment.created_at ?? "",
    user: getPublicProfile(comment.user_id, profiles),
  }));
}
