export type DrawerView = "home" | "categories" | "coins";

export interface DrawerPanelProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  showState: DrawerView;
  setShowState: (view: DrawerView) => void;
  highlightCategoryId: string | null;
  onHighlightComplete: () => void;
}
