"use client";

import { type Dispatch, type RefObject, type SetStateAction } from "react";
import AppImage from "@/components/ui/AppImage";
import { BannerApp, logoApp } from "@/lib/core/image";
import { motion, AnimatePresence } from "framer-motion";
import StockPill from "./StockPill";

interface ProductGalleryProps {
  activeVariantId?: string | null;
  fallbackImage?: string | null;
  storePosterUrl?: string | null;
  galleryImages: string[];
  productTitle: string;
  effectiveStock: number;
  activeImageIndex: number;
  setActiveImageIndex: Dispatch<SetStateAction<number>>;
  galleryRef: RefObject<HTMLDivElement | null>;
}

export default function ProductGallery({
  activeVariantId,
  fallbackImage,
  storePosterUrl,
  galleryImages,
  productTitle,
  effectiveStock,
  activeImageIndex,
  setActiveImageIndex,
  galleryRef,
}: ProductGalleryProps) {
  return (
<div className="w-full lg:sticky lg:top-24">
  <AnimatePresence mode="wait">
    <motion.div
      key={activeVariantId ?? fallbackImage ?? "default-variant"}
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
            key={`${activeVariantId ?? "v"}-${index}-${img}`}
            className="relative h-full w-full shrink-0 snap-center"
          >
            <AppImage
              width={300}
              height={300}
              alt={`${productTitle || "Producto"}${galleryImages.length > 1 ? ` - imagen ${index + 1}` : ""}`}
              className="h-full w-full object-cover"
              src={[
                img,
                storePosterUrl || "",
                BannerApp,
                logoApp,
              ]}
              style={{
                filter: effectiveStock
                  ? "initial"
                  : "grayscale(1) opacity(0.65)",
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
  );
}
