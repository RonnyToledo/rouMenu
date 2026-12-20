import type { Metadata } from "next";
import { createPublicSupabaseClient } from "@/lib/core/supabase-server";
import { logoApp } from "../core/image";
import { SITE_URL } from "./siteMeta";
import { normalizePublicStoreListItem } from "@/lib/store/public-stores";

const supabase = createPublicSupabaseClient();

function trimToLength(s: string, max = 155) {
  if (!s) return "";
  if (s.length <= max) return s;

  const cut = s.slice(0, max);
  const lastSpace = cut.lastIndexOf(" ");

  return (lastSpace > 20 ? cut.slice(0, lastSpace) : cut).trim() + "...";
}

function looksLikeProperName(name?: string) {
  if (!name) return false;

  const trimmed = name.trim();
  const words = trimmed.split(/\s+/);
  const firstIsCapital = /^[A-ZÁÉÍÓÚÑ]/.test(trimmed);

  return firstIsCapital || words.length > 1;
}

/**
 * buildShopMetadata
 *
 * @param shop - slug de la tienda en stores.slug
 * @param pageName - nombre de la ruta/sección (ej. "Blog", "Productos")
 * @param opts - opciones adicionales de metadata
 */
export async function buildShopMetadata(
  shop: string,
  pageName?: string,
  opts?: {
    siteName?: string;
    forceProperName?: boolean | null;
    imageFallback?: string;
    maxTitleLength?: number;
    path?: string;
    title?: string;
    description?: string;
    noindex?: boolean;
  },
): Promise<Metadata> {
  const siteName = opts?.siteName ?? "RouMenu";
  const maxTitleLength = opts?.maxTitleLength ?? 60;
  const fallbackImage = opts?.imageFallback ?? logoApp;

  if (!shop) {
    return {
      title: siteName,
      description: `${siteName} conecta personas con negocios locales, tiendas, productos y servicios.`,
      robots: {
        index: false,
        follow: false,
      },
    };
  }

  try {
    const { data: siteRaw, error } = await supabase
      .from("stores")
      .select(
        "UUID:id_uuid,name,sitioweb:slug,parrrafo:description,urlPoster:poster_url,tipo:category_type,verified",
      )
      .eq("slug", shop)
      .maybeSingle();

    if (error) throw error;
    if (!siteRaw) throw new Error("Store not found");

    const site = normalizePublicStoreListItem(
      siteRaw as Record<string, unknown>,
    );

    const name = (site?.name ?? shop).trim();

    const summary =
      typeof siteRaw.parrrafo === "string" ? siteRaw.parrrafo.trim() : "";

    const image = site?.urlPoster ?? fallbackImage;

    const isProper = opts?.forceProperName ?? looksLikeProperName(name);

    const pageLabel = pageName?.trim();

    const subject = pageLabel
      ? `${pageLabel} de ${name}`
      : isProper
        ? `${name} | Catálogo digital`
        : `Catálogo digital de ${name}`;

    const title = trimToLength(
      `${opts?.title ?? subject} | ${siteName}`,
      maxTitleLength,
    );

    const defaultDesc = pageLabel
      ? `${pageLabel} de ${name}. ${
          summary ||
          `Descubre en RouMenu información, productos, servicios y novedades de ${name}.`
        }`
      : summary
        ? `Descubre ${name} en RouMenu. ${summary}`
        : `Explora el catálogo digital de ${name} en RouMenu: conoce sus productos, servicios, novedades y cómo contactar con el negocio.`;

    const description = trimToLength(opts?.description ?? defaultDesc, 155);

    const routePath = opts?.path ?? "";

    const canonical = `${SITE_URL}/t/${encodeURIComponent(shop)}${routePath}`;

    const metadata: Metadata = {
      title,
      description,
      metadataBase: new URL(SITE_URL),
      applicationName: siteName,

      keywords: [
        name,
        site?.tipo,
        pageLabel,
        "negocio local",
        "catálogo digital",
        "productos y servicios",
        "RouMenu",
      ].filter((keyword): keyword is string => Boolean(keyword)),

      alternates: {
        canonical,
      },

      openGraph: {
        title,
        description,
        url: canonical,
        siteName,
        images: [
          {
            url: image,
            width: 1200,
            height: 630,
            alt: `${name} — ${siteName}`,
          },
        ],
        type: "website",
        locale: "es_ES",
      },

      twitter: {
        card: "summary_large_image",
        title,
        description,
        images: [image],
      },

      robots: {
        index: !opts?.noindex,
        follow: !opts?.noindex,
        googleBot: {
          index: !opts?.noindex,
          follow: !opts?.noindex,
          "max-image-preview": "large",
          "max-snippet": -1,
          "max-video-preview": -1,
        },
      },
    };

    return metadata;
  } catch (err) {
    console.error("buildShopMetadata error:", err);

    return {
      title: `${siteName} — Error`,
      description: "No se pudieron cargar los metadatos del sitio.",
      robots: {
        index: false,
        follow: false,
      },
    };
  }
}
