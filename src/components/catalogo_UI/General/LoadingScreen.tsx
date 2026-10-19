"use client";

import { useEffect, useState } from "react";
import { Quote, Star } from "lucide-react";
import Image from "next/image";
import { IcoApp } from "@/lib/core/image";
import type { StoreComment } from "@/lib/content/getStoreComments";

interface LoadingScreenProps {
  commentsPromise: Promise<StoreComment[]>;
}

function getInitials(name: string | null | undefined): string {
  if (!name) return "?";
  return name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export function LoadingScreen({ commentsPromise }: LoadingScreenProps) {
  const [comments, setComments] = useState<StoreComment[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    let cancelled = false;

    void Promise.resolve(commentsPromise)
      .then((result) => {
        if (!cancelled) setComments(result);
      })
      .catch((error) => {
        if (!cancelled) {
          console.error(
            "Error cargando reseñas para la pantalla de carga:",
            error,
          );
        }
      });

    return () => {
      cancelled = true;
    };
  }, [commentsPromise]);

  const validComments = comments.filter((comment) => comment.star > 0);

  useEffect(() => {
    if (validComments.length <= 1) return;

    const interval = window.setInterval(
      () => setCurrentIndex((current) => (current + 1) % validComments.length),
      3200,
    );
    return () => window.clearInterval(interval);
  }, [validComments.length]);

  const current = validComments[currentIndex];
  const name = current?.user?.name ?? "Usuario anónimo";

  return (
    <div
      aria-busy="true"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-background"
    >
      <div
        aria-hidden="true"
        className="absolute inset-0 opacity-[0.03]"
        style={{
          backgroundImage: `
            linear-gradient(to right, currentColor 1px, transparent 1px),
            linear-gradient(to bottom, currentColor 1px, transparent 1px)
          `,
          backgroundSize: "60px 60px",
        }}
      />

      <div className="relative z-10 flex w-full max-w-2xl flex-col items-center gap-8 px-6 text-center">
        <div className="flex flex-col items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-xl">
            <Image
              src={IcoApp}
              alt=""
              width={48}
              height={48}
              className="aspect-square w-full object-contain"
              priority
            />
          </div>
          <span className="text-xs font-medium uppercase tracking-widest text-muted-foreground">
            Un momento
          </span>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Preparando tu experiencia
          </h1>
          <p className="max-w-sm text-sm text-muted-foreground">
            Estamos cargando el catálogo de esta tienda.
          </p>
        </div>

        {current ? (
          <div
            key={current.id}
            aria-live="off"
            className="w-full animate-in fade-in duration-500"
          >
            <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-8 text-left shadow-sm">
              <Quote className="absolute right-6 top-6 size-6 text-primary/10" />
              <div
                role="img"
                aria-label={`${current.star} de 5 estrellas`}
                className="mb-4 flex items-center gap-1"
              >
                {Array.from({ length: 5 }, (_, index) => (
                  <Star
                    key={index}
                    aria-hidden="true"
                    className={`size-4 ${
                      index < current.star
                        ? "fill-amber-400 text-amber-400"
                        : "fill-muted text-muted"
                    }`}
                  />
                ))}
              </div>

              {current.cmt && (
                <blockquote className="mb-6 line-clamp-6 text-sm leading-relaxed text-foreground/90">
                  &ldquo;{current.cmt}&rdquo;
                </blockquote>
              )}

              <div className="flex items-center gap-3 border-t border-border pt-5">
                {current.user?.image ? (
                  <Image
                    width={44}
                    height={44}
                    src={current.user.image}
                    alt=""
                    className="size-11 rounded-full border-2 border-border object-cover"
                  />
                ) : (
                  <div
                    aria-hidden="true"
                    className="flex size-11 items-center justify-center rounded-full border-2 border-border bg-muted text-sm font-medium text-muted-foreground"
                  >
                    {getInitials(name)}
                  </div>
                )}
                <div>
                  <p className="font-medium text-foreground">{name}</p>
                  {current.created_at && (
                    <p className="text-xs text-muted-foreground">
                      {new Date(current.created_at).toLocaleDateString(
                        "es-ES",
                        {
                          year: "numeric",
                          month: "short",
                          day: "numeric",
                        },
                      )}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="w-full rounded-2xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
            Estamos preparando el catálogo...
          </div>
        )}

        <div
          aria-hidden="true"
          className="h-1 w-full max-w-md overflow-hidden rounded-full bg-muted"
        >
          <div className="h-full w-1/3 animate-pulse rounded-full bg-primary" />
        </div>
        <span role="status" className="sr-only">
          Cargando catálogo...
        </span>
      </div>
    </div>
  );
}
