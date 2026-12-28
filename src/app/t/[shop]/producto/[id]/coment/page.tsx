import React from "react";
import CommentsPage from "@/components/catalogo_UI/Specific/ComentProduct";
import { createPageMetadata } from "@/lib/seo/siteMeta";
import { getProductDetail } from "@/lib/store/storeData";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ shop: string; id: string }>;
}) {
  const { shop, id } = await params;
  return createPageMetadata({
    title: "Opiniones sobre el producto",
    description:
      "Consulta o comparte opiniones sobre este producto en el catálogo de RouMenu.",
    path: `/t/${encodeURIComponent(shop)}/producto/${encodeURIComponent(id)}/coment`,
    noindex: true,
  });
}

export default async function page({
  params,
}: {
  params: Promise<{ shop: string; id: string }>;
}) {
  const { shop, id } = await params;
  const product = await getProductDetail(shop, id);
  return <CommentsPage id={id} productData={product} />;
}
