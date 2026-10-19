"use client";

import { MapPin, Mail, Tag, Phone, Info } from "lucide-react";
import { MyContext } from "@/context/MyContext";
import Image from "next/image";
import React, { useContext, useState, useMemo, useCallback, memo } from "react";
import { logoAdmin } from "@/lib/core/image";
import StoreMap from "@/components/map/StoreMap";
import Link from "next/link";
import { Star, ChevronRight, Clock } from "lucide-react";
import { ScheduleInterface } from "@/types/InitialStatus";
import { Separator } from "@/components/ui/separator";
import { format } from "@formkit/tempo";
import PreviewRatingGeneral from "../General/PreviewRatingGeneral";
import { useAuth } from "@/context/AppContext";
import HeroGlobal from "../home/Hero/HeroGlobal";
import { socialHandleLabel, ContactIcon } from "@/lib/content/contactLinks";
import ExpandableText from "../Specific/truncateText";

const EYEBROW =
  "text-[11px] font-medium uppercase tracking-widest text-muted-foreground";
const CARD = "bg-card border border-border rounded-2xl p-4 shadow-sm";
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

  const handleCloseReview = useCallback(() => setReviewOpen(false), []);

  const groupedHorarios = useMemo(
    () => agruparHorarios(store.horario || []),
    [store.horario],
  );

  const mapCenter = useMemo(() => {
    const location = store.ubicacion;
    if (
      !location ||
      !Number.isFinite(location.latitude) ||
      !Number.isFinite(location.longitude)
    ) {
      return null;
    }
    return [location.latitude, location.longitude] as [number, number];
  }, [store.ubicacion]);
  const activeStar = ratingHover || ratingSelect;

  return (
    <div className="min-h-screen bg-background transition-colors duration-300">
      {/* ── HERO ── */}
      <div className="">
        <HeroGlobal />
      </div>

      {/* ── INFO CARDS ── */}
      <section className="px-4 pb-10 space-y-3">
        {/* Store name */}
        <LabeledCard
          icon={<Info />}
          label="Nombre de la tienda"
          value={store.name}
        />

        {/* History */}
        {store.history && (
          <LabeledCard
            icon={<Info />}
            label="Sobre nosotros"
            value={store.history}
            clamp
          />
        )}

        {/* Map */}
        {mapCenter && (
          <div className={CARD}>
            <div className="flex items-start gap-3">
              <IconCircle>
                <MapPin />
              </IconCircle>
              <div className="min-w-0 flex-1 space-y-2 pt-0.5">
                <p className={EYEBROW}>Ubicación</p>
                <div className="rounded-xl overflow-hidden">
                  <StoreMap
                    latitude={mapCenter[0]}
                    longitude={mapCenter[1]}
                    height={220}
                  />
                </div>
                <p className="text-sm text-foreground">{store?.direccion}</p>
                <p className="text-xs text-muted-foreground">
                  {store.municipio}
                  {store.region.name && store.municipio ? ", " : ""}
                  {store.region.name}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Schedule */}
        <div className={CARD}>
          <div className="flex items-start gap-3">
            <IconCircle>
              <Clock />
            </IconCircle>
            <div className="min-w-0 flex-1 space-y-2 pt-0.5">
              <p className={EYEBROW}>Horario comercial</p>
              <HorariosComponent
                groupedHorarios={groupedHorarios}
                horario={store.horario || []}
              />
            </div>
          </div>
        </div>

        {/* Email */}
        {store.email && (
          <LabeledCard
            icon={<Mail />}
            label="Correo electrónico"
            value={store.email}
            isLink={`mailto:${store.email}`}
          />
        )}

        {/* Phone */}
        <LabeledCard
          icon={<Phone />}
          label="Número de teléfono"
          value={`+${store.cell}`}
          isLink={`tel:+${store.cell}`}
        />

        {/* Category */}
        {store.tipo && (
          <LabeledCard icon={<Tag />} label="Categoría" value={store.tipo} />
        )}
      </section>

      {/* ── REVIEWS ── */}
      <section className="px-4 py-12 bg-secondary/30">
        {/* Header */}
        <div className="mb-10 text-center">
          <h3 className="text-2xl font-semibold tracking-tight mb-2 text-foreground">
            Experiencias de Clientes
          </h3>
          <div className="flex items-center justify-center gap-1.5 mb-1">
            <span className="font-semibold text-amber-500">
              {store.comentarios.promedio.toFixed(1)}
            </span>
            <div className="flex gap-0.5">
              {[1, 2, 3, 4, 5].map((s) => (
                <Star
                  key={s}
                  className={`w-4 h-4 ${
                    s <= Math.round(store.comentarios.promedio)
                      ? "fill-amber-400 text-amber-400"
                      : "text-muted-foreground/30"
                  }`}
                />
              ))}
            </div>
          </div>
          <p className="text-[10px] uppercase tracking-wider text-muted-foreground">
            Basado en {store.comentarios.total} reseñas
          </p>
        </div>

        {/* Review list */}
        <div className="space-y-4 mb-8">
          {store.comentarios.data.map((review) => (
            <div key={review.id} className={CARD}>
              <div className="flex justify-between items-start mb-2">
                <div>
                  <p className="font-medium text-sm text-foreground">
                    {review.user.name}
                  </p>
                  <div className="flex gap-0.5 mt-1">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star
                        key={s}
                        className={`w-3 h-3 ${
                          s <= review.star
                            ? "fill-amber-400 text-amber-400"
                            : "text-muted-foreground/30"
                        }`}
                      />
                    ))}
                  </div>
                </div>
                <span className="text-[10px] text-muted-foreground">
                  {format(review.created_at, "short")}
                </span>
              </div>
              {review.cmt && (
                <p className="text-xs italic text-muted-foreground leading-relaxed line-clamp-3 mt-2">
                  {`"${review.cmt}"`}
                </p>
              )}
            </div>
          ))}
        </div>

        {/* Ver todas */}
        <Link
          href={`/t/${store.sitioweb}/about/ratings`}
          className="w-full h-11 border border-border rounded-full bg-card shadow-sm text-xs font-medium uppercase tracking-widest hover:bg-accent/60 transition-colors flex items-center justify-center gap-2 text-foreground"
        >
          Ver todas las reseñas
          <ChevronRight className="w-4 h-4" />
        </Link>

        {/* Rate CTA */}
        <div className="mt-12 text-center">
          <p className="text-xs font-medium text-muted-foreground mb-4 uppercase tracking-widest">
            ¿Te gusta nuestro catálogo?
          </p>
          <div className="flex justify-center gap-3">
            {[1, 2, 3, 4, 5].map((starValue) => (
              <button
                key={starValue}
                onClick={() => handleStarClick(starValue)}
                onMouseEnter={() => setRatingHover(starValue)}
                onMouseLeave={() => setRatingHover(0)}
                className="size-11 rounded-full border border-border bg-card flex items-center justify-center hover:bg-accent/60 transition-colors"
                type="button"
              >
                <Star
                  className={`w-5 h-5 transition-colors ${
                    starValue <= activeStar
                      ? "fill-amber-400 text-amber-400"
                      : "text-muted-foreground/30 hover:text-amber-400"
                  }`}
                />
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* ── REDES SOCIALES ── */}
      {store.redes.length > 0 && (
        <section className="px-4 py-10">
          <h3 className="text-2xl font-semibold tracking-tight mb-6 text-foreground">
            Redes Sociales
          </h3>
          <div className="space-y-3">
            {store.redes.map((red, idx) => (
              <div
                key={idx}
                className="bg-card border border-border rounded-2xl p-4 flex items-center gap-3"
              >
                <div className="w-9 h-9 rounded-full bg-background border border-border flex items-center justify-center shrink-0">
                  <ContactIcon
                    iconName={red.tipo}
                    className="w-4 h-4 text-muted-foreground"
                  />
                </div>
                <Link
                  href={red.url}
                  className="text-sm text-primary hover:opacity-75 transition-opacity"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {socialHandleLabel(red.tipo, red.user)}
                </Link>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ── CONTACTO ── */}
      <section className="px-4 py-10">
        <h3 className="text-2xl font-semibold tracking-tight mb-6 text-foreground">
          Información de Contacto
        </h3>

        <div className="grid grid-cols-1 gap-5">
          {/* Ubicación */}
          <ContactRow
            icon={<MapPin className="w-5 h-5 opacity-60" />}
            label="Ubicación & Servicios"
            value={`${store.municipio}, ${store.region.name}. Envíos a domicilio disponibles.`}
          />

          {/* Teléfono */}
          <ContactRow
            icon={<Phone className="w-5 h-5 opacity-60" />}
            label="Teléfono"
            value={`+${store.cell}`}
            href={`tel:+${store.cell}`}
          />

          {/* Email */}
          {store.email && (
            <ContactRow
              icon={<Mail className="w-5 h-5 opacity-60" />}
              label="Email"
              value={store.email}
              href={`mailto:${store.email}`}
            />
          )}
        </div>
      </section>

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

const LabeledCard = memo(function LabeledCard({
  icon,
  label,
  value,
  clamp,
  isLink,
}: {
  icon: React.ReactNode;
  label: string;
  value?: string | null;
  clamp?: boolean;
  isLink?: string;
}) {
  if (!value) return null;
  return (
    <div className={CARD}>
      <div className="flex items-start gap-3">
        <IconCircle>{icon}</IconCircle>
        <div className="min-w-0 flex-1 space-y-1 pt-0.5">
          <p className={EYEBROW}>{label}</p>
          {isLink ? (
            <a
              href={isLink}
              className="block text-sm text-primary hover:opacity-75 transition-opacity"
            >
              {value}
            </a>
          ) : clamp ? (
            <ExpandableText
              text={value}
              lines={3}
              className="text-sm text-foreground"
            />
          ) : (
            <p className="text-sm text-foreground">{value}</p>
          )}
        </div>
      </div>
    </div>
  );
});

const ContactRow = memo(function ContactRow({
  icon,
  label,
  value,
  href,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  href?: string;
}) {
  return (
    <div className="flex items-start gap-4">
      <div className="w-10 h-10 flex items-center justify-center bg-secondary rounded-full shrink-0">
        {icon}
      </div>
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-foreground mb-1">
          {label}
        </p>
        {href ? (
          <a
            href={href}
            className="text-sm text-muted-foreground hover:text-primary transition-colors"
          >
            {value}
          </a>
        ) : (
          <p className="text-sm text-muted-foreground">{value}</p>
        )}
      </div>
    </div>
  );
});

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

function agruparHorarios(horarios: ScheduleInterface[]): HorarioGroup[] {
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
  return groups; // sin console.log ni sort aquí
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
  horario: ScheduleInterface[];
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
