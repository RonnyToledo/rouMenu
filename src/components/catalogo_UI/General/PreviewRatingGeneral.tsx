"use client";

import React, { useCallback, useContext, useState } from "react";
import axios from "axios";
import { toast } from "sonner";
import { initialState, Rating, RatingInterface } from "../About/RatingModal";
import { useAuth } from "@/context/AppContext";
import { logoUser } from "@/lib/core/image";
import { MyContext } from "@/context/MyContext";

export default function PreviewRatingGeneral({
  reviewOpen,
  onClose,
  ratingSelect,
}: {
  reviewOpen: boolean;
  onClose: () => void;
  ratingSelect?: number;
}) {
  const { user } = useAuth();
  const { store } = useContext(MyContext);
  const [rating, setRating] = useState<RatingInterface>(() => ({
    ...initialState,
    selectedRating: ratingSelect ?? 0,
  }));

  const handleSubmit = useCallback(async () => {
    if (!user?.id) {
      throw new Error("Debes iniciar sesión para dejar una reseña.");
    }
    if (!store.slug) {
      throw new Error("No se pudo identificar la tienda.");
    }
    if (rating.selectedRating < 1 || rating.selectedRating > 5) {
      throw new Error("Selecciona una puntuación de una a cinco estrellas.");
    }

    try {
      await axios.post(
        `/api/tienda/${encodeURIComponent(store.slug)}/coment`,
        {
          rating: rating.selectedRating,
          comment: rating.description.trim(),
        },
        { headers: { "Content-Type": "application/json" } },
      );

      toast.success("Reseña enviada", {
        description:
          "La opinión quedó pendiente de aprobación. Se publicará cuando el negocio la revise.",
      });
      setRating({ ...initialState, selectedRating: rating.selectedRating });
    } catch (error) {
      console.error("Error al enviar la reseña de tienda:", error);
      toast.error("No se pudo enviar la reseña", {
        description: "Comprueba tu conexión e inténtalo nuevamente.",
      });
      throw error;
    }
  }, [rating.description, rating.selectedRating, store.slug, user?.id]);

  const closeReview = useCallback(() => onClose(), [onClose]);

  return (
    <Rating
      rating={rating}
      setRating={setRating}
      isOpen={reviewOpen}
      onClose={closeReview}
      userName={user?.user_metadata?.full_name || "Tu perfil"}
      imageUser={user?.user_metadata?.avatar_url || logoUser}
      handleSubmit={handleSubmit}
      canSubmit={!!user?.id}
      continueLabel="Continuar sin reseña"
    />
  );
}
