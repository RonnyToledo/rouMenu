import "server-only";

import { createPublicSupabaseClient } from "@/lib/core/supabase-server";

const supabase = createPublicSupabaseClient();
import { Post } from "@/types/blog";

type PublicBlogStore = {
  id_uuid: string;
  slug: string;
  name: string;
  category_type: string | null;
  poster_url: string | null;
};

async function getPublicStoreIds(now: string): Promise<string[]> {
  const { data, error } = await supabase
    .from("stores")
    .select("id_uuid")
    .eq("active", true)
    .or(`plan_expires_at.is.null,plan_expires_at.gt.${now}`);

  if (error) {
    console.error("Error fetching public stores:", error);
    return [];
  }

  return (data ?? []).map(
    (store) => (store as { id_uuid: string }).id_uuid,
  );
}

async function attachPublicStores<T extends { ui_store: string }>(
  posts: T[],
): Promise<
  Array<
    T & {
      Sitios: {
        sitioweb: string;
        name: string;
        tipo: string | null;
        urlPoster: string | null;
      } | null;
    }
  >
> {
  const storeIds = [...new Set(posts.map((post) => post.ui_store))];
  const { data, error } = storeIds.length
    ? await supabase
        .from("stores")
        .select("id_uuid,slug,name,category_type,poster_url")
        .in("id_uuid", storeIds)
    : { data: [], error: null };
  if (error) {
    console.error("Error fetching public blog stores:", error.message);
    return posts.map((post) => ({ ...post, Sitios: null }));
  }
  const stores = new Map(
    (data ?? []).map((row) => {
      const store = row as PublicBlogStore;
      return [
        store.id_uuid,
        {
          sitioweb: store.slug,
          name: store.name,
          tipo: store.category_type,
          urlPoster: store.poster_url,
        },
      ];
    }),
  );
  return posts.map((post) => ({
    ...post,
    Sitios: stores.get(post.ui_store) ?? null,
  }));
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
      .select("*")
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

    return { posts: await attachPublicStores(data ?? []), error: null };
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
      .select("*")
      .eq("published", true)
      .or(`publish_at.is.null,publish_at.lte.${now}`)
      .in("ui_store", storeIds)
      .eq("slug", slug)
      .single();

    if (error) {
      console.error(`Error fetching post with slug ${slug}:`, error);
      return { post: null, error };
    }

    const [post] = await attachPublicStores([data]);
    return { post, error: null };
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
      .select("*")
      .eq("published", true)
      .or(`publish_at.is.null,publish_at.lte.${now}`)
      .in("ui_store", storeIds)
      .eq("ui_store", siteId)
      .order("created_at", { ascending: false });

    if (error) {
      console.error(`Error fetching posts for site ${siteId}:`, error);
      return { posts: [], error };
    }

    return { posts: await attachPublicStores(data ?? []), error: null };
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
