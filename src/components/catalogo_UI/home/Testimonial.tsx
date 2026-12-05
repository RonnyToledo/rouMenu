"use client";

import React, { useContext, useEffect, useState } from "react";
import { MyContext } from "@/context/MyContext";
import { logoUser } from "@/lib/core/image";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";

const ROTATE_MS = 4800;
const MAX_REVIEWS = 8; // más puntos que esto se vuelven ruido

export default function TestimonialCarouselDemo() {
  const { store } = useContext(MyContext);
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);

  // Solo comentarios con texto: una comilla vacía se ve mal en el carrusel
  const reviews = (store.comentarios?.data ?? [])
    .filter((r) => r.comment?.trim())
    .slice(0, MAX_REVIEWS);

  useEffect(() => {
    if (paused || reviews.length <= 1) return;
    const id = window.setInterval(
      () => setActive((current) => (current + 1) % reviews.length),
      ROTATE_MS,
    );
    return () => window.clearInterval(id);
  }, [paused, reviews.length]);

  if (reviews.length === 0) return null;

  const index = active % reviews.length;
  const review = reviews[index];
  const stars = Math.round(review.rating || 0);
  const name = review.user_name || "Cliente";
  const date = review.created_at
    ? new Date(review.created_at).toLocaleDateString("es-ES", {
        month: "long",
        year: "numeric",
      })
    : "";

  return (
    <section
      aria-labelledby="testimonials-title"
      className="mx-2 mt-2 rounded-xl border border-border bg-card px-5 py-8 text-center"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
        Lo que dicen
      </span>
      <h2
        id="testimonials-title"
        className="mt-3 font-serif text-2xl font-normal leading-none tracking-tighter text-foreground"
      >
        La experiencia{" "}
        <em className="italic text-muted-foreground">también cuenta.</em>
      </h2>

      {/* aria-live apagado: con rotación automática anunciaría cada cambio */}
      <div
        key={review.id}
        aria-live="off"
        className="mt-6 animate-in fade-in duration-500"
      >
        {stars > 0 && (
          <div
            role="img"
            aria-label={`${stars} de 5 estrellas`}
            className="text-sm tracking-widest"
          >
            {Array.from({ length: 5 }, (_, i) => (
              <span
                key={i}
                aria-hidden
                className={i < stars ? "text-amber-400" : "text-border"}
              >
                ★
              </span>
            ))}
          </div>
        )}

        <blockquote className="mx-auto mt-3 line-clamp-5 max-w-sm font-serif text-lg leading-snug text-foreground">
          “{review.comment}”
        </blockquote>

        <div className="mt-4 flex items-center justify-center gap-2.5">
          <Avatar className="size-9 border border-border">
            <AvatarImage src={review.avatar_url || logoUser} alt={name} />
            <AvatarFallback className="text-xs">
              {name.charAt(0).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <div className="grid text-left">
            <strong className="text-sm font-semibold leading-tight text-foreground">
              {name}
            </strong>
            {date && (
              <span className="text-xs leading-tight text-muted-foreground">
                {date}
              </span>
            )}
          </div>
        </div>
      </div>

      {reviews.length > 1 && (
        <div
          role="group"
          aria-label="Seleccionar comentario"
          className="mt-6 flex justify-center gap-1.5"
        >
          {reviews.map((item, i) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setActive(i)}
              aria-label={`Ver comentario de ${item.user_name || "cliente"}`}
              aria-current={i === index}
              className={cn(
                "h-1.5 rounded-full transition",
                i === index ? "w-5 bg-primary" : "w-1.5 bg-border",
              )}
            />
          ))}
        </div>
      )}
    </section>
  );
}
