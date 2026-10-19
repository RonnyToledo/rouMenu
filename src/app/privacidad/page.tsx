import type { Metadata } from "next";
import Link from "next/link";
import {
  Database,
  Eye,
  Lock,
  MapPin,
  RefreshCw,
  Share2,
  Timer,
  UserCheck,
  Info,
} from "lucide-react";
import LegalLayout, {
  P,
  Ul,
  type LegalSection,
} from "@/components/home_UI/legal/LegalLayout";

export const metadata: Metadata = {
  title: "Política de privacidad | rouMenu",
  description:
    "Qué datos recopila rouMenu, para qué los usa y qué derechos tienes sobre ellos.",
};

const sections: LegalSection[] = [
  {
    id: "alcance",
    title: "Alcance de esta política",
    icon: Info,
    body: (
      <>
        <P>
          Esta política describe cómo rouMenu trata los datos personales de
          visitantes, clientes y titulares de negocios que usan la plataforma.
          Forma parte de los{" "}
          <Link href="/terminos" className="underline underline-offset-2">
            términos y condiciones de uso
          </Link>
          .
        </P>
      </>
    ),
  },
  {
    id: "datos",
    title: "Datos que recopilamos",
    icon: Database,
    body: (
      <>
        <Ul
          items={[
            "Cuenta: nombre, correo electrónico y credenciales de acceso.",
            "Negocio: nombre, logo, descripción, municipio, datos de contacto, productos, precios y monedas que decides publicar.",
            "Comentarios y valoraciones que escribes en productos y negocios.",
            "Uso: visitas a catálogos y productos, y datos técnicos básicos del dispositivo y navegador.",
            "Ubicación aproximada, solo si decides compartirla (ver sección de ubicación).",
          ]}
        />
      </>
    ),
  },
  {
    id: "uso",
    title: "Para qué usamos tus datos",
    icon: Eye,
    body: (
      <>
        <Ul
          items={[
            "Crear y administrar tu cuenta y tu catálogo.",
            "Mostrar productos y negocios, y comparar ofertas entre ellos.",
            "Generar estadísticas de visitas para los negocios y ordenar resultados por relevancia.",
            "Moderar comentarios, prevenir abusos y mantener la seguridad del servicio.",
            "Mejorar la plataforma y responder a tus consultas.",
          ]}
        />
      </>
    ),
  },
  {
    id: "compartir",
    title: "Con quién compartimos la información",
    icon: Share2,
    body: (
      <>
        <P>
          No vendemos tus datos personales. Se comparten solo en estos casos:
        </P>
        <Ul
          items={[
            "Públicamente: lo que publicas en un catálogo, y tus comentarios, que son visibles junto a tu nombre de usuario.",
            "Con proveedores que alojan la plataforma y su base de datos, que tratan los datos solo para prestarnos el servicio.",
            "Cuando una autoridad competente lo exija conforme a la ley.",
          ]}
        />
      </>
    ),
  },
  {
    id: "ubicacion",
    title: "Ubicación",
    icon: MapPin,
    body: (
      <>
        <P>
          Si lo permites, usamos tu ubicación aproximada para mostrarte
          resultados más cercanos o filtrar por zona. Es opcional: puedes
          rechazarla o retirar el permiso desde tu navegador, y también elegir
          manualmente una ubicación.
        </P>
      </>
    ),
  },
  {
    id: "conservacion",
    title: "Conservación de los datos",
    icon: Timer,
    body: (
      <>
        <P>
          Conservamos tus datos mientras tu cuenta esté activa o sea necesario
          para prestar el servicio. Al cerrar la cuenta, eliminamos o
          anonimizamos los datos personales, salvo los que debamos guardar por
          obligación legal.
        </P>
      </>
    ),
  },
  {
    id: "derechos",
    title: "Tus derechos",
    icon: UserCheck,
    body: (
      <>
        <P>Puedes solicitarnos en cualquier momento:</P>
        <Ul
          items={[
            "Acceder a los datos que tenemos sobre ti y corregirlos.",
            "Eliminar tu cuenta y tus datos personales.",
            "Retirar permisos como el de ubicación.",
            "Oponerte a ciertos usos de tu información.",
          ]}
        />
      </>
    ),
  },
  {
    id: "seguridad",
    title: "Seguridad",
    icon: Lock,
    body: (
      <>
        <P>
          Aplicamos medidas técnicas y organizativas razonables para proteger tu
          información, como el control de acceso y conexiones cifradas. Ningún
          sistema es completamente infalible, por lo que te recomendamos usar
          una contraseña segura y no compartirla.
        </P>
      </>
    ),
  },
  {
    id: "cambios",
    title: "Cambios y contacto",
    icon: RefreshCw,
    body: (
      <>
        <P>
          Podemos actualizar esta política y publicaremos la versión vigente con
          su fecha. Para ejercer tus derechos o resolver dudas, escríbenos desde
          la página de contacto.
        </P>
      </>
    ),
  },
];

export default function PrivacidadPage() {
  return (
    <LegalLayout
      eyebrow="Legal"
      title="Política de privacidad"
      intro="Te explicamos qué datos usa rouMenu, para qué y cómo puedes controlarlos."
      updatedAt="3 de octubre de 2026"
      sections={sections}
      related={{ href: "/terminos", label: "Términos y condiciones" }}
    />
  );
}
