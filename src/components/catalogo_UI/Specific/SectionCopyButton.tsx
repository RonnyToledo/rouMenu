"use client";

import React, { useState } from "react";
import { Copy } from "lucide-react";
import { sileo } from "sileo";

export default function SectionCopyButton({
  title,
  content,
}: {
  title: string;
  content: string;
}) {
  const [busy, setBusy] = useState(false);

  const handleClick = () => {
    setBusy(true);
    const text = [title, content].filter(Boolean).join("\n\n");
    sileo.promise(navigator.clipboard.writeText(text), {
      loading: { title: "Copiando..." },
      success: () => ({
        title: "Información copiada",
        description: "La información ha sido copiada al portapapeles.",
      }),
      error: () => ({
        title: "Error",
        description: "Error copiando información",
      }),
    });
    setBusy(false);
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={busy}
      aria-disabled={busy}
      aria-label="Copiar sección"
      className="text-muted-foreground bg-radial from-product/20 to-transparent hover:underline flex size-9 shrink-0 items-center justify-center rounded-full"
    >
      <Copy className="size-4" />
    </button>
  );
}
