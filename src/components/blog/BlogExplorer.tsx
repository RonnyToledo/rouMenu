"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import {
  ArticleCard,
  CategoryChip,
  SectionHeading,
} from "@/components/home_UI/General/public-site";
import { logoApp } from "@/lib/core/image";
import type { PostPage, PostSummary } from "@/lib/store/blog-data";
import { RiVerifiedBadgeFill } from "react-icons/ri";

export function BlogExplorer({
  posts,
  hasMore: initialHasMore,
  nextOffset: initialNextOffset,
  storeId,
  basePath = "/blog",
  eyebrow = "Explora por tienda",
}: {
  posts: PostSummary[];
  hasMore: boolean;
  nextOffset: number;
  storeId?: string;
  basePath?: string;
  eyebrow?: string;
}) {
  const [loadedPosts, setLoadedPosts] = useState(posts);
  const [hasMore, setHasMore] = useState(initialHasMore);
  const [nextOffset, setNextOffset] = useState(initialNextOffset);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [filter, setFilter] = useState("Todos");

  const featured = loadedPosts[0];
  const stores = [
    "Todos",
    ...Array.from(new Set(loadedPosts.map((p) => p.store).filter(Boolean))),
  ];

  const visible = useMemo(
    () =>
      loadedPosts.filter(
        (p) =>
          p.slug !== featured?.slug &&
          (filter === "Todos" || p.store === filter),
      ),
    [loadedPosts, filter, featured],
  );

  const loadMore = async () => {
    setLoading(true);
    setLoadError(false);

    try {
      const params = new URLSearchParams({ offset: String(nextOffset) });
      if (storeId) params.set("storeId", storeId);

      const response = await fetch(`/api/blog-posts?${params}`, {
        cache: "no-store",
      });
      if (!response.ok) throw new Error("No se pudieron cargar los artículos");

      const page = (await response.json()) as PostPage;
      setLoadedPosts((current) => {
        const slugs = new Set(current.map((post) => post.slug));
        return [
          ...current,
          ...page.posts.filter((post) => !slugs.has(post.slug)),
        ];
      });
      setHasMore(page.hasMore);
      setNextOffset(page.nextOffset);
    } catch {
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  };

  if (!loadedPosts.length) {
    return (
      <p className="mx-auto max-w-7xl px-5 py-24 text-center text-sm text-slate-600">
        Aún no hay artículos publicados.
      </p>
    );
  }

  return (
    <>
      <section className="mx-auto max-w-7xl px-5 py-14 ">
        <div className="grid overflow-hidden rounded-3xl border border-slate-200 bg-white ">
          <div className="relative min-h-72 bg-slate-100 ">
            <Image
              src={featured.image || logoApp}
              alt={featured.title}
              fill
              sizes="50vw"
              className="object-cover"
              priority
            />
          </div>

          <div className="flex flex-col justify-center p-8">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
              {featured.store && (
                <>
                  <span className="inline-flex items-center gap-1">
                    {featured.store}
                    {featured.storeVerified && (
                      <RiVerifiedBadgeFill
                        aria-label="Negocio verificado"
                        className="text-blue-500"
                      />
                    )}
                  </span>
                  <span aria-hidden="true">·</span>
                </>
              )}
              <span>{featured.date}</span>
              <span aria-hidden="true">·</span>
              <span>{featured.minutes} min de lectura</span>
            </div>

            <h2 className="mt-4 text-3xl font-semibold tracking-[-0.04em] text-slate-950 ">
              {featured.title}
            </h2>

            {featured.abstract && (
              <p className="mt-5 line-clamp-4 max-w-xl text-base leading-7 text-slate-600">
                {featured.abstract}
              </p>
            )}

            <Link
              href={`${basePath}/${featured.slug}`}
              className="mt-7 inline-flex w-fit items-center gap-2 rounded-full bg-slate-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
            >
              Leer artículo
              <ArrowRight className="size-4" />
            </Link>
          </div>
        </div>
      </section>

      {loadedPosts.length > 1 && (
        <section className="mx-auto max-w-7xl px-5 pb-20 ">
          <SectionHeading
            eyebrow={eyebrow}
            title="Contenido para moverte mejor"
          />

          {stores.length > 2 && (
            <div className="mt-8 flex flex-wrap gap-2">
              {stores.map((s) => (
                <CategoryChip
                  key={s}
                  active={filter === s}
                  onClick={() => setFilter(s)}
                >
                  {s}
                </CategoryChip>
              ))}
            </div>
          )}

          {visible.length > 0 ? (
            <div className="mt-8 grid gap-5 ">
              {visible.map((p) => (
                <ArticleCard key={p.slug} post={p} basePath={basePath} />
              ))}
            </div>
          ) : (
            <div className="mt-8 rounded-3xl border border-dashed border-slate-300 bg-slate-50 px-6 py-16 text-center">
              <p className="text-sm font-medium text-slate-600">
                No hay otros artículos de esta tienda todavía.
              </p>
              <button
                type="button"
                onClick={() => setFilter("Todos")}
                className="mt-4 text-sm font-semibold text-slate-950 underline underline-offset-4"
              >
                Ver todos los artículos
              </button>
            </div>
          )}

          {hasMore && (
            <div className="mt-10 flex flex-col items-center gap-3">
              {loadError && (
                <p role="alert" className="text-sm text-red-700">
                  No se pudieron cargar más artículos. Inténtalo de nuevo.
                </p>
              )}
              <button
                type="button"
                onClick={loadMore}
                disabled={loading}
                className="rounded-full border border-slate-300 px-6 py-3 text-sm font-semibold text-slate-900 transition hover:border-slate-950 hover:bg-slate-50 disabled:cursor-wait disabled:opacity-60"
              >
                {loading ? "Cargando artículos..." : "Cargar más artículos"}
              </button>
            </div>
          )}
        </section>
      )}
    </>
  );
}
