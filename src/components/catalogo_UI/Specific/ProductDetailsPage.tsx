"use client";

import React, {
  useContext,
  useEffect,
  useLayoutEffect,
  useState,
  useRef,
  useMemo,
} from "react";
import { createPortal } from "react-dom";
import { MyContext } from "@/context/MyContext";
import { useCart, useCatalog, useCurrency } from "@/context/domainContexts";
import type {
  Product as ProductInterface,
  ProductVariant,
} from "@/types/domains/catalog";
import RatingSection from "./RatingSection";
import { notFound } from "next/navigation";
import { Minus, Plus, Check } from "lucide-react";
import { isNewProduct } from "../home/ProductUI/Product-Grid";
import {
  buildCartTitle,
} from "@/lib/cart/variantUtils";
import ProductSuggestions from "./ProductSuggestions";
import StockAlertButton from "@/components/catalogo_UI/General/StockAlertButton";
import { buildSuggestions } from "@/lib/cart/combosUtils";
import { isCurrencyDisabled } from "@/reducer/reducerGeneral";
import { formatAmount } from "@/lib/pricing/currency";

import {
  fixMojibake,
  isColorLight,
} from "./productDetailUtils";
import InfoSectionsDrawer from "./InfoSectionDrawer";
import EclipseQtyButton from "./EclipseQtyButton";
import ExpandableText from "../Specific/truncateText";
import ProductGallery from "./ProductGallery";
import ProductSummary from "./ProductSummary";
import { useProductVariants } from "@/hooks/useProductVariants";
import ProductVariantSelector from "./ProductVariantSelector";

export default function ProductDetailsPage({
  id,
  initialProductData,
  color,
}: {
  id: string;
  initialProductData: ProductInterface;
  color: string;
}) {
  const { store } = useContext(MyContext);
  const { getQuantity, setQuantity } = useCart();
  const { products: routeProducts, sourceProducts } = useCatalog();
  const { selectedCurrency } = useCurrency();
  const mainRef = useRef<HTMLDivElement>(null);

  // Slot del dock donde se monta la barra de compra (ver CatalogDock)
  const [dockSlot, setDockSlot] = useState<HTMLElement | null>(null);
  useLayoutEffect(() => {
    setDockSlot(document.getElementById("dock-buy-slot"));
  }, []);

  const initialProduct = useMemo(
    () =>
      routeProducts.find((obj) => obj.product_id === id) ?? initialProductData,
    [initialProductData, routeProducts, id],
  );

  const {
    visibleVariants,
    attrSelection,
    mode,
    setMode,
    activeVariant,
    hasRealVariants,
    hasSecondaryVariants,
    groupedAttributes,
    handleSelectDefault,
    handleAttrChange,
    currentSelectionValid,
  } = useProductVariants(initialProduct?.variants, id);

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
    return getQuantity(initialProduct.product_id, activeVariant.id ?? null);
  }, [getQuantity, initialProduct, activeVariant]);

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



  const handleToCart = (productToCart: ProductInterface) => {
    const sourceProduct = sourceProducts.find(
      (item) => item.product_id === productToCart.product_id,
    ) ?? productToCart;
    setQuantity(
      productToCart.product_id,
      productToCart.selected_variant?.id ?? null,
      productToCart.selected_variant?.Cant ?? 0,
      sourceProduct,
    );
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
  const currentCurrency =
    selectedCurrency?.nombre ||
    store.monedas.find((m) => m.id === product.default_currency_id)?.nombre ||
    "";
  const suggestions = useMemo(
    () => buildSuggestions(initialProduct, routeProducts),
    [initialProduct, routeProducts],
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
        <ProductGallery
          activeVariantId={activeVariant?.id}
          fallbackImage={product.selected_variant?.image}
          storePosterUrl={store.poster_url}
          galleryImages={galleryImages}
          productTitle={product.title || "Producto"}
          effectiveStock={effectiveStock}
          activeImageIndex={activeImageIndex}
          setActiveImageIndex={setActiveImageIndex}
          galleryRef={galleryRef}
        />
        <div className="min-w-0 space-y-3">
          <ProductSummary
            product={product}
            id={id}
            storeSlug={store.slug}
            tags={tags}
            activeVariantId={activeVariant?.id}
            currencyIsDisabled={currencyIsDisabled}
            currentCurrency={currentCurrency}
            effectivePrice={effectivePrice}
            effectiveOldPrice={effectiveOldPrice}
            discountPct={discountPct}
            cartTitle={cartTitle}
            infoSections={infoSections}
            links={links}
          />

          <ProductVariantSelector
            hasRealVariants={hasRealVariants}
            hasSecondaryVariants={hasSecondaryVariants}
            groupedAttributes={groupedAttributes}
            visibleVariants={visibleVariants}
            attrSelection={attrSelection}
            mode={mode}
            defaultVariantLabel={initialProduct?.selected_variant?.label || "Estándar"}
            onSelectDefault={handleSelectDefault}
            onModeChange={setMode}
            onAttributeChange={handleAttrChange}
          />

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
      ) : (
        <StockAlertButton
          productId={product.product_id}
          variantId={product.selected_variant.id}
          variant="full"
        />
      )}
    </main>
  );
}
