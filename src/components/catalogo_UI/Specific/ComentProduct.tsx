"use client";

import { useContext } from "react";
import type { Product } from "@/types/InitialStatus";
import { MyContext } from "@/context/MyContext";
import { ReviewCard } from "../About/ReviewCard";
import CommentsView from "../About/CommentsView";
import { useReviewsFeed } from "@/hooks/useReviewsFeed";

export default function CommentsPage({ id, productData }: { id: string; productData?: Product | null }) {
  const { store } = useContext(MyContext);
  const product = productData ?? null;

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
        />
      )}
    />
  );
}
