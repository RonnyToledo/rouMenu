import { Metadata } from "next";
import { notFound } from "next/navigation";
import { BlogExplorer } from "@/components/blog/BlogExplorer";
import { getPostsByStore, getStoreBySlug } from "@/lib/store/blog-data";
import { buildShopMetadata } from "@/lib/seo/shopMeta";

export const revalidate = 600;

interface PageProps {
  params: Promise<{ shop: string }>;
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { shop } = await params;
  return await buildShopMetadata(shop, "Blog y novedades", {
    path: "/blog",
    description:
      "Lee novedades, consejos e historias de este negocio en RouMenu. Descubre sus productos, servicios y lo que comparte con sus clientes.",
  });
}

export default async function Page({ params }: PageProps) {
  const { shop } = await params;
  const store = await getStoreBySlug(shop);
  if (!store) notFound();

  const page = await getPostsByStore(store.UUID);

  return (
    <BlogExplorer
      posts={page.posts}
      hasMore={page.hasMore}
      nextOffset={page.nextOffset}
      storeId={store.UUID}
      basePath={`/t/${shop}/blog`}
      eyebrow="Blog"
    />
  );
}
