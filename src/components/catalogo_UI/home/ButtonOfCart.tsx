"use client";
import React, {
  memo,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  AnimatePresence,
  motion,
  useAnimationControls,
  useReducedMotion,
} from "framer-motion";
import { Minus, Plus, Trash2 } from "lucide-react";
import { TbShoppingCartPlus } from "react-icons/tb";
import { MyContext } from "@/context/MyContext";
import { Product } from "@/types/InitialStatus";
import { cartKey } from "@/reducer/reducerGeneral";
import { repriceVariantForQuantity } from "@/lib/cart/discountUtils";
import { cn } from "@/lib/utils";

/* ─── Medidas y tiempos ──────────────────────────────────────── */

const SIZE = 36; // px: alto de la pastilla y ancho en reposo (size-9)
const EXPANDED_W = 100; // px: [−] 36 · cantidad 28 · [+] 36
const COLLAPSE_MS = 2600; // inactividad antes de volver al modo compacto

const SPRING = {
  type: "spring",
  stiffness: 520,
  damping: 34,
  mass: 0.7,
} as const;

// Entrada/salida rápida de cada "estado" interno de la pastilla
const swap = {
  initial: { opacity: 0, scale: 0.6 },
  animate: { opacity: 1, scale: 1 },
  exit: { opacity: 0, scale: 0.6 },
};

const iconSwap = {
  initial: { opacity: 0, scale: 0.6, rotate: -30 },
  animate: { opacity: 1, scale: 1, rotate: 0 },
  exit: { opacity: 0, scale: 0.6, rotate: 30 },
};

function haptic(ms: number) {
  if (typeof navigator !== "undefined" && "vibrate" in navigator) {
    navigator.vibrate(ms);
  }
}

/* ─── Contador con "roll" vertical ───────────────────────────── */

const roll = {
  enter: (d: number) => ({ y: d * 14, opacity: 0 }),
  center: { y: 0, opacity: 1 },
  exit: (d: number) => ({ y: d * -14, opacity: 0 }),
};

