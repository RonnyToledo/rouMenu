import { supabase } from "@/lib/core/supabase";

export type PublicProfile = {
  id: string;
  name: string | null;
  image: string | null;
};

export async function loadPublicProfiles(
  userIds: Array<string | null | undefined>,
): Promise<Map<string, PublicProfile>> {
  const ids = [...new Set(userIds.filter((id): id is string => Boolean(id)))];
  if (!ids.length) return new Map();

  const { data, error } = await supabase
    .from("public_profiles")
    .select("id,name,image")
    .in("id", ids);

  if (error) {
    console.error("Error fetching public profiles:", error.message);
    return new Map();
  }

  return new Map((data ?? []).map((profile) => [profile.id, profile]));
}

export function getPublicProfile(
  userId: string | null | undefined,
  profiles: Map<string, PublicProfile>,
): PublicProfile | null {
  return userId ? (profiles.get(userId) ?? null) : null;
}
