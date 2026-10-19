import React from "react";
import CarritoPage from "@/components/catalogo_UI/Carrito/CarritoPage";
import { Metadata } from "next";
import { buildShopMetadata } from "@/lib/seo/shopMeta";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ shop: string }>;
}): Promise<Metadata> {
  const { shop } = await params;

  return await buildShopMetadata(shop, "Carrito de compras", {
    path: "/carrito",
    noindex: true,
  });
}
export default function page() {
  return (
    <div>
      <CarritoPage />
    </div>
  );
}
