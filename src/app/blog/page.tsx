import { PageHero, CTASection } from "@/components/home_UI/General/public-site";
import { BlogExplorer } from "@/components/blog/BlogExplorer";
import { getPosts } from "@/lib/store/blog-data";
import { createPageMetadata } from "@/lib/seo/siteMeta";

export const revalidate = 600;

export const metadata = createPageMetadata({
  title: "Ideas para descubrir y hacer crecer negocios",
  description:
    "Lee historias, guías y novedades sobre negocios locales, tiendas, productos y servicios. Inspírate para descubrir lugares y hacer crecer tu negocio con RouMenu.",
  path: "/blog",
  keywords: ["blog de negocios", "comercio local", "ideas para emprender"],
});

export default async function BlogPage() {
  const { posts, hasMore, nextOffset } = await getPosts();

  return (
    <main>
      <PageHero
        eyebrow="El journal de RouMenu"
        title="Ideas, historias y recursos"
        description="Descubre contenido para conocer nuevos lugares, negocios y oportunidades."
      />

      <BlogExplorer posts={posts} hasMore={hasMore} nextOffset={nextOffset} />

      <CTASection
        title="Una mejor forma de encontrar lo que necesitas."
        description="Explora RouMenu y descubre qué hay cerca de ti."
        button="Explorar RouMenu"
        href="/lugares"
      />
    </main>
  );
}
