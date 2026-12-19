"use client";

import React from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

interface AnimatedStarPickerProps {
  value: number;
  onChange: (value: number) => void;
  ariaLabel: string;
  buttonClassName?: string;
  starClassName?: string;
  activeClassName?: string;
  inactiveClassName?: string;
  className?: string;
  disabled?: boolean;
}

/** Selector de estrellas compartido por tienda, producto y modal. */
export default function AnimatedStarPicker({
  value,
  onChange,
  ariaLabel,
  buttonClassName,
  starClassName,
  activeClassName = "fill-amber-400 text-amber-400",
  inactiveClassName = "text-muted-foreground/40",
  className,
  disabled = false,
}: AnimatedStarPickerProps) {
  const reduceMotion = useReducedMotion();

  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className={cn("flex items-center justify-center gap-2", className)}
    >
      {[1, 2, 3, 4, 5].map((star) => {
        const selected = star <= value;

        return (
          <motion.button
            key={star}
            type="button"
            disabled={disabled}
            aria-label={`${star} ${star === 1 ? "estrella" : "estrellas"}`}
            aria-pressed={value === star}
            onClick={() => onChange(star)}
            initial={reduceMotion ? false : { opacity: 0, y: 7, scale: 0.78 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{
              delay: reduceMotion ? 0 : (star - 1) * 0.045,
              type: "spring",
              stiffness: 480,
              damping: 24,
            }}
            whileHover={reduceMotion ? undefined : { scale: 1.12, y: -2 }}
            whileTap={reduceMotion ? undefined : { scale: 0.9 }}
            className={cn(
              "relative inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-border bg-secondary/70 transition-colors hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50",
              buttonClassName,
            )}
          >
            <motion.span
              key={selected ? "selected" : "unselected"}
              initial={reduceMotion ? false : { scale: 0.82, rotate: -12 }}
              animate={
                reduceMotion
                  ? { scale: 1, rotate: 0 }
                  : selected
                    ? {
                        scale: [1, 1.24, 0.96, 1],
                        rotate: [0, -10, 5, 0],
                      }
                    : { scale: 1, rotate: 0 }
              }
              transition={{ duration: 0.34, ease: "easeOut" }}
              className="relative z-10 inline-flex"
            >
              <Star
                aria-hidden="true"
                className={cn(
                  "size-5 transition-colors duration-200",
                  starClassName,
                  selected ? activeClassName : inactiveClassName,
                )}
              />
            </motion.span>
            {selected && !reduceMotion && (
              <motion.span
                aria-hidden="true"
                initial={{ opacity: 0, scale: 0.65 }}
                animate={{ opacity: 0.28, scale: 1.2 }}
                transition={{ duration: 0.25 }}
                className="pointer-events-none absolute inset-1 rounded-full bg-current blur-md"
              />
            )}
          </motion.button>
        );
      })}
    </div>
  );
}
