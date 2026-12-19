"use client";

import React, { FC, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogFooter,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { logoUser } from "@/lib/core/image";
import { IoIosSend } from "react-icons/io";
import { Spinner } from "@/components/ui/spinner";
import AnimatedStarPicker from "./AnimatedStarPicker";

interface RatingModalProps {
  isOpen: boolean;
  rating: RatingInterface;
  userName: string;
  imageUser?: string;
  onClose: (open: boolean) => void;
  setRating: React.Dispatch<React.SetStateAction<RatingInterface>>;
  sendToWhatsapp?: () => void;
  handleSubmit: () => Promise<void>;
  canSubmit?: boolean;
  continueLabel?: string;
}

export interface RatingInterface {
  description: string;
  selectedRating: number;
}

export const initialState: RatingInterface = {
  description: "",
  selectedRating: 0,
};

export const Rating: FC<RatingModalProps> = ({
  isOpen,
  onClose,
  userName,
  imageUser = logoUser,
  sendToWhatsapp,
  handleSubmit,
  rating,
  setRating,
  canSubmit = true,
  continueLabel,
}) => {
  const [loading, setLoading] = useState(false);
  const canSend =
    canSubmit &&
    rating.selectedRating >= 1 &&
    rating.selectedRating <= 5 &&
    !loading;

  const submit = async () => {
    if (!canSend) return;

    setLoading(true);
    try {
      await handleSubmit();
      sendToWhatsapp?.();
      onClose(false);
    } catch (error) {
      // El formulario permanece abierto para que el usuario pueda reintentar.
      console.error("Error submitting rating:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md rounded-3xl border-border bg-background">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <Avatar className="size-10 border border-border">
              <AvatarImage src={imageUser} alt={userName} />
              <AvatarFallback className="bg-secondary text-xs font-semibold">
                {userName.slice(0, 2).toUpperCase() || "US"}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <DialogTitle className="text-sm font-semibold text-foreground">
                Comparte tu experiencia
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                Tu opinión aparecerá después de que el negocio la apruebe.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {canSubmit ? (
          <div className="space-y-4 py-1">
            <div className="space-y-2">
              <p className="text-center text-sm font-medium text-foreground">
                ¿Cómo calificarías tu experiencia?
              </p>
              <AnimatedStarPicker
                value={rating.selectedRating}
                onChange={(selectedRating) =>
                  setRating((prev) => ({ ...prev, selectedRating }))
                }
                ariaLabel="Selecciona una puntuación de una a cinco estrellas"
                buttonClassName="size-12 bg-secondary hover:bg-primary/10"
                starClassName="size-6"
              />
            </div>

            <div className="space-y-1.5">
              <Textarea
                placeholder="Describe tu experiencia (opcional)"
                value={rating.description}
                onChange={(event) => {
                  const description = event.target.value.slice(0, 500);

                  setRating((prev) => ({
                    ...prev,
                    description,
                  }));
                }}
                maxLength={500}
                className="min-h-28 resize-none rounded-xl border-border bg-background text-sm text-foreground placeholder:text-muted-foreground"
              />
              <p className="text-right text-xs tabular-nums text-muted-foreground">
                {rating.description.length}/500
              </p>
            </div>
          </div>
        ) : (
          <p className="rounded-xl bg-secondary px-3 py-3 text-sm text-muted-foreground">
            Para dejar una reseña necesitas iniciar sesión. Puedes continuar sin
            publicar una opinión.
          </p>
        )}

        <DialogFooter className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          {continueLabel && (
            <Button
              type="button"
              variant="outline"
              onClick={() => onClose(false)}
              disabled={loading}
            >
              {continueLabel}
            </Button>
          )}
          {canSubmit && (
            <Button
              type="button"
              onClick={submit}
              disabled={!canSend}
              className="rounded-full"
            >
              {loading ? (
                <Spinner className="mr-2 size-4 animate-spin" />
              ) : (
                <IoIosSend className="mr-2 size-4" />
              )}
              Enviar reseña
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
