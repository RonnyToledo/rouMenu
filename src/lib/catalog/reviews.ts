import type { AppState } from "@/types/InitialStatus";
import { BannerApp, logoApp } from "@/lib/core/image";

export const PAGE_SIZE = 10;

export interface UserRelation {
  id: string;
  name: string;
  role: string;
  email: string;
  image: string | null;
  login: boolean;
}

export interface Review {
  id?: string;
  UIStore: string;
  cmt?: string;
  star: number;
  title?: string;
  created_at: string;
  user: UserRelation;
  user_id: string;
  reply: boolean;
  replies?: Review[];
  replies_coment?: Review[];
}

export type ReviewFilter = "all" | "positive" | "negative";

type OwnerSource = Pick<AppState, "Editor" | "name" | "urlPoster">;

/** ¿Quien emitió la reseña/respuesta es el owner de la tienda? */
export function isOwnerAuthor(
  review: Pick<Review, "user_id" | "user">,
  store: OwnerSource,
): boolean {
  if (!store.Editor) return false;
  return review.user_id === store.Editor || review.user?.id === store.Editor;
}

/**
 * Si el emisor es el owner, el nombre y la imagen visibles pasan a ser los
 * de la tienda. El resto del usuario (id, role, email…) no se toca para no
 * romper permisos ni lógica que dependa de él.
 */
function withStoreIdentity(review: Review, store: OwnerSource): Review {
  if (!isOwnerAuthor(review, store)) return review;
  return {
    ...review,
    user: {
      ...review.user,
      name: store.name || review.user.name,
      image: store.urlPoster || BannerApp || logoApp,
    },
  };
}

/** Aplica la identidad de la tienda a reseñas y a sus respuestas. */
export function applyOwnerIdentity(
  reviews: Review[],
  store: OwnerSource,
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
