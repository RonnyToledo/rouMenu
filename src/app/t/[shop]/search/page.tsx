import React from "react";
import KnowledgeSearchPage from "@/components/catalogo_UI/Search/KnowledgeSearchPage";
import { Metadata } from "next";
import { buildShopMetadata } from "@/lib/seo/shopMeta";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ shop: string }>;
}): Promise<Metadata> {
  const { shop } = await params;

  return await buildShopMetadata(shop, "Buscar en el catálogo", {
    path: "/search",
    description:
      "Busca productos, características, variantes y todo el contenido público de esta tienda.",
    noindex: true,
  });
}

export default async function Page({
  params,
}: {
  params: Promise<{ shop: string }>;
}) {
  const { shop } = await params;
  return <KnowledgeSearchPage shop={shop} />;
}
