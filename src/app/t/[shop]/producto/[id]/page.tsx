import React from "react";
import ProductDetailsPage from "@/components/catalogo_UI/Specific/ProductDetailsPage";
import { getProductDetail } from "@/lib/store/storeData";
import { notFound } from "next/navigation";
import { buildShopMetadata } from "@/lib/seo/shopMeta";
import { Metadata } from "next";

export const revalidate = 300;

export function generateStaticParams() {
  return [];
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ shop: string; id: string }>;
}): Promise<Metadata> {
  const { shop, id } = await params;
  const product = await getProductDetail(shop, id);
  const productName = product?.title || id;
  const baseDesc =
    product?.description?.trim() ||
    `Descubre ${productName} en el catálogo digital. Consulta precio, disponibilidad y detalles.`;
  return buildShopMetadata(shop, "Producto", {
    description: `${productName}. ${baseDesc}`.trim().slice(0, 155),
    path: `/producto/${encodeURIComponent(id)}`,
  });
}

export default async function page({
  params,
}: {
  params: Promise<{ shop: string; id: string }>;
}) {
  const { shop, id } = await params;
  const product = await getProductDetail(shop, id);

  if (!product) notFound();

  // El color de énfasis ya viene predefinido en product_variants.color desde
  // el admin; rouMenu solo lo lee (con fallback a otra variante con color).
  const initialColor =
    product.selected_variant?.color ||
    product.variants?.find((variant) => variant.color)?.color ||
    "";

  return (
    <ProductDetailsPage
      id={id}
      initialProductData={product}
      color={initialColor}
    />
  );
}
