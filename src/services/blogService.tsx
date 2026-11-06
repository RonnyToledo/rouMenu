import { supabase } from "@/lib/core/supabase";
import { Post } from "@/types/blog";

// Query base reutilizable
const BASE_BLOG_QUERY = "*, Sitios(sitioweb, name, tipo, urlPoster)";

async function getPublicStoreIds(now: string): Promise<string[]> {
  const { data, error } = await supabase
    .from("Sitios")
    .select("UUID")
    .eq("active", true)
    .or(`plan_vence.is.null,plan_vence.gt.${now}`);

  if (error) {
    console.error("Error fetching public stores:", error);
    return [];
  }

  return (data ?? []).map((store) => store.UUID);
}

export class BlogService {
  /**
   * Obtiene todos los posts con paginación opcional
   */
  static async getAllPosts(options?: {
    limit?: number;
    offset?: number;
  }): Promise<{ posts: Post[]; error: Error | null }> {
    const now = new Date().toISOString();
    const storeIds = await getPublicStoreIds(now);
    if (storeIds.length === 0) return { posts: [], error: null };

    let query = supabase
      .from("blogs")
      .select(BASE_BLOG_QUERY)
      .eq("published", true)
      .or(`publish_at.is.null,publish_at.lte.${now}`)
      .in("ui_store", storeIds)
      .order("created_at", { ascending: false });

    if (options?.limit) {
      query = query.limit(options.limit);
    }

    if (options?.offset) {
      query = query.range(
        options.offset,
        options.offset + (options.limit || 10) - 1,
      );
    }

    const { data, error } = await query;

    if (error) {
      console.error("Error fetching posts:", error);
      return { posts: [], error };
    }

    return { posts: data || [], error: null };
  }

  /**
   * Obtiene un post por slug
   */
  static async getPostBySlug(
    slug: string,
  ): Promise<{ post: Post | null; error: Error | null }> {
    const now = new Date().toISOString();
    const storeIds = await getPublicStoreIds(now);
    if (storeIds.length === 0) return { post: null, error: null };

    const { data, error } = await supabase
      .from("blogs")
      .select(BASE_BLOG_QUERY)
      .eq("published", true)
      .or(`publish_at.is.null,publish_at.lte.${now}`)
      .in("ui_store", storeIds)
      .eq("slug", slug)
      .single();

    if (error) {
      console.error(`Error fetching post with slug ${slug}:`, error);
      return { post: null, error };
    }

    return { post: data, error: null };
  }

  /**
   * Obtiene posts por sitio
   */
  static async getPostsBySite(
    siteId: string,
  ): Promise<{ posts: Post[]; error: Error | null }> {
    const now = new Date().toISOString();
    const storeIds = await getPublicStoreIds(now);
    if (!storeIds.includes(siteId)) return { posts: [], error: null };

    const { data, error } = await supabase
      .from("blogs")
      .select(BASE_BLOG_QUERY)
      .eq("published", true)
      .or(`publish_at.is.null,publish_at.lte.${now}`)
      .in("ui_store", storeIds)
      .eq("ui_store", siteId)
      .order("created_at", { ascending: false });

    if (error) {
      console.error(`Error fetching posts for site ${siteId}:`, error);
      return { posts: [], error };
    }

    return { posts: data || [], error: null };
  }

  /**
   * Obtiene todos los slugs para generateStaticParams
   */
  static async getAllSlugs(): Promise<string[]> {
    const now = new Date().toISOString();
    const storeIds = await getPublicStoreIds(now);
    if (storeIds.length === 0) return [];

    const { data, error } = await supabase
      .from("blogs")
      .select("slug")
      .eq("published", true)
      .or(`publish_at.is.null,publish_at.lte.${now}`)
      .in("ui_store", storeIds)
      .not("slug", "is", null);

    if (error) {
      console.error("Error fetching slugs:", error);
      return [];
    }

    return data?.map((post: { slug: string }) => post.slug) || [];
  }
}
