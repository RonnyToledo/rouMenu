"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Clock3, MapPin, Package, Search, Store } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/lib/core/supabase";
import { BannerApp, logoApp } from "@/lib/core/image";
import type { SearchSuggestions } from "@/lib/store/public-data";
import { RiVerifiedBadgeFill } from "react-icons/ri";
import { formatPrice } from "@/services/format-fuse";
import { normalizeKnowledgeRows, getProductIdFromKnowledge } from "@/lib/search/knowledge";

interface ProductResult {
  type: "producto";
  id: number;
  productId: string;
  title: string;
  price: number | null;
  image?: string;
  descripcion?: string;
  storeId: string;
  storeName?: string;
  available: boolean | null;
  currency: string | null;
  score: number;
  storeSitioWeb?: string;
}
interface CategoriaResult {
  type: "categoria";
  id: string;
  name: string;
  description?: string;
  image?: string;
  storeId: string;
  storeName?: string;
  score: number;
  sitioweb?: string;
}
interface SitioResult {
  type: "sitio";
  id: number;
  UUID: string;
  name: string;
  sitioweb?: string;
  urlPoster?: string;
  parrrafo?: string;
  tipo?: string;
  Provincia?: string;
  municipio?: string;
  direccion?: string;
  score: number;
  verified: boolean;
}
interface ContentResult {
  type: "contenido";
  id: string;
  title: string;
  summary: string;
  href: string;
  image?: string;
  entityType: string;
  storeName?: string;
  score: number;
}
interface SearchResults {
  query: string;
  productos: ProductResult[];
  categorias: CategoriaResult[];
  sitios: SitioResult[];
  contenido: ContentResult[];
}

const RECENT_KEY = "roumenu:recent-searches";
const EMPTY: SearchSuggestions = { productos: [], categorias: [], tiendas: [] };

async function searchRpc(query: string): Promise<SearchResults | null> {
  try {
    const { data, error } = await supabase.rpc("search_public_knowledge", {
      p_query: query,
      p_store_slug: null,
      p_scope: "global",
      p_entity_types: null,
      p_include_store_context: true,
      p_limit: 45,
    });
    if (error) {
      console.error("Error en búsqueda de conocimiento:", error);
      return null;
    }

    const records = normalizeKnowledgeRows(data);
    const productos: ProductResult[] = [];
    const categorias: CategoriaResult[] = [];
    const sitios: SitioResult[] = [];
    const contenido: ContentResult[] = [];

    for (const record of records) {
      const metadata = record.metadata ?? {};
      const image = typeof metadata.image === "string" ? metadata.image : undefined;
      const score = Number.isFinite(record.score) ? record.score : 0;
      if (record.entity_type === "product") {
        productos.push({
          type: "producto", id: 0, productId: getProductIdFromKnowledge(record) ?? record.entity_id, title: record.title,
          price: typeof metadata.price === "number" ? metadata.price : null,
          image,
          descripcion: [
            record.summary,
            ...(Array.isArray(metadata.quantity_discounts)
              ? metadata.quantity_discounts
                  .filter((rule): rule is Record<string, unknown> => !!rule && typeof rule === "object")
                  .slice(0, 2)
                  .map((rule) => {
                    const minimum = Number(rule.min_qty ?? 1);
                    const value = Number(rule.value);
                    const kind = String(rule.type ?? "");
                    if (!Number.isFinite(value)) return "";
                    if (kind === "percentage") return `${value}% desde ${minimum} unidades`;
                    if (kind === "fixed") return `-${value} desde ${minimum} unidades`;
                    if (kind === "quantity") return `${value} por unidad desde ${minimum} unidades`;
                    return "";
                  })
                  .filter(Boolean)
              : []),
          ].filter(Boolean).join(" · "),
          storeId: record.store_id,
          storeName: record.store_name,
          available: typeof metadata.available === "boolean" ? metadata.available : null,
          currency: typeof metadata.currency === "string" ? metadata.currency : null,
          score, storeSitioWeb: record.store_slug,
        });
      } else if (record.entity_type === "category") {
        categorias.push({
          type: "categoria", id: record.href.split("/").at(-1) ?? record.entity_id,
          name: record.title, description: record.summary ?? undefined, image,
          storeId: record.store_id, storeName: record.store_name, score,
          sitioweb: record.store_slug,
        });
      } else if (record.entity_type === "store") {
        sitios.push({
          type: "sitio", id: 0, UUID: record.store_id, name: record.store_name,
          sitioweb: record.store_slug,
          urlPoster: typeof metadata.poster_url === "string" ? metadata.poster_url : undefined,
          parrrafo: record.summary ?? undefined,
          tipo: typeof metadata.category_type === "string" ? metadata.category_type : undefined,
          Provincia: typeof metadata.region_name === "string" ? metadata.region_name : undefined,
          municipio: typeof metadata.municipality === "string" ? metadata.municipality : undefined,
          direccion: typeof metadata.address === "string" ? metadata.address : undefined,
          score, verified: metadata.verified === true,
        });
      } else {
        contenido.push({
          type: "contenido",
          id: record.entity_type + ":" + record.store_id + ":" + record.entity_id + ":" + record.title,
          title: record.title, summary: record.summary ?? record.content.slice(0, 280),
          href: record.href, image, entityType: record.entity_type,
          storeName: record.store_name, score,
        });
      }
    }
    return { query, productos, categorias, sitios, contenido };
  } catch (error) {
    console.error("Error inesperado:", error);
    return null;
  }
}

