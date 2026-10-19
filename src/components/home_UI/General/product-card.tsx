import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Lock,
  MapPin,
  Star,
  Store,
  Truck,
} from "lucide-react";
import {
  COMPARE_CURRENCY,
  formatPrice,
  offerHref,
  parseEnvios,
  proximityLabel,
} from "@/services/format-fuse";
import type { ProductOffer } from "@/types/fuse-product";
import AppImage from "@/components/ui/AppImage";

/** Precio a mostrar: convertido a la moneda de comparación si se pudo, si no el original. */
function displayPrice(o: ProductOffer, group = false) {
  const cmp = group ? (o.group_min_price ?? o.price_cmp) : o.price_cmp;
  if (cmp != null) return { value: cmp, currency: COMPARE_CURRENCY };
  return { value: o.price, currency: o.currency };
}

export function AvailabilityBadge({ available }: { available: boolean }) {
  return (
    <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-600">
      {available ? <CheckCircle2 className="size-3.5" /> : null}
      {available ? "Disponible" : "Agotado"}
    </span>
  );
}

function Thumb({
  src,
  alt,
  className = "",
}: {
  src: string | null;
  alt: string;
  className?: string;
}) {
  if (src) {
    return (
      <AppImage
        width={150}
        height={150}
        src={src}
        alt={alt}
        loading="lazy"
        className={`object-cover ${className}`}
      />
    );
  }
  return (
    <div
      className={`grid place-items-center bg-slate-100 text-slate-400 ${className}`}
    >
      <Store className="size-8" />
    </div>
  );
}

