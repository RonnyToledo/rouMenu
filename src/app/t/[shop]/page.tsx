import React from "react";
import HomeContent from "@/components/catalogo_UI/home/HomeContent";
import { RouteCatalogProvider } from "@/context/domainContexts";
import { getPublicCatalogPage } from "@/lib/store/storeData";

export default async function Page({
  params,
}: {
  params: Promise<{ shop: string }>;
}) {
  const { shop } = await params;
  const result = await getPublicCatalogPage(shop, { page: 1, pageSize: 60 });
  return (
    <RouteCatalogProvider key={shop + ":home"} initialPage={result} shop={shop}>
      <HomeContent />
    </RouteCatalogProvider>
  );
}
