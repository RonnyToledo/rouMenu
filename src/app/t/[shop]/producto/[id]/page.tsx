import React from "react";
import ProductDetailsPage from "@/components/catalogo_UI/Specific/ProductDetailsPage";
import { RouteCatalogProvider } from "@/context/domainContexts";
import {
  getProductDetail,
  getPublicProductsByIds,
} from "@/lib/store/storeData";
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
  const item = await getProductDetail(shop, id);
  const productName = item?.title || id;
  const baseDesc =
    item?.description?.trim() ||
    `Descubre ${productName} en el catálogo digital. Consulta precio, disponibilidad y detalles.`;
  return buildShopMetadata(shop, "Producto", {
    description: `${productName}. ${baseDesc}`.trim().slice(0, 155),
    path: `/producto/${encodeURIComponent(id)}`,
  });
}

export default async function Page({
  params,
}: {
  params: Promise<{ shop: string; id: string }>;
}) {
  const { shop, id } = await params;
  const product = await getProductDetail(shop, id);
  if (!product) notFound();

  const related = await getPublicProductsByIds(
    shop,
    (product.combos ?? []).map((combo) => combo.product_id),
  );
  const initialColor =
    product.selected_variant?.color ||
    product.variants?.find((variant) => variant.color)?.color ||
    "";

  return (
    <RouteCatalogProvider key={shop + ":product:" + id} products={[product, ...related]}>
      <ProductDetailsPage
        id={id}
        initialProductData={product}
        color={initialColor}
      />
    </RouteCatalogProvider>
  );
}
