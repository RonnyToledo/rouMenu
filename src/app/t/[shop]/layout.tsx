import React from "react";
import MyProvider from "@/context/MyContext";
import { notFound } from "next/navigation";
import Unavailable from "@/components/catalogo_UI/General/Unavailable";
import type { Metadata } from "next";
import { buildShopMetadata } from "@/lib/seo/shopMeta";
import { getStorePublicContext } from "@/lib/store/storeData";
import { ShopMonitoringWrapper } from "@/components/ShopMonitoringWrapper";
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
    <React.Suspense fallback={<StoreBootstrapFallback />}>
      <StoreContent shop={shop}>{children}</StoreContent>
    </React.Suspense>
  );
}

function StoreBootstrapFallback() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className="fixed inset-0 z-50 grid min-h-dvh place-items-center bg-background px-6"
    >
      <span className="sr-only">Preparando la tienda…</span>
      <div aria-hidden="true" className="w-full max-w-xs space-y-4">
        <div className="mx-auto size-12 animate-pulse rounded-xl bg-muted" />
        <div className="mx-auto h-5 w-3/4 animate-pulse rounded bg-muted" />
        <div className="mx-auto h-3 w-full animate-pulse rounded bg-muted" />
        <div className="mx-auto h-3 w-2/3 animate-pulse rounded bg-muted" />
      </div>
    </div>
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
