"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, BookOpen, CalendarDays, Clock3, FileText, Package, Search, Tag, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import AppImage from "@/components/ui/AppImage";
import { supabase } from "@/lib/core/supabase";
import {
  getKnowledgeTypeLabel,
  normalizeKnowledgeRows,
  type PublicKnowledgeRecord,
} from "@/lib/search/knowledge";
import { formatPrice } from "@/services/format-fuse";

const MIN_QUERY_LENGTH = 2;
const DEBOUNCE_MS = 280;
const SEARCH_TYPES = [
  "product",
  "category",
  "blog",
  "event",
  "discount_code",
  "store_review",
  "product_review",
] as const;

function textValue(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function numberValue(value: unknown): number | null {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function formatEventDate(value: string, timeZone: string): string {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return value;
  try {
    return new Intl.DateTimeFormat("es", {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: timeZone || "UTC",
    }).format(date);
  } catch {
    return date.toLocaleString("es", { dateStyle: "medium", timeStyle: "short" });
  }
}

export default function KnowledgeSearchPage({ shop }: { shop: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const urlQuery = searchParams.get("buscar") ?? "";
  const [query, setQuery] = useState(urlQuery);
  const [results, setResults] = useState<PublicKnowledgeRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [recent, setRecent] = useState<string[]>([]);
  const [focused, setFocused] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const recentKey = useMemo(
    () => "recent_searches_" + shop,
    [shop],
  );
  const syncedQuery = useRef(urlQuery);

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(() => {
      if (!active) return;
      try {
        const stored: unknown = JSON.parse(localStorage.getItem(recentKey) ?? "[]");
        setRecent(
          Array.isArray(stored)
            ? stored.filter((item): item is string => typeof item === "string").slice(0, 10)
            : [],
        );
      } catch {
        setRecent([]);
      }
    }, 0);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [recentKey]);

  useEffect(() => {
    if (urlQuery === syncedQuery.current) return;
    const timer = window.setTimeout(() => {
      syncedQuery.current = urlQuery;
      setQuery(urlQuery);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [urlQuery]);

  const saveRecent = useCallback(
    (term: string) => {
      const clean = term.trim();
      if (clean.length < MIN_QUERY_LENGTH) return;
      setRecent((current) => {
        const next = [
          clean,
          ...current.filter((item) => item.toLocaleLowerCase("es") !== clean.toLocaleLowerCase("es")),
        ].slice(0, 10);
        try {
          localStorage.setItem(recentKey, JSON.stringify(next));
        } catch {
          // El historial es opcional y no debe bloquear la búsqueda.
        }
        return next;
      });
    },
    [recentKey],
  );

  useEffect(() => {
    const clean = query.trim();
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      const nextUrl = clean
        ? pathname + "?buscar=" + encodeURIComponent(clean)
        : pathname;
      if (clean !== syncedQuery.current) {
        syncedQuery.current = clean;
        router.replace(nextUrl, { scroll: false });
      }

      if (clean.length < MIN_QUERY_LENGTH) {
        setResults([]);
        setLoading(false);
        setFailed(false);
        return;
      }

      setLoading(true);
      setFailed(false);
      const { data, error } = await supabase.rpc("search_public_knowledge", {
        p_query: clean,
        p_store_slug: shop,
        p_scope: "store",
        p_entity_types: [...SEARCH_TYPES],
        p_include_store_context: false,
        p_limit: 40,
      });
      if (cancelled) return;
      if (error) {
        console.error("Store knowledge search failed:", error);
        setResults([]);
        setFailed(true);
      } else {
        setResults(normalizeKnowledgeRows(data));
      }
      setLoading(false);
    }, DEBOUNCE_MS);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [query, shop, pathname, router]);

  const selectRecent = (term: string) => {
    setQuery(term);
    saveRecent(term);
    setFocused(false);
    inputRef.current?.blur();
  };

  const clearRecent = () => {
    setRecent([]);
    try {
      localStorage.removeItem(recentKey);
    } catch {
      // Sin historial persistente, el buscador sigue funcionando.
    }
  };

  const renderMetadata = (record: PublicKnowledgeRecord) => {
    const meta = record.metadata ?? {};
    if (record.entity_type === "product") {
      const price = numberValue(meta.price);
      const currency = textValue(meta.currency);
      const available = meta.available === true;
      const discounts = Array.isArray(meta.quantity_discounts)
        ? meta.quantity_discounts.filter(
            (rule): rule is Record<string, unknown> =>
              !!rule && typeof rule === "object" && !Array.isArray(rule),
          )
        : [];
      return (
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {price !== null && currency && (
            <span className="font-semibold text-foreground">
              {formatPrice(price, currency)}
            </span>
          )}
          <span className={available ? "text-emerald-700" : "text-muted-foreground"}>
            {available ? "Disponible" : "Consulta disponibilidad"}
          </span>
          {textValue(meta.category) && (
            <span className="rounded-full bg-muted px-2 py-0.5 text-muted-foreground">
              {textValue(meta.category)}
            </span>
          )}
          {discounts.slice(0, 2).map((rule, index) => {
            const minimum = numberValue(rule.min_qty) ?? 1;
            const value = numberValue(rule.value);
            const kind = textValue(rule.type);
            if (value === null) return null;
            const detail =
              kind === "percentage" ? `${value}% desde ${minimum} uds.` :
              kind === "fixed" ? `-${value} desde ${minimum} uds.` :
              kind === "quantity" ? `${value} c/u desde ${minimum} uds.` :
              null;
            return detail ? (
              <span key={String(rule.variant_id ?? index)} className="text-emerald-700">
                {detail}
              </span>
            ) : null;
          })}
        </div>
      );
    }
    if (record.entity_type === "event") {
      const startsAt = textValue(meta.starts_at);
      const timeZone = textValue(meta.timezone_name, "UTC");
      return startsAt ? (
        <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
          <CalendarDays className="size-3.5" />
          {formatEventDate(startsAt, timeZone)}
          <span className="text-[10px]">({timeZone})</span>
        </span>
      ) : null;
    }
    if (record.entity_type === "discount_code") {
      const discount = numberValue(meta.discount);
      return (
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
          <Tag className="size-3.5" />
          {discount !== null ? discount + "% de descuento" : "Promoción vigente"}
        </span>
      );
    }
    if (record.entity_type === "store_review" || record.entity_type === "product_review") {
      const rating = numberValue(meta.rating);
      return rating !== null ? (
        <span className="text-xs text-muted-foreground">Valoración: {rating}/5</span>
      ) : null;
    }
    return null;
  };

  return (
    <main className="min-h-screen bg-background">
      <header className="sticky top-0 z-50 border-b border-border bg-background/90 px-3 py-2 backdrop-blur-xl">
        <div className="mx-auto flex h-12 max-w-3xl items-center gap-2">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Volver"
            onClick={() => router.back()}
            className="size-10 shrink-0 rounded-full"
          >
            <ArrowLeft className="size-4" />
          </Button>
          <div className="relative min-w-0 flex-1">
            <Input
              ref={inputRef}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onFocus={() => setFocused(true)}
              onBlur={() => window.setTimeout(() => setFocused(false), 120)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  saveRecent(query);
                  setFocused(false);
                  inputRef.current?.blur();
                }
                if (event.key === "Escape") {
                  setFocused(false);
                  inputRef.current?.blur();
                }
              }}
              autoFocus
              placeholder="Busca productos, ingredientes, variantes, artículos..."
              aria-label="Buscar en la tienda"
              className="h-10 rounded-full border-0 bg-muted/60 pl-4 pr-10 shadow-none focus-visible:ring-1"
            />
            {query && (
              <button
                type="button"
                aria-label="Limpiar búsqueda"
                onClick={() => setQuery("")}
                className="absolute right-1 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-full hover:bg-muted"
              >
                <X className="size-4" />
              </button>
            )}
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Ejecutar búsqueda"
            onClick={() => {
              saveRecent(query);
              inputRef.current?.blur();
            }}
          >
            <Search className="size-4" />
          </Button>
        </div>
        {focused && recent.length > 0 && (
          <div className="mx-auto flex max-w-3xl items-center justify-between gap-2 px-2 py-2">
            <div className="flex flex-1 flex-wrap gap-2">
              {recent.map((term) => (
                <button
                  key={term}
                  type="button"
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => selectRecent(term)}
                  className="rounded-full border border-border px-3 py-1 text-xs text-muted-foreground hover:bg-muted"
                >
                  <Clock3 className="mr-1 inline size-3" />
                  {term}
                </button>
              ))}
            </div>
            <button type="button" onClick={clearRecent} className="text-xs text-muted-foreground">
              Borrar
            </button>
          </div>
        )}
      </header>

      <section className="mx-auto max-w-3xl px-3 py-5">
        {loading && (
          <div role="status" className="py-10 text-center text-sm text-muted-foreground">
            Buscando en el catálogo y el contenido público...
          </div>
        )}
        {failed && !loading && (
          <div role="alert" className="rounded-xl border border-destructive/30 p-4 text-sm">
            No se pudo completar la búsqueda. Inténtalo otra vez.
          </div>
        )}
        {!loading && !failed && query.trim().length >= MIN_QUERY_LENGTH && results.length === 0 && (
          <div className="py-12 text-center">
            <Search className="mx-auto mb-3 size-7 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">
              No encontramos coincidencias para «{query.trim()}».
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Prueba con el nombre, una característica, un ingrediente o una frase más corta.
            </p>
          </div>
        )}
        {!loading && results.length > 0 && (
          <div className="space-y-3">
            <p className="text-xs text-muted-foreground">
              {results.length} resultados relacionados con «{query.trim()}»
            </p>
            {results.map((record) => {
              const image = textValue(record.metadata.image) || textValue(record.metadata.poster_url);
              const icon =
                record.entity_type === "product" ? <Package className="size-4" /> :
                record.entity_type === "event" ? <CalendarDays className="size-4" /> :
                record.entity_type === "blog" ? <BookOpen className="size-4" /> :
                <FileText className="size-4" />;
              return (
                <Link
                  key={record.entity_type + ":" + record.store_id + ":" + record.entity_id + ":" + record.title}
                  href={record.href}
                  prefetch={false}
                  className="flex gap-3 rounded-2xl border border-border bg-card p-3 transition-colors hover:bg-muted/40"
                  onClick={() => saveRecent(query)}
                >
                  {image ? (
                    <AppImage
                      src={image}
                      alt={record.title}
                      width={76}
                      height={76}
                      className="size-19 shrink-0 rounded-xl object-cover"
                    />
                  ) : (
                    <div className="grid size-19 shrink-0 place-items-center rounded-xl bg-muted text-muted-foreground">
                      {icon}
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="mb-1 flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                        {getKnowledgeTypeLabel(record.entity_type)}
                      </span>
                      {record.store_name && (
                        <span className="text-[10px] text-muted-foreground">
                          {record.store_name}
                        </span>
                      )}
                    </div>
                    <h2 className="line-clamp-2 text-sm font-semibold text-foreground">
                      {record.title}
                    </h2>
                    <p className="mt-1 line-clamp-2 text-xs leading-5 text-muted-foreground">
                      {record.summary || record.content}
                    </p>
                    <div className="mt-2">{renderMetadata(record)}</div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
        {!query.trim() && !loading && (
          <div className="py-14 text-center">
            <Search className="mx-auto mb-3 size-8 text-muted-foreground" />
            <p className="text-sm font-medium">Busca en toda la información de la tienda</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Productos, ingredientes, características, variantes, promociones, artículos, eventos y opiniones publicadas.
            </p>
          </div>
        )}
      </section>
    </main>
  );
}
