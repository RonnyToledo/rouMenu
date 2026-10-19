import { MapPin } from "lucide-react";

type StorePinProps = {
  dragging?: boolean;
};

export default function StorePin({ dragging = false }: StorePinProps) {
  return (
    <span
      aria-hidden="true"
      className={`relative grid size-10 place-items-center transition-transform ${dragging ? "scale-110" : ""}`}
    >
      <MapPin className="size-10 fill-foreground text-background drop-shadow-md" />
      <span className="absolute top-4 size-2.5 rounded-full bg-background" />
    </span>
  );
}
