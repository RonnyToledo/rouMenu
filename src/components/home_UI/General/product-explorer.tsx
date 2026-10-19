import { Suspense } from "react";
import { getSavedLocation } from "@/services/location";
import {
  filtersFromParams,
  flatParams,
  getProductGroups,
  getProductOffers,
  getStoreLocations,
  sortFromParams,
} from "@/services/querys";
import { compareHref, offerHref, titleFromSlug } from "@/services/format-fuse";
import type { Params, RawParams, SavedLocation } from "@/types/fuse-product";
import {
  EmptyState,
  MapPlaceholder,
  OfferList,
  ProductGroupCard,
  ProductSkeleton,
} from "./product-card";
import {
  LocationSelector,
  ProductFilters,
  ProductSearch,
  ResultsToolbar,
} from "./product-explorer-client";

export async function ProductExplorer({
  slug,
  searchParams = {},
}: {
  slug?: string;
  searchParams?: RawParams;
}) {
  const [locations, saved] = await Promise.all([
    getStoreLocations(),
    getSavedLocation(),
  ]);
  const sp = flatParams(searchParams);
  const title = slug ? titleFromSlug(slug) : "Productos";
  const initialQuery = slug ? title : (sp.q ?? "");

  return (
    <main>
      <section className="border-b border-slate-200 bg-slate-50">
        <div className="mx-auto max-w-7xl px-5 py-16 lg:px-8 lg:py-24">
          <p className="text-xs font-bold uppercase tracking-[.2em] text-slate-500">
            Descubrimiento por proximidad
          </p>
          <h1 className="mt-4 max-w-3xl text-5xl font-semibold tracking-[-.055em] text-slate-950 sm:text-6xl">
            {slug ? title : "Encuentra lo que buscas cerca de ti"}
          </h1>
          <p className="mt-5 max-w-2xl text-lg leading-8 text-slate-600">
            {slug
              ? `Compara precios, ubicación y domicilio de ${title.toLowerCase()} en distintos negocios.`
              : "Busca productos y servicios y descubre dónde encontrarlos."}
          </p>
          <div className="mt-10 max-w-4xl">
            <ProductSearch key={initialQuery} initialQuery={initialQuery} />
          </div>
        </div>
      </section>

      <div className="mx-auto grid max-w-7xl gap-8 px-5 py-14 lg:grid-cols-[240px_1fr] lg:px-8">
        <aside className="hidden lg:flex lg:flex-col lg:gap-5">
          <LocationSelector saved={saved} locations={locations} />
          <ProductFilters locations={locations} isCompare={Boolean(slug)} />
        </aside>

        <section>
          <div className="mb-8">
            <p className="text-xs font-bold uppercase tracking-[.18em] text-slate-500">
              {slug ? "Ofertas para" : "Explorar productos"}
            </p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-950">
              {slug ? title : "¿Qué necesitas hoy?"}
            </h2>
          </div>

          {/* key: fuerza el fallback en cada cambio de filtros/ubicación */}
          <Suspense
            key={JSON.stringify([slug, sp, saved])}
            fallback={<ProductSkeleton />}
          >
            <Results slug={slug} sp={sp} saved={saved} locations={locations} />
          </Suspense>
        </section>
      </div>
    </main>
  );
}

async function Results({
  slug,
  sp,
  saved,
  locations,
}: {
  slug?: string;
  sp: Params;
  saved: SavedLocation;
  locations: Awaited<ReturnType<typeof getStoreLocations>>;
}) {
  const filters = filtersFromParams(slug, sp, saved);
  const sort = sortFromParams(slug, sp);
  const defaultSort = slug ? "precio" : "relevancia";
  const view = sp.vista === "mapa" ? "mapa" : "lista";
  const toolbar = {
    hasLocation: Boolean(saved.region),
    isCompare: Boolean(slug),
    locations,
    saved,
    defaultSort,
  } as const;

  /* ---- /productos/[producto]: una fila por negocio ---- */
  if (slug) {
    // asUser: los miembros premium de un negocio ven también sus productos premium.
    const offers = await getProductOffers(filters, { sort, asUser: true });
    return (
      <>
        <ResultsToolbar
          {...toolbar}
          total={offers.length}
          noun={offers.length === 1 ? "oferta" : "ofertas"}
          showSort
        />
        {!offers.length ? (
          <EmptyState
            title="Nadie ofrece este producto con esos filtros"
            hint="Quita algún filtro o busca una opción parecida."
          />
        ) : view === "mapa" ? (
          <MapPlaceholder />
        ) : (
          <OfferList offers={offers} />
        )}
      </>
    );
  }

  /* ---- /productos: un producto por grupo ---- */
  const groups = await getProductGroups(filters, { limit: 24, asUser: true });
  const carry = {
    region: sp.region,
    municipio: sp.municipio,
    domicilio: sp.domicilio,
  };
  return (
    <>
      <ResultsToolbar
        {...toolbar}
        total={groups.length}
        noun={groups.length === 1 ? "producto" : "productos"}
        showSort={false}
      />
      {!groups.length ? (
        <EmptyState
          hint={
            filters.includeSoldOut
              ? "Prueba con otra palabra o quita algún filtro."
              : "Prueba con otra palabra, quita algún filtro o incluye los agotados."
          }
        />
      ) : view === "mapa" ? (
        <MapPlaceholder />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {groups.map((g) => (
            <ProductGroupCard
              key={g.group_key}
              offer={g}
              href={
                g.store_count > 1
                  ? compareHref(g.group_key, carry)
                  : offerHref(g)
              }
            />
          ))}
        </div>
      )}
    </>
  );
}
