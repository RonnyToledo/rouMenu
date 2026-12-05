import React from "react";
import { Metadata } from "next";
import { buildProductMetadata } from "@/lib/seo/productMeta";
import { JsonLd } from "@/components/seo/JsonLd";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ shop: string; id: string }>;
}): Promise<Metadata> {
  const { shop, id } = await params;
  const { jsonLd, ...metadata } = await buildProductMetadata(shop, id);
  void jsonLd;
  return metadata;
}

export default async function RootLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ shop: string; id: string }>;
}) {
  const { shop, id } = await params;
  const { jsonLd } = await buildProductMetadata(shop, id);

  return (
    <>
      <JsonLd data={jsonLd} />
      {children}
    </>
  );
}
