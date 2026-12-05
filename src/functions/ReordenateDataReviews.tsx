import { Review } from "@/components/catalogo_UI/About/CommentPage";
import { logoUser } from "@/lib/core/image";
import { AppState } from "@/types/InitialStatus";

export function ReordenateData(data: Review[], store: AppState) {
  return data.map((obj) => ({
    ...obj,
    reply: false,
    user: {
      ...obj.user,
      image:
        (obj.user_id === store.Editor
          ? store?.poster_url
          : obj.user?.image || logoUser) || logoUser,
      name:
        obj.user_id === store.Editor
          ? store?.name || "Anonymous"
          : obj.user.name || "Anonymous",
    },
    replies: (obj.replies || obj.replies_coment || []).map((rep: Review) => ({
      ...rep,
      reply: true,
      user: {
        ...rep.user,
        image:
          rep.user_id === store.Editor
            ? store?.poster_url
            : rep.user?.image || logoUser,
        name:
          rep.user_id === store.Editor
            ? store?.name || "Anonymous"
            : rep.user?.name || "Anonymous",
      },
    })),
  }));
}
