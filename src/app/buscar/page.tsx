import { Suspense } from "react";
import { Metadata } from "next";
import BusquedaPage from "@/components/home_UI/Search/SearchPage";
import { getSearchSuggestions } from "@/lib/store/public-data";
import { buildSiteMetadata } from "@/lib/seo/siteMeta";

// Las sugerencias se regeneran cada hora; la página no lee searchParams
// en el servidor, así que sigue siendo estática.
export const revalidate = 3600;

export async function generateMetadata(): Promise<Metadata> {
  return await buildSiteMetadata({
    pageTitle: "Busca tiendas, productos y servicios",
    description:
      "Encuentra un producto o servicio y descubre qué negocios lo ofrecen. Busca en RouMenu por nombre y explora opciones disponibles cerca de ti.",
    url: "https://roumenu.vercel.app",
    path: "/buscar",
    locale: "es_ES",
    language: "es-ES",
    twitterHandle: "@roumenu",
    keywords: ["buscar productos", "buscar negocios", "tiendas cercanas"],
    robots: { index: false, follow: true },
  });
}

export default async function Page() {
  // Las sugerencias son auxiliares: el buscador debe seguir funcionando
  // aunque Supabase no esté disponible durante la generación o revalidación.
  const suggestions = await getSearchSuggestions().catch((error: unknown) => {
    console.error(
      "[buscar] No se pudieron cargar sugerencias; se continúa sin ellas.",
      error,
    );
    return { productos: [], categorias: [], tiendas: [] };
  });

  // useSearchParams() exige un límite de Suspense en páginas estáticas
  return (
    <Suspense fallback={null}>
      <BusquedaPage suggestions={suggestions} />
    </Suspense>
  );
}
