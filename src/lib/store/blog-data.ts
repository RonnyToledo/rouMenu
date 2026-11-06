import sanitizeHtml from "sanitize-html"; // npm i sanitize-html && npm i -D @types/sanitize-html
import { createClient } from "../core/supabase";
import type { Post } from "@/types/blog"; // debe incluir: ui_store, former, next
import { cache } from "react";

const supabase = createClient();

const fmt = (d: string) =>
  new Date(d).toLocaleDateString("es-ES", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
const strip = (h: string) => h.replace(/<[^>]*>/g, " ");

// Publicado y con fecha de publicación ya cumplida (o sin fecha)
interface LiveQuery {
  eq(column: string, value: boolean): LiveQuery;
  or(filters: string): LiveQuery;
}

const live = <T>(q: T, now = new Date().toISOString()): T =>
  (q as T & LiveQuery)
    .eq("published", true)
    .or(`publish_at.is.null,publish_at.lte.${now}`) as T;

async function getPublicStoreIds(now = new Date().toISOString()) {
  const { data, error } = await supabase
    .from("Sitios")
    .select("UUID")
    .eq("active", true)
    .or(`plan_vence.is.null,plan_vence.gt.${now}`);

  if (error) {
    console.error("Error fetching public blog stores:", error.message);
    return [];
  }

  return (data ?? []).map((store) => store.UUID);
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
  created_at: string;
  Sitios: { name: string; verified: boolean } | null;
};

export async function getPostsPage(
  offset = 0,
  storeId?: string,
  publicOnly = true,
): Promise<PostPage> {
  const start = Math.max(0, Math.floor(offset));
  const now = new Date().toISOString();
  const storeIds = publicOnly ? await getPublicStoreIds(now) : [];
  if (publicOnly) {
    if (!storeIds.length || (storeId && !storeIds.includes(storeId))) {
      return { posts: [], hasMore: false, nextOffset: start };
    }
  }
  let q = live(
    supabase
      .from("blogs")
      .select(
        "slug,title,image,abstract,description,created_at,Sitios(name,verified)",
      )
      .not("slug", "is", null)
      .not("title", "is", null),
    now,
  );
  if (publicOnly) q = q.in("ui_store", storeIds);
  if (storeId) q = q.eq("ui_store", storeId);
  const { data } = await q
    .order("created_at", { ascending: false })
    .order("slug", { ascending: true })
    .range(start, start + POSTS_PAGE_SIZE);

  const rows = (data ?? []) as unknown as ListPostRow[];
  const validRows = rows.filter(
    (post): post is ListPostRow & { slug: string; title: string } =>
      Boolean(post.slug && post.title),
  );
  const posts = validRows.slice(0, POSTS_PAGE_SIZE).map((p) => ({
    slug: p.slug,
    title: p.title,
    image: p.image ?? null,
    abstract: p.abstract ?? null,
    date: fmt(p.created_at),
    store: p.Sitios?.name ?? "",
    storeVerified: p.Sitios?.verified ?? false,
    minutes: Math.max(
      1,
      Math.round(strip(p.description ?? "").split(/\s+/).length / 200),
    ),
  }));

  return {
    posts,
    hasMore: rows.length > POSTS_PAGE_SIZE,
    nextOffset: start + POSTS_PAGE_SIZE,
  };
}

export const getPosts = () => getPostsPage();
export const getPostsByStore = (storeId: string) =>
  getPostsPage(0, storeId, false);

export async function getStoreBySlug(sitioweb: string) {
  const { data } = await supabase
    .from("Sitios")
    .select("UUID,name")
    .eq("sitioweb", sitioweb)
    .maybeSingle();
  return data as { UUID: string; name: string } | null;
}

export const getPostBySlug = cache(
  async (slug: string, publicOnly = false): Promise<Post | null> => {
    const now = new Date().toISOString();
    const storeIds = publicOnly ? await getPublicStoreIds(now) : [];
    if (publicOnly && !storeIds.length) return null;

    let query = live(
      supabase
        .from("blogs")
        .select("*,Sitios(name,urlPoster,verified)")
        .eq("slug", slug),
      now,
    );
    if (publicOnly) query = query.in("ui_store", storeIds);
    const { data } = await query.maybeSingle();
    if (!data) return null;

    // description es HTML escrito por editores de tiendas: se sanitiza aquí.
    const description = sanitizeHtml(data.description ?? "", {
      allowedTags: sanitizeHtml.defaults.allowedTags.concat(["img"]),
      allowedAttributes: {
        ...sanitizeHtml.defaults.allowedAttributes,
        img: ["src", "alt", "width", "height"],
        "*": ["class"],
      },
    });
    return { ...data, description } as Post;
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
  const bySlug = async (s?: string | null): Promise<NavPost> =>
    s
      ? (
          await live(
            supabase.from("blogs").select(navCols).eq("slug", s),
          ).maybeSingle()
        ).data
      : null;

  const [prev, linked] = await Promise.all([
    bySlug(post.former),
    bySlug(post.next),
  ]);

  // Sin `next` válido: el siguiente en la cola (más nuevo, misma tienda)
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

  return { prev, next, isBook: Boolean(prev || linked) };
}
