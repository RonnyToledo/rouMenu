"use client";

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Quote, Star } from "lucide-react";
import Image from "next/image";
import { IcoApp } from "@/lib/core/image";
import type { StoreComment } from "@/lib/content/getStoreComments";

interface LoadingScreenProps {
  commentsPromise: Promise<StoreComment[]>;
}

const ROTATE_MS = 3200;
const EASE = [0.22, 1, 0.36, 1] as const;

function getInitials(name: string | null | undefined): string {
  if (!name) return "?";
  const initials = name
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  return initials || "?";
}

export function LoadingScreen({ commentsPromise }: LoadingScreenProps) {
  const reduceMotion = useReducedMotion();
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

  const validComments = useMemo(
    () => comments.filter((comment) => comment.star > 0),
    [comments],
  );
  const total = validComments.length;

  useEffect(() => {
    if (total <= 1) return;

    const interval = window.setInterval(
      () => setCurrentIndex((current) => (current + 1) % total),
      ROTATE_MS,
    );
    return () => window.clearInterval(interval);
  }, [total]);

  // Si la lista se acorta, el índice nunca queda fuera de rango
  const current = total > 0 ? validComments[currentIndex % total] : undefined;
  const name = current?.user?.name ?? "Usuario anónimo";

  const fade = reduceMotion
    ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 } }
    : {
        initial: { opacity: 0, y: 12, filter: "blur(4px)" },
        animate: { opacity: 1, y: 0, filter: "blur(0px)" },
        exit: { opacity: 0, y: -12, filter: "blur(4px)" },
      };

  return (
    <div
      aria-busy="true"
      className="fixed inset-0 z-50 overflow-y-auto bg-background"
      style={{ minHeight: "100dvh" }}
    >
      {/* Rejilla de fondo, desvanecida hacia los bordes */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.04] mask-[radial-gradient(ellipse_at_center,black,transparent_70%)]"
        style={{
          backgroundImage: `
            linear-gradient(to right, currentColor 1px, transparent 1px),
            linear-gradient(to bottom, currentColor 1px, transparent 1px)
          `,
          backgroundSize: "48px 48px",
        }}
      />

      <div
        className="relative z-10 mx-auto flex min-h-dvh w-full max-w-xl flex-col items-center justify-center gap-6 px-4 py-10 text-center sm:gap-8 sm:px-6"
        style={{
          paddingTop: "max(2.5rem, env(safe-area-inset-top))",
          paddingBottom: "max(2.5rem, env(safe-area-inset-bottom))",
        }}
      >
        {/* Marca */}
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: EASE }}
          className="flex flex-col items-center gap-3"
        >
          <div className="relative">
            {!reduceMotion && (
              <motion.span
                aria-hidden="true"
                className="absolute inset-0 rounded-xl bg-primary/20"
                animate={{ scale: [1, 1.5], opacity: [0.5, 0] }}
                transition={{
                  duration: 1.8,
                  repeat: Infinity,
                  ease: "easeOut",
                }}
              />
            )}
            <div className="relative flex size-12 items-center justify-center overflow-hidden rounded-xl">
              <Image
                src={IcoApp}
                alt=""
                width={48}
                height={48}
                className="aspect-square w-full object-contain"
                priority
              />
            </div>
          </div>
          <span className="text-[11px] font-medium uppercase tracking-[0.2em] text-muted-foreground">
            Un momento
          </span>
          <h1 className="font-serif text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
            Preparando tu experiencia
          </h1>
          <p className="max-w-xs text-[13px] text-muted-foreground sm:max-w-sm sm:text-sm">
            Estamos cargando el catálogo de esta tienda.
          </p>
        </motion.div>

        {/* Reseña (crossfade) o skeleton */}
        <div className="w-full">
          {current ? (
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={current.id}
                {...fade}
                transition={{ duration: reduceMotion ? 0.2 : 0.4, ease: EASE }}
                className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 text-left shadow-sm sm:p-8"
              >
                <Quote
                  aria-hidden="true"
                  className="absolute right-4 top-4 size-6 text-primary/10 sm:right-6 sm:top-6"
                />
                <div
                  role="img"
                  aria-label={`${current.star} de 5 estrellas`}
                  className="mb-3 flex items-center gap-0.5 sm:mb-4 sm:gap-1"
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
                  <blockquote className="mb-5 line-clamp-5 text-[13px] leading-relaxed text-foreground/90 sm:mb-6 sm:line-clamp-6 sm:text-sm">
                    &ldquo;{current.cmt}&rdquo;
                  </blockquote>
                )}

                <div className="flex items-center gap-3 border-t border-border pt-4 sm:pt-5">
                  {current.user?.image ? (
                    <Image
                      width={44}
                      height={44}
                      src={current.user.image}
                      alt=""
                      className="size-10 shrink-0 rounded-full border-2 border-border object-cover sm:size-11"
                    />
                  ) : (
                    <div
                      aria-hidden="true"
                      className="flex size-10 shrink-0 items-center justify-center rounded-full border-2 border-border bg-muted text-sm font-medium text-muted-foreground sm:size-11"
                    >
                      {getInitials(name)}
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-foreground">
                      {name}
                    </p>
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
              </motion.div>
            </AnimatePresence>
          ) : (
            <div
              aria-hidden="true"
              className="rounded-2xl border border-border bg-card p-5 text-left shadow-sm sm:p-8"
            >
              <div className="mb-4 flex gap-1">
                {Array.from({ length: 5 }, (_, i) => (
                  <div
                    key={i}
                    className="size-4 animate-pulse rounded-sm bg-muted motion-reduce:animate-none"
                  />
                ))}
              </div>
              <div className="space-y-2.5">
                <div className="h-3 w-full animate-pulse rounded bg-muted motion-reduce:animate-none" />
                <div className="h-3 w-11/12 animate-pulse rounded bg-muted motion-reduce:animate-none" />
                <div className="h-3 w-2/3 animate-pulse rounded bg-muted motion-reduce:animate-none" />
              </div>
              <div className="mt-5 flex items-center gap-3 border-t border-border pt-4">
                <div className="size-10 animate-pulse rounded-full bg-muted motion-reduce:animate-none" />
                <div className="space-y-2">
                  <div className="h-3 w-24 animate-pulse rounded bg-muted motion-reduce:animate-none" />
                  <div className="h-2.5 w-16 animate-pulse rounded bg-muted motion-reduce:animate-none" />
                </div>
              </div>
            </div>
          )}

          {/* Puntos de progreso de las reseñas */}
          {total > 1 && total <= 8 && (
            <div
              aria-hidden="true"
              className="mt-4 flex justify-center gap-1.5"
            >
              {validComments.map((c, i) => (
                <span
                  key={c.id}
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    i === currentIndex % total
                      ? "w-4 bg-primary"
                      : "w-1.5 bg-muted-foreground/30"
                  }`}
                />
              ))}
            </div>
          )}
        </div>

        {/* Barra indeterminada */}
        <div
          aria-hidden="true"
          className="relative h-1 w-full max-w-56 overflow-hidden rounded-full bg-muted"
        >
          {reduceMotion ? (
            <div className="h-full w-1/3 rounded-full bg-primary" />
          ) : (
            <motion.div
              className="absolute inset-y-0 w-1/3 rounded-full bg-primary"
              initial={{ left: "-33%" }}
              animate={{ left: "100%" }}
              transition={{
                duration: 1.3,
                repeat: Infinity,
                ease: "easeInOut",
              }}
            />
          )}
        </div>

        <span role="status" className="sr-only">
          Cargando catálogo...
        </span>
      </div>
    </div>
  );
}
