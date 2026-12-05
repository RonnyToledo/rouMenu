"use client";

import React from "react";

/**
 * Animaciones de RouAI. Van embebidas para no tocar globals.css.
 * Todo se desactiva con prefers-reduced-motion.
 */
export const ROUAI_CSS = `
.rouai-svg { overflow: visible; }
.rouai-svg g, .rouai-svg path, .rouai-svg circle {
  transform-box: fill-box;
  transform-origin: center;
}

/* Flotar */
.rouai-float { animation: rouai-bob 3.2s ease-in-out infinite; }
@keyframes rouai-bob {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-1.5px); }
}

/* Inclinación de la cabeza (saluda de vez en cuando) */
.rouai-head { transform-origin: 50% 100%; animation: rouai-tilt 6s ease-in-out infinite; }
@keyframes rouai-tilt {
  0%, 68%, 100% { transform: rotate(0deg); }
  74% { transform: rotate(-5deg); }
  82% { transform: rotate(4deg); }
  90% { transform: rotate(-2deg); }
}

/* Parpadeo */
.rouai-eyes { animation: rouai-blink 4.5s infinite; }
@keyframes rouai-blink {
  0%, 91%, 100% { transform: scaleY(1); }
  95% { transform: scaleY(0.1); }
}

/* Chispas */
.rouai-spark-a { animation: rouai-spark 2.4s ease-in-out infinite; }
.rouai-spark-b { animation: rouai-spark 2.4s ease-in-out 0.6s infinite; }
@keyframes rouai-spark {
  0%, 100% { opacity: 0.2; transform: scale(0.7); }
  50% { opacity: 1; transform: scale(1.15); }
}

/* Puntos de "escribiendo" del globo */
.rouai-dot-1, .rouai-dot-2, .rouai-dot-3 { animation: rouai-dot 1.4s ease-in-out infinite; }
.rouai-dot-2 { animation-delay: 0.2s; }
.rouai-dot-3 { animation-delay: 0.4s; }
@keyframes rouai-dot {
  0%, 60%, 100% { transform: translateY(0); opacity: 0.55; }
  30% { transform: translateY(-1.5px); opacity: 1; }
}

/* Variante tranquila para mantener el icono del chat estático. */
.rouai-calm .rouai-float,
.rouai-calm .rouai-head,
.rouai-calm .rouai-eyes,
.rouai-calm .rouai-spark-a,
.rouai-calm .rouai-spark-b { animation: none; opacity: 1; }
.rouai-calm .rouai-dot-1,
.rouai-calm .rouai-dot-2,
.rouai-calm .rouai-dot-3 { animation: none; opacity: 1; }

@media (prefers-reduced-motion: reduce) {
  .rouai-svg * { animation: none !important; }
}
`;

/**
 * Logo de RouAI como SVG inline para poder animar sus partes.
 * Usa currentColor (pásale text-primary-foreground) y stroke-primary en los ojos.
 * `calm` desactiva flotar / inclinar / chispas (queda solo parpadeo + puntos).
 */
export function RouAIAnimatedIcon({
  className = "",
  calm = false,
}: {
  className?: string;
  calm?: boolean;
}) {
  return (
    <svg
      viewBox="310 190 760 790"
      aria-hidden="true"
      focusable="false"
      className={`rouai-svg ${calm ? "rouai-calm" : ""} ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth={28}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {/* Chispas */}
      <path className="rouai-spark-a" d="M797 218 L784 276" />
      <path className="rouai-spark-b" d="M835 307 L893 263" />

      <g className="rouai-float">
        {/* Cabeza + auriculares */}
        <g className="rouai-head">
          <path d="M395 368 C430 280 510 235 590 235 C670 235 750 280 785 368" />
          <path d="M432 450 C432 360 500 305 590 305 C680 305 750 360 750 450 C750 530 690 580 600 580 L580 580 C490 580 432 530 432 450 Z" />
          <rect x="348" y="395" width="62" height="118" rx="30" />
          <rect x="772" y="395" width="62" height="118" rx="30" />
          <path d="M772 520 C760 548 725 556 700 556" />
          <rect
            x="636"
            y="545"
            width="64"
            height="26"
            rx="13"
            fill="currentColor"
            stroke="none"
          />
          {/* Visor */}
          <rect
            x="452"
            y="385"
            width="268"
            height="140"
            rx="66"
            fill="currentColor"
            stroke="none"
          />
          {/* Ojos sonrientes */}
          <g className="rouai-eyes stroke-primary" strokeWidth={14}>
            <path d="M490 472 Q525 428 560 472" />
            <path d="M622 472 Q657 428 692 472" />
          </g>
        </g>

        {/* Cuerpo: la R */}
        <path d="M490 598 L480 648" />
        <path d="M470 595 L430 595 C410 595 395 608 390 630 L350 880 C345 925 375 947 412 947 L625 947" />
        <path d="M720 947 L785 947 C830 947 855 915 848 880 L835 800" />
        <path d="M522 668 L640 668 C695 668 715 705 715 728 C715 762 690 792 640 792 L570 792 L708 945" />
      </g>

      {/* Globo de chat */}
      <path d="M830 550 L975 550 C1015 550 1035 580 1035 615 L1035 650 C1035 690 1005 715 965 715 L880 715 L795 780 L805 715 C780 700 775 680 775 655 L775 615 C775 575 800 550 830 550 Z" />
      <circle
        className="rouai-dot-1"
        cx="853"
        cy="645"
        r="17"
        fill="currentColor"
        stroke="none"
      />
      <circle
        className="rouai-dot-2"
        cx="907"
        cy="645"
        r="17"
        fill="currentColor"
        stroke="none"
      />
      <circle
        className="rouai-dot-3"
        cx="962"
        cy="645"
        r="17"
        fill="currentColor"
        stroke="none"
      />
    </svg>
  );
}

