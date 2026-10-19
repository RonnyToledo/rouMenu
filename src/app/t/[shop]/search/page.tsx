import React from "react";
import SearchPage from "@/components/catalogo_UI/Search/SearchPage";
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
      "Busca productos y servicios disponibles en este catálogo. Encuentra opciones, consulta detalles y contacta directamente con el negocio.",
    noindex: true,
  });
}
export default function page() {
  return <SearchPage />;
}
