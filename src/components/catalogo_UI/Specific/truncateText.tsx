"use client";

import { useId, useState, useLayoutEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";

interface ExpandableTextProps {
  text: string;
  lines?: number;
  className?: string; // clases del <p> (color, tamaño, etc.)
  buttonClassName?: string; // clases del botón "Ver más" (útil sobre imágenes, ej. Hero)
}

export default function ExpandableText({
  text,
  className,
  buttonClassName,
  lines = 5,
}: ExpandableTextProps) {
  const [expanded, setExpanded] = useState(false);
  const [shouldClamp, setShouldClamp] = useState(false);
  const textRef = useRef<HTMLParagraphElement | null>(null);
  const id = useId();

  // 1) Medir de inmediato (antes del primer paint) y luego en cada resize
  useLayoutEffect(() => {
    const element = textRef.current;
    if (!element) return;

    const measure = () => {
      const lineHeight = parseFloat(getComputedStyle(element).lineHeight);
      setShouldClamp(element.scrollHeight > lineHeight * lines + 1);
    };

    measure();
    const resizeObserver = new ResizeObserver(measure);
    resizeObserver.observe(element);
    return () => resizeObserver.disconnect();
  }, [lines, text]);

  function getLines(line: number) {
    const map: Record<number, string> = {
      1: "line-clamp-1",
      2: "line-clamp-2",
      3: "line-clamp-3",
      4: "line-clamp-4",
      5: "line-clamp-5",
      6: "line-clamp-6",
    };
    return map[line] ?? "line-clamp-5";
  }

  if (!text) return null;

  return (
    <div className="space-y-0">
      <AnimatePresence initial={false}>
        <motion.div
          layout
          initial={false}
          transition={{ duration: 0.33, ease: [0.22, 0.9, 0.23, 1] }}
          className="overflow-hidden"
        >
          <motion.p
            ref={textRef}
            layout
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            id={id}
            // 2) Recortado por defecto: ya no depende de shouldClamp
            className={cn(
              "whitespace-pre-line text-sm text-muted-foreground leading-relaxed",
              !expanded && getLines(lines),
              className,
            )}
            aria-expanded={expanded}
          >
            {text}
          </motion.p>
        </motion.div>
      </AnimatePresence>

      <AnimatePresence initial={false}>
        {shouldClamp && (
          <motion.div
            key="ver-mas-btn"
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.18 }}
          >
            <Button
              variant="ghost"
              size="sm"
              className={cn(
                "p-0 h-auto text-xs font-medium text-primary hover:text-primary/80 hover:bg-transparent rounded-full",
                buttonClassName,
              )}
              onClick={() => setExpanded(!expanded)}
              aria-controls={id}
              aria-expanded={expanded}
            >
              {expanded ? "Ver menos" : "Ver más"}
            </Button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
