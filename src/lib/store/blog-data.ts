import sanitizeHtml from "sanitize-html";
import { createClient } from "../core/supabase";
import type { Post } from "@/types/blog";
import { cache } from "react";

const supabase = createClient();

const fmt = (d: string, timeZone = "America/Havana") =>
  new Date(d).toLocaleDateString("es-ES", {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone,
  });

const strip = (h: string) => h.replace(/<[^>]*>/g, " ");

// Filtro de publicaciones visibles.
interface LiveQuery {
  eq(column: string, value: boolean): LiveQuery;
  or(filters: string): LiveQuery;
}

const live = <T>(q: T, now = new Date().toISOString()): T =>
  (q as T & LiveQuery)
    .eq("published", true)
    .or(`publish_at.is.null,publish_at.lte.${now}`) as T;

// Una tienda pública debe estar activa y no tener vencido su período.
type PublicStoreRow = {
  active: boolean | null;
  plan_expires_at: string | null;
};

function isPublicStore(
  store: PublicStoreRow | null | undefined,
  now = Date.now(),
) {
  if (!store || store.active !== true) return false;

  return (
    !store.plan_expires_at || new Date(store.plan_expires_at).getTime() > now
  );
}

async function getPublicStoreIds(now = new Date().toISOString()) {
  const { data, error } = await supabase
    .from("stores")
    .select("id_uuid,active,plan_expires_at")
    .eq("active", true)
    .or(`plan_expires_at.is.null,plan_expires_at.gt.${now}`);

  if (error) {
    console.error("Error fetching public blog stores:", error.message);
    return [];
  }

  return (data ?? [])
    .filter((store) => isPublicStore(store))
    .map((store) => store.id_uuid);
}

export type PostSummary = {
  slug: string;
  title: string;
  image: string | null;
  abstract: string | null;
  date: string;
  minutes: number;
  store: string;
  storeVerified: boolean;
};

export type PostPage = {
  posts: PostSummary[];
  hasMore: boolean;
  nextOffset: number;
};

export const POSTS_PAGE_SIZE = 10;

type ListPostRow = {
  slug: string | null;
  title: string | null;
  image: string | null;
  abstract: string | null;
  description: string | null;
  created_at: string | null;
  ui_store: string;
};

export async function getPostsPage(
  offset = 0,
  storeId?: string,
  publicOnly = true,
): Promise<PostPage> {
  const start = Math.max(0, Math.floor(offset));
  const now = new Date().toISOString();

  const storeIds = publicOnly ? await getPublicStoreIds(now) : [];

  if (
    publicOnly &&
    (!storeIds.length || (storeId && !storeIds.includes(storeId)))
  ) {
    return {
      posts: [],
      hasMore: false,
      nextOffset: start,
    };
  }

  let q = live(
    supabase
      .from("blogs")
      .select("slug,title,image,abstract,description,created_at,ui_store")
      .not("slug", "is", null)
      .not("title", "is", null),
    now,
  );

  if (publicOnly) q = q.in("ui_store", storeIds);
  if (storeId) q = q.eq("ui_store", storeId);

  const { data, error } = await q
    .order("created_at", { ascending: false })
    .order("slug", { ascending: true })
    .range(start, start + POSTS_PAGE_SIZE);

  if (error) {
    console.error("Error fetching blog posts:", error.message);

    return {
      posts: [],
      hasMore: false,
      nextOffset: start,
    };
  }

  const rows = (data ?? []) as unknown as ListPostRow[];

  const postStoreIds = [...new Set(rows.map((post) => post.ui_store))];

  const { data: stores, error: storesError } = postStoreIds.length
    ? await supabase
        .from("stores")
        .select("id_uuid,name,verified,timezone_name")
        .in("id_uuid", postStoreIds)
    : { data: [], error: null };

  if (storesError) {
    console.error(
      "Error fetching public stores for blog posts:",
      storesError.message,
    );
  }

  const storesById = new Map(
    (stores ?? []).map((store) => [
      store.id_uuid,
      {
        name: store.name ?? "",
        verified: store.verified ?? false,
        timezone_name: store.timezone_name ?? "America/Havana",
      },
    ]),
  );

  const validRows = rows.filter(
    (post): post is ListPostRow & { slug: string; title: string } =>
      Boolean(post.slug && post.title),
  );

  const posts = validRows.slice(0, POSTS_PAGE_SIZE).map((p) => {
    const store = storesById.get(p.ui_store);

    return {
      slug: p.slug,
      title: p.title,
      image: p.image ?? null,
      abstract: p.abstract ?? null,
      date: p.created_at ? fmt(p.created_at, store?.timezone_name) : "",
      store: store?.name ?? "",
      storeVerified: store?.verified ?? false,
      minutes: Math.max(
        1,
        Math.round(strip(p.description ?? "").split(/\s+/).length / 200),
      ),
    };
  });

  return {
    posts,
    hasMore: rows.length > POSTS_PAGE_SIZE,
    nextOffset: start + POSTS_PAGE_SIZE,
  };
}

