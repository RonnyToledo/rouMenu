// lib/getStoreComments.ts
import { supabase } from "../core/supabase";
import {
  getPublicProfile,
  loadPublicProfiles,
} from "./publicProfiles";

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
export async function getStoreComments(
  storeUUID: string,
): Promise<StoreComment[]> {
  const { data, error } = await supabase
    .from("store_comments")
    .select("id,comment,rating,created_at,user_id")
    .eq("store_id", storeUUID)
    .gt("rating", 0) // solo comentarios con rating
    .order("created_at", { ascending: false })
    .limit(10);
  if (error) {
    console.error("Error fetching store comments:", error);
    return [];
  }
  if (!data) return [];
  const profiles = await loadPublicProfiles(
    data.map((comment) => comment.user_id),
  );
  return data.map((comment) => ({
    id: comment.id,
    cmt: comment.comment,
    star: comment.rating,
    created_at: comment.created_at,
    user: getPublicProfile(comment.user_id, profiles),
  })) as StoreComment[];
}
