import React from "react";
import type { Metadata } from "next";
import { createPublicSupabaseClient } from "@/lib/core/supabase-server";
import { logoApp } from "@/lib/core/image";
import { createPageMetadata } from "@/lib/seo/siteMeta";

const supabase = createPublicSupabaseClient();

export async function generateMetadata({
  params,
}: {
  params: Promise<{ uid: string; shop: string }>;
}): Promise<Metadata> {
  const { uid, shop } = await params;

  try {
    const { data: store, error: storeError } = await supabase
      .from("stores")
      .select("UUID,name")
      .eq("sitioweb", shop)
      .eq("active", true)
      .maybeSingle();

    if (storeError) throw storeError;
    if (!store) return unavailableCategoryMetadata(shop, uid);

    const { data: category, error } = await supabase
      .from("categories")
      .select("id,name,description,image,store_id")
      .eq("id", uid)
      .eq("store_id", store.UUID)
      .maybeSingle();

    if (error) throw error;
    if (!category) return unavailableCategoryMetadata(shop, uid);

    const description = category.description?.trim()
      ? `${category.description.trim()} Explora esta categoría en el catálogo de ${store.name} en RouMenu.`
      : `Explora ${category.name} en el catálogo digital de ${store.name}. Descubre productos, consulta detalles y contacta con el negocio en RouMenu.`;

    return createPageMetadata({
      title: `${category.name} en ${store.name}`,
      description,
      path: `/t/${encodeURIComponent(shop)}/category/${encodeURIComponent(uid)}`,
      image: category.image || logoApp,
      imageAlt: `${category.name} — productos de ${store.name}`,
      keywords: [category.name, store.name, "categoría", "productos"],
    });
  } catch (error) {
    console.error("Error al obtener los metadatos de la categoría:", error);
    return unavailableCategoryMetadata(shop, uid);
  }
}

function unavailableCategoryMetadata(shop: string, uid: string): Metadata {
  return createPageMetadata({
    title: "Categoría no disponible",
    description: "Esta categoría no está disponible en este catálogo.",
    path: `/t/${encodeURIComponent(shop)}/category/${encodeURIComponent(uid)}`,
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
