"use client";

import { useCallback, useContext, useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/core/supabase";
import { MyContext } from "@/context/MyContext";
import { ReordenateData } from "@/functions/ReordenateDataReviews";
import {
  PAGE_SIZE,
  applyOwnerIdentity,
  type Review,
  type ReviewFilter,
  type UserRelation,
} from "@/lib/catalog/reviews";
import {
  getPublicProfile,
  loadPublicProfiles,
} from "@/lib/content/publicProfiles";

export type ReviewsSource = {
  /** Tabla de comentarios */
  table: "store_comments" | "product_comments";
  /** Tabla de respuestas (FK id_comment -> table.id) */
  repliesTable: "replies" | "replies_coment";
  /** Columna que apunta al dueño del comentario */
  ownerColumn: "store_id" | "product_id";
  /** stores.id_uuid o products.product_id */
  ownerId: string | null | undefined;
};

export type ReviewStats = {
  total: number;
  average: number;
  positivePercent: number;
  /** Cantidad de reseñas por estrella (1..5) */
  distribution: Record<number, number>;
};

const EMPTY_STATS: ReviewStats = {
  total: 0,
  average: 0,
  positivePercent: 0,
  distribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
};

type Row = Record<string, unknown>;

const asText = (value: unknown): string | undefined =>
  typeof value === "string" ? value : undefined;

const asId = (value: unknown): string | null =>
  typeof value === "string" && value ? value : null;

const emptyUser = (id: string | null): UserRelation => ({
  id: id ?? "",
  name: null,
  image: null,
});

function buildStats(
  rows: Array<{ rating: number | null }> | null,
): ReviewStats {
  const list = rows ?? [];
  const distribution: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  let sum = 0;
  let rated = 0;

  for (const { rating } of list) {
    if (!rating || rating < 1) continue;
    const bucket = Math.min(5, Math.round(rating));
    distribution[bucket] += 1;
    sum += rating;
    rated += 1;
  }

  return {
    total: list.length,
    average: rated > 0 ? sum / rated : 0,
    positivePercent:
      rated > 0
        ? Math.round(((distribution[4] + distribution[5]) / rated) * 100)
        : 0,
    distribution,
  };
}

function errorMessage(err: unknown): string {
  if (err && typeof err === "object" && "message" in err) {
    return String((err as { message: unknown }).message);
  }
  return "No se pudieron cargar los comentarios.";
}

export function useReviewsFeed({
  table,
  repliesTable,
  ownerColumn,
  ownerId,
}: ReviewsSource) {
  const { store } = useContext(MyContext);

  const [filter, setFilterState] = useState<ReviewFilter>("all");
  const [page, setPage] = useState(1);
  const [rawReviews, setReviews] = useState<Review[]>([]);
  const [filteredCount, setFilteredCount] = useState(0);
  const [stats, setStats] = useState<ReviewStats>(EMPTY_STATS);
  const [loading, setLoading] = useState<boolean>(Boolean(ownerId));
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!ownerId) {
      setLoading(false);
      return;
    }

    const owner = ownerId;
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);

      try {
        const from = (page - 1) * PAGE_SIZE;
        const select: string = `*, ${repliesTable}(*)`;

        let query = supabase
          .from(table)
          .select(select, { count: "exact" })
          .eq(ownerColumn, owner)
          .order("created_at", { ascending: false })
          .range(from, from + PAGE_SIZE - 1);

        if (filter === "positive") query = query.gte("rating", 4);
        else if (filter === "negative") query = query.lte("rating", 2);

        const [pageRes, statsRes] = await Promise.all([
          query,
          supabase.from(table).select("rating").eq(ownerColumn, owner),
        ]);

        if (pageRes.error) throw pageRes.error;
        if (cancelled) return;

        const rows = (pageRes.data ?? []) as unknown as Row[];
        const repliesOf = (row: Row): Row[] =>
          Array.isArray(row[repliesTable]) ? (row[repliesTable] as Row[]) : [];

        const profiles = await loadPublicProfiles(
          rows.flatMap((row) => [
            asId(row.user_id),
            ...repliesOf(row).map((reply) => asId(reply.user_id)),
          ]),
        );
        if (cancelled) return;

        const mapped: Review[] = rows.map((row) => {
          const userId = asId(row.user_id);
          const replies: Review[] = repliesOf(row)
            .slice()
            .sort((a, b) =>
              String(a.created_at ?? "").localeCompare(
                String(b.created_at ?? ""),
              ),
            )
            .map((reply) => {
              const replyUserId = asId(reply.user_id);
              return {
                id: String(reply.id ?? ""),
                UIStore: owner,
                cmt: asText(reply.cmt) ?? asText(reply.comment),
                star: 0,
                created_at: String(reply.created_at ?? ""),
                user_id: replyUserId,
                user:
                  getPublicProfile(replyUserId, profiles) ??
                  emptyUser(replyUserId),
                reply: true,
              };
            });

          return {
            id: String(row.id ?? ""),
            UIStore: owner,
            cmt: asText(row.comment) ?? asText(row.cmt),
            star: Number(row.rating ?? row.star ?? 0),
            created_at: String(row.created_at ?? ""),
            user_id: userId,
            user: getPublicProfile(userId, profiles) ?? emptyUser(userId),
            reply: false,
            replies,
          };
        });

        setReviews(mapped);
        setFilteredCount(pageRes.count ?? 0);

        if (statsRes.error) {
          console.error("Error al calcular estadísticas:", statsRes.error);
        } else {
          setStats(
            buildStats(
              (statsRes.data ?? []) as unknown as Array<{
                rating: number | null;
              }>,
            ),
          );
        }
      } catch (err) {
        if (cancelled) return;
        console.error("Error al cargar comentarios:", err);
        setReviews([]);
        setFilteredCount(0);
        setError(errorMessage(err));
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [ownerId, table, repliesTable, ownerColumn, page, filter, reloadKey]);

  // La identidad del owner depende de `store`, pero no debe disparar un refetch
  const reviews = useMemo(
    () => applyOwnerIdentity(ReordenateData(rawReviews, store), store),
    [rawReviews, store],
  );

  const totalPages = Math.max(1, Math.ceil(filteredCount / PAGE_SIZE));

  const setFilter = useCallback((value: ReviewFilter) => {
    setFilterState(value);
    setPage(1);
  }, []);

  const prevPage = useCallback(() => setPage((p) => Math.max(p - 1, 1)), []);
  const nextPage = useCallback(
    () => setPage((p) => Math.min(p + 1, totalPages)),
    [totalPages],
  );
  const retry = useCallback(() => setReloadKey((k) => k + 1), []);

  return {
    reviews,
    setReviews,
    loading,
    error,
    retry,
    filter,
    setFilter,
    page,
    totalPages,
    filteredCount,
    stats,
    prevPage,
    nextPage,
  };
}
