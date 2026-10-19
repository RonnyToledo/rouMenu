"use client";

import React, { useState, useCallback, useMemo, memo } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Review } from "./CommentPage";
import {
  Star,
  MessageCircle,
  Send,
  Loader,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/lib/core/supabase";
import { useAuth } from "@/context/AppContext";
import { ReordenateData } from "@/functions/ReordenateDataReviews";
import { MyContext } from "@/context/MyContext";

function formatDate(dateString: string): string {
  const date = new Date(dateString);
  const diffInDays = Math.floor(
    (Date.now() - date.getTime()) / (1000 * 60 * 60 * 24),
  );
  if (diffInDays === 0) return "Hoy";
  if (diffInDays === 1) return "Ayer";
  if (diffInDays < 7) return `Hace ${diffInDays} días`;
  if (diffInDays < 30) return `Hace ${Math.floor(diffInDays / 7)} semanas`;
  return date.toLocaleDateString("es-ES", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function StarRating({ star }: { star: number }) {
  return (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          className={`w-3 h-3 ${
            i <= star
              ? "fill-amber-400 text-amber-400"
              : "fill-muted text-muted-foreground/30"
          }`}
        />
      ))}
    </div>
  );
}

// Chips sólidos y saturados, igual que "-14%" / "AGOTADO" en tus product cards
function getRatingChip(star: number): { bgClass: string; label: string } {
  if (star >= 4) return { bgClass: "bg-emerald-500", label: "Positivo" };
  if (star === 3) return { bgClass: "bg-amber-500", label: "Neutro" };
  return { bgClass: "bg-rose-500", label: "Negativo" };
}

