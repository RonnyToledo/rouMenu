import React from "react";
import MyProvider from "@/context/MyContext";
import { notFound } from "next/navigation";
import Unavailable from "@/components/catalogo_UI/General/Unavailable";
import type { Metadata } from "next";
import { buildShopMetadata } from "@/lib/seo/shopMeta";
import { getStorePublicContext } from "@/lib/store/storeData";
import { ShopMonitoringWrapper } from "@/components/ShopMonitoringWrapper";
import { LoadingScreen } from "@/components/catalogo_UI/General/LoadingScreen";
import { CatalogMain } from "@/components/catalogo_UI/General/CatalogMain";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ shop: string }>;
}): Promise<Metadata> {
  const { shop } = await params;
  return buildShopMetadata(shop);
}

export default async function RootLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ shop: string }>;
}) {
  const { shop } = await params;
  return (
    <React.Suspense fallback={<LoadingScreen commentsPromise={Promise.resolve([])} />}>
      <StoreContent shop={shop}>{children}</StoreContent>
    </React.Suspense>
  );
}

async function StoreContent({
  shop,
  children,
}: {
  shop: string;
  children: React.ReactNode;
}) {
  const store = await getStorePublicContext(shop);
  if (!store?.slug) notFound();
  if (!store.active) return <Unavailable />;

  return (
    <div className="mx-auto w-full max-w-7xl">
      <MyProvider storeSSD={store} color={store.color || ""}>
        <ShopMonitoringWrapper shop={shop} />
        <CatalogMain>{children}</CatalogMain>
      </MyProvider>
    </div>
  );
}
