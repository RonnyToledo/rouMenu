import { ProductExplorer } from "@/components/home_UI/General/product-explorer";
import { titleFromSlug } from "@/services/format-fuse";
import type { RawParams } from "@/types/fuse-product";
import { createPageMetadata } from "@/lib/seo/siteMeta";

// Sin generateStaticParams: el slug es la búsqueda difusa ("nevera-12-pies")
// y depende de la ubicación y de la sesión, así que la página es dinámica.

export async function generateMetadata({
  params,
}: {
  params: Promise<{ producto: string }>;
}) {
  const { producto } = await params;
  const title = titleFromSlug(producto);
  return createPageMetadata({
    title: `${title}: encuentra dónde comprar`,
    description: `Encuentra ${title.toLowerCase()} en negocios locales. Compara opciones, consulta ubicación y disponibilidad, y descubre qué tiendas lo ofrecen en RouMenu.`,
    path: `/productos/${encodeURIComponent(producto)}`,
    keywords: [title, `dónde comprar ${title}`, "comparar productos"],
    noindex: true,
  });
}

export default async function ProductPage({
  params,
  searchParams,
}: {
  params: Promise<{ producto: string }>;
  searchParams: Promise<RawParams>;
}) {
  const [{ producto }, sp] = await Promise.all([params, searchParams]);
  return <ProductExplorer slug={producto} searchParams={sp} />;
}
