"use client";
import { Input } from "@/components/ui/input";
import { MyContext } from "@/context/MyContext";
import { Search, X, Clock, Star, TrendingUp, ArrowLeft } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import React, {
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useCallback,
} from "react";
import Fuse from "fuse.js";
import { smartRound } from "@/functions/precios";
import Link from "next/link";
import { BannerApp, logoApp, logoUser } from "@/lib/core/image";
import { Button } from "@/components/ui/button";
import { useSheet } from "../General/SheetComponent";
import { useApp } from "@/context/AppContext";
import { motion, AnimatePresence } from "framer-motion";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { BiMenuAltRight } from "react-icons/bi";
import AppImage from "@/components/ui/AppImage";

const SEARCH_KEYS = [
  { name: "title", weight: 3 },
  { name: "categoria", weight: 2 },
  { name: "variantes", weight: 1.5 },
  { name: "descripcion", weight: 1 },
  { name: "info", weight: 1 },
  { name: "categoriaDesc", weight: 0.5 },
];

const fuseOptions = {
  includeScore: true,
  threshold: 0.3,
  ignoreLocation: true,
  minMatchCharLength: 2,
  keys: SEARCH_KEYS,
};

// minúsculas y sin tildes: "cafe" encuentra "café"
const norm = (s: unknown) =>
  String(s ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

// info_sections.content a veces llega como literal de array de Postgres: {"a","b"}
const cleanText = (s: unknown) =>
  norm(s)
    .replace(/[{}"\\]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const SUGGESTIONS_LIMIT = 10;
const MIN_SEARCH_LENGTH = 2;
const DEBOUNCE_DELAY = 300;

function readSuggestions(storageKey: string): string[] {
  try {
    const raw = localStorage.getItem(storageKey);
    const arr: string[] = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

export default function SearchPage() {
  const { smartBack, user } = useApp();
  const { open } = useSheet();
  const { store } = useContext(MyContext);
  const router = useRouter();
  const searchParams = useSearchParams();

  const [search, setSearch] = useState<string>(
    () => searchParams.get("buscar") || "",
  );
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [focused, setFocused] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const storageKey = useMemo(
    () => `recent_searches_${store.sitioweb || "global"}`,
    [store.sitioweb],
  );

  const searchDocs = useMemo(() => {
    const catById = new Map((store.categorias ?? []).map((c) => [c.id, c]));
    return store.products.map((product) => {
      const cat = catById.get(product?.caja || "");
      const variants = product.variants ?? [];
      return {
        product,
        title: norm(product.title),
        categoria: norm(cat?.name),
        categoriaDesc: norm(cat?.description),
        descripcion: cleanText(product.descripcion),
        info: cleanText(
          (product.info_sections ?? []).map((s) => s.content).join(" "),
        ),
        // la etiqueta solo cuenta si hay varias variantes ("Variante principal" es ruido)
        variantes: cleanText(
          variants
            .map((v) =>
              [
                variants.length > 1 ? v.label : "",
                ...Object.entries(v.attributes ?? {})
                  .filter(([k]) => k !== "tipo" && k !== "es_default")
                  .map(([, val]) => val),
              ].join(" "),
            )
            .join(" "),
        ),
      };
    });
  }, [store.products, store.categorias]);

  const fuse = useMemo(() => new Fuse(searchDocs, fuseOptions), [searchDocs]);

  useEffect(() => {
    queueMicrotask(() => {
      setSuggestions(readSuggestions(storageKey));
    });
  }, [storageKey]);

  const saveSearch = useCallback(
    (term: string) => {
      const t = term?.trim();
      if (!t) return;
      try {
        let arr = readSuggestions(storageKey);
        arr = arr.filter((s) => s.toLowerCase() !== t.toLowerCase());
        arr.unshift(t);
        if (arr.length > SUGGESTIONS_LIMIT)
          arr = arr.slice(0, SUGGESTIONS_LIMIT);
        localStorage.setItem(storageKey, JSON.stringify(arr));
        setSuggestions(arr);
      } catch {}
    },
    [storageKey],
  );

  useEffect(() => {
    const currentQuery = searchParams.get("buscar") || "";
    if (search !== currentQuery) {
      const id = setTimeout(() => {
        router.replace(
          `/t/${store.sitioweb}/search?buscar=${encodeURIComponent(search)}`,
          { scroll: false },
        );
      }, DEBOUNCE_DELAY);
      return () => clearTimeout(id);
    }
  }, [search, store.sitioweb, router, searchParams]);

  const listSearch = useMemo(() => {
    const trimmed = search.trim();
    if (trimmed && trimmed.length >= MIN_SEARCH_LENGTH) {
      const words = norm(trimmed).split(/\s+/).filter(Boolean);
      const tokens = words.filter((w) => w.length >= 3);
      const terms = tokens.length ? tokens : words;
      return fuse
        .search({
          $and: terms.map((t) => ({
            $or: SEARCH_KEYS.map((k) => ({ [k.name]: t })),
          })),
        })
        .map((r) => r.item.product);
    }
    const favorites = store.products.filter((p) => p.favorito);
    return (favorites.length > 0 ? favorites : store.products).slice(0, 6);
  }, [search, fuse, store.products]);

  const isShowingFavorites =
    !search.trim() || search.trim().length < MIN_SEARCH_LENGTH;

  const handleKeyDown: React.KeyboardEventHandler<HTMLInputElement> = (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      const t = search.trim();
      if (t) {
        saveSearch(t);
        inputRef.current?.blur();
        setFocused(false);
      }
    }
    if (e.key === "Escape") {
      inputRef.current?.blur();
      setFocused(false);
    }
  };

  useEffect(() => {
    const handleScroll = () => {
      if (focused) {
        setFocused(false);
        inputRef.current?.blur();
      }
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [focused]);

  const handleSelectSuggestion = useCallback(
    (suggestion: string) => {
      setSearch(suggestion);
      saveSearch(suggestion);
      setFocused(false);
    },
    [saveSearch],
  );

  const handleRemoveSuggestion = useCallback(
    (suggestion: string, e: React.MouseEvent) => {
      e.stopPropagation();
      try {
        const updated = suggestions.filter((s) => s !== suggestion);
        localStorage.setItem(storageKey, JSON.stringify(updated));
        setSuggestions(updated);
      } catch {}
    },
    [suggestions, storageKey],
  );

  const handleClearSuggestions = useCallback(() => {
    try {
      localStorage.removeItem(storageKey);
      setSuggestions([]);
    } catch {}
  }, [storageKey]);

  const handleProductClick = useCallback(() => {
    const t = search.trim();
    if (t) saveSearch(t);
  }, [search, saveSearch]);

  return (
    <main className="scroll-smooth bg-background min-h-screen">
      {/* Search Bar */}
      <header className="sticky top-0 z-50 w-full bg-background/80 px-2 py-1 backdrop-blur-md">
        <div className="relative mx-auto flex h-12 max-w-2xl items-center gap-1 rounded-full border border-border bg-card px-1 shadow-sm transition-colors hover:bg-accent/60 focus-within:bg-accent/60">
          {/* Volver */}
          <Button
            variant="ghost"
            onClick={smartBack}
            size="icon"
            aria-label="Volver"
            className="size-11 shrink-0 p-0! gap-0! text-foreground rounded-full focus:outline-none"
          >
            <ArrowLeft className="size-4.5" strokeWidth={1.75} />
          </Button>

          {/* Input */}
          <div className="relative min-w-0 flex-1">
            <Input
              ref={inputRef}
              placeholder="Buscar productos..."
              autoFocus
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onFocus={() => setFocused(true)}
              onBlur={() => setTimeout(() => setFocused(false), 150)}
              onKeyDown={handleKeyDown}
              className="h-10 w-full rounded-full border-0 bg-transparent px-2 text-sm text-foreground shadow-none placeholder:text-muted-foreground focus-visible:ring-0"
            />
            {search && (
              <button
                onClick={() => setSearch("")}
                aria-label="Limpiar búsqueda"
                className="absolute right-2 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full bg-muted-foreground/20 flex items-center justify-center hover:bg-muted-foreground/30 transition-colors"
              >
                <X className="w-3 h-3 text-muted-foreground" />
              </button>
            )}
          </div>

          {/* Avatar / menú (igual que el Header general) */}
          <Button
            variant="ghost"
            size="icon"
            onClick={open}
            aria-label="Perfil de usuario"
            className="size-11 shrink-0 p-1 text-foreground rounded-full focus:outline-none"
          >
            {user ? (
              <Avatar className="w-8 h-8 border border-border">
                <AvatarImage
                  src={
                    user?.user_metadata.picture ||
                    user?.user_metadata.avatar_url ||
                    logoUser
                  }
                  alt={user?.user_metadata.full_name || "Usuario"}
                />
                <AvatarFallback className="text-xs">
                  {user?.user_metadata.full_name?.split(" ")[0]?.[0] ?? "U"}
                </AvatarFallback>
              </Avatar>
            ) : (
              <BiMenuAltRight className="size-5" />
            )}
          </Button>
        </div>

        {/* Dropdown sugerencias: alineado al ancho de la burbuja */}
        <div className="relative mx-auto max-w-2xl">
          <AnimatePresence>
            {focused && suggestions.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18 }}
                className="absolute inset-x-0 top-full mt-1 bg-background border border-border rounded-2xl shadow-lg overflow-hidden z-50"
              >
                <div className="flex items-center justify-between px-4 py-2 border-b border-border">
                  <div className="flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-muted-foreground" />
                    <span className="text-xs text-muted-foreground font-medium">
                      Recientes
                    </span>
                  </div>
                  <button
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={handleClearSuggestions}
                    className="text-xs text-primary hover:opacity-75 transition-opacity"
                  >
                    Limpiar
                  </button>
                </div>
                <div className="max-h-56 overflow-y-auto">
                  {suggestions.map((sug, i) => (
                    <div
                      key={i}
                      onMouseDown={() => handleSelectSuggestion(sug)}
                      className="flex items-center justify-between px-4 py-2.5 hover:bg-secondary cursor-pointer group transition-colors"
                    >
                      <div className="flex items-center gap-2.5 flex-1 min-w-0">
                        <Clock className="w-3.5 h-3.5 text-muted-foreground/50 shrink-0" />
                        <span className="text-sm text-foreground truncate">
                          {sug}
                        </span>
                      </div>
                      <button
                        onClick={(e) => handleRemoveSuggestion(sug, e)}
                        className="opacity-0 group-hover:opacity-100 w-5 h-5 rounded-full hover:bg-border flex items-center justify-center transition-all"
                      >
                        <X className="w-3 h-3 text-muted-foreground" />
                      </button>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </header>

      <div className="px-3 py-3">
        {/* Encabezado de sección */}
        {isShowingFavorites && (
          <div className="flex items-center gap-1.5 mb-3">
            <TrendingUp className="w-3.5 h-3.5 text-primary" />
            <span className="text-xs font-semibold text-foreground uppercase tracking-wide">
              Destacados
            </span>
          </div>
        )}

        {/* Lista de productos */}
        <AnimatePresence mode="popLayout">
          <div className="space-y-2">
            {listSearch.map((product, i) => (
              <motion.div
                key={product.productId}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ delay: i * 0.04, duration: 0.25 }}
              >
                <Link
                  href={`/t/${store.sitioweb}/producto/${product.productId}`}
                  onClick={handleProductClick}
                  className="flex gap-3 p-2.5 rounded-2xl border border-border bg-background hover:bg-secondary transition-colors group"
                >
                  {/* Imagen */}
                  <div className="w-16 h-16 shrink-0 rounded-xl overflow-hidden border border-border bg-secondary">
                    <AppImage
                      width={100}
                      height={100}
                      alt={product.title || ""}
                      src={
                        product.selected_variant?.image ||
                        store.urlPoster ||
                        BannerApp ||
                        logoApp
                      }
                      className={`w-full h-full object-cover transition-transform group-hover:scale-105 duration-300 ${!product.selected_variant?.stock || product.selected_variant?.currencyDisabled ? "grayscale opacity-60" : ""}`}
                    />
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0 flex flex-col justify-between py-0.5">
                    <div>
                      <h3 className="text-sm font-semibold text-foreground line-clamp-1 group-hover:text-primary transition-colors">
                        {product.title}
                      </h3>
                      {product.descripcion && (
                        <p className="text-xs text-muted-foreground line-clamp-1 mt-0.5">
                          {product.descripcion}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center justify-between mt-1">
                      {product.selected_variant?.currencyDisabled ? (
                        <span className="text-xs font-medium text-muted-foreground">
                          No disponible en tu moneda
                        </span>
                      ) : (
                        <span className="text-sm font-bold text-foreground">
                          ${smartRound(product.selected_variant?.price || 0)}{" "}
                          <span className="text-xs font-normal text-muted-foreground">
                            {store.monedas.find(
                              (m) => m.id === product.default_moneda,
                            )?.nombre || ""}
                          </span>
                        </span>
                      )}
                      {product.coment.promedio > 0 && (
                        <div className="flex items-center gap-1">
                          <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                          <span className="text-xs text-muted-foreground">
                            {product.coment.promedio.toFixed(1)}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Indicador stock / moneda */}
                  {product.selected_variant?.currencyDisabled ? (
                    <div className="shrink-0 flex items-center self-center">
                      <span className="text-[10px] font-medium text-neutral-500 bg-neutral-500/10 border border-neutral-500/20 px-2 py-0.5 rounded-full">
                        No disp.
                      </span>
                    </div>
                  ) : (
                    !product.selected_variant?.stock && (
                      <div className="shrink-0 flex items-center self-center">
                        <span className="text-[10px] font-medium text-red-500 bg-red-500/10 border border-red-500/20 px-2 py-0.5 rounded-full">
                          Agotado
                        </span>
                      </div>
                    )
                  )}
                </Link>
              </motion.div>
            ))}
          </div>
        </AnimatePresence>

        {/* Estado vacío */}
        {listSearch.length === 0 && search.trim() && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex flex-col items-center justify-center py-16 px-4"
          >
            <div className="w-14 h-14 rounded-full bg-secondary border border-border flex items-center justify-center mb-4">
              <Search className="w-6 h-6 text-muted-foreground" />
            </div>
            <h3 className="font-serif text-base font-semibold text-foreground mb-1">
              Sin resultados
            </h3>
            <p className="text-sm text-muted-foreground text-center">
              {`No encontramos "${search}". Intenta con otro término.`}
            </p>
          </motion.div>
        )}
      </div>
    </main>
  );
}
