"use client";

import React, {
  useContext,
  useEffect,
  useState,
  useRef,
  useCallback,
  useMemo,
} from "react";
import AppImage from "@/components/ui/AppImage";
import { MyContext } from "@/context/MyContext";
import {
  Product as ProductInterface,
  ProductVariant,
} from "@/types/InitialStatus";
import RatingSection from "./RatingSection";
import { notFound, useRouter } from "next/navigation";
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
import { isCurrencyDisabled } from "@/reducer/reducerGeneral";
import { formatAmount } from "@/lib/pricing/currency";

import { isColorLight, isSelectionValid } from "./productDetailUtils";
import InfoSectionsList from "./InfoSectionsList";
import ShareProductDrawer from "./ShareProductDrawer";
import ProductBreadcrumbs from "./ProductBreadcrumbs";
import StockPill from "./StockPill";
import EclipseTag from "./EclipseTag";
import EclipseQtyButton from "./EclipseQtyButton";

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
  const router = useRouter();
  const touchStartX = useRef<number>(0);
  const touchStartY = useRef<number>(0);
  const mainRef = useRef<HTMLDivElement>(null);

  const baseProducts = useMemo(
    () =>
      store.products.filter(
        (p) => !p.selected_variant || p.selected_variant.default === true,
      ),
    [store.products],
  );

  const initialProduct = useMemo(
    () =>
      initialProductData ?? store.products.find((obj) => obj.productId === id),
    [initialProductData, store.products, id],
  );

  const visibleVariants = useMemo(() => {
    if (!initialProduct?.variants) return [];
    return initialProduct.variants.filter((v) => v.visible !== false);
  }, [initialProduct]);

  const hasRealVariants = visibleVariants.length > 1;

  const [attrSelection, setAttrSelection] = useState<Record<string, unknown>>(
    () => {
      if (visibleVariants.length === 0) return {};

      let selectedVariant;

      if (visibleVariants.length === 1) {
        selectedVariant = visibleVariants[0];
      } else {
        selectedVariant =
          visibleVariants.find((v) => v.default && (v.stock ?? 0) > 0) ??
          visibleVariants.find(
            (v) => v.default_variant && (v.stock ?? 0) > 0,
          ) ??
          visibleVariants.find((v) => (v.stock ?? 0) > 0) ??
          visibleVariants.find((v) => v.default || v.default_variant) ??
          visibleVariants[0];
      }

      return selectedVariant ? getVisibleAttributes(selectedVariant) : {};
    },
  );

  useEffect(() => {
    if (visibleVariants.length === 0) return;

    let selectedVariant;

    if (visibleVariants.length === 1) {
      selectedVariant = visibleVariants[0];
    } else {
      selectedVariant =
        visibleVariants.find((v) => v.default && (v.stock ?? 0) > 0) ??
        visibleVariants.find((v) => v.default_variant && (v.stock ?? 0) > 0) ??
        visibleVariants.find((v) => (v.stock ?? 0) > 0) ??
        visibleVariants.find((v) => v.default || v.default_variant) ??
        visibleVariants[0];
    }

    if (selectedVariant) {
      setAttrSelection(getVisibleAttributes(selectedVariant));
    }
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

  const handleSelectDefault = () => {
    setAttrSelection({});
    setMode("default");
  };

  const initialCount = useMemo(() => {
    if (!initialProduct) return 0;
    const effectiveStock =
      activeVariant?.stock ?? initialProduct.selected_variant?.stock ?? 0;
    const effectiveCant = initialProduct.selected_variant?.Cant || 0;
    const availableStock = effectiveStock - effectiveCant;

    return store.stocks
      ? availableStock > 0
        ? 1
        : 0
      : effectiveStock > 0
        ? 1
        : 0;
  }, [initialProduct, activeVariant, store.stocks]);

  const [countAddCart, setCountAddCart] = useState<number>(initialCount);
  const [showSuccess, setShowSuccess] = useState(false);
  const [isAddingToCart, setIsAddingToCart] = useState(false);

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
    setIsAddingToCart(true);
    setTimeout(() => setIsAddingToCart(false), 800);
    dispatchStore({ type: "AddCart", payload: JSON.stringify(productToCart) });
    setShowSuccess(true);
    setTimeout(() => setShowSuccess(false), 2000);
    router.push(`/t/${store.sitioweb}`);
  };

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const handleSwipeStart = (e: React.TouchEvent<HTMLDivElement>) => {
    touchStartX.current = e.touches[0].clientX;
    touchStartY.current = e.touches[0].clientY;
  };

  const handleSwipeEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    const deltaX = e.changedTouches[0].clientX - touchStartX.current;
    const deltaY = e.changedTouches[0].clientY - touchStartY.current;
    if (Math.abs(deltaX) > 65 && Math.abs(deltaX) > Math.abs(deltaY)) {
      navigateToProduct(deltaX > 0 ? "previous" : "next");
    }
  };

  const navigateToProduct = useCallback(
    (direction: string) => {
      const currentIndex = baseProducts.findIndex((p) => p.productId === id);
      const newIndex =
        direction === "next"
          ? (currentIndex + 1) % baseProducts.length
          : (currentIndex - 1 + baseProducts.length) % baseProducts.length;
      const newProductId = baseProducts[newIndex]?.productId;
      if (!newProductId) return;
      const path = `/t/${store.sitioweb || ""}/producto/${newProductId}?direction=${direction}`;
      if (path.includes("undefined")) return;
      router.push(path);
    },
    [id, router, baseProducts, store.sitioweb],
  );

  useEffect(() => {
    const handleKeyPress = (event: KeyboardEvent) => {
      if (event.key === "ArrowLeft") navigateToProduct("previous");
      else if (event.key === "ArrowRight") navigateToProduct("next");
    };
    window.addEventListener("keydown", handleKeyPress);
    return () => window.removeEventListener("keydown", handleKeyPress);
  }, [navigateToProduct]);

  useEffect(() => {
    if (mainRef.current && color) {
      mainRef.current.style.setProperty("--product-color", color);
    }
  }, [color]);

  const links = useMemo(
    () => [
      { name: "Inicio", link: `/t/${store.sitioweb}` },
      {
        name:
          store?.categorias.find((obj) => obj.id === product?.caja)?.name || "",
        link: `/t/${store.sitioweb}/category/${product?.caja}`,
      },
      {
        name: product?.title || "",
        link: `/t/${store.sitioweb}/producto/${product?.productId}`,
      },
    ],
    [
      store.sitioweb,
      store.categorias,
      product?.caja,
      product?.title,
      product?.productId,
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
        product?.favorito && "Top",
        isNewProduct(product?.creado) && "Nuevo",
        ...(product?.caracteristicas || []),
      ]
        .flat()
        .filter(Boolean),
    [
      currencyIsDisabled,
      product?.selected_variant?.stock,
      product?.favorito,
      product?.creado,
      product?.caracteristicas,
    ],
  );

  if (!product) notFound();

  const effectivePrice =
    activeVariant?.price ?? product.selected_variant?.price ?? 0;
  const effectiveOldPrice =
    activeVariant?.old_price ?? product.selected_variant?.old_price ?? 0;
  const effectiveStock =
    activeVariant?.stock ?? product.selected_variant?.stock ?? 0;
  const availableStock = effectiveStock - (product.selected_variant?.Cant || 0);
  const cartTitle = buildCartTitle(
    product.title || "",
    activeVariant || undefined,
  );
  const currentSelectionValid = useMemo(
    () => isSelectionValid(visibleVariants, attrSelection),
    [visibleVariants, attrSelection],
  );
  const currentCurrency =
    store.monedas.find((m) => m.id === product.default_moneda)?.nombre || "";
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
    () => (product.info_sections ?? []).filter((s) => s.label || s.content),
    [product.info_sections],
  );

  return (
    <main
      ref={mainRef}
      className="eclipse-body flex flex-col items-start min-h-dvh"
      style={{ color: isColorLight(color) ? "#000" : "inherit" }}
    >
      <div className="w-full">
        <AnimatePresence mode="wait">
          <motion.div
            key={product.selected_variant?.image}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="relative overflow-hidden rounded-2xl m-2"
            style={{ aspectRatio: "1 / 1" }}
            onTouchStart={handleSwipeStart}
            onTouchEnd={handleSwipeEnd}
          >
            <AppImage
              key={`${product.productId}-${product.selected_variant?.image || ""}-${store.urlPoster || ""}`}
              width={300}
              height={300}
              alt={product.title || "Producto"}
              className="w-full h-full object-cover"
              src={[
                product.selected_variant?.image || "",
                store.urlPoster || "",
                BannerApp,
                logoApp,
              ]}
              style={{
                filter: effectiveStock
                  ? "initial"
                  : "grayscale(1) opacity(0.65)",
              }}
              onError={() => {
                dispatchStore({
                  type: "Add",
                  payload: {
                    ...store,
                    products: store.products.map((prod) =>
                      product.productId === prod.productId
                        ? { ...prod, image: "" }
                        : prod,
                    ),
                  },
                });
              }}
            />
            <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-[rgba(44,26,14,0.35)] via-transparent to-transparent" />
            <div className="absolute bottom-4 left-4">
              {effectiveStock ? (
                <StockPill inStock />
              ) : (
                <StockPill inStock={false} />
              )}
            </div>
            <div className="absolute bottom-4 right-4 flex gap-1.5">
              {[0, 1, 2].map((d) => (
                <div
                  key={d}
                  className="w-1.5 h-1.5 rounded-full"
                  style={{
                    background:
                      d === 1
                        ? "var(--color-primary)"
                        : "rgba(255,255,255,0.4)",
                  }}
                />
              ))}
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="w-full max-w-7xl mx-auto px-4 py-4 space-y-3 pb-28">
        <div className="flex justify-between gap-2">
          <ProductBreadcrumbs items={links} />
          <div className="flex items-center">
            <Link
              href={`/t/${store.sitioweb}/producto/${product.productId}/coment`}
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

        <div className="flex items-center justify-between">
          <div className="flex items-end gap-3">
            {currencyIsDisabled ? (
              <span className="text-sm font-medium text-muted-foreground">
                No disponible en {currentCurrency}
              </span>
            ) : (
              <>
                <span className="eclipse-title text-[32px] font-bold leading-none">
                  ${effectivePrice}
                </span>
                <span className="text-sm mb-1">{currentCurrency}</span>
                {effectiveOldPrice > effectivePrice && (
                  <>
                    <span className="text-sm text-rose-500 line-through mb-1">
                      ${effectiveOldPrice}
                    </span>
                    <span className="mb-1 text-[10px] font-semibold bg-rose-100 text-rose-600 px-2 py-0.5 rounded-full animate-pulse">
                      -{discountPct}% OFF
                    </span>
                  </>
                )}
              </>
            )}
          </div>
          <div className="flex gap-1">
            <ShareProductDrawer
              title={cartTitle}
              descripcion={product.descripcion || ""}
              price={effectivePrice}
              oldPrice={effectiveOldPrice}
              currency={currentCurrency}
              image={product.selected_variant?.image || logoApp}
              url={`/t/${encodeURIComponent(store.sitioweb || "")}/producto/${encodeURIComponent(product.productId || id)}`}
              sections={infoSections}
            />
          </div>
        </div>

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
                      {mode === "default" && <Check className="w-3.5 h-3.5" />}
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
                                    {normalizeAttrValue(attrSelection[attrKey])}
                                  </span>
                                )}
                              </div>
                              <div className="flex flex-wrap gap-2">
                                {values.map((val) => {
                                  const isSelected =
                                    normalizeAttrValue(
                                      attrSelection[attrKey],
                                    ) === normalizeAttrValue(val);
                                  const isAvailable = isAttributeValueAvailable(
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
                                        className={[
                                          "w-9 h-9 rounded-full transition-all duration-200 relative flex items-center justify-center",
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
                                        "px-4 py-1.5 rounded-full text-[12px] font-medium border transition-all duration-200",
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

        {(product.selected_variant?.embalaje || 0) > 0 && (
          <div className="flex items-center justify-between px-4 py-3 rounded-2xl border border-border">
            <div>
              <p className="text-[12px] font-semibold">Embalaje incluido</p>
              <p className="text-[11px]">
                ${product.selected_variant?.embalaje.toFixed(2)}{" "}
                {currentCurrency}
              </p>
            </div>
            <div className="w-8 h-8 rounded-full bg-emerald-50 flex items-center justify-center">
              <Check className="w-4 h-4 text-emerald-600" />
            </div>
          </div>
        )}

        {product.descripcion && (
          <p className="text-[13px] text-muted-foreground leading-relaxed line-clamp-2">
            {product.descripcion}
          </p>
        )}

        <InfoSectionsList sections={infoSections} />

        <div className="pt-4 border-t border-border">
          <RatingSection
            specific={product.productId || id}
            sitioweb={store.sitioweb || ""}
            productData={product}
          />
          <ProductSuggestions
            products={suggestions}
            sitioweb={store.sitioweb || ""}
            currentCurrency={store.monedas}
            title={
              (initialProduct?.combos?.length ?? 0) > 0
                ? "Queda bien con..."
                : "También te puede gustar"
            }
          />
        </div>
      </div>

      {currencyIsDisabled ? (
        <div className="fixed bottom-0 inset-x-0 z-30 px-4 pb-4 pt-2 pointer-events-none">
          <div className="mx-auto max-w-md pointer-events-auto">
            <div className="flex items-center justify-center gap-2 rounded-full bg-background/90 backdrop-blur-lg border border-border shadow-lg p-2 h-11">
              <span className="text-[13px] font-medium text-muted-foreground">
                No disponible en {currentCurrency}
              </span>
            </div>
          </div>
        </div>
      ) : effectiveStock > 0 ? (
        <div className="fixed bottom-0 inset-x-0 z-30 px-4 pb-4 pt-2 pointer-events-none">
          <div className="mx-auto max-w-md pointer-events-auto">
            <div className="flex items-center gap-2 rounded-full bg-background/90 backdrop-blur-lg border border-border shadow-lg p-2">
              <div className="flex items-center gap-0.5 bg-secondary rounded-full px-1 py-1 shrink-0">
                <EclipseQtyButton
                  onClick={() => setCountAddCart((c) => c - 1)}
                  disabled={countAddCart === 0}
                  icon={<Minus className="w-3.5 h-3.5" />}
                />
                <span className="eclipse-title text-base font-bold w-7 text-center text-foreground">
                  {countAddCart}
                </span>
                <EclipseQtyButton
                  onClick={() => setCountAddCart((c) => c + 1)}
                  disabled={!!store.stocks && countAddCart >= availableStock}
                  icon={<Plus className="w-3.5 h-3.5" />}
                />
              </div>
              <button
                type="button"
                disabled={
                  !currentSelectionValid ||
                  (store.stocks && availableStock < countAddCart) ||
                  countAddCart === 0
                }
                onClick={() => {
                  handleToCart({
                    ...product,
                    selected_variant: {
                      ...activeVariant,
                      Cant: countAddCart,
                    } as ProductVariant,
                  });
                }}
                className={[
                  "bg-product flex-1 h-11 rounded-full text-[13px] font-semibold transition-all duration-300",
                  "flex items-center justify-center gap-2 active:scale-[0.98]",
                  showSuccess
                    ? "bg-emerald-600 text-white"
                    : isColorLight(color)
                      ? "text-black"
                      : "text-white",
                  isAddingToCart ? "scale-95 opacity-80" : "",
                  (store.stocks && availableStock < countAddCart) ||
                  countAddCart === 0
                    ? "opacity-40 cursor-not-allowed"
                    : "",
                ].join(" ")}
              >
                {isAddingToCart ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Agregando...
                  </>
                ) : showSuccess ? (
                  <>
                    <Check className="w-4 h-4" />
                    ¡Agregado!
                  </>
                ) : (
                  <>
                    Agregar · $
                    {formatAmount(
                      (effectivePrice +
                        (product.selected_variant?.embalaje || 0)) *
                        countAddCart,
                    )}{" "}
                    {currentCurrency}
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      ) : (
        <StockAlertButton
          productId={product.productId}
          variantId={product.selected_variant.id}
          variant="full"
        />
      )}
    </main>
  );
}
