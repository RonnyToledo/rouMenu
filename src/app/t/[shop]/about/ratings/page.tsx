import React from "react";
import CommentPage from "@/components/catalogo_UI/About/CommentPage";

import { Metadata } from "next";
import { buildShopMetadata } from "@/lib/seo/shopMeta";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ shop: string }>;
}): Promise<Metadata> {
  const { shop } = await params;

  return await buildShopMetadata(shop, "Opiniones de clientes", {
    path: "/about/ratings",
    description:
      "Consulta las opiniones de clientes sobre este negocio en RouMenu y conoce mejor la experiencia que ofrece.",
  });
}

export default function page() {
  return (
    <div>
      <CommentPage />
    </div>
  );
}
