"use client";
import React, { useEffect, useMemo, useState } from "react";
import { Check, Copy, Link2, Share2 } from "lucide-react";
import { FaWhatsapp, FaInstagram, FaFacebookF } from "react-icons/fa6";
import { ResponsiveDrawer } from "@/components/ui/responsive-drawer";
import { DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { ResponsiveDrawerContent } from "@/components/ui/responsive-drawer";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { InfoSections } from "@/types/InitialStatus";
import { ShareOption } from "./ShareOption";
import { cn } from "@/lib/utils";
import { useIsMobile } from "@/hooks/use-mobile";
type ShareFields = {
  image: boolean;
  name: boolean;
  descripcion: boolean;
  price: boolean;
  sections: boolean;
};

type ShareMode = "simple" | "completo" | "personalizado";

// "Simple" = lo mínimo para que se entienda de qué producto se trata.
// "Completo" = todo marcado (estado inicial).
const FIELD_PRESETS: Record<
  Exclude<ShareMode, "personalizado">,
  ShareFields
> = {
  simple: {
    image: true,
    name: true,
    descripcion: false,
    price: true,
    sections: false,
  },
  completo: {
    image: true,
    name: true,
    descripcion: true,
    price: true,
    sections: true,
  },
};

const FIELD_OPTIONS: { key: keyof ShareFields; label: string }[] = [
  { key: "image", label: "Imagen" },
  { key: "name", label: "Nombre" },
  { key: "descripcion", label: "Descripción" },
  { key: "price", label: "Precio" },
  { key: "sections", label: "Secciones" },
];

export default function ShareProductDrawer({
  title,
  descripcion,
  price,
  oldPrice,
  currency,
  image,
  url,
  sections,
}: {
  title: string;
  descripcion?: string;
  price: number;
  oldPrice?: number;
  currency?: string;
  image?: string;
  url: string;
  // Info sections del producto (deben venir ya resueltas para la variante
  // activa, igual que `price`/`oldPrice`/`image`).
  sections?: InfoSections[];
}) {
  const [open, setOpen] = useState(false);
  const [shared, setShared] = useState("");
  const [resolvedUrl, setResolvedUrl] = useState(url);
  // Arranca en "completo" -> todos los campos marcados por defecto.
  const [mode, setMode] = useState<ShareMode>("completo");
  const [fields, setFields] = useState<ShareFields>(FIELD_PRESETS.completo);
  const isMobile = useIsMobile();
  const [imageFile, setImageFile] = useState<File | null>(null);

  useEffect(() => {
    if (!open || !image) return;
    let cancelled = false;
    fetch(image)
      .then((r) => r.blob())
      .then((b) => {
        if (!cancelled)
          setImageFile(
            new File([b], "producto.jpg", { type: b.type || "image/jpeg" }),
          );
      })
      .catch(() => setImageFile(null));
    return () => {
      cancelled = true;
    };
  }, [open, image]);

  const handleModeChange = (value: string) => {
    const nextMode = value as ShareMode;
    setMode(nextMode);
    // Al elegir un preset, pisamos la selección. "Personalizado" solo
    // habilita el checklist manual y respeta lo que ya estaba marcado.
    if (nextMode !== "personalizado") {
      setFields(FIELD_PRESETS[nextMode]);
    }
  };

  const toggleField = (field: keyof ShareFields) =>
    setFields((current) => ({ ...current, [field]: !current[field] }));

  const shareText = useMemo(() => {
    const priceLine =
      fields.price && price
        ? `Precio: $${price.toFixed(2)}${
            oldPrice && oldPrice > price
              ? ` (antes $${oldPrice.toFixed(2)})`
              : ""
          }${currency ? ` ${currency}` : ""}`
        : "";
    const lines = [
      fields.name ? title : "",
      fields.descripcion && descripcion ? descripcion : "",
      priceLine,
      fields.sections && sections?.length
        ? sections
            .filter((s) => s.label || s.content)
            .map((s) => [s.label, s.content].filter(Boolean).join("\n"))
            .join("\n\n")
        : "",
      resolvedUrl,
    ];
    return lines.filter(Boolean).join("\n\n");
  }, [
    fields,
    title,
    descripcion,
    price,
    oldPrice,
    currency,
    sections,
    resolvedUrl,
  ]);

  const handleOpen = () => {
    setResolvedUrl(new URL(url, window.location.origin).toString());
    setOpen(true);
  };

  const copyToClipboard = async (text: string, includeImage: boolean) => {
    try {
      if (includeImage && image) {
        const res = await fetch(image);
        const originalBlob = await res.blob();
        // createImageBitmap decodifica el Blob en memoria, sin pasar por una
        // petición de recurso de imagen (a diferencia de <img src="blob:...">,
        // que sí viola la CSP "img-src ... data: https:").
        const bitmap = await createImageBitmap(originalBlob);
        const pngBlob: Blob = await new Promise((resolve, reject) => {
          const canvas = document.createElement("canvas");
          canvas.width = bitmap.width;
          canvas.height = bitmap.height;
          canvas.getContext("2d")?.drawImage(bitmap, 0, 0);
          canvas.toBlob(
            (b) =>
              b ? resolve(b) : reject(new Error("no se pudo generar PNG")),
            "image/png",
          );
        });
        bitmap.close();
        await navigator.clipboard.write([
          new ClipboardItem({
            "image/png": pngBlob,
            "text/plain": new Blob([text], { type: "text/plain" }),
          }),
        ]);
      } else {
        await navigator.clipboard.write([
          new ClipboardItem({
            "text/plain": new Blob([text], { type: "text/plain" }),
          }),
        ]);
      }
      return true;
    } catch (err) {
      console.error("Error copiando al portapapeles:", err);
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch {
        return false;
      }
    }
  };

  const flash = (msg: string) => {
    setShared(msg);
    window.setTimeout(() => setShared(""), 2500);
  };

  // Devuelve true si el usuario compartió o canceló (no hay que hacer fallback)
  const nativeShare = async (): Promise<boolean> => {
    if (!navigator.share) return false;
    const data: ShareData = { title, text: shareText };
    if (
      fields.image &&
      imageFile &&
      navigator.canShare?.({ files: [imageFile] })
    ) {
      data.files = [imageFile];
    }
    try {
      await navigator.share(data);
      return true;
    } catch (err) {
      return (err as DOMException).name === "AbortError";
    }
  };

  const shareNative = async () => {
    if (await nativeShare()) return;
    const ok = await copyToClipboard(shareText, fields.image);
    flash(ok ? "Mensaje copiado" : "Error al copiar");
  };

  const sharePreset = async (
    dest: "whatsapp" | "instagram" | "facebook" | "link" | "text",
  ) => {
    switch (dest) {
      case "whatsapp":
        // Con imagen: hoja nativa (única forma de enviar la imagen). Sin imagen: wa.me
        if (fields.image && (await nativeShare())) return;
        window.open(
          `https://wa.me/?text=${encodeURIComponent(shareText)}`,
          "_blank",
          "noopener,noreferrer",
        );
        return;
      case "instagram":
        // Instagram no tiene intent web para Historias: hoja nativa o copiar
        if (await nativeShare()) return;
        flash(
          (await copyToClipboard(shareText, fields.image))
            ? "Copiado: pégalo en tu Historia de Instagram"
            : "Error al copiar",
        );
        return;
      case "facebook":
        window.open(
          `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(resolvedUrl)}`,
          "_blank",
          "noopener,noreferrer",
        );
        return;
      case "link":
        flash(
          (await copyToClipboard(resolvedUrl, false))
            ? "Enlace copiado"
            : "Error al copiar",
        );
        return;
      case "text":
        flash(
          (await copyToClipboard(shareText, fields.image))
            ? "Mensaje copiado"
            : "Error al copiar",
        );
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleOpen}
        aria-label="Compartir producto"
        className="text-product bg-radial from-product/20 to-transparent hover:underline flex items-center text-lg p-2.5! rounded-full"
      >
        <Share2 className="size-[1em]" />
      </button>

      <ResponsiveDrawer open={open} onOpenChange={setOpen}>
        <ResponsiveDrawerContent
          desktopHeight="content"
          className={cn(
            "flex flex-col  backdrop-blur-lg border-border p-3 transition-colors duration-300 bg-background",
            isMobile ? "pb-[calc(env(safe-area-inset-bottom)+0.75rem)]" : "p-4",
          )}
        >
          <div className="mx-auto max-h-[calc(80dvh-6rem)] w-full max-w-lg overflow-y-auto overscroll-contain px-5 pb-8 pt-2 md:max-h-full">
            <DrawerHeader className="px-0 pb-4">
              <div className="flex items-start justify-center gap-3">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
                    Comparte este producto
                  </p>
                  <DrawerTitle className="mt-1 text-lg font-semibold text-foreground">
                    Hazlo circular
                  </DrawerTitle>
                </div>
              </div>
            </DrawerHeader>

            <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
              <ShareOption
                label="WhatsApp"
                color="bg-[#25D366]"
                inverse
                icon={<FaWhatsapp className="size-5 text-[#dcefe2]" />}
                onClick={() => sharePreset("whatsapp")}
              />
              <ShareOption
                label="Instagram"
                color="bg-linear-to-tr from-yellow-500 via-pink-500 to-purple-600"
                icon={<FaInstagram className="size-5 text-[#f5e0df]" />}
                onClick={() => sharePreset("instagram")}
              />
              <ShareOption
                label="Facebook"
                color="bg-[#1877F2]"
                icon={<FaFacebookF className="size-5 text-[#dce6f6]" />}
                onClick={() => sharePreset("facebook")}
              />
              <ShareOption
                label="Copiar enlace"
                color="bg-muted"
                icon={<Link2 className="size-5" />}
                onClick={() => sharePreset("link")}
              />
              <ShareOption
                label="Copiar texto"
                color="bg-muted"
                icon={<Copy className="size-5" />}
                onClick={() => sharePreset("text")}
              />
              <ShareOption
                label="Compartir"
                color="bg-primary"
                inverse
                icon={<Share2 className="size-5" />}
                onClick={shareNative}
              />
            </div>

            <div className="my-6 h-px bg-border" />

            <div className="space-y-3">
              <p className="text-sm font-medium">¿Qué quieres incluir?</p>

              <Tabs value={mode} onValueChange={handleModeChange}>
                <TabsList className="h-11 w-full rounded-full bg-secondary">
                  <TabsTrigger
                    value="simple"
                    className="flex-1 rounded-full text-[13px] data-[state=active]:bg-foreground data-[state=active]:text-background"
                  >
                    Simple
                  </TabsTrigger>
                  <TabsTrigger
                    value="completo"
                    className="flex-1 rounded-full text-[13px] data-[state=active]:bg-foreground data-[state=active]:text-background"
                  >
                    Completo
                  </TabsTrigger>
                  <TabsTrigger
                    value="personalizado"
                    className="flex-1 rounded-full text-[13px] data-[state=active]:bg-foreground data-[state=active]:text-background"
                  >
                    Personalizado
                  </TabsTrigger>
                </TabsList>
              </Tabs>

              {mode === "personalizado" && (
                <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
                  {FIELD_OPTIONS.map(({ key, label }) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => toggleField(key)}
                      className={[
                        "flex min-h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-2 text-[13px] font-medium transition-colors",
                        fields[key]
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border text-foreground/70",
                      ].join(" ")}
                    >
                      {fields[key] && <Check className="size-3" />}
                      {label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="mt-5 rounded-2xl bg-muted p-4">
              <div className="flex items-center gap-2 text-xs font-medium">
                <Copy className="size-3.5" /> Vista previa del mensaje
              </div>
              <p className="mt-3 max-h-48 overflow-y-auto whitespace-pre-line text-sm leading-6 text-muted-foreground">
                {shareText}
              </p>
            </div>

            {shared && (
              <p className="mt-4 text-center text-sm text-[#52745b]">
                {shared}
              </p>
            )}
          </div>
        </ResponsiveDrawerContent>
      </ResponsiveDrawer>
    </>
  );
}
