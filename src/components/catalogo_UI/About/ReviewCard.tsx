"use client";

import React, { memo, useCallback, useContext, useMemo, useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  Loader,
  MessageCircle,
  Pencil,
  Send,
  Star,
  Store,
  Trash2,
} from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/lib/core/supabase";
import { useAuth } from "@/context/AppContext";
import { MyContext } from "@/context/MyContext";
import { isOwnerAuthor, type Review } from "@/lib/catalog/reviews";
import AnimatedStarPicker from "./AnimatedStarPicker";
import { toast } from "sonner";

const MAX_REPLY_LENGTH = 500;
const MAX_REVIEW_LENGTH = 500;
type RepliesTable = "replies" | "replies_coment";
type ReviewTable = "store_comments" | "product_comments";

function formatDate(
  dateString: string,
  timeZone = "America/Havana",
): string {
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return "";

  const dateKey = (value: Date) => {
    const parts = new Intl.DateTimeFormat("en-CA", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      timeZone,
    }).formatToParts(value);
    const part = (type: string) =>
      parts.find((item) => item.type === type)?.value ?? "0";
    return Date.UTC(Number(part("year")), Number(part("month")) - 1, Number(part("day")));
  };

  const diffInDays = Math.floor((dateKey(new Date()) - dateKey(date)) / 86_400_000);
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
    timeZone,
  });
}

