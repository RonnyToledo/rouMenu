"use client";

import { useEffect, useState, useContext, useCallback } from "react";
import { supabase } from "@/lib/core/supabase";
import { MyContext } from "@/context/MyContext";
import { ReviewCard } from "./ReviewCard";
import { ReordenateData } from "@/functions/ReordenateDataReviews";
import CommentsView from "./CommentsView";
import {
  PAGE_SIZE,
  applyOwnerIdentity,
  type Review,
  type ReviewFilter,
} from "@/lib/catalog/reviews";

// Se re-exporta para no romper imports existentes (p. ej. "../About/CommentPage")
export type { Review } from "@/lib/catalog/reviews";

export default function CommentsPage() {
  const { store } = useContext(MyContext);
  const [filter, setFilter] = useState<ReviewFilter>("all");
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [page, setPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [totalCount, setTotalCount] = useState<number>(0);

  const fetchComments = useCallback(
    async (currentPage: number, filterParam: string, UUID: string) => {
      setLoading(true);
      try {
        const start = (currentPage - 1) * PAGE_SIZE;
        const end = start + PAGE_SIZE - 1;

        let query = supabase
          .from("comentTienda")
          .select("*, user(*), replies(*, user(*))", { count: "exact" })
          .eq("UIStore", UUID)
          .order("created_at", { ascending: false })
          .range(start, end);

        if (filterParam === "positive") query = query.gte("star", 3);
        else if (filterParam === "negative") query = query.lt("star", 2);

        const { data, count, error } = await query;

        if (error) throw error;

        if (data) {
          // Si el emisor es el owner (store.Editor), se muestra logo y nombre de la tienda
          setReviews(applyOwnerIdentity(ReordenateData(data, store), store));
          setTotalCount(count ?? 0);
          setTotalPages(Math.ceil((count ?? 0) / PAGE_SIZE));
        }
      } catch (err) {
        console.error("Error al cargar comentarios:", err);
      } finally {
        setLoading(false);
      }
    },
    [store],
  );

  useEffect(() => {
    if (store.UUID) {
      fetchComments(page, filter, store.UUID);
    }
  }, [page, filter, store.UUID, fetchComments]);

  const handleFilterChange = useCallback((value: ReviewFilter) => {
    setFilter(value);
    setPage(1);
  }, []);

  const handlePrevPage = useCallback(
    () => setPage((p) => Math.max(p - 1, 1)),
    [],
  );
  const handleNextPage = useCallback(
    () => setPage((p) => Math.min(p + 1, totalPages)),
    [totalPages],
  );

  return (
    <CommentsView
      reviews={reviews}
      loading={loading}
      filter={filter}
      onFilterChange={handleFilterChange}
      page={page}
      totalPages={totalPages}
      totalCount={totalCount}
      onPrev={handlePrevPage}
      onNext={handleNextPage}
      renderReview={(review) => (
        <ReviewCard key={review.id} {...review} setReviews={setReviews} />
      )}
    />
  );
}