export default function BusquedaPage({
  suggestions = EMPTY,
}: {
  suggestions?: SearchSuggestions;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const urlTerm = searchParams.get("buscar") ?? "";

  const [searchTerm, setSearchTerm] = useState(urlTerm);
  const [activeTab, setActiveTab] = useState("all");
  const [results, setResults] = useState<SearchResults | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [recent, setRecent] = useState<string[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  const pushed = useRef(urlTerm); // último valor sincronizado con la URL

  // Búsquedas recientes (solo en el cliente)
  useEffect(() => {
    try {
      const raw = localStorage.getItem(RECENT_KEY);
      if (raw) {
        const parsed: unknown = JSON.parse(raw);
        if (
          Array.isArray(parsed) &&
          parsed.every((item) => typeof item === "string")
        ) {
          setTimeout(() => setRecent(parsed), 0);
        }
      }
    } catch {}
  }, []);

  function saveRecent(term: string) {
    const t = term.trim();
    if (t.length < 2) return;
    setRecent((prev) => {
      const next = [
        t,
        ...prev.filter((x) => x.toLowerCase() !== t.toLowerCase()),
      ].slice(0, 6);
      try {
        localStorage.setItem(RECENT_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
  }

  function clearRecent() {
    setRecent([]);
    try {
      localStorage.removeItem(RECENT_KEY);
    } catch {}
  }

  // La URL manda cuando cambia desde fuera (p. ej. el buscador del header)
  useEffect(() => {
    if (urlTerm !== pushed.current) {
      pushed.current = urlTerm;
      queueMicrotask(() => setSearchTerm(urlTerm));
    }
  }, [urlTerm]);

  // Búsqueda con debounce + URL compartible (?buscar=)
  useEffect(() => {
    const term = searchTerm.trim();
    if (!term) {
      queueMicrotask(() => {
        setResults(null);
        setIsLoading(false);
        setFailed(false);
      });
    }

    let cancelled = false;
    const id = setTimeout(async () => {
      if (term !== pushed.current) {
        pushed.current = term;
        router.replace(
          term ? `${pathname}?buscar=${encodeURIComponent(term)}` : pathname,
          { scroll: false },
        );
      }
      if (!term) return;

      setIsLoading(true);
      const r = await searchRpc(term);
      if (cancelled) return;
      setResults(r);
      setFailed(r === null);
      setIsLoading(false);
    }, 300);

    return () => {
      cancelled = true;
      clearTimeout(id);
    };
  }, [searchTerm, pathname, router]);

  function pick(term: string) {
    setSearchTerm(term);
    saveRecent(term);
    inputRef.current?.focus();
  }

  const getAllResults = () => {
    if (!results) return [];
    return [
      ...results.productos,
      ...results.categorias,
      ...results.sitios,
      ...results.contenido,
    ].sort((a, b) => b.score - a.score);
  };

  const onOpen = () => saveRecent(searchTerm);

  const renderProductCard = (p: ProductResult) => {
    const availabilityLabel =
      p.available === null
        ? "Disponibilidad no confirmada"
        : p.available
          ? "Disponible"
          : "Agotado";
    const availabilityClass =
      p.available === null
        ? "bg-amber-50 text-amber-700"
        : p.available
          ? "bg-emerald-50 text-emerald-700"
          : "bg-slate-100 text-slate-600";

    return (
      <ResultRow
        key={`producto-${p.storeId}-${p.productId}`}
        href={
          p.storeSitioWeb
            ? `/t/${p.storeSitioWeb}/producto/${p.productId}`
            : undefined
        }
        onOpen={onOpen}
        image={p.image}
        alt={p.title}
        title={p.title}
        subtitle={p.storeName ? `en ${p.storeName}` : undefined}
        badge={
          <div className="flex w-full items-center justify-between gap-3 sm:w-auto sm:flex-col sm:items-end sm:gap-1">
            <strong className="whitespace-nowrap text-sm font-semibold text-slate-950">
              {p.price == null
                ? "Consultar precio"
                : p.currency
                  ? formatPrice(p.price, p.currency)
                  : "Moneda no disponible"}
            </strong>
            <span
              className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold ${availabilityClass}`}
            >
              {availabilityLabel}
            </span>
          </div>
        }
      />
    );
  };

  const renderCategoriaCard = (c: CategoriaResult) => (
    <ResultRow
      key={`categoria-${c.id}`}
      href={c.sitioweb ? `/t/${c.sitioweb}/category/${c.id}` : undefined}
      onOpen={onOpen}
      image={c.image}
      alt={c.name}
      title={c.name}
      subtitle={c.storeName ? `Categoría en ${c.storeName}` : undefined}
    />
  );

  const renderContentCard = (item: ContentResult) => (
    <ResultRow
      key={item.id}
      href={item.href}
      onOpen={onOpen}
      image={item.image}
      alt={item.title}
      title={item.title}
      subtitle={`${item.storeName ? item.storeName + " · " : ""}${item.entityType.replaceAll("_", " ")} · ${item.summary}`}
    />
  );

  const renderSitioCard = (s: SitioResult) => {
    const place = [s.municipio, s.Provincia].filter(Boolean).join(", ");
    return (
      <ResultRow
        key={`sitio-${s.UUID}`}
        href={s.sitioweb ? `/t/${s.sitioweb}` : undefined}
        onOpen={onOpen}
        image={s.urlPoster || (BannerApp as string | undefined)}
        alt={s.name}
        verified={s.verified}
        title={s.name}
        subtitle={
          s.tipo || place ? (
            <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
              {s.tipo && (
                <span className="rounded-full border border-slate-200 px-2 py-0.5 text-[10px] font-medium text-slate-600">
                  {s.tipo}
                </span>
              )}
              {place && (
                <span className="flex items-center gap-1">
                  <MapPin className="size-3" />
                  {place}
                </span>
              )}
            </span>
          ) : undefined
        }
      />
    );
  };

  const hasSuggestions =
    suggestions.productos.length +
      suggestions.categorias.length +
      suggestions.tiendas.length >
    0;
  const showStart = !searchTerm.trim() && !isLoading;

  return (
    <div className="min-h-screen bg-white">
      <div className="mx-auto max-w-4xl px-5 py-10">
        {isLoading && (
          <div role="status" className="py-10 text-center">
            <div className="inline-block size-5 animate-spin rounded-full border-2 border-slate-900 border-t-transparent" />
            <p className="mt-3 text-xs text-slate-500">Buscando...</p>
          </div>
        )}

        {failed && !isLoading && (
          <EmptyState
            icon={<Search className="size-7 text-slate-400" />}
            message="No pudimos completar la búsqueda. Inténtalo de nuevo en unos segundos."
          />
        )}

        {results && !isLoading && (
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="mb-6 flex h-auto w-full max-w-md gap-1 rounded-full border border-slate-200 bg-slate-100 p-1">
              {[
                ["all", `Todo`, `(${getAllResults().length})`],
                ["sitios", `Tiendas`, `(${results.sitios.length})`],
                ["productos", `Productos`, `(${results.productos.length})`],
                ["categorias", `Categorías`, `(${results.categorias.length})`],
                ["contenido", `Contenido`, `(${results.contenido.length})`],
              ].map(([value, label, cant]) => (
                <TabsTrigger
                  key={value}
                  value={value}
                  aria-label={`${label} ${cant}`}
                  className="min-w-0 flex-1 truncate rounded-full px-1 py-2 text-[11px] font-semibold text-slate-500 data-[state=active]:bg-white data-[state=active]:text-slate-950 data-[state=active]:shadow-sm sm:gap-1 sm:px-2 sm:text-xs"
                >
                  <span className="hidden shrink-0 sm:inline">{cant}</span>
                  <span className="truncate">{label}</span>
                </TabsTrigger>
              ))}
            </TabsList>

            <TabsContent value="all">
              <div className="grid gap-2">
                {getAllResults().map((item) => {
                  if (item.type === "producto")
                    return renderProductCard(item as ProductResult);
                  if (item.type === "categoria")
                    return renderCategoriaCard(item as CategoriaResult);
                  if (item.type === "sitio")
                    return renderSitioCard(item as SitioResult);
                  return renderContentCard(item as ContentResult);
                })}
              </div>
              {getAllResults().length === 0 && (
                <EmptyState
                  message={`No encontramos resultados para “${results.query}”. Prueba con otras palabras o elige una sugerencia.`}
                  icon={<Search className="size-7 text-slate-400" />}
                  suggestions={suggestions.productos
                    .concat(suggestions.categorias)
                    .slice(0, 6)}
                  onPick={pick}
                />
              )}
            </TabsContent>

            <TabsContent value="productos">
              <div className="grid gap-2">
                {results.productos.map(renderProductCard)}
              </div>
              {results.productos.length === 0 && (
                <EmptyState
                  message={`No encontramos productos para “${results.query}”.`}
                  icon={<Package className="size-7 text-slate-400" />}
                />
              )}
            </TabsContent>

            <TabsContent value="categorias">
              <div className="grid gap-2">
                {results.categorias.map(renderCategoriaCard)}
              </div>
              {results.categorias.length === 0 && (
                <EmptyState
                  message={`No encontramos categorías para “${results.query}”.`}
                  icon={<Package className="size-7 text-slate-400" />}
                />
              )}
            </TabsContent>

            <TabsContent value="sitios">
              <div className="grid gap-2">
                {results.sitios.map(renderSitioCard)}
              </div>
              {results.sitios.length === 0 && (
                <EmptyState
                  message={`No encontramos tiendas para “${results.query}”.`}
                  icon={<Store className="size-7 text-slate-400" />}
                />
              )}
            </TabsContent>
            <TabsContent value="contenido">
              <div className="grid gap-2">
                {results.contenido.map(renderContentCard)}
              </div>
              {results.contenido.length === 0 && (
                <EmptyState
                  message={`No encontramos artículos, eventos, promociones u opiniones para “${results.query}”.`}
                  icon={<Search className="size-7 text-slate-400" />}
                />
              )}
            </TabsContent>
          </Tabs>
        )}

        {showStart && (
          <div className="flex flex-col gap-10">
            {recent.length > 0 && (
              <div>
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-slate-950">
                    Búsquedas recientes
                  </h2>
                  <button
                    type="button"
                    onClick={clearRecent}
                    className="text-xs font-medium text-slate-500 underline-offset-4 hover:text-slate-950 hover:underline"
                  >
                    Borrar historial
                  </button>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  {recent.map((t) => (
                    <Chip
                      key={t}
                      onClick={() => pick(t)}
                      icon={<Clock3 className="size-3.5" />}
                    >
                      {t}
                    </Chip>
                  ))}
                </div>
              </div>
            )}

            {(
              [
                ["Productos populares", suggestions.productos],
                ["Categorías para explorar", suggestions.categorias],
                ["Tiendas destacadas", suggestions.tiendas],
              ] as const
            ).map(
              ([title, items]) =>
                items.length > 0 && (
                  <div key={title}>
                    <h2 className="text-sm font-semibold text-slate-950">
                      {title}
                    </h2>
                    <div className="mt-4 flex flex-wrap gap-2">
                      {items.map((t) => (
                        <Chip key={t} onClick={() => pick(t)}>
                          {t}
                        </Chip>
                      ))}
                    </div>
                  </div>
                ),
            )}

            {!hasSuggestions && recent.length === 0 && (
              <EmptyState
                icon={<Search className="size-7 text-slate-400" />}
                message="Escribe arriba lo que necesitas y te mostramos productos, categorías y tiendas."
              />
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function Chip({
  children,
  onClick,
  icon,
}: {
  children: React.ReactNode;
  onClick: () => void;
  icon?: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-600 transition hover:border-slate-400 hover:text-slate-950"
    >
      {icon}
      {children}
    </button>
  );
}

function ResultRow({
  href,
  onOpen,
  image,
  alt,
  title,
  subtitle,
  verified = false,
  badge,
}: {
  href?: string;
  onOpen: () => void;
  image?: string;
  alt: string;
  title: string;
  subtitle?: React.ReactNode;
  badge?: React.ReactNode;
  verified?: boolean;
}) {
  const body = (
    <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-3 transition duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-lg hover:shadow-slate-900/5 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:p-4">
      <div className="flex min-w-0 items-center gap-3 sm:flex-1">
        <Image
          width={56}
          height={56}
          src={image || logoApp}
          alt={alt || ""}
          className="size-14 shrink-0 rounded-xl border border-slate-200 bg-slate-100 object-cover"
        />
        <div className="min-w-0">
          <div className="flex items-center gap-1">
            <p className="line-clamp-1 text-sm font-semibold text-slate-950">
              {title}
            </p>
            {verified && <RiVerifiedBadgeFill className="text-blue-500" />}
          </div>
          {subtitle && (
            <div className="mt-0.5 line-clamp-1 text-xs text-slate-500">
              {subtitle}
            </div>
          )}
        </div>
      </div>
      {badge && <div className="pl-[68px] sm:pl-0">{badge}</div>}
    </div>
  );

  if (!href) return body;
  return (
    <Link
      href={href}
      prefetch={false}
      target="_blank"
      rel="noopener noreferrer"
      onClick={onOpen}
      className="block rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-500 focus-visible:ring-offset-2"
    >
      {body}
    </Link>
  );
}

function EmptyState({
  message,
  icon,
  suggestions,
  onPick,
}: {
  message: string;
  icon: React.ReactNode;
  suggestions?: string[];
  onPick?: (t: string) => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center py-12">
      <div className="mb-4 grid size-14 place-items-center rounded-full border border-slate-200 bg-slate-50">
        {icon}
      </div>
      <p className="max-w-xs text-center text-sm leading-6 text-slate-600">
        {message}
      </p>
      {suggestions && suggestions.length > 0 && onPick && (
        <div className="mt-6 flex max-w-md flex-wrap justify-center gap-2">
          {suggestions.map((t) => (
            <Chip key={t} onClick={() => onPick(t)}>
              {t}
            </Chip>
          ))}
        </div>
      )}
    </div>
  );
}
