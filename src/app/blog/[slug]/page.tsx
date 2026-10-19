import { notFound } from "next/navigation";
import PostPage from "@/components/blog/PostPage";
import { getPostBySlug, getPostNav } from "@/lib/store/blog-data";
import { buildPostMetadata } from "@/lib/seo/postMeta";

export const revalidate = 600;

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const post = await getPostBySlug(slug, true);
  if (!post) return {};
  return buildPostMetadata(slug, { path: `/blog/${encodeURIComponent(slug)}` });
}

export default async function Page({ params }: Props) {
  const { slug } = await params;
  const post = await getPostBySlug(slug, true);
  if (!post) notFound();

  const nav = await getPostNav(post);

  return <PostPage post={post} nav={nav} />;
}
