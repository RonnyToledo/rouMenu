"use client";

import React, {
  useContext,
  useEffect,
  useLayoutEffect,
  useState,
  useRef,
  useCallback,
  useMemo,
} from "react";
import { createPortal } from "react-dom";
import AppImage from "@/components/ui/AppImage";
import { MyContext } from "@/context/MyContext";
import {
  Product as ProductInterface,
  ProductVariant,
} from "@/types/InitialStatus";
import RatingSection from "./RatingSection";
import { notFound } from "next/navigation";
import { Star, Minus, Plus, Check } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import { isNewProduct } from "../home/ProductUI/Product-Grid";
import {
  groupVariantsByAttribute,
  findVariantByAttributes,
  isAttributeValueAvailable,
  buildCartTitle,
  capitalize,
  getVisibleAttributes,
  isLightColor,
  normalizeAttrValue,
  extractColorHex,
} from "@/lib/cart/variantUtils";
import ProductSuggestions from "./ProductSuggestions";
import StockAlertButton from "@/functions/StockAlertButton";
import { BannerApp, logoApp } from "@/lib/core/image";
import { buildSuggestions } from "@/lib/cart/combosUtils";
import { cartKey, isCurrencyDisabled } from "@/reducer/reducerGeneral";
import { formatAmount } from "@/lib/pricing/currency";

import {
  fixMojibake,
  isColorLight,
  isSelectionValid,
} from "./productDetailUtils";
import InfoSectionsDrawer from "./InfoSectionDrawer";
import ShareProductDrawer from "./ShareProductDrawer";
import ProductBreadcrumbs from "./ProductBreadcrumbs";
import StockPill from "./StockPill";
import EclipseTag from "./EclipseTag";
import EclipseQtyButton from "./EclipseQtyButton";
import ExpandableText from "../Specific/truncateText";
import CompareToggle from "@/components/catalogo_UI/compare/CompareToggle";

