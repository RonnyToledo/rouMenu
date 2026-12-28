"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Check } from "lucide-react";
import type { ProductVariant } from "@/types/domains/catalog";
import type { ProductVariantMode } from "@/hooks/useProductVariants";
import {
  capitalize,
  extractColorHex,
  isAttributeValueAvailable,
  isLightColor,
  normalizeAttrValue,
} from "@/lib/cart/variantUtils";

interface ProductVariantSelectorProps {
  hasRealVariants: boolean;
  hasSecondaryVariants: boolean;
  groupedAttributes: Record<string, unknown[]>;
  visibleVariants: ProductVariant[];
  attrSelection: Record<string, unknown>;
  mode: ProductVariantMode;
  defaultVariantLabel: string;
  onSelectDefault: () => void;
  onModeChange: (mode: ProductVariantMode) => void;
  onAttributeChange: (key: string, value: unknown) => void;
}

export default function ProductVariantSelector({
  hasRealVariants,
  hasSecondaryVariants,
  groupedAttributes,
  visibleVariants,
  attrSelection,
  mode,
  defaultVariantLabel,
  onSelectDefault,
  onModeChange,
  onAttributeChange,
}: ProductVariantSelectorProps) {
  return (
    <>
      {hasRealVariants && Object.keys(groupedAttributes).length > 0 && (
            <div className="space-y-4 pt-1">
              {hasSecondaryVariants && (
                <div className="space-y-4 pt-1">
                  <div className="relative flex items-center gap-1 bg-secondary border border-border rounded-full p-1 w-fit">
                    <button
                      type="button"
                      onClick={onSelectDefault}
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
                        {defaultVariantLabel}
                        {mode === "default" && (
                          <Check className="w-3.5 h-3.5" />
                        )}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onModeChange("custom")}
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
                                            onAttributeChange(attrKey, val)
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
                                          onAttributeChange(attrKey, val)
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
    </>
  );
}
