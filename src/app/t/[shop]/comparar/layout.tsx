import React from "react";
import { Metadata } from "next";
import { buildShopMetadata } from "@/lib/seo/shopMeta";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ shop: string }>;
}): Promise<Metadata> {
  const { shop } = await params;

  return await buildShopMetadata(shop, "Comparar productos", {
    path: "/comparar",
    noindex: true,
  });
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <main>{children}</main>;
}
