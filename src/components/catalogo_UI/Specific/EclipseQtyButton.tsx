import React from "react";

export default function EclipseQtyButton({
  onClick,
  disabled,
  icon,
  ariaLabel,
}: {
  onClick: () => void;
  disabled: boolean;
  icon: React.ReactNode;
  ariaLabel?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={ariaLabel}
      className={[
        "w-10 h-10 rounded-full flex items-center justify-center text-foreground transition duration-200",
        "hover:bg-background active:scale-90",
        disabled ? "opacity-30 cursor-not-allowed" : "",
      ].join(" ")}
    >
      {icon}
    </button>
  );
}