export const ReviewCard = memo(function ReviewCard({
  created_at,
  star,
  cmt,
  user,
  reply,
  replies,
  id,
  setReviews,
  table = "replies",
}: Review & {
  setReviews: React.Dispatch<React.SetStateAction<Review[]>>;
  table?: string;
}) {
  const { user: userProfile } = useAuth();
  const { store } = React.useContext(MyContext);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [replyText, setReplyText] = useState("");
  const [showReplies, setShowReplies] = useState(false);
  const [loadingReplies, setLoadingReplies] = useState(false);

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

  const formattedDate = useMemo(() => formatDate(created_at), [created_at]);
  const { bgClass } = useMemo(() => getRatingChip(star), [star]);

  const handleSubmitReply = useCallback(async () => {
    if (!replyText.trim()) return;
    setLoadingReplies(true);
    try {
      const { data: newReply, error } = await supabase
        .from(table)
        .insert([{ cmt: replyText, user_id: userProfile?.id, id_comment: id }])
        .select("*, user(*)")
        .single();

      if (error) throw error;

      setReviews((prevReviews) => {
        const updated = prevReviews.map((review) =>
          review.id === id
            ? {
                ...review,
                replies: review.replies
                  ? [...review.replies, { ...newReply, reply: true } as Review]
                  : [newReply as Review],
              }
            : review,
        );
        return ReordenateData(updated, store);
      });

      setReplyText("");
      setIsDialogOpen(false);
      setShowReplies(true);
    } catch (error) {
      console.error(error);
    } finally {
      setLoadingReplies(false);
    }
  }, [replyText, table, userProfile?.id, id, setReviews, store]);

  const toggleReplies = useCallback(() => setShowReplies((v) => !v), []);

  const avatarSrc =
    user.image || `https://api.dicebear.com/7.x/initials/svg?seed=${user.name}`;

  const replyCount = replies?.length ?? 0;

  return (
    <Card
      className={`border-border rounded-2xl shadow-sm transition-all hover:shadow-md hover:border-foreground/20 gap-2 overflow-hidden ${
        reply ? "py-3 bg-secondary/30" : "py-4"
      }`}
    >
      <CardHeader className="pb-0">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Avatar className="w-10 h-10 border-2 border-foreground/10 shrink-0">
              <AvatarImage src={avatarSrc} />
              <AvatarFallback className="bg-foreground text-background text-xs font-bold">
                {initials}
              </AvatarFallback>
            </Avatar>
            <div className="flex flex-col">
              <p className="font-serif text-sm font-bold text-foreground leading-none">
                {user.name}
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                {formattedDate}
              </p>
            </div>
          </div>

          {!reply && star > 0 && (
            <div className="flex flex-col items-end gap-1.5">
              <StarRating star={star} />
              <span
                className={`rounded-full text-[10px] font-bold text-white px-2.5 py-0.5 leading-none ${bgClass}`}
              >
                {star}/5
              </span>
            </div>
          )}
        </div>
      </CardHeader>

      {cmt && (
        <CardContent className="pb-0">
          <p className="text-sm text-muted-foreground leading-relaxed">{cmt}</p>
        </CardContent>
      )}

      {!reply && (
        <CardFooter className="flex flex-col pt-0 gap-0">
          <div className="flex items-center gap-2 pb-1 pt-1 w-full">
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogTrigger asChild>
                <button className="flex items-center gap-1.5 rounded-full bg-foreground text-background text-xs font-medium h-8 px-3.5 hover:opacity-90 transition-opacity">
                  <MessageCircle className="w-3.5 h-3.5" />
                  Responder
                </button>
              </DialogTrigger>
              <DialogContent className="border-border bg-background rounded-2xl">
                <DialogHeader>
                  <DialogTitle className="font-serif text-foreground text-base">
                    Responder a {user.name}
                  </DialogTitle>
                  <DialogDescription className="text-muted-foreground text-sm">
                    Tu respuesta será visible para todos los clientes
                  </DialogDescription>
                </DialogHeader>
                <Textarea
                  placeholder="Escribe tu respuesta aquí..."
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  className="min-h-28 border-border bg-background text-foreground placeholder:text-muted-foreground resize-none text-sm rounded-xl"
                />
                <DialogFooter>
                  <button
                    onClick={() => setIsDialogOpen(false)}
                    className="rounded-full text-xs font-medium text-muted-foreground hover:text-foreground px-4 h-9"
                  >
                    Cancelar
                  </button>
                  <button
                    onClick={handleSubmitReply}
                    disabled={!replyText.trim() || loadingReplies}
                    className="flex items-center gap-2 rounded-full bg-foreground text-background text-xs font-medium px-4 h-9 disabled:opacity-40 disabled:cursor-not-allowed hover:opacity-90 transition-opacity"
                  >
                    {loadingReplies ? (
                      <Loader className="animate-spin w-3.5 h-3.5" />
                    ) : (
                      <Send className="w-3.5 h-3.5" />
                    )}
                    Enviar
                  </button>
                </DialogFooter>
              </DialogContent>
            </Dialog>

            {replyCount > 0 && (
              <button
                onClick={toggleReplies}
                className="flex items-center gap-1.5 rounded-full border border-border text-xs font-medium text-muted-foreground hover:text-foreground hover:border-foreground/40 h-8 px-3.5 transition-colors"
              >
                {showReplies ? (
                  <ChevronUp className="w-3 h-3" />
                ) : (
                  <ChevronDown className="w-3 h-3" />
                )}
                {showReplies ? "Ocultar" : "Ver"}{" "}
                {replyCount === 1 ? "1 respuesta" : `${replyCount} respuestas`}
              </button>
            )}
          </div>

          {showReplies && replyCount > 0 && (
            <div className="w-full space-y-2 pl-3 border-l-2 border-border/50 mt-2">
              {replies!.map((r) => (
                <ReviewCard
                  key={r.id ?? `${r.user_id}-${r.created_at}`}
                  {...r}
                  setReviews={setReviews}
                  table={table}
                />
              ))}
            </div>
          )}
        </CardFooter>
      )}
    </Card>
  );
});
