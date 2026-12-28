"use client";

import React, { useContext, useMemo } from "react";
import { Pencil, Star, Store, Trash2 } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { MyContext } from "@/context/MyContext";
import { isOwnerAuthor, type Review } from "@/lib/catalog/reviews";

export type RepliesTable = "replies" | "replies_coment";

export function countReplies(replies: Review[] = []): number {
  return replies.reduce(
    (total, reply) => total + 1 + countReplies(reply.replies ?? []),
    0,
  );
}

export function dbBigintId(value: string | undefined, label: string): number {
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed <= 0) {
    throw new Error(`El identificador de ${label} no es válido.`);
  }
  return parsed;
}

export function getErrorMessage(error: unknown): string {
  if (error && typeof error === "object" && "message" in error) {
    return String((error as { message: unknown }).message);
  }
  return "No se pudo completar la acción. Inténtalo de nuevo.";
}

/** Botones de edición/borrado reservados al autor del contenido. */
export function AuthorActions({
  onEdit,
  onDelete,
  disabled,
}: {
  onEdit: () => void;
  onDelete: () => void;
  disabled?: boolean;
}) {
  return (
    <>
      <button
        type="button"
        onClick={onEdit}
        disabled={disabled}
        className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-border px-3 text-xs font-medium text-muted-foreground transition-colors hover:bg-background hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-40"
      >
        <Pencil aria-hidden="true" className="size-3.5" />
        Editar
      </button>
      <button
        type="button"
        onClick={onDelete}
        disabled={disabled}
        className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-border px-3 text-xs font-medium text-destructive transition-colors hover:bg-destructive/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-40"
      >
        <Trash2 aria-hidden="true" className="size-3.5" />
        Eliminar
      </button>
    </>
  );
}



function formatDate(dateString: string): string {
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return "";
  const diffInDays = Math.floor(
    (Date.now() - date.getTime()) / (1000 * 60 * 60 * 24),
  );
  if (diffInDays <= 0) return "Hoy";
  if (diffInDays === 1) return "Ayer";
  if (diffInDays < 7) return `Hace ${diffInDays} días`;
  if (diffInDays < 30) {
    const weeks = Math.floor(diffInDays / 7);
    return `Hace ${weeks} ${weeks === 1 ? "semana" : "semanas"}`;
  }
  return date.toLocaleDateString("es-ES", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function StarRating({ star }: { star: number }) {
  return (
    <div
      className="flex items-center gap-0.5"
      role="img"
      aria-label={`${star} de 5 estrellas`}
    >
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          aria-hidden="true"
          className={`size-4 ${
            i <= star
              ? "fill-amber-600 text-amber-600 dark:fill-amber-400 dark:text-amber-400"
              : "text-muted-foreground/30"
          }`}
        />
      ))}
    </div>
  );
}

type Author = Pick<Review, "user" | "user_id" | "created_at">;

export function AuthorRow({ user, user_id, created_at }: Author) {
  const { store } = useContext(MyContext);
  const owner = isOwnerAuthor({ user, user_id }, store);

  const displayName = owner
    ? store.name || user.name || "Tienda"
    : user.name || "Usuario";
  const displayImage = owner
    ? store.poster_url || user.image || ""
    : user.image || "";

  const initials = useMemo(
    () =>
      displayName
        ?.split(" ")
        .map((n) => n[0])
        .join("")
        .toUpperCase()
        .slice(0, 2) || "?",
    [displayName],
  );
  const avatarSrc =
    displayImage ||
    `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(displayName || "Usuario")}`;
  const date = useMemo(() => formatDate(created_at), [created_at]);

  return (
    <div className="flex w-full min-w-0 items-start justify-between gap-3">
      <div className="flex min-w-0 items-center gap-3">
        <Avatar className="size-10 shrink-0 border border-border">
          <AvatarImage src={avatarSrc} alt={displayName} />
          <AvatarFallback className="bg-secondary text-xs font-semibold text-foreground">
            {initials}
          </AvatarFallback>
        </Avatar>
        <div className="flex min-w-0 flex-wrap items-center gap-1.5">
          <p className="truncate text-sm font-semibold text-foreground">
            {displayName}
          </p>
          {owner && (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary">
              <Store aria-hidden="true" className="size-3" />
              Negocio
            </span>
          )}
        </div>
      </div>
      {date && (
        <time
          dateTime={created_at}
          className="shrink-0 pt-0.5 font-mono text-xs tabular-nums text-muted-foreground"
        >
          {date}
        </time>
      )}
    </div>
  );
}