function Counter({ value, direction }: { value: number; direction: 1 | -1 }) {
  return (
    <span
      aria-live="polite"
      aria-atomic="true"
      className="relative grid h-9 w-7 place-items-center overflow-hidden text-sm font-semibold tabular-nums"
    >
      <AnimatePresence initial={false} mode="popLayout" custom={direction}>
        <motion.span
          key={value}
          custom={direction}
          variants={roll}
          initial="enter"
          animate="center"
          exit="exit"
          transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
        >
          {value}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

/* ─── Componente principal ───────────────────────────────────── */

interface ButtonOfCartProps {
  product: Product;
  variant?: "outline" | "default";
}

/**
 * Una sola pastilla que cambia de forma según el carrito:
 *  - idle      → botón circular con "añadir"
 *  - expanded  → stepper [− n +] (aparece al añadir o al tocar el contador)
 *  - compact   → círculo con la cantidad (el stepper se pliega solo tras
 *                un rato sin tocarlo, para no tapar el precio)
 */
export const ButtonOfCart = memo(function ButtonOfCart({
  product,
  variant = "default",
}: ButtonOfCartProps) {
  const { store, dispatchStore } = useContext(MyContext);
  const reduceMotion = useReducedMotion();
  const shake = useAnimationControls();

  const [open, setOpen] = useState(false);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [pulse, setPulse] = useState(0);
  const collapseTimer = useRef<number | null>(null);

  // Cantidad real de este producto+variante en el carrito
  const productInStore = useMemo(() => {
    const key = cartKey(product);
    return store.products.find((p) => cartKey(p) === key);
  }, [store.products, product]);

  const count = productInStore?.selected_variant?.Cant ?? 0;
  const stock = product.selected_variant?.stock ?? 0;
  const currencyDisabled = !!product.selected_variant?.currencyDisabled;
  const atLimit = !!store.stock_enabled && count >= stock;
  const isLast = count === 1;

  const mode: "idle" | "compact" | "expanded" =
    count === 0 ? "idle" : open ? "expanded" : "compact";

  /* ── Auto-plegado ── */
  const keepOpen = useCallback(() => {
    setOpen(true);
    if (collapseTimer.current) window.clearTimeout(collapseTimer.current);
    collapseTimer.current = window.setTimeout(
      () => setOpen(false),
      COLLAPSE_MS,
    );
  }, []);

  useEffect(
    () => () => {
      if (collapseTimer.current) window.clearTimeout(collapseTimer.current);
    },
    [],
  );

  /* ── Carrito ── */
  const commit = useCallback(
    (next: number) => {
      dispatchStore({
        type: "AddCart",
        payload: JSON.stringify({
          ...product,
          selected_variant: repriceVariantForQuantity(
            product.selected_variant,
            next,
          ),
        }),
      });
    },
    [dispatchStore, product],
  );

  // Tope de stock: sacudida corta + vibración en vez de un botón muerto
  const blocked = useCallback(() => {
    haptic(30);
    if (!reduceMotion) {
      shake.start({
        x: [0, -3, 3, -2, 2, 0],
        transition: { duration: 0.28 },
      });
    }
  }, [shake, reduceMotion]);

  const handleIncrement = useCallback(() => {
    if (currencyDisabled) return;
    if (atLimit) {
      blocked();
      return;
    }
    setDirection(1);
    setPulse((p) => p + 1);
    haptic(8);
    commit(count + 1);
    keepOpen();
  }, [currencyDisabled, atLimit, blocked, commit, count, keepOpen]);

  const handleDecrement = useCallback(() => {
    if (count === 0) return;
    setDirection(-1);
    haptic(8);
    commit(Math.max(0, count - 1));
    keepOpen();
  }, [commit, count, keepOpen]);

  /* ── Estilos ── */
  const tone =
    variant === "outline"
      ? "border border-border bg-background text-foreground"
      : "bg-primary text-primary-foreground";
  const press =
    variant === "outline"
      ? "hover:bg-foreground/5 active:bg-foreground/10"
      : "hover:bg-white/10 active:bg-white/20";

  const spring = reduceMotion ? { duration: 0 } : SPRING;

  return (
    <motion.div animate={shake} className="relative ml-auto size-9 shrink-0">
      {/* Aro que "late" al añadir */}
      {pulse > 0 && !reduceMotion && (
        <motion.span
          key={pulse}
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute inset-0 rounded-full",
            variant === "outline" ? "bg-foreground" : "bg-primary",
          )}
          initial={{ scale: 1, opacity: 0.35 }}
          animate={{ scale: 1.7, opacity: 0 }}
          transition={{ duration: 0.45, ease: "easeOut" }}
        />
      )}

      <motion.div
        initial={false}
        animate={{ width: mode === "expanded" ? EXPANDED_W : SIZE }}
        transition={spring}
        className={cn(
          "absolute right-0 top-0 z-10 h-9 overflow-hidden rounded-full shadow-xs",
          tone,
          currencyDisabled && "opacity-40",
        )}
      >
        <AnimatePresence initial={false}>
          {/* ── Reposo: añadir ── */}
          {mode === "idle" && (
            <motion.button
              key="idle"
              type="button"
              {...swap}
              transition={{ duration: 0.14 }}
              whileTap={reduceMotion ? undefined : { scale: 0.9 }}
              onClick={handleIncrement}
              disabled={currencyDisabled}
              aria-label="Añadir al carrito"
              className={cn(
                "absolute inset-0 grid place-items-center rounded-full outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                press,
                atLimit && "opacity-50",
              )}
            >
              <TbShoppingCartPlus className="size-4" aria-hidden="true" />
            </motion.button>
          )}

          {/* ── Compacto: solo la cantidad ── */}
          {mode === "compact" && (
            <motion.button
              key="compact"
              type="button"
              {...swap}
              transition={{ duration: 0.14 }}
              whileTap={reduceMotion ? undefined : { scale: 0.9 }}
              onClick={keepOpen}
              aria-label={`${count} en el carrito, toca para editar`}
              className={cn(
                "absolute inset-0 grid place-items-center rounded-full text-sm font-semibold tabular-nums outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                press,
              )}
            >
              {count}
            </motion.button>
          )}

          {/* ── Expandido: stepper ── */}
          {mode === "expanded" && (
            <motion.div
              key="stepper"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.12 }}
              className="absolute right-0 top-0 flex h-9 items-center"
              style={{ width: EXPANDED_W }}
            >
              <motion.button
                type="button"
                whileTap={reduceMotion ? undefined : { scale: 0.88 }}
                onClick={handleDecrement}
                aria-label={
                  isLast ? "Eliminar del carrito" : "Reducir cantidad"
                }
                className={cn(
                  "grid size-9 shrink-0 place-items-center rounded-full outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring",
                  press,
                )}
              >
                <AnimatePresence mode="wait" initial={false}>
                  {isLast ? (
                    <motion.span
                      key="trash"
                      {...iconSwap}
                      transition={{ duration: 0.12 }}
                      className="inline-flex"
                    >
                      <Trash2 className="size-4" aria-hidden="true" />
                    </motion.span>
                  ) : (
                    <motion.span
                      key="minus"
                      {...iconSwap}
                      transition={{ duration: 0.12 }}
                      className="inline-flex"
                    >
                      <Minus
                        className="size-4"
                        strokeWidth={2.4}
                        aria-hidden="true"
                      />
                    </motion.span>
                  )}
                </AnimatePresence>
              </motion.button>

              <Counter value={count} direction={direction} />

              <motion.button
                type="button"
                whileTap={reduceMotion ? undefined : { scale: 0.88 }}
                onClick={handleIncrement}
                aria-label="Aumentar cantidad"
                aria-disabled={atLimit || undefined}
                className={cn(
                  "grid size-9 shrink-0 place-items-center rounded-full outline-none transition-[background-color,opacity] focus-visible:ring-2 focus-visible:ring-ring",
                  press,
                  atLimit && "opacity-40",
                )}
              >
                <Plus className="size-4" strokeWidth={2.4} aria-hidden="true" />
              </motion.button>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </motion.div>
  );
});
