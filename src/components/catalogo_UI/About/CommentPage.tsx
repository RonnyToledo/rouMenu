"use client";

import { useContext } from "react";
import { MyContext } from "@/context/MyContext";
import { ReviewCard } from "./ReviewCard";
import CommentsView from "./CommentsView";
import { useReviewsFeed } from "@/hooks/useReviewsFeed";

// Se re-exporta para no romper imports existentes (p. ej. "../About/CommentPage")
export type { Review } from "@/lib/catalog/reviews";

export default function CommentsPage() {
  const { store } = useContext(MyContext);

  const feed = useReviewsFeed({
    table: "store_comments",
    repliesTable: "replies",
    ownerColumn: "store_id",
    // Debe ser stores.id_uuid
    ownerId: store.store_id,
  });

  return (
    <CommentsView
      title={store.name ? `Opiniones de ${store.name}` : "Opiniones"}
      description="Lee lo que nuestros clientes tienen que decir."
      imageUrl={store.poster_url}
      backHref={store.slug ? `/t/${store.slug}` : undefined}
      backLabel="Ver catálogo"
      reviews={feed.reviews}
      loading={feed.loading}
      error={feed.error}
      onRetry={feed.retry}
      filter={feed.filter}
      onFilterChange={feed.setFilter}
      page={feed.page}
      totalPages={feed.totalPages}
      filteredCount={feed.filteredCount}
      stats={feed.stats}
      onPrev={feed.prevPage}
      onNext={feed.nextPage}
      renderReview={(review) => (
        <ReviewCard
          key={review.id}
          {...review}
          setReviews={feed.setReviews}
          table="replies"
          reviewTable="store_comments"
          onRefresh={feed.retry}
          timeZone={store.timezone_name || "America/Havana"}
        />
      )}
    />
  );
}
