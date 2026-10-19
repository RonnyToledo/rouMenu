import React from "react";
import ProductDetailsPage from "@/components/catalogo_UI/Specific/ProductDetailsPage";
import { getProductDetail } from "@/lib/store/storeData";
import { notFound } from "next/navigation";
import { ColorExtracted } from "@/lib/colorExtracted";

export default async function page({
  params,
}: {
  params: Promise<{ shop: string; id: string }>;
}) {
  const { shop, id } = await params;
  const product = await getProductDetail(shop, id);

  const extractedColor = await ColorExtracted(
    product?.selected_variant.image || "",
    shop,
  );
  if (!product) notFound();

  return (
    <ProductDetailsPage
      id={id}
      initialProductData={product}
      color={extractedColor}
    />
  );
}
