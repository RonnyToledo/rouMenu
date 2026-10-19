import { ProductExplorer } from "@/components/home_UI/General/product-explorer";
import type { RawParams } from "@/types/fuse-product";
import { createPageMetadata } from "@/lib/seo/siteMeta";

export const metadata = createPageMetadata({
  title: "Encuentra productos y servicios",
  description:
    "Explora productos y servicios ofrecidos por negocios locales. Compara opciones, consulta precios y ubicaciones, y encuentra qué tienda tiene lo que buscas.",
  path: "/productos",
  keywords: ["productos cerca de mí", "servicios locales", "comparar precios"],
});

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<RawParams>;
}) {
  return <ProductExplorer searchParams={await searchParams} />;
}
