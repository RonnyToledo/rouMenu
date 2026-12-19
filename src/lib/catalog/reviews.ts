import type { AppState } from "@/types/InitialStatus";
import { BannerApp, logoApp } from "@/lib/core/image";

export const PAGE_SIZE = 10;

export interface UserRelation {
  id: string;
  name: string | null;
  image: string | null;
}

export interface Review {
  /** bigint de PostgreSQL normalizado a string para conservar el identificador. */
  id?: string;
  UIStore: string;
  cmt?: string;
  star: number;
  title?: string;
  created_at: string;
  user: UserRelation;
  user_id: string | null;
  reply: boolean;
  parent_reply_id?: string | null;
  replies?: Review[];
  /** Compatibilidad con consumidores antiguos. */
  replies_coment?: Review[];
}

export type ReviewFilter = "all" | "positive" | "negative";

/** ¿Quien emitió la reseña/respuesta es el editor propietario de la tienda? */
export function isOwnerAuthor(
  review: Pick<Review, "user_id" | "user">,
  store: AppState,
): boolean {
  const editorId = store.Editor || (store as unknown as { editor_id?: string }).editor_id;
  if (!editorId) return false;
  return review.user_id === editorId || review.user?.id === editorId;
}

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

/** Aplica la identidad de la tienda también a todas las respuestas anidadas. */
function applyIdentityRecursively(review: Review, store: AppState): Review {
  const out = withStoreIdentity(review, store);

  return {
    ...out,
    replies: out.replies?.map((reply) =>
      applyIdentityRecursively(reply, store),
    ),
    replies_coment: out.replies_coment?.map((reply) =>
      applyIdentityRecursively(reply, store),
    ),
  };
}

export function applyOwnerIdentity(
  reviews: Review[],
  store: AppState,
): Review[] {
  return reviews.map((review) => applyIdentityRecursively(review, store));
}
