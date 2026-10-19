import React from "react";

export default function EclipseQtyButton({
  onClick,
  disabled,
  icon,
}: {
  onClick: () => void;
  disabled: boolean;
  icon: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={[
        "w-8 h-8 rounded-full flex items-center justify-center text-foreground transition-all duration-200",
        "hover:bg-background active:scale-90",
        disabled ? "opacity-30 cursor-not-allowed" : "",
      ].join(" ")}
    >
      {icon}
    </button>
  );
}
