"use client";
import React, { useMemo, useState } from "react";
import { sileo } from "sileo";
import { Check, Copy, Link2, Share2 } from "lucide-react";
import { FaWhatsapp, FaInstagram, FaFacebookF } from "react-icons/fa6";
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { InfoSections } from "@/types/InitialStatus";
import { ShareOption } from "./ShareOption";
import { buildProductInfoText } from "./productDetailUtils";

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

  // Cuerpo de "info" reutilizable: precio + descripción + info sections.
  const infoText = useMemo(
    () =>
      buildProductInfoText({
        price,
        oldPrice,
        currency,
        descripcion,
        sections,
      }),
    [price, oldPrice, currency, descripcion, sections],
  );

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

  const shareNative = async () => {
    if (navigator.share) {
      try {
        if (fields.image && image && navigator.canShare) {
          const res = await fetch(image);
          const blob = await res.blob();
          const file = new File([blob], "producto.jpg", {
            type: blob.type || "image/jpeg",
          });
          if (navigator.canShare({ files: [file] })) {
            await navigator.share({ title, text: shareText, files: [file] });
            setShared("Compartido");
            return;
          }
        }
        await navigator.share({ title, text: shareText, url: resolvedUrl });
        setShared("Compartido");
      } catch (err) {
        console.error("Error compartiendo:", err);
      }
    } else {
      const ok = await copyToClipboard(shareText, fields.image);
      setShared(ok ? "Enlace copiado" : "Error al copiar");
    }
  };

  const sharePreset = async (destination: string) => {
    if (destination === "WhatsApp Status") {
      // wa.me solo abre un chat, no el compositor de Estado, así que la
      // única forma de garantizar que la imagen viaje es copiarla junto
      // con el texto para que el usuario la pegue en su Estado.
      const ok = await copyToClipboard(shareText, fields.image);
      setShared(ok ? "Copiado para tu Estado de WhatsApp" : "Error al copiar");
    } else if (destination === "Instagram Stories") {
      const ok = await copyToClipboard(shareText, fields.image);
      setShared(
        ok ? "Copiado para tu Historia de Instagram" : "Error al copiar",
      );
    } else if (destination === "Facebook Story") {
      window.open(
        `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(resolvedUrl)}`,
        "_blank",
        "noopener,noreferrer",
      );
    } else {
      const ok = await copyToClipboard(shareText, fields.image);
      setShared(ok ? "Enlace copiado" : "Error al copiar");
    }
  };

  const handleClick = (title: string, content: string) => {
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
  };

  return (
    <>
      <button
        type="button"
        onClick={handleOpen}
        aria-label="Compartir producto"
        className="text-product bg-radial from-product/20 to-transparent hover:underline flex items-center text-lg p-2! rounded-full"
      >
        <Share2 className="size-[1em]" />
      </button>

      <Drawer open={open} onOpenChange={setOpen}>
        <DrawerContent>
          <div className="mx-auto w-full max-w-lg px-5 pb-8 pt-2">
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

            <div className="flex space-x-1 overflow-auto scrollbar-none">
              <ShareOption
                className="shrink-0"
                label="WhatsApp Status"
                color="bg-[#25D366]"
                inverse
                icon={<FaWhatsapp className="size-5 text-[#dcefe2]" />}
                onClick={() => sharePreset("WhatsApp Status")}
              />
              <ShareOption
                className="shrink-0"
                label="Instagram Stories"
                color="bg-linear-to-tr from-yellow-500 via-pink-500 to-purple-600 font-semibold hover:opacity-95 transition-opacity"
                icon={<FaInstagram className="size-5 text-[#f5e0df]" />}
                onClick={() => sharePreset("Instagram Stories")}
              />
              <ShareOption
                className="shrink-0"
                label="Facebook Story"
                color="bg-[#1877F2]"
                icon={<FaFacebookF className="size-5 text-[#dce6f6]" />}
                onClick={() => sharePreset("Facebook Story")}
              />
              <ShareOption
                className="shrink-0"
                label="Copiar enlace"
                color="bg-muted"
                icon={<Link2 className="size-5" />}
                onClick={() => sharePreset("Copiar enlace")}
              />
              <ShareOption
                className="shrink-0"
                label="Copiar sección"
                color="bg-muted"
                icon={<Copy className="size-5" />}
                onClick={() => handleClick(title, infoText)}
              />
              <ShareOption
                className="shrink-0"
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
                <TabsList className="rounded-full bg-secondary w-full">
                  <TabsTrigger
                    value="simple"
                    className="flex-1 rounded-full text-xs data-[state=active]:bg-foreground data-[state=active]:text-background"
                  >
                    Simple
                  </TabsTrigger>
                  <TabsTrigger
                    value="completo"
                    className="flex-1 rounded-full text-xs data-[state=active]:bg-foreground data-[state=active]:text-background"
                  >
                    Completo
                  </TabsTrigger>
                  <TabsTrigger
                    value="personalizado"
                    className="flex-1 rounded-full text-xs data-[state=active]:bg-foreground data-[state=active]:text-background"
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
                        "flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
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
              <p className="mt-3 whitespace-pre-line text-sm leading-6 text-muted-foreground">
                {shareText}
              </p>
            </div>

            {shared && (
              <p className="mt-4 text-center text-sm text-[#52745b]">
                {shared}
              </p>
            )}
          </div>
        </DrawerContent>
      </Drawer>
    </>
  );
}
