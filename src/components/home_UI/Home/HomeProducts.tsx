import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { ProductGroupCompactCard } from "@/components/home_UI/General/product-card";
import { compareHref, offerHref } from "@/services/format-fuse";
import type { HomeProductHighlights } from "@/services/home-products";
import type { ProductOffer } from "@/types/fuse-product";

const groupHref = (g: ProductOffer) =>
  g.store_count > 1 ? compareHref(g.group_key) : offerHref(g);

export function MoreProducts({
  more,
}: {
  more: HomeProductHighlights["more"];
}) {
  if (!more.length) return null;
  return (
    <section id="productos-mas" className="scroll-mt-24 px-4 py-16 sm:py-20">
      <div className="mx-auto max-w-6xl">
        <div className="max-w-3xl">
          <h2 className="font-serif text-3xl text-slate-900 sm:text-4xl">
            Más productos disponibles
          </h2>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-600">
            Explora productos que generan interés y reúnen buenas opiniones,
            junto con opciones disponibles en RouMenu.
          </p>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          {more.map((g) => (
            <Link
              key={g.group_key}
              href={compareHref(g.group_key)}
              className="inline-flex min-h-10 items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:border-slate-400 hover:text-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-500"
            >
              {g.title}
              <ArrowRight aria-hidden="true" className="size-3.5" />
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

export function WhereToFind({
  whereToFind,
}: {
  whereToFind: HomeProductHighlights["whereToFind"];
}) {
  if (!whereToFind.length) return null;
  return (
    <section
      id="productos-comparar"
      className="scroll-mt-24 px-4 py-16 sm:py-20"
    >
      <div className="mx-auto max-w-6xl">
        <div className="max-w-3xl">
          <h2 className="font-serif text-3xl text-slate-900 sm:text-4xl">
            Más opciones para comparar
          </h2>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-600">
            Revisa alternativas y precios disponibles sin salir de RouMenu.
          </p>
        </div>
        <div className="mt-4 grid gap-4 grid-cols-2 xl:grid-cols-3">
          {whereToFind.map(({ group }) => (
            <ProductGroupCompactCard
              key={group.group_key}
              offer={group}
              href={compareHref(group.group_key)}
              showStoreName={false}
              caption="Opciones para comparar"
            />
          ))}
        </div>
      </div>
    </section>
  );
}
export function PopularProducts({
  popular,
}: {
  popular: HomeProductHighlights["popular"];
}) {
  if (!popular.length) return null;
  return (
    <section
      id="productos-populares"
      className="scroll-mt-24 px-4 py-16 sm:py-20"
    >
      <div className="mx-auto max-w-6xl">
        <div className="max-w-3xl">
          <h2 className="font-serif text-3xl text-slate-900 sm:text-4xl">
            Los más reconocidos
          </h2>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-600">
            Explora productos que generan interés y reúnen buenas opiniones,
            junto con opciones disponibles en RouMenu.
          </p>
        </div>
        <div className="mt-4 grid  gap-4 grid-cols-2 xl:grid-cols-3">
          {popular.map((g) => (
            <ProductGroupCompactCard
              key={g.group_key}
              offer={g}
              href={groupHref(g)}
              showStoreName={false}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
