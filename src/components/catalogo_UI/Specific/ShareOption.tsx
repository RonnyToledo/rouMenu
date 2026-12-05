import { cn } from "@/lib/utils";
import React from "react";

export function ShareOption({
  label,
  icon,
  color,
  inverse,
  onClick,
  className = "",
}: {
  label: string;
  icon: React.ReactNode;
  color: string;
  inverse?: boolean;
  className?: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex w-18 shrink-0 flex-col items-center gap-2 text-center transition-transform active:scale-95",
        className,
      )}
    >
      <span
        className={`flex size-12 shrink-0 items-center justify-center rounded-2xl ${color} ${
          inverse ? "text-primary-foreground" : ""
        }`}
      >
        {icon}
      </span>

      <span className="w-full text-[11px] leading-4 text-muted-foreground">
        {label}
      </span>
    </button>
  );
}
