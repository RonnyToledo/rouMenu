"use client";

import dynamic from "next/dynamic";
import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";
import type { DrawerView, DrawerPanelProps } from "./drawerTypes";

const DrawerPanel = dynamic(() => import("./DrawerPanel"), {
  ssr: false,
  loading: () => (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-x-0 bottom-6 z-[60] flex justify-center px-4"
    >
      <span className="rounded-full border border-border bg-background px-4 py-2 text-xs text-muted-foreground shadow-lg">
        Abriendo menú…
      </span>
    </div>
  ),
});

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
  if (!context) {
    throw new Error("useDrawer debe ser usado dentro de DrawerProvider");
  }
  return context;
}

export function DrawerProvider({ children }: { children: React.ReactNode }) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [hasOpened, setHasOpened] = useState(false);
  const [showState, setShowState] = useState<DrawerView>("home");
  const [highlightCategoryId, setHighlightCategoryId] = useState<string | null>(
    null,
  );

  const open = useCallback(() => {
    setHasOpened(true);
    setIsMenuOpen(true);
  }, []);
  const close = useCallback(() => setIsMenuOpen(false), []);
  const toggle = useCallback(() => {
    setHasOpened(true);
    setIsMenuOpen((previous) => !previous);
  }, []);
  const openToView = useCallback((view: DrawerView) => {
    setHasOpened(true);
    setShowState(view);
    setIsMenuOpen(true);
  }, []);
  const highlightCategory = useCallback((categoryId: string) => {
    setHasOpened(true);
    setShowState("categories");
    setIsMenuOpen(true);
    window.setTimeout(() => setHighlightCategoryId(categoryId), 300);
  }, []);
  const clearHighlight = useCallback(() => setHighlightCategoryId(null), []);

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

  const panelProps: DrawerPanelProps = {
    isOpen: isMenuOpen,
    onOpenChange: setIsMenuOpen,
    showState,
    setShowState,
    highlightCategoryId,
    onHighlightComplete: clearHighlight,
  };

  return (
    <DrawerContext.Provider value={value}>
      {children}
      {hasOpened ? <DrawerPanel {...panelProps} /> : null}
    </DrawerContext.Provider>
  );
}
