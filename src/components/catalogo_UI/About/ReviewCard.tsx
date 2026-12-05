"use client";

import React, { memo, useCallback, useContext, useMemo, useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  Loader,
  MessageCircle,
  Send,
  Star,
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
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/lib/core/supabase";
import { useAuth } from "@/context/AppContext";
import { MyContext } from "@/context/MyContext";
import { isOwnerAuthor, type Review } from "@/lib/catalog/reviews";
import {
  getPublicProfile,
  loadPublicProfiles,
} from "@/lib/content/publicProfiles";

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

function StarRating({ star }: { star: number }) {
  return (
    <div
      className="flex gap-0.5"
      role="img"
      aria-label={`${star} de 5 estrellas`}
    >
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          aria-hidden="true"
          className={`size-3.5 ${
            i <= star
              ? "fill-amber-400 text-amber-400"
              : "text-muted-foreground/30"
          }`}
        />
      ))}
    </div>
  );
}

type Author = Pick<Review, "user" | "user_id" | "created_at">;

function AuthorRow({ user, user_id, created_at }: Author) {
  const { store } = useContext(MyContext);
  const owner = isOwnerAuthor({ user, user_id }, store);

  const initials = useMemo(
    () =>
      user.name
        ?.split(" ")
        .map((n) => n[0])
        .join("")
        .toUpperCase()
        .slice(0, 2) || "?",
    [user.name],
  );
  const avatarSrc =
    user.image || `https://api.dicebear.com/7.x/initials/svg?seed=${user.name}`;
  const date = useMemo(() => formatDate(created_at), [created_at]);

  return (
    <div className="flex min-w-0 items-center gap-3">
      <Avatar className="size-10 shrink-0 border border-border">
        <AvatarImage src={avatarSrc} alt={user.name ?? "Usuario"} />
        <AvatarFallback className="bg-secondary text-xs font-semibold text-foreground">
          {initials}
        </AvatarFallback>
      </Avatar>
      <div className="min-w-0">
        <div className="flex items-center gap-1.5">
          <p className="truncate text-sm font-semibold text-foreground">
            {user.name}
          </p>
          {owner && (
            <span className="shrink-0 rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-medium text-primary">
              Negocio
            </span>
          )}
        </div>
        {date && <p className="mt-0.5 text-xs text-muted-foreground">{date}</p>}
      </div>
    </div>
  );
}

function ReplyItem(props: Review) {
  return (
    <div className="space-y-2 rounded-2xl border border-border bg-secondary/50 p-3">
      <AuthorRow
        user={props.user}
        user_id={props.user_id}
        created_at={props.created_at}
      />
      {props.cmt && (
        <p className="wrap-break-word text-sm leading-relaxed text-muted-foreground">
          {props.cmt}
        </p>
      )}
    </div>
  );
}

type ReviewCardProps = Review & {
  setReviews: React.Dispatch<React.SetStateAction<Review[]>>;
  table?: string;
};

function ReviewThread({
  id,
  UIStore,
  created_at,
  star,
  cmt,
  user,
  user_id,
  replies,
  setReviews,
  table = "replies",
}: ReviewCardProps) {
  const { user: userProfile, requireAuth } = useAuth();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [replyText, setReplyText] = useState("");
  const [showReplies, setShowReplies] = useState(false);
  const [sending, setSending] = useState(false);

  const replyCount = replies?.length ?? 0;

  const handleOpenReply = useCallback(async () => {
    const ok = await requireAuth("Debes iniciar sesión para responder");
    if (ok) setIsDialogOpen(true);
  }, [requireAuth]);

  const handleSubmitReply = useCallback(async () => {
    if (!replyText.trim() || !userProfile?.id) return;
    setSending(true);
    try {
      const { data: row, error } = await supabase
        .from(table)
        .insert([
          { cmt: replyText.trim(), user_id: userProfile.id, id_comment: id },
        ])
        .select("*")
        .single();

      if (error) throw error;

      const profiles = await loadPublicProfiles([row.user_id]);
      const newReply: Review = {
        id: String(row.id),
        UIStore,
        cmt: row.cmt ?? replyText.trim(),
        star: 0,
        created_at: row.created_at ?? new Date().toISOString(),
        user_id: row.user_id ?? userProfile.id,
        user: getPublicProfile(row.user_id, profiles) ?? {
          id: row.user_id ?? userProfile.id,
          name: null,
          image: null,
        },
        reply: true,
      };

      setReviews((prev) =>
        prev.map((review) =>
          review.id === id
            ? { ...review, replies: [...(review.replies ?? []), newReply] }
            : review,
        ),
      );

      setReplyText("");
      setIsDialogOpen(false);
      setShowReplies(true);
    } catch (error) {
      console.error("Error al enviar respuesta:", error);
    } finally {
      setSending(false);
    }
  }, [replyText, userProfile?.id, table, id, UIStore, setReviews]);

  return (
    <article className="space-y-3 rounded-2xl border border-border bg-card p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <AuthorRow user={user} user_id={user_id} created_at={created_at} />
        {star > 0 && (
          <div className="flex shrink-0 flex-col items-end gap-1">
            <StarRating star={star} />
            <span className="text-xs text-muted-foreground">{star}/5</span>
          </div>
        )}
      </div>

      {cmt && (
        <p className="wrap-break-word text-sm leading-relaxed text-muted-foreground">
          {cmt}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={handleOpenReply}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-primary px-4 text-xs font-medium text-primary-foreground transition hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          <MessageCircle aria-hidden="true" className="size-3.5" />
          Responder
        </button>

        {replyCount > 0 && (
          <button
            type="button"
            onClick={() => setShowReplies((v) => !v)}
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
      </div>

      {showReplies && replyCount > 0 && (
        <div className="space-y-2 border-l-2 border-border pl-3">
          {replies!.map((reply) => (
            <ReplyItem
              key={reply.id ?? `${reply.user_id}-${reply.created_at}`}
              {...reply}
            />
          ))}
        </div>
      )}

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="rounded-3xl border-border bg-background">
          <DialogHeader>
            <DialogTitle className="text-base font-semibold text-foreground">
              Responder a {user.name}
            </DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">
              Tu respuesta será visible para todos los clientes.
            </DialogDescription>
          </DialogHeader>
          <Textarea
            placeholder="Escribe tu respuesta aquí..."
            value={replyText}
            onChange={(e) => setReplyText(e.target.value)}
            maxLength={500}
            className="min-h-28 resize-none rounded-xl border-border bg-background text-base text-foreground placeholder:text-muted-foreground"
          />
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
    </article>
  );
}

export const ReviewCard = memo(function ReviewCard(props: ReviewCardProps) {
  return props.reply ? <ReplyItem {...props} /> : <ReviewThread {...props} />;
});