export default function ProductDetailsPage({
  id,
  initialProductData,
  color,
}: {
  id: string;
  initialProductData: ProductInterface;
  color: string;
}) {
  const { store, dispatchStore } = useContext(MyContext);
  const mainRef = useRef<HTMLDivElement>(null);

  // Slot del dock donde se monta la barra de compra (ver CatalogDock)
  const [dockSlot, setDockSlot] = useState<HTMLElement | null>(null);
  useLayoutEffect(() => {
    setDockSlot(document.getElementById("dock-buy-slot"));
  }, []);

  const initialProduct = useMemo(
    () =>
      initialProductData ?? store.products.find((obj) => obj.product_id === id),
    [initialProductData, store.products, id],
  );

  const visibleVariants = useMemo(() => {
    if (!initialProduct?.variants) return [];
    return initialProduct.variants.filter((v) => v.sold_out !== false);
  }, [initialProduct]);

  const hasRealVariants = visibleVariants.length > 1;

  // reemplaza el useState y el useEffect gigantes
  const [attrSelection, setAttrSelection] = useState<Record<string, unknown>>(
    () => {
      const v = pickInitialVariant(visibleVariants);
      return v ? getVisibleAttributes(v) : {};
    },
  );

  useEffect(() => {
    const v = pickInitialVariant(visibleVariants);
    if (v) setAttrSelection(getVisibleAttributes(v));
  }, [visibleVariants]);

  const secondaryVariants = useMemo(
    () => visibleVariants.filter((v) => !v.default_variant),
    [visibleVariants],
  );
  const hasSecondaryVariants = secondaryVariants.length > 0;

  const groupedAttributes = useMemo(
    () => groupVariantsByAttribute(secondaryVariants),
    [secondaryVariants],
  );

  const [mode, setMode] = useState<"default" | "custom">("default");

  useEffect(() => {
    if (Object.keys(attrSelection).length === 0) {
      setMode("default");
    } else {
      setMode("custom");
    }
  }, [attrSelection]);

  const activeVariant = useMemo(() => {
    if (visibleVariants.length === 0) return null;
    if (Object.keys(attrSelection).length === 0) {
      const defaultVar = visibleVariants.find(
        (v) => v.default_variant && (v.stock ?? 0) > 0,
      );
      if (defaultVar) return defaultVar;
    }
    const found = findVariantByAttributes(visibleVariants, attrSelection);
    if (found) return found;
    return (
      visibleVariants.find((v) => (v.stock ?? 0) > 0) ?? visibleVariants[0]
    );
  }, [visibleVariants, attrSelection]);

  // Color de énfasis del producto: viene de product_variants.color (predefinido
  // en el admin). Cambia con la variante activa y, si no hay, usa el color de
  // la tienda que ya está aplicado en --primary.
  const productColor = activeVariant?.color || color || store.color || "";

  const galleryImages = useMemo(() => {
    const primary =
      activeVariant?.image || initialProduct?.selected_variant?.image || "";
    const secondary = (activeVariant?.secondary_images ?? []).filter(
      (img): img is string =>
        typeof img === "string" && img.trim().length > 0,
    );
    const all = [primary, ...secondary].filter(
      (img) => typeof img === "string" && img.trim().length > 0,
    );
    const unique = Array.from(new Set(all));
    return unique.length > 0 ? unique : [""];
  }, [
    activeVariant?.image,
    activeVariant?.secondary_images,
    initialProduct?.selected_variant?.image,
  ]);

  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const galleryRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setActiveImageIndex(0);
    const el = galleryRef.current;
    if (el) el.scrollTo({ left: 0, behavior: "auto" });
  }, [activeVariant?.id]);

  const selectedVariantStock =
    activeVariant?.stock ?? initialProduct?.selected_variant?.stock ?? 0;
  const currentCartQuantity = useMemo(() => {
    if (!initialProduct || !activeVariant) return 0;
    const activeCartKey = cartKey({
      ...initialProduct,
      selected_variant: activeVariant,
    });
    return (
      store.products.find((item) => cartKey(item) === activeCartKey)
        ?.selected_variant?.Cant ?? 0
    );
  }, [store.products, initialProduct, activeVariant]);

  const handleSelectDefault = () => {
    setAttrSelection({});
    setMode("default");
  };

  const initialCount = useMemo(() => {
    if (currentCartQuantity > 0) return currentCartQuantity;
    return selectedVariantStock > 0 ? 1 : 0;
  }, [currentCartQuantity, selectedVariantStock]);

  const [countAddCart, setCountAddCart] = useState<number>(initialCount);
  const [isAdding, setIsAdding] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [feedbackMessage, setFeedbackMessage] = useState("");
  const feedbackTimeoutRef = useRef<number | null>(null);

  const product = useMemo(() => {
    if (!initialProduct || !activeVariant) return initialProduct;
    return {
      ...initialProduct,
      price: activeVariant.price ?? initialProduct.selected_variant?.price,
      old_price:
        activeVariant.old_price ?? initialProduct.selected_variant?.old_price,
      stock: activeVariant.stock ?? initialProduct.selected_variant?.stock,
      image: activeVariant.image ?? initialProduct.selected_variant?.image,
      selected_variant: activeVariant,
    };
  }, [initialProduct, activeVariant]);

  useEffect(() => {
    setCountAddCart(initialCount);
  }, [initialCount]);

  useEffect(
    () => () => {
      if (feedbackTimeoutRef.current) {
        window.clearTimeout(feedbackTimeoutRef.current);
      }
    },
    [],
  );

  const handleAttrChange = useCallback(
    (key: string, value: unknown) => {
      const nextSelection = { ...attrSelection, [key]: value };

      const matched = findVariantByAttributes(visibleVariants, nextSelection);
      if (matched) {
        setAttrSelection(getVisibleAttributes(matched));
      } else {
        setAttrSelection(nextSelection);
      }
    },
    [attrSelection, visibleVariants],
  );

  const handleToCart = (productToCart: ProductInterface) => {
    dispatchStore({ type: "AddCart", payload: JSON.stringify(productToCart) });
    setFeedbackMessage(
      countAddCart === 0
        ? "Quitado del pedido"
        : currentCartQuantity > 0
          ? "Cantidad actualizada"
          : "Agregado al pedido",
    );
    setShowSuccess(true);
    if (feedbackTimeoutRef.current) {
      window.clearTimeout(feedbackTimeoutRef.current);
    }
    feedbackTimeoutRef.current = window.setTimeout(
      () => setShowSuccess(false),
      1800,
    );
  };

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  useEffect(() => {
    if (mainRef.current && productColor) {
      mainRef.current.style.setProperty("--product-color", productColor);
    }
  }, [productColor]);

  const links = useMemo(
    () => [
      { name: "Inicio", link: `/t/${store.slug}` },
      {
        name:
          store?.categories.find((obj) => obj.id === product?.category_id)
            ?.name || "",
        link: `/t/${store.slug}/category/${product?.category_id}`,
      },
      {
        name: product?.title || "",
        link: `/t/${store.slug}/producto/${product?.product_id}`,
      },
    ],
    [
      store.slug,
      store.categories,
      product?.category_id,
      product?.title,
      product?.product_id,
    ],
  );

  const currencyIsDisabled = isCurrencyDisabled(
    activeVariant ?? product?.selected_variant,
  );

  const tags = useMemo(
    () =>
      [
        currencyIsDisabled && "No disponible en tu moneda",
        !currencyIsDisabled && !product?.selected_variant?.stock && "Agotado",
        product?.favorite && "Top",
        isNewProduct(product?.created_at) && "Nuevo",
        ...(product?.characteristics ?? []),
      ]
        .flat()
        .filter(Boolean),
    [
      currencyIsDisabled,
      product?.selected_variant?.stock,
      product?.favorite,
      product?.created_at,
      product?.characteristics,
    ],
  );

  if (!product) notFound();

  const effectivePrice =
    activeVariant?.price ?? product.selected_variant?.price ?? 0;
  const effectiveOldPrice =
    activeVariant?.old_price ?? product.selected_variant?.old_price ?? 0;
  const effectiveStock =
    activeVariant?.stock ?? product.selected_variant?.stock ?? 0;
  const availableStock = effectiveStock;
  const cartTitle = buildCartTitle(
    product.title || "",
    activeVariant || undefined,
  );
  const currentSelectionValid = useMemo(
    () => isSelectionValid(visibleVariants, attrSelection),
    [visibleVariants, attrSelection],
  );
  const currentCurrency =
    store.monedas.find((m) => m.id === product.default_currency_id)?.nombre ||
    "";
  const suggestions = useMemo(
    () => buildSuggestions(initialProduct, store.products),
    [initialProduct, store.products],
  );
  const discountPct =
    effectiveOldPrice > effectivePrice
      ? Math.round(
          ((effectiveOldPrice - effectivePrice) / effectiveOldPrice) * 100,
        )
      : null;

  const infoSections = useMemo(
    () =>
      (product.info_sections ?? [])
        .filter((s) => s.label || s.content)
        .map((s) => ({
          ...s,
          label: s.label ? fixMojibake(s.label) : s.label,
          content: s.content ? fixMojibake(s.content) : s.content,
        })),
    [product.info_sections],
  );

  // Monta la barra dentro del dock; si el dock no está, cae a una barra fija
  const mountBar = (node: React.ReactNode) =>
    dockSlot ? (
      createPortal(node, dockSlot)
    ) : (
      <div className="fixed bottom-0 inset-x-0 z-30 px-4 pb-4 pt-2 pointer-events-none">
        <div className="mx-auto max-w-md pointer-events-auto lg:max-w-xl">
          <div className="rounded-full border border-border bg-background/90 p-2 shadow-lg backdrop-blur-lg">
            {node}
          </div>
        </div>
      </div>
    );

  return (
    <main
      ref={mainRef}
      className="eclipse-body flex flex-col items-start min-h-dvh"
      style={{ color: isColorLight(productColor) ? "#000" : "inherit" }}
    >
      <div className="mx-auto grid w-full max-w-7xl grid-cols-1 items-start gap-5 px-4 py-4 pb-32 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-10">
        <div className="w-full lg:sticky lg:top-24">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeVariant?.id ?? product.selected_variant?.image ?? "default-variant"}
              initial={{ opacity: 0, y: 8, scale: 0.985 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.99 }}
              transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
              className="relative m-0 overflow-hidden rounded-2xl"
            >
              <div
                ref={galleryRef}
                onScroll={() => {
                  const el = galleryRef.current;
                  if (!el) return;
                  const width = el.clientWidth || 1;
                  const index = Math.round(el.scrollLeft / width);
                  setActiveImageIndex(
                    Math.max(0, Math.min(index, galleryImages.length - 1)),
                  );
                }}
                className="flex aspect-5/4 w-full snap-x snap-mandatory overflow-x-auto overflow-y-hidden scroll-smooth lg:aspect-square [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                aria-label="Galería de imágenes del producto"
              >
                {galleryImages.map((img, index) => (
                  <div
                    key={`${activeVariant?.id ?? "v"}-${index}-${img}`}
                    className="relative h-full w-full shrink-0 snap-center"
                  >
                    <AppImage
                      width={300}
                      height={300}
                      alt={`${product.title || "Producto"}${galleryImages.length > 1 ? ` - imagen ${index + 1}` : ""}`}
                      className="h-full w-full object-cover"
                      src={[
                        img,
                        store.poster_url || "",
                        BannerApp,
                        logoApp,
                      ]}
                      style={{
                        filter: effectiveStock
                          ? "initial"
                          : "grayscale(1) opacity(0.65)",
                      }}
                      onError={() => {
                        if (index !== 0) return;
                        dispatchStore({
                          type: "Add",
                          payload: {
                            ...store,
                            products: store.products.map((prod) =>
                              product.product_id === prod.product_id
                                ? { ...prod, image: "" }
                                : prod,
                            ),
                          },
                        });
                      }}
                    />
                  </div>
                ))}
              </div>

              <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-[rgba(44,26,14,0.35)] via-transparent to-transparent" />
              <div className="absolute bottom-4 left-4">
                {effectiveStock ? <StockPill inStock /> : <StockPill inStock={false} />}
              </div>

              {galleryImages.length > 1 && (
                <div className="absolute bottom-4 left-1/2 z-10 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-black/25 px-2.5 py-1.5 backdrop-blur-sm">
                  {galleryImages.map((_, index) => (
                    <button
                      key={index}
                      type="button"
                      aria-label={`Ver imagen ${index + 1}`}
                      onClick={() => {
                        const el = galleryRef.current;
                        if (!el) return;
                        el.scrollTo({ left: index * el.clientWidth, behavior: "smooth" });
                        setActiveImageIndex(index);
                      }}
                      className={[
                        "h-1.5 rounded-full transition-all duration-200",
                        index === activeImageIndex
                          ? "w-4 bg-white"
                          : "w-1.5 bg-white/55 hover:bg-white/80",
                      ].join(" ")}
                    />
                  ))}
                </div>
              )}

              {galleryImages.length > 1 && (
                <div className="absolute right-4 top-4 rounded-full bg-black/30 px-2 py-1 text-[10px] font-medium text-white backdrop-blur-sm">
                  {activeImageIndex + 1}/{galleryImages.length}
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="min-w-0 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0 flex-1">
              <ProductBreadcrumbs items={links} />
            </div>
            <div className="flex shrink-0 items-center">
              <Link
                href={`/t/${store.slug}/producto/${product.product_id}/coment`}
                prefetch={false}
                aria-label="Ver comentarios y calificaciones"
                className="flex items-center gap-1.5 hover:opacity-70 transition-opacity"
              >
                <div className="flex gap-0.5">
                  {[...Array(5)].map((_, i) => (
                    <Star
                      key={i}
                      className={`w-3.5 h-3.5 ${
                        i < Math.floor(product.coment.promedio || 0)
                          ? "fill-amber-400 text-amber-400"
                          : "text-product"
                      }`}
                    />
                  ))}
                </div>
              </Link>
            </div>
          </div>

          {tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {tags.map((tag, idx) => (
                <EclipseTag key={idx}>{String(tag)}</EclipseTag>
              ))}
            </div>
          )}

          <motion.div
            key={activeVariant?.id ?? "price-default"}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="flex items-center justify-between gap-2"
          >
            <div className="flex min-w-0 flex-wrap items-end gap-x-2 gap-y-1">
              {currencyIsDisabled ? (
                <span className="text-sm font-medium text-muted-foreground">
                  No disponible en {currentCurrency}
                </span>
              ) : !product.for_sale ? (
                <span className="text-sm font-medium text-muted-foreground">
                  No disponible para compra
                </span>
              ) : (
                <>
                  <span className="eclipse-title text-[28px] font-bold leading-none sm:text-[32px]">
                    ${formatAmount(effectivePrice)}
                  </span>
                  <span className="text-sm mb-1">{currentCurrency}</span>
                  {effectiveOldPrice > effectivePrice && (
                    <>
                      <span className="text-sm text-rose-500 line-through mb-1">
                        ${effectiveOldPrice}
                      </span>
                      <span className="mb-1 text-[10px] font-semibold bg-rose-100 text-rose-600 px-2 py-0.5 rounded-full">
                        {" "}
                        -{discountPct}% OFF
                      </span>
                    </>
                  )}
                </>
              )}
            </div>
            <div className="flex items-center gap-1">
              {store.feature_flags?.product_comparison === true ? (
                <CompareToggle
                  variant="button"
                  productId={product.product_id || id}
                  title={product.title}
                />
              ) : null}
              <ShareProductDrawer
                title={cartTitle}
                descripcion={fixMojibake(product.description)}
                price={effectivePrice}
                oldPrice={effectiveOldPrice}
                currency={currentCurrency}
                image={product.selected_variant?.image || logoApp}
                url={`/t/${encodeURIComponent(store.slug || "")}/producto/${encodeURIComponent(product.product_id || id)}`}
                sections={infoSections}
              />
            </div>
          </motion.div>

          {hasRealVariants && Object.keys(groupedAttributes).length > 0 && (
            <div className="space-y-4 pt-1">
              {hasSecondaryVariants && (
                <div className="space-y-4 pt-1">
                  <div className="relative flex items-center gap-1 bg-secondary border border-border rounded-full p-1 w-fit">
                    <button
                      type="button"
                      onClick={handleSelectDefault}
                      className="relative z-10 flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-medium transition-colors duration-200"
                    >
                      {mode === "default" && (
                        <motion.div
                          layoutId="variant-mode-pill"
                          className="absolute inset-0 bg-foreground rounded-full"
                          transition={{
                            type: "spring",
                            stiffness: 400,
                            damping: 30,
                          }}
                        />
                      )}
                      <span
                        className={`relative z-10 flex items-center gap-1.5 ${
                          mode === "default"
                            ? "text-background"
                            : "text-muted-foreground"
                        }`}
                      >
                        {initialProduct?.selected_variant?.label || "Estándar"}
                        {mode === "default" && (
                          <Check className="w-3.5 h-3.5" />
                        )}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setMode("custom")}
                      className="relative z-10 flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-medium transition-colors duration-200"
                    >
                      {mode === "custom" && (
                        <motion.div
                          layoutId="variant-mode-pill"
                          className="absolute inset-0 bg-foreground rounded-full"
                          transition={{
                            type: "spring",
                            stiffness: 400,
                            damping: 30,
                          }}
                        />
                      )}
                      <span
                        className={`relative z-10 flex items-center gap-1.5 ${
                          mode === "custom"
                            ? "text-background"
                            : "text-muted-foreground"
                        }`}
                      >
                        Personalizar
                        {mode === "custom" && <Check className="w-3.5 h-3.5" />}
                      </span>
                    </button>
                  </div>

                  <AnimatePresence mode="wait">
                    {mode === "custom" &&
                      Object.keys(groupedAttributes).length > 0 && (
                        <motion.div
                          initial={{ opacity: 0, y: -8 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -8 }}
                          transition={{ duration: 0.2 }}
                          className="space-y-4"
                        >
                          {Object.entries(groupedAttributes).map(
                            ([attrKey, values]) => (
                              <div key={attrKey} className="space-y-2">
                                <div className="flex items-center gap-2">
                                  <span className="text-[11px] font-semibold uppercase tracking-widest">
                                    {capitalize(attrKey)}
                                  </span>
                                  {attrSelection[attrKey] !== undefined && (
                                    <span className="text-[11px] font-medium">
                                      {normalizeAttrValue(
                                        attrSelection[attrKey],
                                      )}
                                    </span>
                                  )}
                                </div>
                                <div className="flex flex-wrap gap-2">
                                  {values.map((val) => {
                                    const isSelected =
                                      normalizeAttrValue(
                                        attrSelection[attrKey],
                                      ) === normalizeAttrValue(val);
                                    const isAvailable =
                                      isAttributeValueAvailable(
                                        visibleVariants,
                                        attrSelection,
                                        attrKey,
                                        val,
                                      );
                                    if (attrKey === "color") {
                                      const colorHex = extractColorHex(val);
                                      const colorName = normalizeAttrValue(val);
                                      const light = isLightColor(colorHex);
                                      return (
                                        <button
                                          key={colorName}
                                          onClick={() =>
                                            handleAttrChange(attrKey, val)
                                          }
                                          disabled={!isAvailable}
                                          title={colorName}
                                          aria-label={colorName}
                                          className={[
                                            "w-9 h-9 rounded-full transition duration-200 relative flex items-center justify-center",
                                            isSelected
                                              ? "ring-2 ring-offset-2 scale-110 border-2 border-white"
                                              : "border-2 border-transparent hover:scale-105",
                                            !isAvailable
                                              ? "opacity-30 cursor-not-allowed"
                                              : "",
                                          ].join(" ")}
                                          style={{ backgroundColor: colorHex }}
                                        >
                                          {!isAvailable && (
                                            <span className="absolute inset-0 flex items-center justify-center overflow-hidden rounded-full">
                                              <span className="block w-full h-px bg-foreground/60 rotate-45" />
                                            </span>
                                          )}
                                          {isSelected && (
                                            <Check
                                              className="w-3.5 h-3.5 drop-shadow"
                                              style={{
                                                color: light ? "#000" : "#fff",
                                              }}
                                            />
                                          )}
                                        </button>
                                      );
                                    }
                                    return (
                                      <button
                                        key={String(val)}
                                        onClick={() =>
                                          handleAttrChange(attrKey, val)
                                        }
                                        disabled={!isAvailable}
                                        className={[
                                          "min-h-9 px-4 py-1.5 rounded-full text-[13px] font-medium border transition duration-200",
                                          isSelected
                                            ? "text-background bg-foreground border-foreground shadow-sm"
                                            : "border-border text-foreground",
                                          !isAvailable
                                            ? "opacity-30 cursor-not-allowed line-through"
                                            : "",
                                        ].join(" ")}
                                      >
                                        {normalizeAttrValue(val)}
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>
                            ),
                          )}
                        </motion.div>
                      )}
                  </AnimatePresence>
                </div>
              )}

              {mode === "default" && (
                <div className="text-sm text-muted-foreground bg-secondary/50 border border-border rounded-2xl px-4 py-2.5 text-center">
                  Estás viendo la versión estándar. Haz clic en «Personalizar»
                  para elegir color o talla.
                </div>
              )}
            </div>
          )}

          {(product.selected_variant?.packaging || 0) > 0 && (
            <div className="flex items-center justify-between px-4 py-3 rounded-2xl border border-border">
              <div>
                <p className="text-[13px] font-semibold">Embalaje incluido</p>
                <p className="text-xs">
                  ${(product.selected_variant?.packaging || 0).toFixed(2)}{" "}
                  {currentCurrency}
                </p>
              </div>
              <div className="w-8 h-8 rounded-full bg-emerald-50 flex items-center justify-center">
                <Check className="w-4 h-4 text-emerald-600" />
              </div>
            </div>
          )}

          {product.description && (
            <ExpandableText
              text={fixMojibake(product.description)}
              lines={3}
              className="text-[13px] leading-relaxed text-muted-foreground"
            />
          )}

          <InfoSectionsDrawer sections={infoSections} />

          <div className="pt-4 border-t border-border">
            <RatingSection
              specific={product.product_id || id}
              sitioweb={store.slug || ""}
              productData={product}
            />
            <ProductSuggestions
              products={suggestions}
              sitioweb={store.slug || ""}
              currentCurrency={store.monedas}
              title={
                (initialProduct?.combos?.length ?? 0) > 0
                  ? "Queda bien con..."
                  : "Otros productos de esta tienda"
              }
            />
          </div>
        </div>
      </div>

      {currencyIsDisabled ? (
        mountBar(
          <div className="flex h-11 w-full items-center justify-center">
            <span className="text-[13px] font-medium text-muted-foreground">
              No disponible en {currentCurrency}
            </span>
          </div>,
        )
      ) : !product.for_sale ? (
        mountBar(
          <div className="flex h-11 w-full items-center justify-center">
            <span className="text-[13px] font-medium text-muted-foreground">
              No disponible para compra
            </span>
          </div>,
        )
      ) : effectiveStock > 0 ? (
        mountBar(
          <div className="flex w-full min-w-0 items-center gap-1.5">
            <div className="flex shrink-0 items-center gap-0.5 rounded-full bg-secondary px-1 py-1 [&_button]:size-9">
              <EclipseQtyButton
                onClick={() => setCountAddCart((c) => c - 1)}
                disabled={countAddCart === 0}
                icon={<Minus className="w-3.5 h-3.5" />}
                ariaLabel="Disminuir cantidad"
              />
              <span className="eclipse-title w-6 text-center text-base font-bold text-foreground">
                {countAddCart}
              </span>
              <EclipseQtyButton
                onClick={() => setCountAddCart((c) => c + 1)}
                disabled={
                  !!store.stock_enabled && countAddCart >= availableStock
                }
                icon={<Plus className="w-3.5 h-3.5" />}
                ariaLabel="Aumentar cantidad"
              />
            </div>
            <button
              type="button"
              disabled={
                !currentSelectionValid ||
                (store.stock_enabled && availableStock < countAddCart) ||
                (countAddCart === 0 && currentCartQuantity === 0)
              }
              onClick={() => {
                if (isAdding) return;
                setIsAdding(true);
                handleToCart({
                  ...product,
                  selected_variant: {
                    ...activeVariant,
                    Cant: countAddCart,
                  } as ProductVariant,
                });
                setTimeout(() => setIsAdding(false), 1500);
              }}
              className={[
                "bg-product h-11 min-w-0 flex-1 rounded-full px-3 text-[13px] font-semibold whitespace-nowrap",
                "flex items-center justify-center gap-1.5 transition duration-300 active:scale-[0.98]",
                showSuccess
                  ? "bg-emerald-600 text-white"
                  : isColorLight(productColor)
                    ? "text-black"
                    : "text-white",
                (store.stock_enabled && availableStock < countAddCart) ||
                (countAddCart === 0 && currentCartQuantity === 0)
                  ? "opacity-40 cursor-not-allowed"
                  : "",
              ].join(" ")}
              aria-live="polite"
            >
              {showSuccess ? (
                <>
                  <Check className="w-4 h-4" />
                  {feedbackMessage}
                </>
              ) : countAddCart === 0 && currentCartQuantity > 0 ? (
                "Quitar del pedido"
              ) : (
                <>
                  <span className="truncate">
                    {currentCartQuantity > 0 ? "Actualizar" : "Agregar"} · $
                    {formatAmount(
                      (effectivePrice +
                        (product.selected_variant?.packaging || 0)) *
                        countAddCart,
                    )}
                  </span>
                  <span className="hidden text-[11px] opacity-70 sm:inline">
                    {currentCurrency}
                  </span>
                </>
              )}
            </button>
          </div>,
        )
      ) : store.feature_flags?.stock_alerts === true ? (
        <StockAlertButton
          productId={product.product_id}
          variantId={product.selected_variant.id}
          variant="full"
        />
      ) : (
        <span className="text-sm text-muted-foreground">Producto agotado</span>
      )}
    </main>
  );
}
// helper fuera del componente
const pickInitialVariant = (variants: ProductVariant[]) =>
  variants.length === 1
    ? variants[0]
    : (variants.find((v) => v.default_variant && (v.stock ?? 0) > 0) ??
      variants.find((v) => (v.stock ?? 0) > 0) ??
      variants.find((v) => v.default_variant) ??
      variants[0]);