export const getPosts = () => getPostsPage();

export const getPostsByStore = (storeId: string) =>
  getPostsPage(0, storeId, false);

// Busca una tienda por su slug canónico.
export async function getStoreBySlug(slug: string) {
  const { data, error } = await supabase
    .from("stores")
    .select("UUID:id_uuid,name")
    .eq("slug", slug)
    .maybeSingle();

  if (error) {
    console.error("Error fetching store by slug:", error.message);
    return null;
  }

  return data as { UUID: string; name: string | null } | null;
}

export const getPostBySlug = cache(
  async (slug: string, publicOnly = false): Promise<Post | null> => {
    const now = new Date().toISOString();

    const storeIds = publicOnly ? await getPublicStoreIds(now) : [];

    if (publicOnly && !storeIds.length) return null;

    let query = live(supabase.from("blogs").select("*").eq("slug", slug), now);

    if (publicOnly) query = query.in("ui_store", storeIds);

    const { data, error } = await query.maybeSingle();

    if (error || !data) {
      if (error) {
        console.error("Error fetching blog post:", error.message);
      }
      return null;
    }

    const { data: store, error: storeError } = await supabase
      .from("stores")
      .select(
        "UUID:id_uuid,name,sitioweb:slug,tipo:category_type,urlPoster:poster_url,verified,timezone_name",
      )
      .eq("id_uuid", data.ui_store)
      .maybeSingle();

    if (storeError) {
      console.error("Error fetching blog store:", storeError.message);
    }

    // description es HTML escrito por editores de tiendas: se sanitiza aquí.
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
            name: store.name ?? "",
            sitioweb: store.sitioweb ?? "",
            tipo: store.tipo ?? "",
            urlPoster: store.urlPoster ?? null,
            verified: store.verified ?? false,
            timezone_name: store.timezone_name ?? "America/Havana",
          }
        : {
            name: "",
            sitioweb: "",
            tipo: "",
          },
    } as Post;
  },
);

const navCols = "slug,title,image,abstract";

export type NavPost = {
  slug: string;
  title: string;
  image: string | null;
  abstract: string | null;
} | null;

export async function getPostNav(post: Post) {
  const bySlug = async (s?: string | null): Promise<NavPost> => {
    if (!s) return null;

    const { data, error } = await live(
      supabase.from("blogs").select(navCols).eq("slug", s),
    ).maybeSingle();

    if (error) {
      console.error("Error fetching blog navigation:", error.message);
      return null;
    }

    return data;
  };

  const [prev, linked] = await Promise.all([
    bySlug(post.former),
    bySlug(post.next),
  ]);

  // Sin `next` válido: buscar el siguiente artículo de la misma tienda.
  const next: NavPost =
    linked ??
    (
      await live(
        supabase
          .from("blogs")
          .select(navCols)
          .eq("ui_store", post.ui_store)
          .gt("created_at", post.created_at)
          .order("created_at", { ascending: true })
          .limit(1),
      ).maybeSingle()
    ).data;

  return {
    prev,
    next,
    isBook: Boolean(prev || linked),
  };
}
