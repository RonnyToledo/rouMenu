import type { AppState } from "@/types/InitialStatus";
import { BannerApp, logoApp } from "@/lib/core/image";

export const PAGE_SIZE = 10;

export interface UserRelation {
  id: string;
  name: string | null;
  image: string | null;
}

export interface Review {
  id?: string;
  UIStore: string;
  cmt?: string;
  star: number;
  title?: string;
  created_at: string;
  user: UserRelation;
  user_id: string | null;
  reply: boolean;
  replies?: Review[];
  replies_coment?: Review[];
}

export type ReviewFilter = "all" | "positive" | "negative";

/** ¿Quien emitió la reseña/respuesta es el owner de la tienda? */
export function isOwnerAuthor(
  review: Pick<Review, "user_id" | "user">,
  store: AppState,
): boolean {
  if (!store.Editor) return false;
  return review.user_id === store.Editor || review.user?.id === store.Editor;
}

/**
 * Si el emisor es el owner, el nombre y la imagen visibles pasan a ser los
 * de la tienda.
 */
function withStoreIdentity(review: Review, store: AppState): Review {
  if (!isOwnerAuthor(review, store)) return review;
  return {
    ...review,
    user: {
      ...review.user,
      name: store.name || review.user.name,
      image: store.poster_url || BannerApp || logoApp,
    },
  };
}

/** Aplica la identidad de la tienda a reseñas y a sus respuestas. */
export function applyOwnerIdentity(
  reviews: Review[],
  store: AppState,
): Review[] {
  return reviews.map((review) => {
    const out = withStoreIdentity(review, store);
    const next = { ...out };
    if (review.replies) {
      next.replies = review.replies.map((r) => withStoreIdentity(r, store));
    }
    if (review.replies_coment) {
      next.replies_coment = review.replies_coment.map((r) =>
        withStoreIdentity(r, store),
      );
    }
    return next;
  });
}
