import type { Review } from "@/lib/catalog/reviews";
import { applyOwnerIdentity } from "@/lib/catalog/reviews";
import { logoUser } from "@/lib/core/image";
import type { AppState } from "@/types/domains/appState";

/**
 * Normaliza la identidad visual de los autores.
 * Owner y miembros activos del equipo aparecen como la tienda.
 * Se conserva siempre el user_id original para auditoría y moderación.
 */
export function ReordenateData(
  data: Review[],
  store: AppState,
  storeTeamUserIds: ReadonlySet<string> = new Set(),
): Review[] {
  const legacyStore = store as AppState & { editor_id?: string | null };
  const normalize = (review: Review): Review => {
    const isStoreAuthor =
      Boolean(review.user_id) &&
      ((review.user_id === (store.Editor || legacyStore.editor_id)) ||
        storeTeamUserIds.has(review.user_id || ""));

    return {
      ...review,
      user: {
        ...review.user,
        image: isStoreAuthor
          ? store.poster_url || logoUser
          : review.user?.image || logoUser,
        name: isStoreAuthor
          ? store.name || "Tienda"
          : review.user?.name || "Anonymous",
      },
      replies: (review.replies || review.replies_coment || []).map(normalize),
    };
  };

  return applyOwnerIdentity(data.map(normalize), store);
}
