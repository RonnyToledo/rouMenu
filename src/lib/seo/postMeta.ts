// lib/postMeta.ts
import { Metadata } from "next";
import { BlogService } from "@/services/blogService";
import { logoApp } from "@/lib/core/image";
import { SITE_URL } from "./siteMeta";
function trimToLength(s = "", max = 155) {
  if (!s) return "";
  if (s.length <= max) return s;
  const cut = s.slice(0, max);
  const lastSpace = cut.lastIndexOf(" ");
  return (lastSpace > 20 ? cut.slice(0, lastSpace) : cut).trim() + "...";
}

/**
 * buildPostMetadata
 * @param slug - slug del post (slug_blog)
 * @param opts - opciones opcionales (siteName, imageFallback, canonicalBase)
 */
export async function buildPostMetadata(
  slug: string,
  opts?: {
    siteName?: string;
    imageFallback?: string;
    canonicalBase?: string; // p.ej. https://roumenu.vercel.app
    path?: string;
  },
): Promise<Metadata> {
  const siteName = opts?.siteName ?? "RouMenu";
  const imageFallback = opts?.imageFallback ?? logoApp;
  const canonicalBase = (opts?.canonicalBase ?? SITE_URL).replace(/\/$/, "");

  if (!slug) {
    return {
      title: `${siteName} — Blog`,
      description: `${siteName} — artículos, tutoriales y recursos.`,
    };
  }

  try {
    const { post, error } = await BlogService.getPostBySlug(slug);

    if (error || !post) {
      return {
        title: "Post no encontrado",
        description: `${siteName} — No se encontró el artículo.`,
        robots: { index: false, follow: false },
      };
    }

    const postTitle = (post.title ?? "").trim();
    const postDesc = (post.abstract || post.description || "")
      .replace(/<[^>]*>/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    const authorName = post?.Sitios?.name ?? siteName;
    const postImage = post.image ?? post?.Sitios?.urlPoster ?? imageFallback;
    const publishedTime = post?.created_at ?? undefined;
    const canonical = `${canonicalBase}${opts?.path ?? `/blog/${encodeURIComponent(slug)}`}`;

    // Title: poner el título del artículo al inicio, luego sitio/brand. Mantener compacto.
    const rawTitle = `${postTitle} | ${siteName}`;
    const title =
      rawTitle.length > 70 ? rawTitle.slice(0, 67) + "..." : rawTitle;

    // Description truncada para meta description
    const description = trimToLength(
      postDesc ||
        `Lee ${postTitle} en el blog de ${authorName}. Descubre historias y novedades de negocios locales en ${siteName}.`,
      155,
    );

    // Open Graph
    const openGraph = {
      title,
      description,
      url: canonical,
      siteName,
      images: [
        {
          url: postImage,
          width: 1200,
          height: 630,
          alt: `${postTitle} — ${authorName}`,
        },
      ],
      type: "article" as const,
      publishedTime,
      authors: [authorName],
    };

    // Twitter
    const twitter = {
      card: "summary_large_image",
      title,
      description,
      images: [postImage],
    };

    return {
      title,
      description,
      metadataBase: new URL(canonicalBase),
      keywords: [postTitle, authorName, "negocios locales", "RouMenu"],
      alternates: {
        canonical,
      },
      openGraph,
      twitter,
      authors: [{ name: authorName }],
      robots: {
        index: true,
        follow: true,
      },
    };
  } catch (err) {
    console.error("buildPostMetadata error:", err);
    return {
      title: `${siteName} — Error`,
      description: "Ocurrió un error al generar los metadatos del post.",
      robots: { index: false, follow: false },
    };
  }
}
