"use client";
import React, { useContext } from "react";
import { useSearchParams } from "next/navigation";
import { MyContext } from "@/context/MyContext";
import CatalogHero from "./Hero/HeroNew";
import HeroPremium from "./Hero/Premium";
import HeroGlobal from "./Hero/HeroGlobal";

const VISITAS_THRESHOLDS = {
  premium: 1000,
  advanced: 3000,
} as const;

export default function HeroSelector() {
  const { store } = useContext(MyContext);
  const searchParams = useSearchParams();
  const visitas = store?.visitas ?? 0;
  const showAllHeroes =
    process.env.NODE_ENV === "development" &&
    searchParams.get("heroPreview") === "all";

  if (showAllHeroes) {
    return (
      <div className="space-y-12" data-hero-preview>
        <section aria-label="Vista previa del hero inicial">
          <p className="mx-auto max-w-7xl px-4 pb-3 text-xs font-semibold text-muted-foreground sm:px-6 lg:px-8">
            Inicial · 0–{VISITAS_THRESHOLDS.premium - 1} visitas
          </p>
          <HeroGlobal />
        </section>
        <section aria-label="Vista previa del hero Premium">
          <p className="mx-auto max-w-7xl px-4 pb-3 text-xs font-semibold text-muted-foreground sm:px-6 lg:px-8">
            Premium · {VISITAS_THRESHOLDS.premium}–
            {VISITAS_THRESHOLDS.advanced - 1} visitas
          </p>
          <HeroPremium />
        </section>
        <section aria-label="Vista previa del hero avanzado">
          <p className="mx-auto max-w-7xl px-4 pb-3 text-xs font-semibold text-muted-foreground sm:px-6 lg:px-8">
            Avanzado · {VISITAS_THRESHOLDS.advanced}+ visitas
          </p>
          <CatalogHero />
        </section>
      </div>
    );
  }

  if (visitas >= VISITAS_THRESHOLDS.advanced) return <CatalogHero />;
  if (visitas >= VISITAS_THRESHOLDS.premium) return <HeroPremium />;
  return <HeroGlobal />;
}
