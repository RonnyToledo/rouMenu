// lib/siteMeta.ts
import { Metadata } from "next";
import { BannerApp } from "@/lib/core/image";

export const SITE_URL = "https://roumenu.vercel.app";
const SITE_NAME = "RouMenu";
const DEFAULT_IMAGE = BannerApp;
const DEFAULT_KEYWORDS = [
  "RouMenu",
  "negocios locales",
  "tiendas en Cuba",
  "productos y servicios",
  "catálogo digital",
];

type PageMetadataOptions = {
  title: string;
  description: string;
  path: string;
  image?: string;
  imageAlt?: string;
  keywords?: string[];
  noindex?: boolean;
  type?: "website" | "article";
};

type SiteMetaOpts = {
  siteName?: string; // nombre de la marca (por defecto "rouMenu")
  pageTitle?: string; // titulo especifico de la página (p.ej. "Inicio", "Blog")
  titleSuffix?: string; // texto al final del título (p.ej. "— rouMenu") si no usas siteName
  description?: string; // descripción meta
  image?: string; // imagen principal para OG/Twitter
  url?: string; // URL canónica base (p.ej. https://roumenu.vercel.app)
  path?: string; // ruta específica (p.ej. "/blog"), añadida a url para canonical
  locale?: string; // p.ej. "es_ES"
  language?: string; // p.ej. "es-ES"
  twitterHandle?: string; // p.ej. "@roumenu"
  keywords?: string[]; // palabras clave (opcional)
  robots?: { index?: boolean; follow?: boolean };
};

function trimToLength(s = "", max = 155) {
  if (!s) return "";
  if (s.length <= max) return s;
  const cut = s.slice(0, max);
  const lastSpace = cut.lastIndexOf(" ");
  return (lastSpace > 20 ? cut.slice(0, lastSpace) : cut).trim() + "...";
}

export function createPageMetadata({
  title,
  description,
  path,
  image = DEFAULT_IMAGE,
  imageAlt = `${SITE_NAME} — descubre negocios, tiendas y productos`,
  keywords = [],
  noindex = false,
  type = "website",
}: PageMetadataOptions): Metadata {
  const pageTitle = title.includes(SITE_NAME)
    ? title
    : `${title} | ${SITE_NAME}`;
  const canonical = new URL(path, SITE_URL).toString();
  const cleanDescription = trimToLength(description);

  return {
    metadataBase: new URL(SITE_URL),
    title: pageTitle,
    description: cleanDescription,
    applicationName: SITE_NAME,
    authors: [{ name: SITE_NAME, url: SITE_URL }],
    creator: SITE_NAME,
    publisher: SITE_NAME,
    category: "business",
    keywords: [...DEFAULT_KEYWORDS, ...keywords],
    alternates: { canonical },
    openGraph: {
      type,
      locale: "es_ES",
      url: canonical,
      siteName: SITE_NAME,
      title: pageTitle,
      description: cleanDescription,
      images: [{ url: image, width: 1200, height: 630, alt: imageAlt }],
    },
    twitter: {
      card: "summary_large_image",
      site: "@roumenu",
      creator: "@roumenu",
      title: pageTitle,
      description: cleanDescription,
      images: [image],
    },
    robots: {
      index: !noindex,
      follow: !noindex,
      googleBot: {
        index: !noindex,
        follow: !noindex,
        "max-image-preview": "large",
        "max-snippet": -1,
        "max-video-preview": -1,
      },
    },
  };
}

export async function buildSiteMetadata(
  opts: SiteMetaOpts = {},
): Promise<Metadata & { jsonLd?: unknown }> {
  const siteName = opts.siteName ?? SITE_NAME;
  const baseUrl = (opts.url ?? SITE_URL).replace(/\/$/, "");
  const path = opts.path ? `/${opts.path.replace(/^\//, "")}` : "";
  const canonical = `${baseUrl}${path}`;
  const pageTitle = (opts.pageTitle ?? "").trim();
  const titleSuffix = opts.titleSuffix ?? `| ${siteName}`;

  // Title: si hay pageTitle usar "pageTitle — siteName" ó "siteName" si no
  const title = pageTitle ? `${pageTitle} ${titleSuffix}` : siteName;
  const description = trimToLength(
    opts.description ??
      `${siteName} — crea, administra y comparte catálogos digitales para restaurantes, tiendas y negocios.`,
    155,
  );

  const image = opts.image ?? DEFAULT_IMAGE;

  const locale = opts.locale ?? "es_ES";
  const language = opts.language ?? "es-ES";
  const twitterHandle = opts.twitterHandle;

  const robots = {
    index: opts.robots?.index ?? true,
    follow: opts.robots?.follow ?? true,
  };

  // JSON-LD: Organization + WebSite
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${baseUrl}/#organization`,
        name: siteName,
        url: baseUrl,
        sameAs: [], // puedes añadir redes sociales si las tienes
        logo: {
          "@type": "ImageObject",
          url: image,
        },
      },
      {
        "@type": "WebSite",
        "@id": `${baseUrl}/#website`,
        url: baseUrl,
        name: pageTitle ? `${pageTitle} — ${siteName}` : siteName,
        description,
        inLanguage: language,
        publisher: {
          "@id": `${baseUrl}/#organization`,
        },
      },
    ],
  };

  const metadata: Metadata = {
    metadataBase: new URL(baseUrl),
    title,
    description,
    applicationName: siteName,
    authors: [{ name: siteName, url: baseUrl }],
    creator: siteName,
    publisher: siteName,
    category: "business",
    keywords: [...DEFAULT_KEYWORDS, ...(opts.keywords ?? [])],
    alternates: { canonical },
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
          alt: `${siteName} — ${pageTitle || "descubre negocios y productos"}`,
        },
      ],
      locale,
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      site: twitterHandle ?? "@roumenu",
      creator: twitterHandle ?? "@roumenu",
      title,
      description,
      images: [image],
    },
    robots: {
      index: robots.index,
      follow: robots.follow,
      googleBot: {
        index: robots.index,
        follow: robots.follow,
        "max-image-preview": "large",
        "max-snippet": -1,
        "max-video-preview": -1,
      },
    },
  };

  // adjuntamos jsonLd como campo adicional para que el caller pueda inyectarlo donde prefiera
  return { ...(metadata as Metadata), jsonLd };
}
