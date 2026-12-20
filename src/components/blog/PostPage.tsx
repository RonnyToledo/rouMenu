import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import type { Post } from "@/types/blog";
import type { NavPost } from "@/lib/store/blog-data";
import { logoApp } from "@/lib/core/image";
import { RiVerifiedBadgeFill } from "react-icons/ri";

import { TableOfContents } from "./TableOfContents";
import { HTMLPreviewWithLinkPreviews } from "./link-preview";
import { JsonLd } from "@/components/seo/JsonLd";
import { SITE_URL } from "@/lib/seo/siteMeta";

const slugify = (t: string) =>
  t
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "") // elimina acentos
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
const plain = (h: string) => h.replace(/<[^>]*>/g, "");
const HEADING = /<h([2-3])([^>]*)>([\s\S]*?)<\/h\1>/g;

function extractHeadings(html: string) {
  return [...html.matchAll(HEADING)].map((m) => ({
    level: Number(m[1]),
    text: plain(m[3]),
    id: slugify(plain(m[3])),
  }));
}

function addIdsToHeadings(html: string) {
  return html.replace(
    HEADING,
    (_m, level, attrs, content) =>
      `<h${level}${attrs} id="${slugify(plain(content))}">${content}</h${level}>`,
  );
}

function NavCard({
  post,
  dir,
  basePath,
}: {
  post: NonNullable<NavPost>;
  dir: "prev" | "next";
  basePath: string;
}) {
  return (
    <Link
      href={`${basePath}/${post.slug}`}
      className={`group flex flex-col gap-2 rounded-2xl border border-slate-200 bg-white p-5 transition hover:-translate-y-0.5 hover:border-slate-400 hover:shadow-lg hover:shadow-slate-900/5 ${dir === "next" ? "items-end text-right sm:col-start-2" : ""}`}
    >
      <span className="flex items-center gap-2 text-xs font-bold uppercase tracking-[.18em] text-slate-400">
        {dir === "prev" && (
          <ArrowLeft className="size-3.5 transition group-hover:-translate-x-1" />
        )}
        {dir === "prev" ? "Anterior" : "Siguiente"}
        {dir === "next" && (
          <ArrowRight className="size-3.5 transition group-hover:translate-x-1" />
        )}
      </span>
      <span className="line-clamp-2 font-semibold text-slate-950">
        {post.title}
      </span>
      {post.abstract && (
        <span className="line-clamp-2 text-sm text-slate-600">
          {post.abstract}
        </span>
      )}
    </Link>
  );
}

interface PostPageProps {
  post: Post;
  nav: { prev: NavPost; next: NavPost; isBook: boolean };
  basePath?: string;
  withNavOffset?: boolean;
}
export default function PostPage({
  post,
  nav,
  basePath = "/blog",
  withNavOffset = false,
}: PostPageProps) {
  const headings = extractHeadings(post.description);
  const canonical = new URL(
    `${basePath}/${encodeURIComponent(post.slug)}`,
    SITE_URL,
  ).toString();
  const description = plain(post.abstract || post.description).trim();
  const formattedDate = new Date(post.created_at).toLocaleDateString("es-ES", {
    timeZone: post.Sitios?.timezone_name || "America/Havana",
    year: "numeric",
    month: "short",
    day: "numeric",
  });
  const storeName = post.Sitios?.name ?? "";

  return (
    <div className="min-h-screen bg-white">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Article",
          headline: post.title,
          description,
          image: [post.image || logoApp],
          datePublished: post.created_at,
          author: {
            "@type": "Organization",
            name: storeName || "RouMenu",
          },
          publisher: {
            "@type": "Organization",
            name: storeName || "RouMenu",
            logo: {
              "@type": "ImageObject",
              url: post.Sitios?.urlPoster || logoApp,
            },
          },
          mainEntityOfPage: {
            "@type": "WebPage",
            "@id": canonical,
          },
        }}
      />
      {withNavOffset && <div className="h-16" />}
      <article className="mx-auto px-5 py-10 lg:px-8">
        <div className="mx-auto mb-10 max-w-3xl">
          <div className="relative aspect-video w-full overflow-hidden rounded-3xl border border-slate-200 bg-slate-100">
            <Image
              src={post.image || logoApp}
              alt={post.title || ""}
              fill
              sizes="(min-width:768px) 768px, 100vw"
              className="object-cover"
              priority
            />
          </div>
        </div>

        <header className="mx-auto mb-10 max-w-3xl text-center">
          <p className="text-xs font-bold uppercase tracking-[.2em] text-slate-500">
            Artículo
          </p>
          <h1 className="mt-4 text-balance text-4xl font-semibold tracking-[-.045em] text-slate-950 sm:text-5xl">
            {post.title}
          </h1>

          <div className="mt-6 flex items-center justify-center gap-3 text-sm">
            <Avatar className="size-10">
              <AvatarImage
                src={post.Sitios?.urlPoster || logoApp}
                alt={storeName}
              />
              <AvatarFallback>
                {storeName.substring(0, 2).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <div className="flex flex-col items-start">
              <span className="flex items-center gap-1 font-semibold text-slate-900">
                {storeName}
                {post.Sitios?.verified && (
                  <RiVerifiedBadgeFill
                    aria-label="Negocio verificado"
                    className="text-blue-500"
                  />
                )}
              </span>
              <time dateTime={post.created_at} className="text-slate-500">
                {formattedDate}
              </time>
            </div>
          </div>
        </header>

        {post.abstract ? (
          <div className="mx-auto mb-8 max-w-3xl">
            <p className="line-clamp-10 text-lg leading-8 text-slate-600">
              {post.abstract}
            </p>
          </div>
        ) : null}

        <div className="mx-auto max-w-3xl">
          <TableOfContents headings={headings} />
        </div>

        <div className="mx-auto max-w-3xl">
          <HTMLPreviewWithLinkPreviews
            html={addIdsToHeadings(post.description)}
          />
        </div>

        <footer className="mx-auto mt-16 max-w-3xl border-t border-slate-200 pt-8">
          {(nav.prev || nav.next) && (
            <>
              {!nav.isBook && (
                <p className="mb-4 text-xs font-bold uppercase tracking-[.18em] text-slate-400">
                  Sigue leyendo
                </p>
              )}
              <div className="grid gap-3 sm:grid-cols-2">
                {nav.prev && (
                  <NavCard post={nav.prev} dir="prev" basePath={basePath} />
                )}
                {nav.next && (
                  <NavCard post={nav.next} dir="next" basePath={basePath} />
                )}
              </div>
            </>
          )}

          <div className="mt-10 flex justify-center">
            <Link
              href={basePath}
              className="inline-flex items-center gap-2 rounded-full border border-slate-300 px-5 py-3 text-sm font-semibold text-slate-700 transition hover:border-slate-500 hover:text-slate-950"
            >
              <ArrowLeft className="size-4" />
              Ver todos los posts
            </Link>
          </div>
        </footer>
      </article>
    </div>
  );
}