function StarRating({ star }: { star: number }) {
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

function AuthorRow({ user, user_id, created_at, timeZone = "America/Havana" }: Author & { timeZone?: string }) {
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
  const date = useMemo(
    () => formatDate(created_at, timeZone),
    [created_at, timeZone],
  );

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

function dbBigintId(value: string | undefined, label: string): number {
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed <= 0) {
    throw new Error(`El identificador de ${label} no es válido.`);
  }
  return parsed;
}

function getErrorMessage(error: unknown): string {
  if (error && typeof error === "object" && "message" in error) {
    return String((error as { message: unknown }).message);
  }
  return "No se pudo completar la acción. Inténtalo de nuevo.";
}

function countReplies(replies: Review[] = []): number {
  return replies.reduce(
    (total, reply) => total + 1 + countReplies(reply.replies ?? []),
    0,
  );
}

/** Botones de edición/borrado reservados al autor del contenido. */
function AuthorActions({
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

type ReplyItemProps = Review & {
  rootCommentId: string;
  table: RepliesTable;
  onRefresh?: () => void;
  timeZone?: string;
};

/** Renderiza también respuestas a otras respuestas (parent_reply_id). */
function ReplyItem({
  id,
  rootCommentId,
  table,
  user,
  user_id,
  created_at,
  cmt,
  replies = [],
  onRefresh,
  timeZone = "America/Havana",
}: ReplyItemProps) {
  const { user: userProfile, requireAuth } = useAuth();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [replyText, setReplyText] = useState("");
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const [editOpen, setEditOpen] = useState(false);
  const [editText, setEditText] = useState(cmt ?? "");
  const [editSaving, setEditSaving] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const isOwn = Boolean(userProfile?.id && user_id === userProfile.id);

  const handleOpenReply = useCallback(async () => {
    const ok = await requireAuth("Debes iniciar sesión para responder");
    if (ok) {
      setSubmitError(null);
      setIsDialogOpen(true);
    }
  }, [requireAuth]);

  const handleSubmitReply = useCallback(async () => {
    if (!replyText.trim() || !userProfile?.id || !id) return;

    setSending(true);
    setSubmitError(null);

    try {
      const { error } = await supabase.from(table).insert({
        cmt: replyText.trim(),
        user_id: userProfile.id,
        id_comment: dbBigintId(rootCommentId, "la opinión"),
        parent_reply_id: dbBigintId(id, "la respuesta padre"),
        // No se envía status: la base de datos lo establece como pending.
      });

      if (error) throw error;

      setReplyText("");
      setIsDialogOpen(false);
      setNotice(
        "Tu respuesta fue enviada y aparecerá cuando la tienda la apruebe.",
      );
    } catch (error) {
      console.error("Error al enviar respuesta anidada:", error);
      setSubmitError(getErrorMessage(error));
    } finally {
      setSending(false);
    }
  }, [replyText, userProfile?.id, table, id, rootCommentId]);

  const openEdit = useCallback(() => {
    setEditText(cmt ?? "");
    setEditError(null);
    setEditOpen(true);
  }, [cmt]);

  const handleSaveEdit = useCallback(async () => {
    if (!editText.trim() || !id) return;
    setEditSaving(true);
    setEditError(null);

    try {
      const replyId = dbBigintId(id, "la respuesta");

      let updated = false;
      // Intentar RPC primero (dueño titular). Si no aplica, fallback a update directo.
      {
        const kind = table === "replies" ? "store_reply" : "product_reply";
        const { error } = await supabase.rpc("edit_commercial_reply", {
          p_kind: kind,
          p_id: replyId,
          p_cmt: editText.trim(),
          p_note: null,
        });
        if (!error) {
          updated = true;
        } else {
          const code = (error as { code?: string }).code ?? "";
          const msg = String((error as { message?: string }).message ?? "");
          const missingRpc =
            code === "PGRST202" ||
            code === "42883" ||
            /function .*does not exist|schema cache/i.test(msg);
          const notOwner =
            code === "42501" &&
            /solo el propietario titular|only the store owner/i.test(msg);
          if (!missingRpc && !notOwner) throw error;
        }
      }

      if (!updated) {
        const { data, error } = await supabase
          .from(table)
          .update({ cmt: editText.trim() })
          .eq("id", replyId)
          .select("id");

        if (error) throw error;
        if (!data || data.length === 0) {
          throw new Error(
            "No se pudo actualizar la respuesta. Comprueba tu sesión e inténtalo de nuevo.",
          );
        }
      }

      setEditOpen(false);
      setNotice(
        "Tu respuesta fue actualizada y volvió a revisión. Se mostrará cuando la tienda la apruebe.",
      );
      toast.success("Respuesta actualizada", {
        description:
          "Volvió a revisión y se publicará cuando la tienda la apruebe.",
      });
      onRefresh?.();
    } catch (error) {
      console.error("Error al editar respuesta:", error);
      setEditError(getErrorMessage(error));
    } finally {
      setEditSaving(false);
    }
  }, [editText, id, onRefresh, table]);

  const handleDelete = useCallback(async () => {
    if (!id) return;
    setDeleting(true);

    try {
      const { data, error } = await supabase
        .from(table)
        .delete()
        .eq("id", dbBigintId(id, "la respuesta"))
        .select("id");

      if (error) throw error;
      if (!data || data.length === 0) {
        throw new Error(
          "No se pudo eliminar la respuesta. Comprueba tu sesión e inténtalo de nuevo.",
        );
      }

      setDeleteOpen(false);
      toast.success("Respuesta eliminada");
      onRefresh?.();
    } catch (error) {
      console.error("Error al eliminar respuesta:", error);
      toast.error("No se pudo eliminar la respuesta", {
        description: getErrorMessage(error),
      });
    } finally {
      setDeleting(false);
    }
  }, [id, onRefresh, table]);

  return (
    <div className="space-y-2.5 rounded-r-xl border-l-2 border-primary bg-secondary/60 p-3 sm:p-4">
      <AuthorRow user={user} user_id={user_id} created_at={created_at} timeZone={timeZone} />
      {cmt && (
        <p className="wrap-break-word text-sm leading-relaxed text-foreground">
          {cmt}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-2 pt-1">
        <button
          type="button"
          onClick={handleOpenReply}
          className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-border bg-card px-3 text-xs font-medium text-muted-foreground transition-colors hover:bg-background hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <MessageCircle aria-hidden="true" className="size-3.5" />
          Responder
        </button>

        {isOwn && (
          <AuthorActions
            onEdit={openEdit}
            onDelete={() => setDeleteOpen(true)}
            disabled={deleting}
          />
        )}
      </div>

      {notice && (
        <p role="status" className="text-xs text-muted-foreground">
          {notice}
        </p>
      )}

      {replies.length > 0 && (
        <div className="space-y-2.5 pl-2 pt-1 sm:pl-4">
          {replies.map((child) => (
            <ReplyItem
              key={child.id ?? `${child.user_id}-${child.created_at}`}
              {...child}
              rootCommentId={rootCommentId}
              table={table}
              onRefresh={onRefresh}
              timeZone={timeZone}
            />
          ))}
        </div>
      )}

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="rounded-2xl border-border bg-background">
          <DialogHeader>
            <DialogTitle className="font-serif text-xl font-semibold text-foreground">
              Responder a {user.name || "este usuario"}
            </DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">
              Tu respuesta quedará pendiente de aprobación antes de mostrarse
              públicamente.
            </DialogDescription>
          </DialogHeader>
          <Textarea
            placeholder="Escribe tu respuesta aquí..."
            value={replyText}
            onChange={(event) => setReplyText(event.target.value)}
            maxLength={MAX_REPLY_LENGTH}
            className="min-h-28 resize-none rounded-xl border-border bg-background text-base text-foreground placeholder:text-muted-foreground"
          />
          {submitError && (
            <p role="alert" className="text-sm text-destructive">
              {submitError}
            </p>
          )}
          <DialogFooter className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={() => setIsDialogOpen(false)}
              className="min-h-11 rounded-full px-4 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleSubmitReply}
              disabled={!replyText.trim() || sending}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-primary px-5 text-sm font-medium text-primary-foreground transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {sending ? (
                <Loader aria-hidden="true" className="size-4 animate-spin" />
              ) : (
                <Send aria-hidden="true" className="size-4" />
              )}
              Enviar
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="rounded-2xl border-border bg-background">
          <DialogHeader>
            <DialogTitle className="font-serif text-xl font-semibold text-foreground">
              Editar respuesta
            </DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">
              Al guardar, la respuesta volverá a revisión antes de publicarse de
              nuevo.
            </DialogDescription>
          </DialogHeader>
          <Textarea
            value={editText}
            onChange={(event) => setEditText(event.target.value)}
            maxLength={MAX_REPLY_LENGTH}
            className="min-h-28 resize-none rounded-xl border-border bg-background text-base text-foreground"
          />
          {editError && (
            <p role="alert" className="text-sm text-destructive">
              {editError}
            </p>
          )}
          <DialogFooter className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={() => setEditOpen(false)}
              className="min-h-11 rounded-full px-4 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleSaveEdit}
              disabled={!editText.trim() || editSaving}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-primary px-5 text-sm font-medium text-primary-foreground transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {editSaving && (
                <Loader aria-hidden="true" className="size-4 animate-spin" />
              )}
              Guardar cambios
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent className="rounded-2xl border-border bg-background">
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar esta respuesta?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta acción no se puede deshacer. También se eliminarán las
              respuestas que dependan de ella.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={(event) => {
                event.preventDefault();
                void handleDelete();
              }}
              disabled={deleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleting && (
                <Loader
                  aria-hidden="true"
                  className="mr-2 size-4 animate-spin"
                />
              )}
              Eliminar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

type ReviewCardProps = Review & {
  /** Se conserva para compatibilidad con los dos consumidores existentes. */
  setReviews: React.Dispatch<React.SetStateAction<Review[]>>;
  table?: RepliesTable;
  reviewTable?: ReviewTable;
  onRefresh?: () => void;
  timeZone?: string;
};

function ReviewThread({
  id,
  created_at,
  star,
  cmt,
  user,
  user_id,
  replies = [],
  table = "replies",
  reviewTable,
  setReviews,
  onRefresh,
  timeZone = "America/Havana",
}: ReviewCardProps) {
  const { user: userProfile, requireAuth } = useAuth();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [replyText, setReplyText] = useState("");
  const [showReplies, setShowReplies] = useState(false);
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const [editOpen, setEditOpen] = useState(false);
  const [editText, setEditText] = useState(cmt ?? "");
  const [editStar, setEditStar] = useState(star || 5);
  const [editSaving, setEditSaving] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const resolvedReviewTable: ReviewTable =
    reviewTable ??
    (table === "replies" ? "store_comments" : "product_comments");
  const isOwn = Boolean(userProfile?.id && user_id === userProfile.id);
  const replyCount = countReplies(replies);

  const handleOpenReply = useCallback(async () => {
    const ok = await requireAuth("Debes iniciar sesión para responder");
    if (ok) {
      setSubmitError(null);
      setIsDialogOpen(true);
    }
  }, [requireAuth]);

  const handleSubmitReply = useCallback(async () => {
    if (!replyText.trim() || !userProfile?.id || !id) return;

    setSending(true);
    setSubmitError(null);

    try {
      const { error } = await supabase.from(table).insert({
        cmt: replyText.trim(),
        user_id: userProfile.id,
        id_comment: dbBigintId(id, "la opinión"),
        parent_reply_id: null,
        // El estado pending se asigna en la base de datos.
      });

      if (error) throw error;

      // No se añade al feed: esta respuesta todavía no está publicada.
      setReplyText("");
      setIsDialogOpen(false);
      setNotice(
        "Tu respuesta fue enviada y aparecerá cuando la tienda la apruebe.",
      );
    } catch (error) {
      console.error("Error al enviar respuesta:", error);
      setSubmitError(getErrorMessage(error));
    } finally {
      setSending(false);
    }
  }, [replyText, userProfile?.id, table, id]);

  const openEdit = useCallback(() => {
    setEditText(cmt ?? "");
    setEditStar(star || 5);
    setEditError(null);
    setEditOpen(true);
  }, [cmt, star]);

  const removeFromFeed = useCallback(() => {
    if (!id) return;
    setReviews((previous) => previous.filter((review) => review.id !== id));
  }, [id, setReviews]);

  const handleSaveEdit = useCallback(async () => {
    if (!id || editStar < 1 || editStar > 5) return;
    setEditSaving(true);
    setEditError(null);

    try {
      const reviewId = dbBigintId(id, "la opinión");

      let updated = false;
      // Intentar RPC primero: funciona para el dueño titular (con plan/auditoría).
      // Si la migración no está aplicada o el usuario no es dueño, caemos al update directo.
      {
        const kind =
          resolvedReviewTable === "store_comments" ? "store" : "product";
        const { error } = await supabase.rpc("edit_commercial_review", {
          p_kind: kind,
          p_id: reviewId,
          p_comment: editText.trim(),
          p_rating: editStar,
          p_note: null,
        });
        if (!error) {
          updated = true;
        } else {
          const code = (error as { code?: string }).code ?? "";
          const msg = String((error as { message?: string }).message ?? "");
          const missingRpc =
            code === "PGRST202" ||
            code === "42883" ||
            /function .*does not exist|schema cache/i.test(msg);
          const notOwner =
            code === "42501" &&
            /solo el propietario titular|only the store owner/i.test(msg);
          if (!missingRpc && !notOwner) throw error;
          // missingRpc: compatibilidad pre-migración. notOwner: autor no dueño -> update directo.
        }
      }

      if (!updated) {
        const { data, error } = await supabase
          .from(resolvedReviewTable)
          .update({
            comment: editText.trim() || null,
            rating: editStar,
          })
          .eq("id", reviewId)
          .select("id");

        if (error) throw error;
        if (!data || data.length === 0) {
          throw new Error(
            "No se pudo actualizar la opinión. Comprueba tu sesión e inténtalo de nuevo.",
          );
        }
      }

      setEditOpen(false);
      toast.success("Opinión actualizada", {
        description:
          "Volvió a revisión y se publicará cuando la tienda la apruebe.",
      });
      removeFromFeed();
      onRefresh?.();
    } catch (error) {
      console.error("Error al editar opinión:", error);
      setEditError(getErrorMessage(error));
    } finally {
      setEditSaving(false);
    }
  }, [editStar, editText, id, onRefresh, removeFromFeed, resolvedReviewTable]);

  const handleDelete = useCallback(async () => {
    if (!id) return;
    setDeleting(true);

    try {
      const { data, error } = await supabase
        .from(resolvedReviewTable)
        .delete()
        .eq("id", dbBigintId(id, "la opinión"))
        .select("id");

      if (error) throw error;
      if (!data || data.length === 0) {
        throw new Error(
          "No se pudo eliminar la opinión. Comprueba tu sesión e inténtalo de nuevo.",
        );
      }

      setDeleteOpen(false);
      toast.success("Opinión eliminada");
      removeFromFeed();
      onRefresh?.();
    } catch (error) {
      console.error("Error al eliminar opinión:", error);
      toast.error("No se pudo eliminar la opinión", {
        description: getErrorMessage(error),
      });
    } finally {
      setDeleting(false);
    }
  }, [id, removeFromFeed, onRefresh, resolvedReviewTable]);

  return (
    <article className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-6">
      <AuthorRow user={user} user_id={user_id} created_at={created_at} />

      {star > 0 && (
        <div className="flex items-center gap-2">
          <StarRating star={star} />
          <span className="font-mono text-xs tabular-nums text-muted-foreground">
            {star}/5
          </span>
        </div>
      )}

      {cmt && (
        <p className="max-w-prose wrap-break-word text-pretty text-base leading-relaxed text-foreground">
          {cmt}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3">
        <button
          type="button"
          onClick={handleOpenReply}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-primary px-4 text-xs font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          <MessageCircle aria-hidden="true" className="size-3.5" />
          Responder
        </button>

        {replyCount > 0 && (
          <button
            type="button"
            onClick={() => setShowReplies((value) => !value)}
            aria-expanded={showReplies}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-border px-4 text-xs font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {showReplies ? (
              <ChevronUp aria-hidden="true" className="size-3.5" />
            ) : (
              <ChevronDown aria-hidden="true" className="size-3.5" />
            )}
            {showReplies ? "Ocultar" : "Ver"}{" "}
            {replyCount === 1 ? "1 respuesta" : `${replyCount} respuestas`}
          </button>
        )}

        {isOwn && (
          <AuthorActions
            onEdit={openEdit}
            onDelete={() => setDeleteOpen(true)}
            disabled={deleting}
          />
        )}
      </div>

      {notice && (
        <p role="status" className="text-xs text-muted-foreground">
          {notice}
        </p>
      )}

      {showReplies && replyCount > 0 && (
        <div className="space-y-2.5">
          {replies.map((reply) => (
            <ReplyItem
              key={reply.id ?? `${reply.user_id}-${reply.created_at}`}
              {...reply}
              rootCommentId={id || ""}
              table={table}
              onRefresh={onRefresh}
            />
          ))}
        </div>
      )}

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="rounded-2xl border-border bg-background">
          <DialogHeader>
            <DialogTitle className="font-serif text-xl font-semibold text-foreground">
              Responder a {user.name || "esta opinión"}
            </DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">
              Tu respuesta quedará pendiente de aprobación antes de mostrarse
              públicamente.
            </DialogDescription>
          </DialogHeader>
          <Textarea
            placeholder="Escribe tu respuesta aquí..."
            value={replyText}
            onChange={(event) => setReplyText(event.target.value)}
            maxLength={MAX_REPLY_LENGTH}
            className="min-h-28 resize-none rounded-xl border-border bg-background text-base text-foreground placeholder:text-muted-foreground"
          />
          {submitError && (
            <p role="alert" className="text-sm text-destructive">
              {submitError}
            </p>
          )}
          <DialogFooter className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={() => setIsDialogOpen(false)}
              className="min-h-11 rounded-full px-4 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleSubmitReply}
              disabled={!replyText.trim() || sending}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-primary px-5 text-sm font-medium text-primary-foreground transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {sending ? (
                <Loader aria-hidden="true" className="size-4 animate-spin" />
              ) : (
                <Send aria-hidden="true" className="size-4" />
              )}
              Enviar
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="rounded-2xl border-border bg-background">
          <DialogHeader>
            <DialogTitle className="font-serif text-xl font-semibold text-foreground">
              Editar opinión
            </DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">
              Al guardar, la opinión volverá a revisión antes de publicarse de
              nuevo.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <AnimatedStarPicker
              value={editStar}
              onChange={setEditStar}
              ariaLabel="Selecciona la nueva puntuación"
              buttonClassName="size-10 bg-secondary hover:bg-primary/10"
              starClassName="size-5"
            />
            <Textarea
              value={editText}
              onChange={(event) => setEditText(event.target.value)}
              maxLength={MAX_REVIEW_LENGTH}
              className="min-h-28 resize-none rounded-xl border-border bg-background text-base text-foreground"
            />
          </div>
          {editError && (
            <p role="alert" className="text-sm text-destructive">
              {editError}
            </p>
          )}
          <DialogFooter className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={() => setEditOpen(false)}
              className="min-h-11 rounded-full px-4 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleSaveEdit}
              disabled={editSaving || editStar < 1}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-primary px-5 text-sm font-medium text-primary-foreground transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {editSaving && (
                <Loader aria-hidden="true" className="size-4 animate-spin" />
              )}
              Guardar cambios
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent className="rounded-2xl border-border bg-background">
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar esta opinión?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta acción no se puede deshacer. También se eliminarán las
              respuestas asociadas.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={(event) => {
                event.preventDefault();
                void handleDelete();
              }}
              disabled={deleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleting && (
                <Loader
                  aria-hidden="true"
                  className="mr-2 size-4 animate-spin"
                />
              )}
              Eliminar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </article>
  );
}

export const ReviewCard = memo(function ReviewCard(props: ReviewCardProps) {
  return <ReviewThread {...props} />;
});
