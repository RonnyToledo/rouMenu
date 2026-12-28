"use client";

import React, { useCallback, useState } from "react";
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Loader, MessageCircle, Send } from "lucide-react";
import { supabase } from "@/lib/core/supabase";
import { useAuth } from "@/context/AppContext";
import { toast } from "sonner";
import type { Review } from "@/lib/catalog/reviews";
import {
  AuthorActions,
  AuthorRow,
  dbBigintId,
  getErrorMessage,
  type RepliesTable,
} from "./ReviewCardParts";

const MAX_REPLY_LENGTH = 500;

export type ReplyItemProps = Review & {
  rootCommentId: string;
  table: RepliesTable;
  onRefresh?: () => void;
};

/** Renderiza también respuestas a otras respuestas (parent_reply_id). */
export default function ReplyItem({
  id,
  rootCommentId,
  table,
  user,
  user_id,
  created_at,
  cmt,
  replies = [],
  onRefresh,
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
      <AuthorRow user={user} user_id={user_id} created_at={created_at} />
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


