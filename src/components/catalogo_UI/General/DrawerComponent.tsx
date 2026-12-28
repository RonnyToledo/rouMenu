"use client";

import React, {
  useState,
  useEffect,
  useCallback,
  useContext,
  useMemo,
  createContext,
} from "react";
import { ShoppingBag, User, LogOut, CalendarDays } from "lucide-react";
import { DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import {
  ResponsiveDrawer,
  ResponsiveDrawerContent,
} from "@/components/ui/responsive-drawer";
import { useIsMobile } from "@/hooks/use-mobile";
import { useAuth } from "@/context/AppContext";
import Link from "next/link";
import { MyContext } from "@/context/MyContext";
import { useCurrency } from "@/context/domainContexts";
import {
  MdCategory,
  MdCurrencyExchange,
  MdRateReview,
  MdOutlineSupportAgent,
} from "react-icons/md";
import { IoStorefrontOutline, IoSearch } from "react-icons/io5";
import { IoIosHome } from "react-icons/io";
import { FaBalanceScale } from "react-icons/fa";
import { Separator } from "@/components/ui/separator";
import { BsFileEarmarkPostFill } from "react-icons/bs";
import { MdTravelExplore } from "react-icons/md";
import { useRouter, usePathname } from "next/navigation";
import { CompareDrawer } from "@/components/catalogo_UI/compare/CompareDock";
import { Check, ChevronLeft, ChevronRight } from "lucide-react";
import { Category, Current } from "@/types/InitialStatus";
import { cn } from "@/lib/utils";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { ScrollTo } from "@/lib/navigation/scroll";
import dynamic from "next/dynamic";

const PreviewRatingGeneral = dynamic(() => import("./PreviewRatingGeneral"), {
  ssr: false,
});

type DrawerView = "home" | "categories" | "coins";

type HomeItem = {
  name: string;
  icon: React.ReactNode;
  action: () => void;
  group: "Explorar" | "Mi cuenta" | "Información";
};

const GROUPS: HomeItem["group"][] = ["Explorar", "Mi cuenta", "Información"];

interface DrawerContextType {
  open: () => void;
  close: () => void;
  toggle: () => void;
  openToView: (view: DrawerView) => void;
  highlightCategory: (categoryId: string) => void;
  isOpen: boolean;
}

const DrawerContext = createContext<DrawerContextType | undefined>(undefined);

export function useDrawer() {
  const context = useContext(DrawerContext);
  if (!context)
    throw new Error("useDrawer debe ser usado dentro de DrawerProvider");
  return context;
}

export function DrawerProvider({ children }: { children: React.ReactNode }) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [showState, setShowState] = useState<DrawerView>("home");
  const [highlightCategoryId, setHighlightCategoryId] = useState<string | null>(
    null,
  );

  const open = useCallback(() => setIsMenuOpen(true), []);
  const close = useCallback(() => setIsMenuOpen(false), []);
  const toggle = useCallback(() => setIsMenuOpen((prev) => !prev), []);
  const openToView = useCallback((view: DrawerView) => {
    setShowState(view);
    setIsMenuOpen(true);
  }, []);
  const highlightCategory = useCallback((categoryId: string) => {
    setShowState("categories");
    setIsMenuOpen(true);
    setTimeout(() => setHighlightCategoryId(categoryId), 300);
  }, []);

  const value = useMemo(
    () => ({
      open,
      close,
      toggle,
      openToView,
      highlightCategory,
      isOpen: isMenuOpen,
    }),
    [open, close, toggle, openToView, highlightCategory, isMenuOpen],
  );

  return (
    <DrawerContext.Provider value={value}>
      {children}
      <DrawerComponent
        isOpen={isMenuOpen}
        onOpenChange={setIsMenuOpen}
        showState={showState}
        setShowState={setShowState}
        highlightCategoryId={highlightCategoryId}
        onHighlightComplete={() => setHighlightCategoryId(null)}
      />
    </DrawerContext.Provider>
  );
}

interface DrawerComponentProps {
  className?: string;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  showState: DrawerView;
  setShowState: (view: DrawerView) => void;
  highlightCategoryId: string | null;
  onHighlightComplete: () => void;
}

