import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getProductGroups, getProductOffers } from "@/services/querys";
import { compareHref, offerHref, slugify } from "@/services/format-fuse";
import type { SearchFilters } from "@/types/fuse-product";
import { OfferList, ProductGroupCard, ProductGroupRow } from "./product-card";

type Props = {
  /** Búsqueda libre. Sin `query` muestra lo mejor rankeado. */
  query?: string;
  /** Filtros estrictos. */
  region?: string;
  municipio?: string;
  domicilio?: boolean;
  /** Ubicación del usuario (solo prioriza). Pásala desde getSavedLocation() en páginas dinámicas. */
  nearRegion?: string;
  nearMunicipio?: string;
  /**
   * groups: un producto por tarjeta (escaparate).
   * offers: una fila por negocio (ideal para "también disponible en…").
   */
  mode?: "groups" | "offers";
  variant?: "grid" | "carousel" | "compact";
  limit?: number;
  title?: string;
  subtitle?: string;
  /**
   * false (por defecto): cliente anónimo, seguro para páginas estáticas/ISR.
   * true: usa la sesión del usuario (muestra productos premium a sus miembros);
   * vuelve dinámica la página.
   */
  asUser?: boolean;
  hideIfEmpty?: boolean;
};

export async function ProductDiscovery({
  query,
  region,
  municipio,
  domicilio,
  nearRegion,
  nearMunicipio,
  mode = "groups",
  variant = "grid",
  limit = 6,
  title = "Encuentra lo que buscas cerca de ti",
  subtitle,
  asUser = false,
  hideIfEmpty = true,
}: Props) {
  const filters: SearchFilters = {
    q: query,
    region,
    municipio,
    domicilio,
    nearRegion,
    nearMunicipio,
    minSim: mode === "offers" ? 0.45 : 0.3,
  };

  const items =
    mode === "offers"
      ? await getProductOffers(filters, { sort: "precio", limit, asUser })
      : await getProductGroups(filters, { limit, asUser });

  if (!items.length && hideIfEmpty) return null;

  const seeAllHref =
    mode === "offers" && query
      ? `/productos/${slugify(query)}`
      : `/productos${query ? `?q=${encodeURIComponent(query)}` : ""}`;

  return (
    <section className="flex flex-col gap-5">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-slate-950">
            {title}
          </h2>
          {subtitle && (
            <p className="mt-1 text-sm text-slate-500">{subtitle}</p>
          )}
        </div>
        <Link
          href={seeAllHref}
          className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-slate-900"
        >
          Ver todos <ArrowRight className="size-4" />
        </Link>
      </div>

      {mode === "offers" ? (
        <OfferList offers={items} />
      ) : variant === "compact" ? (
        <div className="flex flex-col gap-3">
          {items.map((g) => (
            <ProductGroupRow
              key={g.group_key}
              offer={g}
              href={g.store_count > 1 ? compareHref(g.group_key) : offerHref(g)}
            />
          ))}
        </div>
      ) : variant === "carousel" ? (
        <div className="-mx-5 flex snap-x gap-4 overflow-x-auto px-5 pb-2 lg:mx-0 lg:px-0">
          {items.map((g) => (
            <div key={g.group_key} className="w-72 shrink-0 snap-start">
              <ProductGroupCard
                offer={g}
                href={
                  g.store_count > 1 ? compareHref(g.group_key) : offerHref(g)
                }
              />
            </div>
          ))}
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {items.map((g) => (
            <ProductGroupCard
              key={g.group_key}
              offer={g}
              href={g.store_count > 1 ? compareHref(g.group_key) : offerHref(g)}
            />
          ))}
        </div>
      )}
    </section>
  );
}