function Rating({ o }: { o: ProductOffer }) {
  if (!o.rating || !o.rating_count) return null;
  return (
    <span className="inline-flex items-center gap-1 text-xs text-slate-500">
      <Star className="size-3 fill-slate-400 text-slate-400" />
      {Number(o.rating).toFixed(1)} ({o.rating_count})
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Grupos (escaparate y resultados de búsqueda)                        */
/* ------------------------------------------------------------------ */

export function ProductGroupCard({
  offer: o,
  href,
}: {
  offer: ProductOffer;
  href: string;
}) {
  const price = displayPrice(o, true);
  const prox = proximityLabel(o.proximity);
  return (
    <Link
      href={href}
      className="group overflow-hidden rounded-2xl border border-slate-200 bg-white transition duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-slate-900/10"
    >
      <div className="h-44 overflow-hidden">
        <Thumb
          src={o.variant_image}
          alt={o.title}
          className="h-full w-full transition duration-300 group-hover:scale-[1.03]"
        />
      </div>
      <div className="flex flex-col gap-3 p-5">
        <div className="flex items-start justify-between gap-3">
          <h3 className="font-semibold text-slate-900">{o.title}</h3>
          <Rating o={o} />
        </div>
        <p className="text-sm text-slate-600">
          {o.store_count > 1
            ? `Disponible en ${o.store_count} negocios`
            : o.store_name}
        </p>
        <div className="flex items-center justify-between">
          <strong className="text-slate-950">
            {o.store_count > 1 && price.value != null ? "Desde " : ""}
            {formatPrice(price.value, price.currency)}
          </strong>
          {prox && <span className="text-xs text-slate-500">{prox}</span>}
        </div>
        <div className="flex items-center justify-between border-t border-slate-100 pt-3">
          <span className="inline-flex items-center gap-3">
            <AvailabilityBadge available={o.available} />
            {o.domicilio && (
              <span className="inline-flex items-center gap-1 text-xs text-slate-600">
                <Truck className="size-3.5" /> Domicilio
              </span>
            )}
          </span>
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-900">
            {o.store_count > 1 ? "Comparar" : "Ver producto"}
            <ArrowRight className="size-3 transition group-hover:translate-x-1" />
          </span>
        </div>
      </div>
    </Link>
  );
}

export function ProductGroupCompactCard({
  offer: o,
  href,
}: {
  offer: ProductOffer;
  href: string;
}) {
  const price = displayPrice(o, true);
  const multi = o.store_count > 1;

  return (
    <Link
      href={href}
      className="group flex h-full flex-col overflow-hidden rounded-xl border border-slate-200 bg-white transition hover:shadow-md"
    >
      <div className="h-32 overflow-hidden">
        <Thumb
          src={o.variant_image}
          alt={o.title}
          className="h-full w-full transition duration-300 group-hover:scale-[1.03]"
        />
      </div>
      <div className="flex flex-1 flex-col gap-1.5 p-3">
        <h3 className="line-clamp-2 font-serif text-base leading-tight text-slate-900">
          {o.title}
        </h3>
        <div className="flex items-center justify-between gap-2">
          <p className="truncate text-[11px] text-slate-500">
            {multi ? `En ${o.store_count} negocios` : o.store_name}
          </p>
          <Rating o={o} />
        </div>
        <div className="mt-auto flex items-center justify-between pt-2">
          <strong className="text-sm text-slate-950">
            {multi && price.value != null ? "Desde " : ""}
            {formatPrice(price.value, price.currency)}
          </strong>
          {o.domicilio && (
            <Truck
              className="size-3.5 text-slate-500"
              aria-label="Con domicilio"
            />
          )}
        </div>
        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-900">
          {multi ? "Comparar" : "Ver producto"}
          <ArrowRight className="size-3 transition group-hover:translate-x-1" />
        </span>
      </div>
    </Link>
  );
}

export function ProductGroupRow({
  offer: o,
  href,
}: {
  offer: ProductOffer;
  href: string;
}) {
  const price = displayPrice(o, true);
  return (
    <Link
      href={href}
      className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-3 transition hover:border-slate-400"
    >
      <Thumb
        src={o.variant_image}
        alt={o.title}
        className="size-16 shrink-0 rounded-xl"
      />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-slate-900">
          {o.title}
        </p>
        <p className="truncate text-xs text-slate-500">
          {o.store_count > 1 ? `${o.store_count} negocios` : o.store_name}
        </p>
      </div>
      <strong className="shrink-0 text-sm text-slate-950">
        {formatPrice(price.value, price.currency)}
      </strong>
    </Link>
  );
}

/* ------------------------------------------------------------------ */
/* Ofertas (comparación entre negocios)                                */
/* ------------------------------------------------------------------ */

/** Zonas de domicilio del negocio (desplegable). Se asume la moneda del producto. */
function Delivery({ o }: { o: ProductOffer }) {
  if (!o.domicilio || !o.envios) return null;
  const zonas = parseEnvios(o.envios);

  if (!zonas.length) {
    // Texto libre (no JSON): se muestra tal cual.
    return o.envios.trim().startsWith("[") ? null : (
      <p className="text-xs text-slate-500">{o.envios}</p>
    );
  }

  const precios = zonas
    .map((z) => z.precio)
    .filter((p): p is number => p != null);
  const desde = precios.length ? Math.min(...precios) : null;

  return (
    <details className="relative z-10 text-xs text-slate-500">
      <summary className="cursor-pointer select-none">
        {desde != null
          ? `Domicilio desde ${formatPrice(desde, o.currency)}`
          : "Domicilio a convenir"}
        {" · "}
        {zonas.length} {zonas.length === 1 ? "zona" : "zonas"}
      </summary>
      <ul className="mt-2 flex max-w-xs flex-col gap-1">
        {zonas.map((z) => (
          <li key={z.lugar} className="flex justify-between gap-4">
            <span>{z.lugar}</span>
            <span className="shrink-0 font-medium text-slate-700">
              {z.precio != null
                ? formatPrice(z.precio, o.currency)
                : "A convenir"}
            </span>
          </li>
        ))}
      </ul>
    </details>
  );
}

export function OfferCard({
  offer: o,
  isBestPrice = false,
  isNearest = false,
}: {
  offer: ProductOffer;
  isBestPrice?: boolean;
  isNearest?: boolean;
}) {
  const price = displayPrice(o);
  const prox = proximityLabel(o.proximity);
  const ownPrice =
    o.price != null &&
    o.price_cmp != null &&
    o.currency &&
    o.currency.toUpperCase() !== COMPARE_CURRENCY.toUpperCase()
      ? formatPrice(o.price, o.currency)
      : null;
  const hasDiscount =
    o.old_price != null && o.price != null && o.old_price > o.price;

  return (
    <div
      className={`group relative flex flex-col gap-4 rounded-2xl border bg-white p-4 transition hover:-translate-y-0.5 hover:shadow-xl hover:shadow-slate-900/10 sm:flex-row ${
        o.available ? "border-slate-200" : "border-slate-200 opacity-70"
      }`}
    >
      <Thumb
        src={o.variant_image}
        alt={o.title}
        className="h-32 w-full shrink-0 rounded-xl sm:size-28"
      />

      <div className="flex min-w-0 flex-1 flex-col gap-2">
        {(isBestPrice || isNearest || o.is_premium) && (
          <div className="flex flex-wrap gap-2">
            {isBestPrice && (
              <span className="rounded-full bg-slate-900 px-2.5 py-0.5 text-xs font-medium text-white">
                Mejor precio
              </span>
            )}
            {isNearest && (
              <span className="rounded-full border border-slate-300 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                Más cercano
              </span>
            )}
            {o.is_premium && (
              <span className="inline-flex items-center gap-1 rounded-full border border-slate-300 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                <Lock className="size-3" /> Premium
              </span>
            )}
          </div>
        )}

        <div>
          <h3 className="font-semibold text-slate-900">{o.title}</h3>
          {o.variant_label && (
            <p className="text-sm text-slate-500">{o.variant_label}</p>
          )}
        </div>

        <p className="flex flex-wrap items-center gap-x-2 text-sm text-slate-600">
          <span className="font-medium text-slate-800">{o.store_name}</span>
          <span className="inline-flex items-center gap-1 text-slate-500">
            <MapPin className="size-3.5" />
            {[o.municipio, o.region_name].filter(Boolean).join(", ")}
          </span>
        </p>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <AvailabilityBadge available={o.available} />
          {o.domicilio && (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-600">
              <Truck className="size-3.5" />
              Con domicilio
            </span>
          )}
          {prox && <span className="text-xs text-slate-500">{prox}</span>}
          <Rating o={o} />
        </div>
        <Delivery o={o} />
      </div>

      <div className="flex flex-col items-start justify-between gap-2 sm:items-end">
        <div className="sm:text-right">
          <strong className="text-lg text-slate-950">
            {formatPrice(price.value, price.currency)}
          </strong>
          {hasDiscount && (
            <p className="text-xs text-slate-400 line-through">
              {formatPrice(o.old_price, o.currency)}
            </p>
          )}
          {ownPrice && (
            <p className="text-xs text-slate-500">En el negocio: {ownPrice}</p>
          )}
        </div>
        <Link
          href={offerHref(o)}
          className="inline-flex items-center gap-1 text-xs font-semibold text-slate-900 after:absolute after:inset-0 after:content-['']"
        >
          Ver producto
          <ArrowRight className="size-3 transition group-hover:translate-x-1" />
        </Link>
      </div>
    </div>
  );
}

export function OfferList({ offers }: { offers: ProductOffer[] }) {
  const available = offers.filter((o) => o.available);

  const priced = available.filter((o) => o.price_cmp != null);
  const bestPrice = priced.length
    ? Math.min(...priced.map((o) => o.price_cmp as number))
    : null;

  const withProx = available.filter((o) => o.proximity != null);
  const nearest = withProx.length
    ? withProx.reduce((a, b) =>
        (a.proximity as number) * 1e6 + (a.distance_km ?? 0) <=
        (b.proximity as number) * 1e6 + (b.distance_km ?? 0)
          ? a
          : b,
      )
    : null;

  return (
    <div className="flex flex-col gap-4">
      {offers.map((o) => (
        <OfferCard
          key={`${o.product_id}-${o.variant_id ?? "base"}`}
          offer={o}
          isBestPrice={
            bestPrice != null && o.available && o.price_cmp === bestPrice
          }
          isNearest={
            nearest?.product_id === o.product_id &&
            (nearest.proximity ?? 3) <= 1
          }
        />
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Estados                                                             */
/* ------------------------------------------------------------------ */

export function EmptyState({
  title = "No encontramos ese producto",
  hint = "Prueba con otra palabra o quita algún filtro.",
  resetHref = "/productos",
}: {
  title?: string;
  hint?: string;
  resetHref?: string;
}) {
  return (
    <div className="grid place-items-center rounded-3xl border border-dashed border-slate-300 bg-slate-50 px-6 py-16 text-center">
      <p className="font-semibold text-slate-900">{title}</p>
      <p className="mt-2 max-w-sm text-sm text-slate-500">{hint}</p>
      <Link
        href={resetHref}
        className="mt-5 rounded-full border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:border-slate-500"
      >
        Ver todos los productos
      </Link>
    </div>
  );
}

export function MapPlaceholder() {
  return (
    <div className="grid min-h-105 place-items-center rounded-3xl border border-slate-200 bg-slate-100 text-center">
      <div>
        <MapPin className="mx-auto size-8 text-slate-500" />
        <p className="mt-3 font-semibold text-slate-900">Mapa de resultados</p>
        <p className="mt-2 text-sm text-slate-500">
          Listo para conectar con tu CubaMap o con Mapbox / OpenStreetMap.
        </p>
      </div>
    </div>
  );
}

export function ProductSkeleton() {
  return (
    <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
      {[1, 2, 3].map((i) => (
        <div
          key={i}
          className="overflow-hidden rounded-2xl border border-slate-200"
        >
          <div className="h-44 animate-pulse bg-slate-200" />
          <div className="flex flex-col gap-3 p-5">
            <div className="h-4 animate-pulse rounded bg-slate-300" />
            <div className="h-3 animate-pulse rounded bg-slate-200" />
            <div className="h-5 w-1/2 animate-pulse rounded bg-slate-300" />
          </div>
        </div>
      ))}
    </div>
  );
}