function DrawerComponent({
  isOpen,
  onOpenChange,
  showState,
  setShowState,
  highlightCategoryId,
  onHighlightComplete,
}: DrawerComponentProps) {
  const { store } = useContext(MyContext);
  const { selectedCurrencyId, selectCurrency } = useCurrency();
  const { user, loading, signOut, requireAuth, openLoginPopover } = useAuth();
  const router = useRouter();
  const [isMounted, setIsMounted] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [compareOpen, setCompareOpen] = useState(false);
  const isMobile = useIsMobile();

  useEffect(() => {
    if (!isOpen) setShowState("home");
  }, [isOpen, setShowState]);
  const closeDrawer = useCallback(() => onOpenChange(false), [onOpenChange]);

  const goToSearch = useCallback(() => {
    router.push(`/t/${store.slug}/search`);
    closeDrawer();
  }, [router, store.slug, closeDrawer]);

  const handleReviewAction = useCallback(async () => {
    const isAuthenticated = await requireAuth(
      "Debes iniciar sesión para dejar una reseña",
    );
    if (!isAuthenticated) {
      closeDrawer();
      return;
    }
    setReviewOpen(true);
    closeDrawer();
  }, [requireAuth, closeDrawer]);

  const handleCoinChange = useCallback(
    (coinId: number) => {
      closeDrawer();
      selectCurrency(coinId);
    },
    [closeDrawer, selectCurrency],
  );

  const homeItems = useMemo<HomeItem[]>(() => {
    const baseItems: HomeItem[] = [
      {
        name: "Inicio",
        icon: <IoIosHome />,
        group: "Explorar",
        action: () => {
          router.push(`/t/${store.slug}/`);
          closeDrawer();
        },
      },
      {
        name: "Ver Categorías",
        icon: <MdCategory />,
        group: "Explorar",
        action: () => setShowState("categories"),
      },
      {
        name: "Comparar productos",
        icon: <FaBalanceScale />,
        group: "Explorar",
        action: () => {
          closeDrawer();
          setCompareOpen(true);
        },
      },
      {
        name: "Explorar más catálogos",
        icon: <MdTravelExplore />,
        group: "Explorar",
        action: () => {
          router.push(`/`);
          closeDrawer();
        },
      },
      {
        name: "Moneda de Compra",
        icon: <MdCurrencyExchange />,
        group: "Mi cuenta",
        action: () => setShowState("coins"),
      },
      {
        name: "Dejar una reseña",
        icon: <MdRateReview />,
        group: "Mi cuenta",
        action: () => {
          handleReviewAction();
        },
      },
      {
        name: "Sobre Nosotros",
        icon: <IoStorefrontOutline />,
        group: "Información",
        action: () => {
          router.push(`/t/${store.slug}/about`);
          closeDrawer();
        },
      },
      {
        name: "Blog",
        icon: <BsFileEarmarkPostFill />,
        group: "Información",
        action: () => {
          router.push(`/t/${store.slug}/blog`);
          closeDrawer();
        },
      },
      {
        name: "Eventos",
        icon: <CalendarDays />,
        group: "Información",
        action: () => {
          router.push(`/t/${store.slug}/eventos`);
          closeDrawer();
        },
      },
      {
        name: "Soporte y Ayuda",
        icon: <MdOutlineSupportAgent />,
        group: "Información",
        action: () => {
          router.push(
            `https://wa.me/${store?.phone}?text=Hola%20tengo%20una%20consulta%20sobre%20${store.slug}`,
          );
          closeDrawer();
        },
      },
    ];

    return [
      ...baseItems,
      ...(user
        ? [
            {
              name: "Ver Órdenes",
              icon: <ShoppingBag />,
              group: "Mi cuenta" as const,
              action: () => {
                router.push(`/user/order`);
                closeDrawer();
              },
            },
          ]
        : []),
    ];
  }, [
    store.slug,
    store.phone,
    router,
    closeDrawer,
    handleReviewAction,
    setShowState,
    user,
  ]);

  const displayName = useMemo(() => {
    if (!isMounted || loading) return "Cargando...";
    return user?.user_metadata?.full_name?.split(" ")[0] || "Guest";
  }, [user, isMounted, loading]);

  useEffect(() => {
    queueMicrotask(() => setIsMounted(true));
  }, []);

  // Se define como JSX (no como componente) para no remontarlo en cada render.
  // En móvil va dentro del scroll; en PC queda fijo abajo.
  const sessionBlock = user ? (
    <div className="mt-3 rounded-2xl border border-border bg-card p-1.5 shadow-sm">
      <ListDrawer
        name="Cerrar Sesión"
        icon={<LogOut />}
        icon2={<ChevronRight className="w-4 h-4 text-muted-foreground" />}
        action={async () => {
          await signOut();
          router.refresh();
          closeDrawer();
        }}
        className={isMobile ? "py-1" : "py-2"}
      />
    </div>
  ) : (
    <Button
      variant="outline"
      onClick={() => {
        closeDrawer();
        openLoginPopover();
      }}
      className="mt-3 h-11 w-full gap-2 rounded-full border-border bg-card shadow-sm hover:bg-accent/60"
    >
      <svg className="size-4" viewBox="0 0 24 24">
        <path
          fill="#4285F4"
          d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
        />
        <path
          fill="#34A853"
          d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
        />
        <path
          fill="#FBBC05"
          d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
        />
        <path
          fill="#EA4335"
          d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
        />
      </svg>
      Acceder con Google
    </Button>
  );

  return (
    <>
      <ResponsiveDrawer open={isOpen} onOpenChange={onOpenChange}>
        <ResponsiveDrawerContent
          desktopHeight="full"
          className={cn(
            "flex flex-col bg-secondary/95 backdrop-blur-lg border-border p-3 transition-colors duration-300",
            isMobile && "pb-[calc(env(safe-area-inset-bottom)+0.75rem)]",
            !isMobile && "p-4",
          )}
        >
          <div className="flex items-stretch gap-2">
            <DrawerHeader className="min-w-0 flex-1 p-0">
              <DrawerTitle asChild>
                <Link
                  href="/user"
                  className="flex items-center gap-3 rounded-2xl border border-border bg-card p-3 shadow-sm transition-colors hover:bg-accent/60"
                >
                  <div className="size-10 bg-background border border-border rounded-full flex items-center justify-center overflow-hidden">
                    {isMounted && user?.user_metadata?.avatar_url ? (
                      <Image
                        width={40}
                        height={40}
                        src={user.user_metadata.avatar_url}
                        className="w-full h-full object-cover"
                        alt="Avatar"
                      />
                    ) : (
                      <User className="w-4 h-4 text-muted-foreground" />
                    )}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-foreground">
                      Hola, {displayName}
                    </p>
                    <p className="text-[10px] text-muted-foreground">
                      {isMounted && user ? "Bienvenido de nuevo" : "Invitado"}
                    </p>
                  </div>
                  <ChevronRight className="ml-auto size-4 text-muted-foreground" />
                </Link>
              </DrawerTitle>
            </DrawerHeader>

            {isMobile && (
              <Button
                variant="outline"
                onClick={goToSearch}
                aria-label="Búsqueda avanzada"
                className="h-auto w-14 shrink-0 rounded-2xl border-border bg-card shadow-sm hover:bg-accent/60"
              >
                <IoSearch className="size-4 text-muted-foreground" />
              </Button>
            )}
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden space-y-3 mt-3">
            {!isMobile && (
              <Button
                variant="outline"
                onClick={goToSearch}
                className="h-11 w-full justify-start gap-2 rounded-full border-border bg-card px-4 text-xs text-muted-foreground shadow-sm hover:bg-accent/60"
              >
                <IoSearch className="w-3.5 h-3.5" />
                Búsqueda avanzada
              </Button>
            )}

            <div className="min-h-fit">
              {showState === "home" && (
                <HomeView items={homeItems} isMobile={isMobile} />
              )}
              {showState === "categories" && (
                <CategoriesView
                  onBack={() => setShowState("home")}
                  onClose={closeDrawer}
                  highlightCategoryId={highlightCategoryId}
                  onHighlightComplete={onHighlightComplete}
                />
              )}
              {showState === "coins" && (
                <CoinsView
                  coins={store?.monedas || []}
                  activeCoinId={selectedCurrencyId}
                  onBack={() => setShowState("home")}
                  onSelectCoin={handleCoinChange}
                />
              )}
            </div>

            {isMobile && showState === "home" && sessionBlock}
          </div>

          {!isMobile && sessionBlock}
        </ResponsiveDrawerContent>
      </ResponsiveDrawer>
      {reviewOpen ? (
        <PreviewRatingGeneral
          reviewOpen={reviewOpen}
          onClose={() => setReviewOpen(false)}
        />
      ) : null}
      {compareOpen ? (
        <CompareDrawer open={compareOpen} onOpenChange={setCompareOpen} />
      ) : null}
    </>
  );
}

