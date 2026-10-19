import React from "react";
import MyProvider from "@/context/MyContext";
import { AppState, ProductVariant } from "@/types/InitialStatus";
import { notFound } from "next/navigation";
import Unavailable from "@/components/catalogo_UI/General/Unavailable";
import { Metadata } from "next";
import { buildShopMetadata } from "@/lib/seo/shopMeta";
import { getStoreShell } from "@/lib/store/storeData";
import { ShopMonitoringWrapper } from "@/components/ShopMonitoringWrapper";
import { BannerApp, logoApp } from "@/lib/core/image";
import { LoadingScreen } from "@/components/catalogo_UI/General/LoadingScreen";
import { supabase } from "@/lib/core/supabase";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ shop: string }>;
}): Promise<Metadata> {
  const { shop } = await params;
  // pageName lo puedes derivar del pathname que quieras mostrar (por ejemplo "Blog")
  // Aquí lo usamos como ejemplo: tomar "Blog" como nombre de sección
  return await buildShopMetadata(shop);
}

export default async function RootLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ shop: string }>;
}) {
  const { shop } = await params;

  const coments = await supabase
    .from("comentTienda")
    .select(
      "id,cmt,star,created_at,user:user_id(id,name,image),Sitios!comentTienda_UIStore_fkey!inner(sitioweb)",
    )
    .eq("Sitios.sitioweb", shop)
    .order("created_at", { ascending: false })
    .limit(8);

  return (
    <React.Suspense
      fallback={
        <LoadingScreen
          commentsPromise={Promise.resolve(
            (coments.data ?? []).map((comment) => ({
              ...comment,
              user: comment.user[0] ?? { id: "", name: null, image: null },
            })),
          )}
        />
      }
    >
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
  const storeOne = await getStoreShell(shop);
  if (!storeOne) notFound();
  const store = transformData(storeOne);
  if (!store.sitioweb) {
    console.info("Tienda no encontrada, redirigiendo a notFound");
    notFound();
  }

  if (!store.active) return <Unavailable />;

  return (
    <div>
      <MyProvider
        storeSSD={store}
        color={store.color}
        imageUrl={store.urlPoster || store.banner || logoApp || BannerApp}
      >
        {/* Monitoreo de carritos para notificaciones de pedidos pendientes */}
        <ShopMonitoringWrapper shop={shop} store={store} />
        <div className="min-h-[80vh]">{children}</div>
      </MyProvider>
    </div>
  );
}
// Memoizar si es posible o hacerlo más eficiente
function transformData(store: AppState): AppState {
  if (!store) return {} as AppState;

  // Evitar JSON.parse si ya viene parseado
  const edit =
    typeof store.edit === "string" ? JSON.parse(store.edit) : store.edit;

  return {
    ...store,
    edit,
    products:
      store.products?.map((obj) => ({
        ...obj,
        selected_variant: {
          ...obj.selected_variant,
          Cant: 0,
          id: String(obj.selected_variant?.id ?? ""),
        } as ProductVariant,
        variants: (obj.variants ?? []).map((variant) => ({
          ...variant,
          Cant: 0,
        })),
        comparar: false,
      })) ?? [],
    envios:
      store.envios?.map((env) => ({
        ...env,
        precio: Number(env.precio),
      })) ?? [],
  };
}
