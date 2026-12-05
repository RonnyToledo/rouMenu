import { CTASection, PageHero } from "@/components/home_UI/General/public-site";
import { createPageMetadata } from "@/lib/seo/siteMeta";

export const metadata = createPageMetadata({
  title: "Registra tu negocio en RouMenu",
  description:
    "Crea una presencia digital para tu negocio en RouMenu. Publica tu catálogo, presenta tus productos y servicios y ayuda a tus clientes a encontrarte.",
  path: "/registrar-negocio",
  keywords: [
    "registrar negocio",
    "publicar catálogo",
    "tienda digital para negocios",
  ],
});

export default function RegisterBusinessPage() {
  return (
    <main>
      <PageHero
        eyebrow="Para negocios"
        title="Registra tu negocio en RouMenu"
        description="Presenta tu negocio y su catálogo digital. Consulta primero las opciones disponibles y continúa con el registro desde la plataforma."
      />
      <CTASection
        title="Empieza por revisar las opciones disponibles"
        description="Compara los planes publicados y continúa con el registro desde la opción que mejor se ajuste a tu negocio."
        button="Ver planes disponibles"
        href="/planes"
      />
    </main>
  );
}
