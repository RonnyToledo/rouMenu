"use client";

import {
  ChevronRight,
  Clock,
  Mail,
  MapPin,
  Phone,
  Star,
  Tag,
} from "lucide-react";
import { MyContext } from "@/context/MyContext";
import Image from "next/image";
import React, { useContext, useState, useMemo, useCallback, memo } from "react";
import AppImage from "@/components/ui/AppImage";
import { BannerApp, logoAdmin, logoApp } from "@/lib/core/image";
import StoreMap from "@/components/map/StoreMap";
import Link from "next/link";
import { ScheduleEntry } from "@/types/InitialStatus";
import { Separator } from "@/components/ui/separator";
import { format } from "@formkit/tempo";
import PreviewRatingGeneral from "../General/PreviewRatingGeneral";
import { useAuth } from "@/context/AppContext";
import { socialHandleLabel, ContactIcon } from "@/lib/content/contactLinks";
import ExpandableText from "../Specific/truncateText";
import { RiVerifiedBadgeFill } from "react-icons/ri";

const CARD = "rounded-2xl border border-border bg-card p-4 shadow-sm";
const WEEK = [
  "lunes",
  "martes",
  "miércoles",
  "jueves",
  "viernes",
  "sábado",
  "domingo",
];
export default function AboutPage() {
  const { store } = useContext(MyContext);
  const { requireAuth } = useAuth();
  const [ratingSelect, setRatingSelect] = useState<number>(0);
  const [ratingHover, setRatingHover] = useState<number>(0);
  const [reviewOpen, setReviewOpen] = useState(false);

  const handleStarClick = useCallback(
    async (rating: number) => {
      setRatingSelect(rating);
      const isAuthenticated = await requireAuth(
        "Debes iniciar sesión para dejar una reseña",
      );
      if (!isAuthenticated) return;
      setReviewOpen(true);
    },
    [requireAuth],
  );
  const slotRef = useCallback((el: HTMLDivElement | null) => {
    if (el) window.dispatchEvent(new Event("hero-slot-ready"));
  }, []);
  const handleCloseReview = useCallback(() => setReviewOpen(false), []);

  const groupedHorarios = useMemo(
    () => agruparHorarios(store.horario || []),
    [store.horario],
  );

  const mapCenter = useMemo(() => {
    const location = store.location;
    if (
      !location ||
      !Number.isFinite(location.latitude) ||
      !Number.isFinite(location.longitude)
    ) {
      return null;
    }
    return [location.latitude, location.longitude] as [number, number];
  }, [store.location]);
  const locationLabel = [store.municipality, store.region?.region_name]
    .filter(Boolean)
    .join(", ");
  const contactPhone = store.phone ? `+${store.phone}` : null;
  const hasLocation = Boolean(mapCenter || store.address || locationLabel);
  const visibleReviews = useMemo(() => {
    const seen = new Set<string>();
    return (store.comentarios.data ?? []).filter((review) => {
      if (seen.has(review.id)) return false;
      seen.add(review.id);
      return true;
    });
  }, [store.comentarios.data]);
  const activeStar = ratingHover || ratingSelect;

  return (
    <div className="min-h-screen bg-background transition-colors duration-300">
      <section
        aria-labelledby="about-title"
        className="mx-auto max-w-7xl px-4 pt-4 sm:px-6 lg:px-8"
      >
        <div className="mx-auto grid max-w-7xl overflow-hidden rounded-3xl border border-border bg-card shadow-sm md:grid-cols-[1.05fr_0.95fr]">
          <div className="relative h-44 overflow-hidden sm:h-52 md:h-64">
            <AppImage
              src={store.banner_url || BannerApp}
              alt={`Banner de ${store.name || "la tienda"}`}
              className="h-full w-full object-cover"
              width={1440}
              height={900}
              sizes="(max-width: 768px) 100vw, 55vw"
              priority
            />
          </div>

          <div className="flex min-w-0 flex-col justify-center border-t border-border p-5 sm:p-7 md:border-l md:border-t-0 lg:p-9">
            <div className="flex min-w-0 items-start gap-3">
              <div className="size-14 shrink-0 overflow-hidden rounded-full border border-border bg-muted">
                <AppImage
                  src={store.poster_url || logoApp}
                  alt={`Logo de ${store.name || "la tienda"}`}
                  width={112}
                  height={112}
                  className="h-full w-full object-cover"
                  priority
                />
              </div>
              <div className="min-w-0">
                <div className="flex items-start gap-1.5">
                  <h1
                    id="about-title"
                    className="wrap-break-word font-serif text-2xl font-semibold leading-tight tracking-tight text-foreground sm:text-3xl"
                  >
                    {store.name
                      ? `Acerca de ${store.name}`
                      : "Acerca del negocio"}
                  </h1>
                  {store.verified && (
                    <RiVerifiedBadgeFill
                      role="img"
                      aria-label="Negocio verificado"
                      className="mt-1 size-4 shrink-0 text-primary"
                    />
                  )}
                </div>
                <div className="mt-2 flex items-center gap-1.5 text-sm text-muted-foreground">
                  {store.comentarios.total > 0 ? (
                    <>
                      <Star
                        aria-hidden="true"
                        className="size-4 fill-amber-500 text-amber-500"
                      />
                      <span>
                        {store.comentarios.promedio.toFixed(1)} ·{" "}
                        {store.comentarios.total} reseñas
                      </span>
                    </>
                  ) : (
                    <span>Aún sin reseñas</span>
                  )}
                </div>
              </div>
            </div>

            {store.description && (
              <ExpandableText
                text={store.description.replace(/\s*\n+\s*/g, " ")}
                lines={3}
                className="mt-5 max-w-[52ch] text-sm leading-relaxed text-muted-foreground"
              />
            )}

            <Link
              href={`/t/${store.slug}`}
              className="mt-5 inline-flex min-h-11 w-fit items-center gap-2 rounded-full bg-primary px-4 text-sm font-medium text-primary-foreground transition hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              Ver catálogo
              <ChevronRight aria-hidden="true" className="size-4" />
            </Link>
          </div>
        </div>
      </section>

      {store.history && (
        <section className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <h2 className="text-xl font-semibold tracking-tight text-foreground">
              Sobre nosotros
            </h2>
            <ExpandableText
              text={store.history}
              lines={4}
              className="mt-3 text-sm leading-relaxed text-muted-foreground"
            />
          </div>
        </section>
      )}

      <section
        aria-label="Ubicación y datos del negocio"
        className={`mx-auto grid max-w-7xl gap-4 px-4 py-8 sm:px-6 lg:px-8 ${
          hasLocation ? "md:grid-cols-[1.15fr_0.85fr]" : ""
        }`}
      >
        {hasLocation && (
          <div className="rounded-3xl border border-border bg-card p-4 sm:p-5">
            <div className="mb-4 flex items-start gap-3">
              <IconCircle>
                <MapPin />
              </IconCircle>
              <div className="min-w-0">
                <h2 className="text-lg font-semibold text-foreground">
                  Ubicación
                </h2>
                {store.address && (
                  <p className="mt-1 text-sm text-foreground">
                    {store.address}
                  </p>
                )}
                {locationLabel && (
                  <p className="mt-1 text-sm text-muted-foreground">
                    {locationLabel}
                  </p>
                )}
              </div>
            </div>
            {mapCenter ? (
              <StoreMap
                latitude={mapCenter[0]}
                longitude={mapCenter[1]}
                height={200}
              />
            ) : (
              <p className="rounded-xl bg-muted p-4 text-sm text-muted-foreground">
                No hay un mapa disponible para esta ubicación.
              </p>
            )}
          </div>
        )}

        <div className="rounded-3xl border border-border bg-card p-5">
          <h2 className="text-lg font-semibold text-foreground">
            Datos del negocio
          </h2>
          <div className="mt-2 divide-y divide-border">
            <DetailRow icon={<Clock />} label="Horario comercial">
              <HorariosComponent
                groupedHorarios={groupedHorarios}
                horario={store.horario || []}
              />
            </DetailRow>
            {!mapCenter && locationLabel && (
              <DetailRow icon={<MapPin />} label="Ubicación">
                {locationLabel}
                {store.address ? ` · ${store.address}` : ""}
              </DetailRow>
            )}
            {contactPhone && (
              <DetailRow icon={<Phone />} label="Teléfono">
                <a
                  href={`tel:${contactPhone}`}
                  className="text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {contactPhone}
                </a>
              </DetailRow>
            )}
            {store.email && (
              <DetailRow icon={<Mail />} label="Correo electrónico">
                <a
                  href={`mailto:${store.email}`}
                  className="break-all text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {store.email}
                </a>
              </DetailRow>
            )}
            {store.category_type && (
              <DetailRow icon={<Tag />} label="Categoría">
                {store.category_type}
              </DetailRow>
            )}
          </div>
        </div>
      </section>

      <section
        aria-labelledby="reviews-title"
        className="bg-secondary/30 px-4 py-10 sm:py-12"
      >
        <div className="mx-auto max-w-4xl">
          <header className="mb-8 text-center">
            <h2
              id="reviews-title"
              className="mb-2 text-2xl font-semibold tracking-tight text-foreground"
            >
              Experiencias de clientes
            </h2>
            {store.comentarios.total > 0 && (
              <div className="mb-1 flex items-center justify-center gap-1.5">
                <span className="font-semibold text-amber-500">
                  {store.comentarios.promedio.toFixed(1)}
                </span>
                <div className="flex gap-0.5" aria-hidden="true">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star
                      key={star}
                      className={`size-4 ${
                        star <= Math.round(store.comentarios.promedio)
                          ? "fill-amber-400 text-amber-400"
                          : "text-muted-foreground/30"
                      }`}
                    />
                  ))}
                </div>
              </div>
            )}
            <p className="text-sm text-muted-foreground">
              {store.comentarios.total > 0
                ? `Basado en ${store.comentarios.total} reseñas`
                : "Aún no hay reseñas"}
            </p>
          </header>

          <div className="mx-auto mb-8 max-w-3xl space-y-4">
            {visibleReviews.length > 0 ? (
              visibleReviews.map((review) => (
                <article key={review.id} className={CARD}>
                  <div className="mb-2 flex items-start justify-between gap-4">
                    <div>
                      <p className="text-sm font-medium text-foreground">
                        {review.user_name || "Cliente"}
                      </p>
                      <span className="sr-only">
                        Puntuación: {review.rating} de 5 estrellas
                      </span>
                      <div className="mt-1 flex gap-0.5" aria-hidden="true">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star
                            key={star}
                            className={`size-3 ${
                              star <= review.rating
                                ? "fill-amber-400 text-amber-400"
                                : "text-muted-foreground/30"
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                    <time
                      dateTime={review.created_at}
                      className="shrink-0 text-xs text-muted-foreground"
                    >
                      {format(review.created_at, "short")}
                    </time>
                  </div>
                  {review.comment && (
                    <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-muted-foreground">
                      {`"${review.comment}"`}
                    </p>
                  )}
                </article>
              ))
            ) : (
              <p
                className={`${CARD} text-center text-sm text-muted-foreground`}
              >
                {store.comentarios.total > 0
                  ? "No hay reseñas recientes para mostrar."
                  : "Cuando haya reseñas, aparecerán aquí."}
              </p>
            )}
          </div>

          <Link
            href={`/t/${store.slug}/about/ratings`}
            className="flex min-h-11 items-center justify-center gap-2 rounded-full border border-border bg-card text-sm font-medium text-foreground shadow-sm transition-colors hover:bg-accent/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            Ver todas las reseñas
            <ChevronRight aria-hidden="true" className="size-4" />
          </Link>

          <div className="mt-10 border-t border-border pt-8 text-center">
            <p
              id="rating-prompt"
              className="mb-4 text-sm font-medium text-foreground"
            >
              Califica tu experiencia en esta tienda
            </p>
            <div
              role="group"
              aria-labelledby="rating-prompt"
              className="flex justify-center gap-2 sm:gap-3"
            >
              {[1, 2, 3, 4, 5].map((starValue) => (
                <button
                  key={starValue}
                  type="button"
                  aria-label={`Calificar con ${starValue} ${
                    starValue === 1 ? "estrella" : "estrellas"
                  }`}
                  aria-pressed={ratingSelect === starValue}
                  onClick={() => handleStarClick(starValue)}
                  onMouseEnter={() => setRatingHover(starValue)}
                  onMouseLeave={() => setRatingHover(0)}
                  className="flex size-11 items-center justify-center rounded-full border border-border bg-card transition-colors hover:bg-accent/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                >
                  <Star
                    aria-hidden="true"
                    className={`size-5 transition-colors ${
                      starValue <= activeStar
                        ? "fill-amber-400 text-amber-400"
                        : "text-muted-foreground/50 hover:text-amber-400"
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {store.social_links.length > 0 && (
        <section
          aria-labelledby="social-title"
          className="mx-auto max-w-7xl px-4 pb-10 sm:px-6 lg:px-8"
        >
          <h2
            id="social-title"
            className="mb-4 text-xl font-semibold tracking-tight text-foreground"
          >
            Redes sociales
          </h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {store.social_links.map((red, idx) => (
              <div
                key={idx}
                className="flex min-w-0 items-center gap-3 rounded-2xl border border-border bg-card p-4"
              >
                <span className="grid size-10 shrink-0 place-items-center rounded-full border border-border bg-background text-muted-foreground [&_svg]:size-4">
                  <ContactIcon iconName={red.tipo} className="size-4" />
                </span>
                <Link
                  href={red.url}
                  className="min-w-0 break-all text-sm text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {socialHandleLabel(red.tipo, red.user || "")}
                </Link>
              </div>
            ))}
          </div>
        </section>
      )}

      <Separator className="bg-border" />

      {/* ── FOOTER ── */}
      <footer className="py-12 px-4 text-center bg-background border-t border-border">
        <div className="mb-6 flex justify-center">
          <div className="w-12 h-12 bg-foreground text-background rounded-lg flex items-center justify-center font-serif text-xl italic">
            {(store.name || "SP").slice(0, 2).toUpperCase()}
          </div>
        </div>
        <p className="text-[10px] uppercase tracking-widest text-muted-foreground mb-8">
          © {new Date().getFullYear()} {store.name}. Todos los derechos
          reservados.
        </p>
        <Link
          href="https://rouadmin.vercel.app"
          className="text-xs font-medium text-muted-foreground hover:text-foreground transition-colors flex flex-col items-center gap-3"
        >
          <Image
            src={logoAdmin}
            alt={store.name || ""}
            width={48}
            height={48}
            className="rounded-full w-12 h-12 object-cover opacity-70"
          />
          Ir al panel de administración
        </Link>
        <div className="mt-8 flex justify-center items-center gap-2">
          <span className="text-[10px] text-muted-foreground/40">
            Powered by
          </span>
          <span className="font-bold text-xs tracking-tighter opacity-30">
            ROUMENU
          </span>
        </div>
      </footer>

      <PreviewRatingGeneral
        reviewOpen={reviewOpen}
        onClose={handleCloseReview}
        ratingSelect={ratingSelect}
      />
    </div>
  );
}

/* ── Sub-components ── */

function IconCircle({ children }: { children: React.ReactNode }) {
  return (
    <span className="grid size-9 shrink-0 place-items-center rounded-full border border-border bg-background text-muted-foreground [&_svg]:m-0 [&_svg]:size-4">
      {children}
    </span>
  );
}

function DetailRow({
  icon,
  label,
  children,
}: {
  icon: React.ReactNode;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-start gap-3 py-3 first:pt-1 last:pb-1">
      <IconCircle>{icon}</IconCircle>
      <div className="min-w-0 flex-1 pt-0.5">
        <p className="mb-1 text-xs font-medium text-muted-foreground">
          {label}
        </p>
        <div className="text-sm text-foreground">{children}</div>
      </div>
    </div>
  );
}

/* ── Schedule helpers (sin cambios) ── */

interface TurnoHorario {
  id?: number | string;
  open: boolean;
  apertura?: string | null;
  cierre?: string | null;
  es_24h?: boolean;
  cruza_medianoche?: boolean;
}

interface HorarioGroup {
  dias: string[];
  turnos: TurnoHorario[];
}

function normalizarTurno(turno: TurnoHorario) {
  if (!turno.open) return "closed";
  if (turno.es_24h) return "24h";
  const ap = turno.apertura ?? "";
  const ci = turno.cierre ?? "";
  return `${ap}-${ci}-${turno.cruza_medianoche ? 1 : 0}`;
}

const diaIndex = (nombre: string) => {
  const i = WEEK.indexOf(nombre.toLowerCase().trim());
  return i === -1 ? 99 : i; // desconocidos al final, sort estable
};

function agruparHorarios(horarios: ScheduleEntry[]): HorarioGroup[] {
  if (!horarios?.length) return [];

  const ordenados = [...horarios].sort(
    (a, b) => diaIndex(a.nombre) - diaIndex(b.nombre),
  );

  const groups: HorarioGroup[] = [];
  let current: HorarioGroup | null = null;
  let currentKey = "";

  for (const dia of ordenados) {
    const turnos = (dia.turnos ?? []).filter((t) => t.open);
    const key =
      turnos.length === 0 ? "closed" : turnos.map(normalizarTurno).join("|");

    if (current && key === currentKey) {
      current.dias.push(dia.nombre);
    } else {
      if (current) groups.push(current);
      current = { dias: [dia.nombre], turnos };
      currentKey = key;
    }
  }

  if (current) groups.push(current);
  return groups;
}

function formatearDias(dias: string[]): string {
  if (dias.length === 0) return "";
  if (dias.length === 1) return dias[0];
  return `De ${dias[0]} a ${dias[dias.length - 1]}`;
}

function formatearTurno(turno: TurnoHorario): string {
  if (!turno.open) return "Cerrado";
  if (turno.es_24h) return "24 horas";
  if (!turno.apertura || !turno.cierre) return "Sin horario";
  const ap = turno.apertura.slice(0, 5);
  const ci = turno.cierre.slice(0, 5);
  return `${ap} - ${ci}${turno.cruza_medianoche ? " (+1 día)" : ""}`;
}

const HorariosComponent = memo(function HorariosComponent({
  groupedHorarios,
  horario,
}: {
  groupedHorarios: HorarioGroup[];
  horario: ScheduleEntry[];
}) {
  if (!horario?.length) {
    return (
      <div className="flex items-center gap-2 text-muted-foreground">
        <Clock className="w-3.5 h-3.5" />
        <span className="text-xs">Horarios no disponibles</span>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {groupedHorarios.map((group, index) => (
        <div key={index} className="flex justify-between items-start gap-3">
          <span className="text-sm text-foreground">
            {formatearDias(group.dias)}
          </span>
          <div className="text-xs text-muted-foreground text-right">
            {group.turnos.length > 0
              ? group.turnos.map(formatearTurno).join(" · ")
              : "Cerrado"}
          </div>
        </div>
      ))}
    </div>
  );
});
