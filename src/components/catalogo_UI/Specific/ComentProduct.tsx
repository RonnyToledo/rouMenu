"use client";

import { useContext } from "react";
import { MyContext } from "@/context/MyContext";
import { ReviewCard } from "../About/ReviewCard";
import CommentsView from "../About/CommentsView";
import { useReviewsFeed } from "@/hooks/useReviewsFeed";

export default function CommentsPage({ id }: { id: string }) {
  const { store } = useContext(MyContext);
  const product = store.products.find((p) => p.product_id === id);

  const feed = useReviewsFeed({
    table: "product_comments",
    repliesTable: "replies_coment",
    ownerColumn: "product_id",
    ownerId: id,
  });

  return (
    <CommentsView
      title={product?.title ? `Opiniones de ${product.title}` : "Opiniones"}
      description="Calificaciones de personas que compraron este producto."
      imageUrl={store.poster_url}
      backHref={store.slug ? `/t/${store.slug}/producto/${id}` : undefined}
      backLabel="Ver producto"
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
          table="replies_coment"
          reviewTable="product_comments"
          onRefresh={feed.retry}
          timeZone={store.timezone_name || "America/Havana"}
        />
      )}
    />
  );
}
