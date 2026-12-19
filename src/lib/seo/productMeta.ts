import type { Metadata } from "next";
import { cache } from "react";
import { createPublicSupabaseClient } from "@/lib/core/supabase-server";
import { logoApp } from "@/lib/core/image";
import { SITE_URL } from "./siteMeta";
import { normalizePublicStoreListItem } from "@/lib/store/public-stores";

const supabase = createPublicSupabaseClient();

type BuildOpts = {
  siteName?: string;
  canonicalBase?: string;
  imageFallback?: string;
  maxTitleLength?: number;
  maxDescriptionLength?: number;
};

function trimToLength(s = "", max = 155) {
  if (!s) return "";
  if (s.length <= max) return s;

  const cut = s.slice(0, max);
  const lastSpace = cut.lastIndexOf(" ");

  return (lastSpace > 20 ? cut.slice(0, lastSpace) : cut).trim() + "...";
}

async function buildProductMetadataUncached(
  shop: string,
  productId: string,
  opts?: BuildOpts,
): Promise<Metadata & { jsonLd?: unknown }> {
  const siteName = opts?.siteName ?? "RouMenu";
  const canonicalBase = (opts?.canonicalBase ?? SITE_URL).replace(/\/$/, "");

  const imageFallback = opts?.imageFallback ?? logoApp;
  const maxTitleLength = opts?.maxTitleLength ?? 70;
  const maxDescLength = opts?.maxDescriptionLength ?? 155;

  if (!shop || !productId) {
    return {
      title: siteName,
      description: `${siteName} — catálogos y productos.`,
      robots: {
        index: false,
        follow: false,
      },
    } as Metadata;
  }

  try {
    // 1. Obtener tienda mediante su slug canónico.
    const { data: storeRaw, error: errStore } = await supabase
      .from("stores")
      .select("UUID:id_uuid,name,sitioweb:slug,urlPoster:poster_url,verified")
      .eq("slug", shop)
      .maybeSingle();

    if (errStore) throw errStore;
    if (!storeRaw) throw new Error("Store not found");

    const store = normalizePublicStoreListItem(
      storeRaw as Record<string, unknown>,
    );

    if (!store?.UUID) {
      throw new Error("Store has no valid canonical ID");
    }

    // 2. Producto + variantes + moneda.
    const { data: product, error: errProd } = await supabase
      .from("products")
      .select(
        `
          product_id,
          title,
          description,
          default_currency_id,
          monedas(*),
          product_variants(
            price,
            old_price,
            stock,
            image,
            default_variant
          )
        `,
      )
      .eq("product_id", productId)
      .eq("store_id", store.UUID)
      .maybeSingle();

    if (errProd) throw errProd;

    if (!product) {
      return {
        title: `${siteName} — Producto no encontrado`,
        description: "No se encontró el producto solicitado.",
        robots: {
          index: false,
          follow: false,
        },
      } as Metadata;
    }

    // 3. Seleccionar variante:
    // predeterminada con stock → cualquiera con stock →
    // predeterminada sin stock → primera variante.
    const variants = (product.product_variants ?? []) as Array<{
      price: number | null;
      old_price: number | null;
      stock: number | null;
      image: string | null;
      default_variant: boolean | null;
    }>;

    const selectedVariant =
      variants.find(
        (variant) => variant.default_variant && (variant.stock ?? 0) > 0,
      ) ??
      variants.find((variant) => (variant.stock ?? 0) > 0) ??
      variants.find((variant) => variant.default_variant) ??
      variants[0];

    // 4. Normalizar datos.
    const productTitle = (product.title ?? "").trim();
    const storeName = (store.name ?? "").trim() || shop;

    const rawTitle = `${productTitle} — ${storeName} | ${siteName}`;

    const title =
      rawTitle.length > maxTitleLength
        ? rawTitle.slice(0, maxTitleLength - 3) + "..."
        : rawTitle;

    const productSummary = (product.description ?? "").trim();

    const description = trimToLength(
      productSummary
        ? `${productSummary} Disponible en ${storeName}, a través de RouMenu.`
        : `Descubre ${productTitle} en el catálogo digital de ${storeName}. Consulta detalles, precio y disponibilidad en RouMenu.`,
      maxDescLength,
    );

    const image = selectedVariant?.image ?? store.urlPoster ?? imageFallback;

    const price = selectedVariant?.price ?? null;
    const stock = selectedVariant?.stock ?? 0;

    const canonical = `${canonicalBase}/t/${encodeURIComponent(shop)}/producto/${encodeURIComponent(productId)}`;

    // 5. Moneda.
    let currencyCode: string | undefined;

    try {
      const relation = product.monedas as unknown;

      if (Array.isArray(relation) && relation.length > 0) {
        const currencies = relation as Array<Record<string, unknown>>;

        const found = currencies.find((currency) =>
          Boolean((currency as { defecto?: boolean }).defecto),
        );

        const selected = (found ?? currencies[0]) as
          | Record<string, unknown>
          | undefined;

        currencyCode =
          typeof selected?.nombre === "string" ? selected.nombre : undefined;
      } else if (relation && typeof relation === "object") {
        const currency = relation as Record<string, unknown>;

        currencyCode =
          typeof currency.nombre === "string" ? currency.nombre : undefined;
      }
    } catch {
      currencyCode = undefined;
    }

    if (!currencyCode || /^\d+$/.test(currencyCode)) {
      currencyCode = "USD";
    }

    // 6. Disponibilidad Schema.org.
    const schemaAvailability =
      stock > 0
        ? "https://schema.org/InStock"
        : stock === 0
          ? "https://schema.org/OutOfStock"
          : undefined;

    // 7. OpenGraph + Twitter.
    const openGraph = {
      title,
      description,
      url: canonical,
      siteName,
      images: [
        {
          url: image,
          width: 1200,
          height: 630,
          alt: `${productTitle} — ${storeName}`,
        },
      ],
      type: "website" as const,
      locale: "es_ES",
    };

    const twitter = {
      card: "summary_large_image" as const,
      title,
      description,
      images: [image],
    };

    // 8. JSON-LD.
    const productJsonLd: Record<string, unknown> = {
      "@context": "https://schema.org/",
      "@type": "Product",
      name: productTitle,
      image: [image],
      description,
      sku: product.product_id ?? undefined,
      brand: {
        "@type": "Organization",
        name: storeName,
      },
    };

    if (price != null) {
      productJsonLd.offers = {
        "@type": "Offer",
        url: canonical,
        price: String(price),
        priceCurrency: currencyCode,
        availability: schemaAvailability,
      };
    }

    return {
      title,
      description,
      metadataBase: new URL(canonicalBase),
      applicationName: siteName,

      keywords: [
        productTitle,
        storeName,
        "comprar",
        "precio",
        "disponibilidad",
        "RouMenu",
      ],

      alternates: {
        canonical,
      },

      openGraph,
      twitter,

      robots: {
        index: true,
        follow: true,
      },

      jsonLd: productJsonLd,
    } as Metadata & { jsonLd?: unknown };
  } catch (err) {
    console.error("buildProductMetadata error:", err);

    return {
      title: `${siteName} — Error`,
      description: "Ocurrió un error al generar los metadatos del producto.",
      robots: {
        index: false,
        follow: false,
      },
    } as Metadata;
  }
}

export const buildProductMetadata = cache(buildProductMetadataUncached);