function HomeView({
  items,
  isMobile,
}: {
  items: HomeItem[];
  isMobile: boolean;
}) {
  return (
    <div className={isMobile ? "space-y-2" : "space-y-4"}>
      {GROUPS.map((group) => {
        const groupItems = items.filter((i) => i.group === group);
        if (!groupItems.length) return null;
        return (
          <section key={group}>
            {!isMobile && (
              <p className="mb-1.5 px-1 text-xs font-medium uppercase tracking-widest text-muted-foreground">
                {group}
              </p>
            )}
            <div className="rounded-2xl border border-border bg-card p-1.5 shadow-sm">
              {groupItems.map((item) => (
                <ListDrawer
                  key={item.name}
                  name={item.name}
                  icon={item.icon}
                  icon2={<ChevronRight className="w-4 h-4" />}
                  action={item.action}
                  className={isMobile ? "py-1" : "py-2"}
                />
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}

function SubViewHeader({
  title,
  onBack,
}: {
  title: string;
  onBack: () => void;
}) {
  return (
    <div className="mb-2 flex items-center gap-2">
      <Button
        variant="ghost"
        size="icon"
        onClick={onBack}
        aria-label="Atrás"
        className="size-9 rounded-full border border-border bg-card shadow-sm"
      >
        <ChevronLeft className="size-4" />
      </Button>
      <span className="text-xs font-medium uppercase tracking-widest text-muted-foreground">
        {title}
      </span>
    </div>
  );
}

function CategoriesView({
  onBack,
  onClose,
  highlightCategoryId,
  onHighlightComplete,
}: {
  onBack: () => void;
  onClose: () => void;
  highlightCategoryId: string | null;
  onHighlightComplete: () => void;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const { store } = useContext(MyContext);
  const { isPremiumMember } = store;
  const [blinkingCategoryId, setBlinkingCategoryId] = useState<string | null>(
    null,
  );
  const siteWeb = store.slug;
  const homePath = `/t/${siteWeb}`;

  useEffect(() => {
    if (highlightCategoryId !== null) {
      const el = document.getElementById(`category-${highlightCategoryId}`);
      if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
      const blinkId = highlightCategoryId;
      const showTimer = setTimeout(() => {
        setBlinkingCategoryId(blinkId);
      }, 0);
      const t = setTimeout(() => {
        setBlinkingCategoryId(null);
        onHighlightComplete();
      }, 1000);
      return () => {
        clearTimeout(showTimer);
        clearTimeout(t);
      };
    }
  }, [highlightCategoryId, onHighlightComplete]);

  const handleCategoryClick = useCallback(
    (category: Category) => {
      if (category.is_substore || pathname !== homePath) {
        router.push(`/t/${siteWeb}/category/${category.id}`);
        onClose();
      } else {
        if (pathname === homePath) {
          ScrollTo(category.id);
          onClose();
        } else {
          router.push(homePath);
          onClose();
          setTimeout(() => ScrollTo(category.id), 100);
        }
      }
    },
    [homePath, onClose, pathname, router, siteWeb],
  );

  return (
    <div className="flex-1 overflow-y-auto overflow-x-hidden py-1">
      <SubViewHeader title="Categorías" onBack={onBack} />
      <div className="rounded-2xl border border-border bg-card p-1.5 shadow-sm">
        <ListDrawer
          name="Todas"
          icon={
            pathname === `/t/${siteWeb}/category` ? (
              <Check className="w-4 h-4 text-emerald-500" />
            ) : (
              <MdCategory className="w-4 h-4 text-muted-foreground" />
            )
          }
          icon2={
            pathname === `/t/${siteWeb}/category` ? (
              <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-medium text-emerald-600">
                Activa
              </span>
            ) : (
              <ChevronRight className="w-4 h-4" />
            )
          }
          action={() => {
            router.push(`/t/${store?.slug}/category`);
            onClose();
          }}
          className={cn(
            "font-semibold",
            pathname === `/t/${siteWeb}/category` &&
              "bg-emerald-500/5 border border-emerald-500/20 text-emerald-700",
          )}
        />
        {(store?.categories ?? [])
          .filter(
            (category) =>
              (!category.premium || isPremiumMember) &&
              Number(category.product_count ?? 0) > 0,
          )
          .map((category: Category) => {
          const isActive =
            pathname === `/t/${siteWeb}/category/${category.id}` ||
            blinkingCategoryId === category.id ||
            highlightCategoryId === category.id;

          return (
            <ListDrawer
              key={category.id}
              id={`category-${category.id}`}
              name={category.name || ""}
              icon={
                isActive ? (
                  <Check className="w-4 h-4 text-emerald-500" />
                ) : (
                  <MdCategory className="w-4 h-4 text-muted-foreground" />
                )
              }
              icon2={
                isActive ? (
                  <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-medium text-emerald-600">
                    Activa
                  </span>
                ) : (
                  <ChevronRight className="w-4 h-4" />
                )
              }
              action={() => handleCategoryClick(category)}
              className={cn(
                isActive &&
                  "bg-emerald-500/5 border border-emerald-500/20 text-emerald-700",
                blinkingCategoryId === category.id && "animate-blink",
              )}
            />
          );
        })}
      </div>
    </div>
  );
}

function CoinsView({
  coins,
  activeCoinId,
  onBack,
  onSelectCoin,
}: {
  coins: Current[];
  activeCoinId: number | null;
  onBack: () => void;
  onSelectCoin: (id: number) => void;
}) {
  return (
    <div className="flex-1 overflow-y-auto overflow-x-hidden py-1">
      <SubViewHeader title="Moneda de compra" onBack={onBack} />
      <div className="rounded-2xl border border-border bg-card p-1.5 shadow-sm">
        {coins.map((coin) => {
          const isActive = coin.id === activeCoinId || coin.defecto;

          return (
            <ListDrawer
              key={coin.id}
              name={coin.nombre || ""}
              icon={
                isActive ? (
                  <Check className="w-4 h-4 text-emerald-500" />
                ) : (
                  <MdCurrencyExchange className="w-4 h-4 text-muted-foreground" />
                )
              }
              icon2={
                isActive ? (
                  <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-medium text-emerald-600">
                    Activa
                  </span>
                ) : (
                  <span className="text-[10px] text-muted-foreground">
                    Usar
                  </span>
                )
              }
              action={() => onSelectCoin(coin.id)}
              className={cn(
                isActive
                  ? "bg-emerald-500/5 border border-emerald-500/20 text-emerald-700"
                  : "text-foreground",
              )}
            />
          );
        })}
      </div>
    </div>
  );
}

const ListDrawer = React.memo(function ListDrawer({
  name,
  icon,
  icon2,
  action,
  className,
  final = false,
  id,
}: {
  name: string;
  icon?: React.ReactNode;
  icon2?: React.ReactNode;
  action?: () => void;
  className?: string;
  final?: boolean;
  id?: string;
}) {
  return (
    <>
      <Button
        id={id}
        onClick={action}
        variant="ghost"
        className={cn(
          "w-full h-auto flex items-center justify-between gap-2 rounded-xl px-2 py-1.5 text-sm text-foreground transition-colors hover:bg-accent/60",
          className,
        )}
      >
        <div className="flex items-center gap-2 min-w-0 flex-1">
          {icon && (
            <span className="grid size-8 shrink-0 place-items-center rounded-full border border-border bg-background text-muted-foreground [&_svg]:size-4">
              {icon}
            </span>
          )}
          <span className="truncate">{ReturnCurrentName(name)}</span>
        </div>
        {icon2 && (
          <span className="shrink-0 text-muted-foreground">{icon2}</span>
        )}
      </Button>
      {final && <Separator className="bg-border" />}
    </>
  );
});

function ReturnCurrentName(name: string): string {
  if (name === "ECU") return "EURO";
  if (name === "TRA") return "Transferencia".toUpperCase();
  if (name === "USDT_TRC20") return "USDT";
  return name;
}
