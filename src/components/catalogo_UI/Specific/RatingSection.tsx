"use client";

import React, { useCallback, useContext, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { motion, useReducedMotion } from "framer-motion";
import { Star } from "lucide-react";
import { Product, StarDistribution } from "@/types/InitialStatus";
import { MyContext } from "@/context/MyContext";
import { useCatalog } from "@/context/domainContexts";
import Link from "next/link";
import { useAuth } from "@/context/AppContext";
import { Separator } from "@/components/ui/separator";
import axios from "axios";
import { toast } from "sonner";
import { initialState, type RatingInterface } from "../About/ratingTypes";
import AnimatedStarPicker from "../About/AnimatedStarPicker";

const Rating = dynamic(
  () => import("../About/RatingModal").then((module) => module.Rating),
  {
    ssr: false,
    loading: () => (
      <div role="status" aria-live="polite" className="sr-only">
        Cargando formulario de reseña…
      </div>
    ),
  },
);

export default function RatingSection({
  specific,
  productData,
}: {
  specific: string;
  sitioweb: string;
  productData?: Product;
}) {
  const { store } = useContext(MyContext);
  const { products } = useCatalog();
  const { user, requireAuth } = useAuth();
  const [reviewOpen, setReviewOpen] = useState(false);
  const [rating, setRating] = useState<RatingInterface>(initialState);

  const product = useMemo(
    () =>
      productData ?? products.find((item) => item.product_id === specific),
    [productData, products, specific],
  );

  const handleStarClick = useCallback(
    async (selectedRating: number) => {
      setRating((prev) => ({ ...prev, selectedRating }));
      const authenticated = await requireAuth(
        "Debes iniciar sesión para dejar una reseña",
      );
      if (authenticated) setReviewOpen(true);
    },
    [requireAuth],
  );

  const handleSubmit = useCallback(async () => {
    if (!user?.id) {
      throw new Error("Debes iniciar sesión para dejar una reseña.");
    }
    if (!store.slug || !product?.product_id) {
      throw new Error("No se pudo identificar el producto.");
    }
    if (rating.selectedRating < 1 || rating.selectedRating > 5) {
      throw new Error("Selecciona una puntuación de una a cinco estrellas.");
    }

    try {
      await axios.post(
        `/api/tienda/${encodeURIComponent(store.slug)}/product/${encodeURIComponent(product.product_id)}/coment`,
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
      console.error("Error al enviar la reseña del producto:", error);
      toast.error("No se pudo enviar la reseña", {
        description: "Comprueba tu conexión e inténtalo nuevamente.",
      });
      throw error;
    }
  }, [
    product,
    rating.description,
    rating.selectedRating,
    store.slug,
    user?.id,
  ]);

  if (!product) return null;

  return (
    <div className="mx-auto max-w-xl px-2 py-1">
      <div className="space-y-3 rounded-2xl border border-border bg-card p-4">
        <div className="flex items-center gap-2">
          <div className="flex size-7 shrink-0 items-center justify-center rounded-full bg-secondary">
            <Star className="size-3.5 text-muted-foreground" />
          </div>
          <span className="text-[13px] font-semibold text-foreground">
            Calificaciones y reseñas
          </span>
        </div>

        <p className="text-xs leading-relaxed text-muted-foreground">
          {product.coment?.total === 0
            ? "Sé el primero en dejar una reseña para orientar a otros usuarios."
            : "Las calificaciones y opiniones publicadas corresponden a experiencias compartidas por los usuarios."}
        </p>

        {product.coment?.total > 0 && (
          <>
            <div className="mb-3 grid grid-cols-2 items-center gap-3">
              <div className="flex flex-col items-center gap-1">
                <motion.span
                  key={product.coment.promedio}
                  initial={{ opacity: 0, y: 7, scale: 0.92 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ type: "spring", stiffness: 300, damping: 22 }}
                  className="text-4xl font-bold leading-none text-foreground sm:text-5xl"
                >
                  {Number(product.coment.promedio).toFixed(1)}
                </motion.span>
                <div
                  className="flex gap-0.5"
                  aria-label={`${product.coment.promedio.toFixed(1)} de 5 estrellas`}
                >
                  {[1, 2, 3, 4, 5].map((index) => (
                    <Star
                      key={index}
                      aria-hidden="true"
                      className={`size-4 ${
                        index <= Math.round(product.coment.promedio || 0)
                          ? "fill-amber-400 text-amber-400"
                          : "text-muted-foreground/30"
                      }`}
                    />
                  ))}
                </div>
                <p className="text-xs text-muted-foreground">
                  {product.coment.total}{" "}
                  {product.coment.total === 1 ? "reseña" : "reseñas"}
                </p>
              </div>

              <StarSpecifications datos={product.coment.porEstrellas} />
            </div>

            <Link
              href={`/t/${store.slug}/producto/${product.product_id}/coment`}
              prefetch={false}
              className="inline-flex min-h-10 items-center rounded-full px-3 text-xs font-medium text-primary transition-colors hover:bg-accent/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Ver todas las opiniones
              <span aria-hidden="true" className="ml-1">
                →
              </span>
            </Link>
          </>
        )}

        <Separator className="my-3" />

        <div className="space-y-2 pt-1">
          <div className="text-center">
            <h3 className="eclipse-title font-serif text-base font-semibold text-foreground">
              Califica este producto
            </h3>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Comparte tu opinión con otros usuarios
            </p>
          </div>

          <AnimatedStarPicker
            value={rating.selectedRating}
            onChange={handleStarClick}
            ariaLabel="Califica este producto de una a cinco estrellas"
            className="gap-1.5"
            buttonClassName="border-transparent bg-radial from-product/20 to-transparent hover:bg-product/10"
            activeClassName="fill-product text-product"
            inactiveClassName="text-muted-foreground/40 group-hover:text-product"
          />
        </div>
      </div>

      {reviewOpen ? (
        <Rating
          rating={rating}
          setRating={setRating}
          isOpen={reviewOpen}
          onClose={setReviewOpen}
          userName={user?.user_metadata?.full_name || "Tu perfil"}
          imageUser={user?.user_metadata?.avatar_url}
          handleSubmit={handleSubmit}
          canSubmit={!!user?.id}
          continueLabel="Cancelar"
        />
      ) : null}
    </div>
  );
}

export function StarSpecifications({ datos }: { datos?: StarDistribution }) {
  const reduceMotion = useReducedMotion();
  const porEstrellas: StarDistribution = datos ?? {
    "5": 0,
    "4": 0,
    "3": 0,
    "2": 0,
    "1": 0,
    "0": 0,
  };

  const totalVotos = Object.values(porEstrellas).reduce(
    (sum, value) => sum + (Number(value) || 0),
    0,
  );

  return (
    <div
      className="flex-1 space-y-1"
      aria-label="Distribución de valoraciones"
    >
      {[5, 4, 3, 2, 1].map((item, index) => {
        const votos = porEstrellas[String(item) as keyof StarDistribution] || 0;
        const porcentaje = totalVotos > 0 ? (votos * 100) / totalVotos : 0;

        return (
          <div key={item} className="flex items-center gap-2">
            <span className="w-3 text-xs text-muted-foreground">{item}</span>
            <div className="h-1.5 flex-1 overflow-hidden rounded-full border border-border bg-secondary">
              <motion.div
                initial={reduceMotion ? false : { width: 0 }}
                animate={{ width: `${porcentaje}%` }}
                transition={{
                  duration: reduceMotion ? 0 : 0.45,
                  delay: reduceMotion ? 0 : index * 0.055,
                  ease: "easeOut",
                }}
                className="h-full rounded-full bg-product"
              />
            </div>
            <span className="w-5 text-right text-[10px] tabular-nums text-muted-foreground">
              {votos}
            </span>
          </div>
        );
      })}
    </div>
  );
}
