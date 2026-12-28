"use client";

import { useCallback, useContext, useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/core/supabase";
import { MyContext } from "@/context/MyContext";
import { ReordenateData } from "@/lib/catalog/review-normalization";
import {
  PAGE_SIZE,
  type Review,
  type ReviewFilter,
  type UserRelation,
} from "@/lib/catalog/reviews";
import {
  getPublicProfile,
  loadPublicProfiles,
} from "@/lib/content/publicProfiles";

export type ReviewsSource =
  | {
      table: "store_comments";
      repliesTable: "replies";
      ownerColumn: "store_id";
      /** stores.id_uuid */
      ownerId: string | null | undefined;
    }
  | {
      table: "product_comments";
      repliesTable: "replies_coment";
      ownerColumn: "product_id";
      /** products.product_id */
      ownerId: string | null | undefined;
    };

export type ReviewStats = {
  total: number;
  average: number;
  positivePercent: number;
  distribution: Record<number, number>;
};

const EMPTY_STATS: ReviewStats = {
  total: 0,
  average: 0,
  positivePercent: 0,
  distribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
};

const STATS_BATCH_SIZE = 1000;
type Row = Record<string, unknown>;

type RatingRow = { rating: number | null };

const asText = (value: unknown): string | undefined =>
  typeof value === "string" ? value : undefined;

/** PostgreSQL bigint puede llegar como number o string desde PostgREST. */
const asId = (value: unknown): string | null => {
  if (typeof value === "string" && value.length > 0) return value;
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  return null;
};

function publicUser(
  userId: string | null,
  nameSnapshot: unknown,
  profiles: Map<
    string,
    { id: string; name: string | null; image: string | null }
  >,
): UserRelation {
  const profile = getPublicProfile(userId, profiles);

  return {
    id: userId ?? "",
    name: profile?.name ?? asText(nameSnapshot) ?? "Usuario",
    image: profile?.image ?? null,
  };
}

function buildStats(rows: RatingRow[]): ReviewStats {
  const distribution: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  let sum = 0;
  let rated = 0;

  for (const { rating } of rows) {
    if (rating == null || !Number.isFinite(Number(rating)) || rating < 1) {
      continue;
    }

    const bucket = Math.min(5, Math.round(Number(rating)));
    distribution[bucket] += 1;
    sum += Number(rating);
    rated += 1;
  }

  return {
    total: rows.length,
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
  return "No se pudieron cargar las opiniones.";
}

/**
 * No se limita a los primeros 1.000 registros: Supabase aplica un límite de
 * respuesta por petición. Se recorren lotes para que las estadísticas sigan
 * siendo correctas cuando la tienda acumule más opiniones.
 */
async function loadPublishedRatings(
  table: ReviewsSource["table"],
  ownerColumn: ReviewsSource["ownerColumn"],
  ownerId: string,
): Promise<RatingRow[]> {
  const result: RatingRow[] = [];
  let from = 0;

  while (true) {
    const { data, error } = await supabase
      .from(table)
      .select("rating")
      .eq(ownerColumn, ownerId)
      .eq("status", "published")
      .order("id", { ascending: true })
      .range(from, from + STATS_BATCH_SIZE - 1);

    if (error) throw error;

    const batch = (data ?? []) as RatingRow[];
    result.push(...batch);

    if (batch.length < STATS_BATCH_SIZE) break;
    from += STATS_BATCH_SIZE;
  }

  return result;
}

function mapRepliesTree(
  rows: Row[],
  ownerId: string,
  profiles: Map<
    string,
    { id: string; name: string | null; image: string | null }
  >,
): Review[] {
  const mapped = rows
    .filter((row) => asText(row.status) === "published")
    .map((row) => ({
      parentId: asId(row.parent_reply_id),
      review: {
        id: asId(row.id) ?? "",
        UIStore: ownerId,
        cmt: asText(row.cmt) ?? asText(row.comment),
        star: 0,
        created_at: String(row.created_at ?? ""),
        user_id: asId(row.user_id),
        user: publicUser(asId(row.user_id), row.author_name_snapshot, profiles),
        reply: true,
        parent_reply_id: asId(row.parent_reply_id),
        replies: [] as Review[],
      } satisfies Review,
    }))
    .sort((a, b) => a.review.created_at.localeCompare(b.review.created_at));

  const byId = new Map<string, Review>();
  for (const { review } of mapped) {
    if (review.id) byId.set(review.id, review);
  }
  const topLevel: Review[] = [];

  for (const item of mapped) {
    const parent = item.parentId ? byId.get(item.parentId) : undefined;

    if (parent && parent.id !== item.review.id) {
      parent.replies = [...(parent.replies ?? []), item.review];
    } else {
      // Si falta un padre por una consulta incompleta, no se pierde la respuesta.
      topLevel.push(item.review);
    }
  }

  return topLevel;
}

export function useReviewsFeed({
  table,
  repliesTable,
  ownerColumn,
  ownerId,
}: ReviewsSource) {
  const { store } = useContext(MyContext);
  const storeId = asId((store as unknown as Row).id_uuid);
  const [filter, setFilterState] = useState<ReviewFilter>("all");
  const [page, setPage] = useState(1);
  const [rawReviews, setReviews] = useState<Review[]>([]);
  const [filteredCount, setFilteredCount] = useState(0);
  const [stats, setStats] = useState<ReviewStats>(EMPTY_STATS);
  const [loading, setLoading] = useState<boolean>(Boolean(ownerId));
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [storeTeamUserIds, setStoreTeamUserIds] = useState<string[]>([]);
  useEffect(() => {
    if (!ownerId) {
      setStoreTeamUserIds([]);
      setReviews([]);
      setFilteredCount(0);
      setStats(EMPTY_STATS);
      setError(null);
      setLoading(false);
      return;
    }

    const owner = ownerId;
    let cancelled = false;

    async function load() {
      setStoreTeamUserIds([]);
      setLoading(true);
      setError(null);

      try {
        // Se especifica la FK para evitar depender de la inferencia de PostgREST.
        // La propiedad embebida se normaliza como "replies" en ambas tablas.
        // Solo se piden columnas públicas: la moderación no sale al cliente.
        const reviewColumns =
          "id,comment,rating,created_at,user_id,author_name_snapshot";
        const replyColumns =
          "id,cmt,created_at,user_id,author_name_snapshot,parent_reply_id,status";
        const replyRelation =
          table === "store_comments"
            ? `replies:replies!replies_id_comment_fkey(${replyColumns})`
            : `replies:replies_coment!replies_coment_id_comment_fkey(${replyColumns})`;

        const from = (page - 1) * PAGE_SIZE;
        let pageQuery = supabase
          .from(table)
          .select(`${reviewColumns}, ${replyRelation}`, { count: "exact" })
          .eq(ownerColumn, owner)
          // Importante: los propietarios pueden leer pendientes por RLS.
          // Esta página pública debe mostrar exclusivamente opiniones aprobadas.
          .eq("status", "published")
          // También filtramos la relación embebida; se vuelve a validar al mapear.
          .eq("replies.status", "published")
          .order("created_at", { ascending: false })
          .range(from, from + PAGE_SIZE - 1);

        if (filter === "positive") pageQuery = pageQuery.gte("rating", 4);
        else if (filter === "negative") pageQuery = pageQuery.lte("rating", 2);

        const [pageRes, ratingRows] = await Promise.all([
          pageQuery,
          loadPublishedRatings(table, ownerColumn, owner),
        ]);

        if (pageRes.error) throw pageRes.error;
        if (cancelled) return;

        const rows = (pageRes.data ?? []) as unknown as Row[];
        const repliesOf = (row: Row): Row[] =>
          Array.isArray(row.replies) ? (row.replies as Row[]) : [];
        const allReplyRows = rows.flatMap(repliesOf);
        // Identificar autores que pertenecen al equipo de la tienda.
        // Se incluyen tanto autores de opiniones como autores de respuestas.
        const authorIds = Array.from(
          new Set(
            [...rows, ...allReplyRows]
              .map((row) => asId(row.user_id))
              .filter((id): id is string => Boolean(id)),
          ),
        );

        let teamIds: string[] = [];

        if (storeId && authorIds.length > 0) {
          const { data, error } = await supabase.rpc(
            "get_store_team_author_ids",
            {
              p_store_id: storeId,
              p_user_ids: authorIds,
            },
          );

          if (error) throw error;

          teamIds = Array.isArray(data)
            ? data.filter((id): id is string => typeof id === "string")
            : [];
        }

        if (cancelled) return;

        setStoreTeamUserIds(teamIds);
        const profiles = await loadPublicProfiles([
          ...rows.map((row) => asId(row.user_id)),
          ...allReplyRows.map((reply) => asId(reply.user_id)),
        ]);
        if (cancelled) return;

        const mapped: Review[] = rows.map((row) => {
          const userId = asId(row.user_id);
          const replies = mapRepliesTree(repliesOf(row), owner, profiles);

          return {
            id: asId(row.id) ?? "",
            UIStore: owner,
            cmt: asText(row.comment) ?? asText(row.cmt),
            star: Number(row.rating ?? row.star ?? 0),
            created_at: String(row.created_at ?? ""),
            user_id: userId,
            user: publicUser(userId, row.author_name_snapshot, profiles),
            reply: false,
            replies,
          };
        });

        setReviews(mapped);
        setFilteredCount(pageRes.count ?? 0);
        setStats(buildStats(ratingRows));
      } catch (err) {
        if (cancelled) return;
        setStoreTeamUserIds([]);
        console.error("Error al cargar opiniones:", err);
        setReviews([]);
        setFilteredCount(0);
        setStats(EMPTY_STATS);
        setError(errorMessage(err));
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [
    ownerId,
    table,
    repliesTable,
    ownerColumn,
    page,
    filter,
    reloadKey,
    storeId,
  ]);

  // ReordenateData aplica fallbacks de perfil e identidad visual del editor.
  const reviews = useMemo(
    () => ReordenateData(rawReviews, store, new Set(storeTeamUserIds)),
    [rawReviews, store, storeTeamUserIds],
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
