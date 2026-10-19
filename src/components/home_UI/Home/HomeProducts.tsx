import Link from "next/link";
import { ArrowRight, MapPin, Truck } from "lucide-react";
import { ProductGroupCompactCard } from "@/components/home_UI/General/product-card";
import {
  COMPARE_CURRENCY,
  compareHref,
  formatPrice,
  offerHref,
} from "@/services/format-fuse";
import type { HomeProductHighlights } from "@/services/home-products";
import type { ProductOffer } from "@/types/fuse-product";

const groupHref = (g: ProductOffer) =>
  g.store_count > 1 ? compareHref(g.group_key) : offerHref(g);

const priceOf = (o: ProductOffer) =>
  o.price_cmp != null
    ? formatPrice(o.price_cmp, COMPARE_CURRENCY)
    : formatPrice(o.price, o.currency);

export function HomeProducts({
  highlights,
}: {
  highlights: HomeProductHighlights;
}) {
  const { popular, whereToFind, more } = highlights;
  if (!popular.length && !whereToFind.length) return null;

  return (
    <section id="productos" className="px-4 py-14">
      <div className="mx-auto max-w-2xl">
        <span className="text-[10px] font-bold tracking-widest text-slate-500">
          LO QUE LAS PERSONAS BUSCAN
        </span>
        <h2 className="mt-2 font-serif text-3xl text-slate-900">
          Encuentra lo que necesitas,{" "}
          <em className="italic">y dónde conseguirlo.</em>
        </h2>
        <p className="mt-3 max-w-md text-xs leading-relaxed text-slate-500">
          Productos con buenas opiniones y muchas visitas, y los negocios que
          los tienen disponibles ahora.
        </p>

        {popular.length > 0 && (
          <div className="mt-10">
            <h3 className="text-sm font-semibold text-slate-900">
              Los más reconocidos
            </h3>
            <div className="mt-4 flex snap-x gap-4 overflow-x-auto pb-3">
              {popular.map((g) => (
                <div key={g.group_key} className="w-52 shrink-0 snap-start">
                  <ProductGroupCompactCard offer={g} href={groupHref(g)} />
                </div>
              ))}
            </div>
          </div>
        )}

        {whereToFind.length > 0 && (
          <div className="mt-10">
            <h3 className="text-sm font-semibold text-slate-900">
              Disponible en varios negocios
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Compara precios y elige dónde te conviene más.
            </p>
            <div className="mt-4 grid gap-4">
              {whereToFind.map(({ group, offers }) => {
                const prices = offers
                  .map((o) => o.price_cmp)
                  .filter((p): p is number => p != null);
                const best = prices.length ? Math.min(...prices) : null;

                return (
                  <article
                    key={group.group_key}
                    className="rounded-2xl border border-slate-200 bg-white p-5"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <h4 className="font-serif text-lg text-slate-900">
                        {group.title}
                      </h4>
                      <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-semibold text-slate-600">
                        {group.store_count} negocios
                      </span>
                    </div>

                    <ul className="mt-4 divide-y divide-slate-100">
                      {offers.map((o) => (
                        <li
                          key={o.store_id}
                          className="flex items-center justify-between gap-3 py-2.5"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-slate-800">
                              {o.store_name}
                            </p>
                            <p className="mt-0.5 flex items-center gap-3 text-[11px] text-slate-500">
                              {(o.municipio || o.region_name) && (
                                <span className="inline-flex items-center gap-1">
                                  <MapPin className="size-3" />
                                  {[o.municipio, o.region_name]
                                    .filter(Boolean)
                                    .join(", ")}
                                </span>
                              )}
                              {o.domicilio && (
                                <span className="inline-flex items-center gap-1">
                                  <Truck className="size-3" /> Domicilio
                                </span>
                              )}
                            </p>
                          </div>
                          <div className="shrink-0 text-right">
                            <p className="text-sm font-semibold text-slate-950">
                              {priceOf(o)}
                            </p>
                            {best != null && o.price_cmp === best && (
                              <p className="text-[10px] font-medium text-slate-500">
                                Mejor precio
                              </p>
                            )}
                          </div>
                        </li>
                      ))}
                    </ul>

                    <Link
                      href={compareHref(group.group_key)}
                      className="group mt-3 inline-flex items-center gap-1 text-xs font-semibold text-slate-900"
                    >
                      Comparar en {group.store_count} negocios
                      <ArrowRight className="size-3 transition group-hover:translate-x-1" />
                    </Link>
                  </article>
                );
              })}
            </div>
          </div>
        )}

        {more.length > 0 && (
          <div className="mt-10">
            <h3 className="text-sm font-semibold text-slate-900">
              Más para comparar
            </h3>
            <div className="mt-4 flex flex-wrap gap-2">
              {more.map((g) => (
                <Link
                  key={g.group_key}
                  href={compareHref(g.group_key)}
                  className="rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-600 transition hover:border-slate-400 hover:text-slate-950"
                >
                  {g.title} · {g.store_count} negocios
                </Link>
              ))}
            </div>
          </div>
        )}

        <Link
          href="/productos"
          className="group mt-10 inline-flex items-center gap-2 text-sm font-semibold text-slate-900"
        >
          Ver todos los productos
          <ArrowRight className="size-4 transition group-hover:translate-x-1" />
        </Link>
      </div>
    </section>
  );
}
