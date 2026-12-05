import React from "react";
import { Metadata } from "next";
import { buildShopMetadata } from "@/lib/seo/shopMeta";
import StoreSalesAgent from "@/components/catalogo_UI/General/StoreSalesAgent";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ shop: string }>;
}): Promise<Metadata> {
  const { shop } = await params;

  return await buildShopMetadata(shop, "RouAi", {
    path: "/rou-ai",
    description:
      "RouAi, Agente de ventas y atencion al cliente impulsado con Inteligencia Artificial",
    noindex: true,
  });
}
export default function page() {
  return <StoreSalesAgent />;
}
