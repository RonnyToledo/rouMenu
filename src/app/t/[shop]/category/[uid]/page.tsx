import React from "react";
import Category from "@/components/catalogo_UI/Categorias/Category";
import { RouteCatalogProvider } from "@/context/domainContexts";
import { getPublicCatalogPage } from "@/lib/store/storeData";

export default async function Page({
  params,
}: {
  params: Promise<{ shop: string; uid: string }>;
}) {
  const { shop, uid } = await params;
  const result = await getPublicCatalogPage(shop, {
    categoryId: uid,
    page: 1,
    pageSize: 60,
  });
  return (
    <RouteCatalogProvider key={shop + ":category:" + uid} initialPage={result} shop={shop} categoryId={uid}>
      <Category categoria={uid} />
    </RouteCatalogProvider>
  );
}
