import { Metadata } from "next";
import { notFound } from "next/navigation";
import PostPage from "@/components/blog/PostPage";
import {
  getPostBySlug,
  getPostNav,
  getStoreBySlug,
} from "@/lib/store/blog-data";
import { buildPostMetadata } from "@/lib/seo/postMeta";

interface PageProps {
  params: Promise<{ shop?: string; slug_blog: string }>;
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { shop, slug_blog } = await params;
  return buildPostMetadata(slug_blog, {
    path: `/t/${encodeURIComponent(shop ?? "")}/blog/${encodeURIComponent(slug_blog)}`,
  });
}

export default async function Page({ params }: PageProps) {
  const { shop, slug_blog } = await params;
  const post = await getPostBySlug(slug_blog);
  if (!post) notFound();

  // Evita servir el post de otra tienda bajo esta URL
  if (shop) {
    const store = await getStoreBySlug(shop);
    if (!store || store.UUID !== post.ui_store) notFound();
  }

  const nav = await getPostNav(post);

  return (
    <PostPage
      post={post}
      nav={nav}
      basePath={shop ? `/t/${encodeURIComponent(shop)}/blog` : "/blog"}
      withNavOffset
    />
  );
}
