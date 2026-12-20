import React from "react";
import MyProvider from "@/context/MyContext";
import { AppState, ProductVariant } from "@/types/InitialStatus";
import { notFound } from "next/navigation";
import Unavailable from "@/components/catalogo_UI/General/Unavailable";
import { Metadata } from "next";
import { buildShopMetadata } from "@/lib/seo/shopMeta";
import { getStoreShell } from "@/lib/store/storeData";
import { ShopMonitoringWrapper } from "@/components/ShopMonitoringWrapper";
import { LoadingScreen } from "@/components/catalogo_UI/General/LoadingScreen";
import { CatalogMain } from "@/components/catalogo_UI/General/CatalogMain";
import { createPublicSupabaseClient } from "@/lib/core/supabase-server";
import {
  getPublicProfile,
  loadPublicProfiles,
} from "@/lib/content/publicProfiles";

const supabase = createPublicSupabaseClient();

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

  const { data: publicStore } = await supabase
    .from("stores")
    .select("id_uuid")
    .eq("sitioweb", shop)
    .maybeSingle();
  const { data: comments } = publicStore
    ? await supabase
        .from("store_comments")
        .select("id,comment,rating,created_at,user_id,author_name_snapshot")
        .eq("store_id", publicStore.id_uuid)
        .eq("status", "published")
        .gte("rating", 1)
        .lte("rating", 5)
        .order("created_at", { ascending: false })
        .limit(8)
    : { data: [] };
  const profiles = await loadPublicProfiles(
    (comments ?? []).map((comment) => comment.user_id),
  );
  const commentsWithProfiles = (comments ?? []).map((comment) => {
    const profile = getPublicProfile(comment.user_id, profiles);
    return {
      id: comment.id,
      cmt: comment.comment,
      star: comment.rating,
      created_at: comment.created_at,
      user_id: comment.user_id,
      user: {
        id: comment.user_id ?? "",
        name: profile?.name ?? comment.author_name_snapshot ?? null,
        image: profile?.image ?? null,
      },
    };
  });
  return (
    <React.Suspense
      fallback={
        <LoadingScreen
          commentsPromise={Promise.resolve(commentsWithProfiles)}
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
  if (!store.slug) {
    console.info("Tienda no encontrada, redirigiendo a notFound");
    notFound();
  }

  if (!store.active) return <Unavailable />;
  console.log(store);
  return (
    <div className="mx-auto w-full max-w-7xl">
      <MyProvider storeSSD={store} color={store.color || ""}>
        {/* Monitoreo de carritos para notificaciones de pedidos pendientes */}
        <ShopMonitoringWrapper shop={shop} />
        <CatalogMain>{children}</CatalogMain>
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
  } as AppState;
}
