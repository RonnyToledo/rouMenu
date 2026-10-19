import React from "react";
import {
  FileText,
  Beaker,
  Zap,
  Leaf,
  Info,
  Star,
  AlertTriangle,
  Package,
} from "lucide-react";

const ICON_MAP: Record<
  string,
  React.FC<{ size?: number; className?: string }>
> = {
  FileText,
  Beaker,
  Zap,
  Leaf,
  Info,
  Star,
  AlertTriangle,
  Package,
};

export default function SectionIcon({
  name,
  size = 16,
  className,
}: {
  name?: string;
  size?: number;
  className?: string;
}) {
  const Comp = ICON_MAP[name ?? ""] ?? Info;
  return <Comp size={size} className={className} />;
}
