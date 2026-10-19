import type { Metadata } from "next";
import Link from "next/link";
import {
  BadgeCheck,
  Ban,
  CreditCard,
  Gavel,
  Info,
  MessageSquare,
  RefreshCw,
  ShieldAlert,
  ShoppingBag,
  Store,
  UserCog,
  Copyright,
  PowerOff,
} from "lucide-react";
import LegalLayout, {
  P,
  Ul,
  type LegalSection,
} from "@/components/home_UI/legal/LegalLayout";

export const metadata: Metadata = {
  title: "Términos y condiciones de uso | rouMenu",
  description:
    "Condiciones que regulan el uso de rouMenu por parte de negocios y visitantes.",
};

const sections: LegalSection[] = [
  {
    id: "aceptacion",
    title: "Aceptación de los términos",
    icon: BadgeCheck,
    body: (
      <>
        <P>
          Al acceder o usar rouMenu, ya sea como visitante, cliente o titular de
          un negocio, aceptas estos términos y condiciones. Si no estás de
          acuerdo con alguna parte, te pedimos que no utilices la plataforma.
        </P>
        <P>
          Debes tener la capacidad legal necesaria para obligarte a estas
          condiciones. Si usas rouMenu en nombre de un negocio, declaras que
          estás autorizado para hacerlo.
        </P>
      </>
    ),
  },
  {
    id: "que-es",
    title: "Qué es rouMenu",
    icon: Info,
    body: (
      <>
        <P>
          rouMenu es una plataforma que permite a los negocios crear su catálogo
          digital, publicar productos, compartirlos y recibir comentarios, y a
          los visitantes explorar y comparar productos y negocios.
        </P>
        <P>
          rouMenu es un proveedor de tecnología. No vende, almacena, entrega ni
          garantiza los productos o servicios publicados por los negocios, y no
          es parte de las transacciones entre estos y sus clientes.
        </P>
      </>
    ),
  },
  {
    id: "cuentas",
    title: "Cuentas y registro de negocio",
    icon: UserCog,
    body: (
      <>
        <P>
          Para publicar un catálogo necesitas crear una cuenta y registrar tu
          negocio. Te comprometes a:
        </P>
        <Ul
          items={[
            "Proporcionar información veraz, completa y actualizada.",
            "Mantener la confidencialidad de tus credenciales y avisarnos si sospechas un uso no autorizado.",
            "Ser responsable de toda la actividad realizada desde tu cuenta y de las personas a quienes des acceso.",
          ]}
        />
      </>
    ),
  },
  {
    id: "planes",
    title: "Planes y vigencia",
    icon: CreditCard,
    body: (
      <>
        <P>
          Las funciones disponibles para cada negocio dependen del plan
          contratado, cuyas características se muestran en la página de planes.
          Cada plan tiene una fecha de vencimiento visible en el panel de
          administración.
        </P>
        <P>
          Al vencer un plan, rouMenu puede limitar o desactivar funciones hasta
          su renovación. Podemos modificar las características de los planes con
          aviso previo razonable, sin afectar el periodo ya contratado.
        </P>
      </>
    ),
  },
  {
    id: "contenido",
    title: "Contenido publicado por los negocios",
    icon: Store,
    body: (
      <>
        <P>
          Cada negocio es el único responsable de los productos, descripciones,
          imágenes, precios, monedas y disponibilidad que publica. Debes
          asegurarte de tener los derechos necesarios sobre todo el contenido
          que subes.
        </P>
        <Ul
          items={[
            "La información debe ser exacta y mantenerse actualizada, incluidos precios y existencias.",
            "No puedes publicar productos cuya venta esté prohibida por la ley aplicable.",
            "rouMenu puede ocultar o eliminar contenido que incumpla estos términos.",
          ]}
        />
      </>
    ),
  },
  {
    id: "compras",
    title: "Compras, precios y entregas",
    icon: ShoppingBag,
    body: (
      <>
        <P>
          Cualquier compra, reserva, pago o entrega a domicilio se acuerda
          directamente entre el cliente y el negocio. rouMenu no procesa
          obligaciones de pago entre ellos ni responde por incumplimientos,
          demoras, calidad o devoluciones.
        </P>
        <P>
          Cuando un negocio ofrece varias monedas, los valores de conversión los
          define el propio negocio y son informativos. La comparación de
          productos entre negocios se basa en datos publicados por ellos y puede
          no reflejar la disponibilidad en tiempo real.
        </P>
      </>
    ),
  },
  {
    id: "comentarios",
    title: "Comentarios y valoraciones",
    icon: MessageSquare,
    body: (
      <>
        <P>
          Los visitantes registrados pueden comentar y valorar productos y
          negocios, y los negocios pueden responder. Las respuestas emitidas por
          el propietario de un negocio se muestran con el nombre y el logo de
          ese negocio.
        </P>
        <Ul
          items={[
            "Las opiniones deben basarse en una experiencia real y ser respetuosas.",
            "No se permiten insultos, discriminación, spam, datos personales de terceros ni contenido engañoso.",
            "Podemos moderar, ocultar o eliminar comentarios que incumplan estas reglas.",
          ]}
        />
      </>
    ),
  },
  {
    id: "uso-aceptable",
    title: "Uso aceptable",
    icon: Ban,
    body: (
      <>
        <P>Queda prohibido utilizar rouMenu para:</P>
        <Ul
          items={[
            "Actividades ilegales, fraudulentas o que engañen a otros usuarios.",
            "Intentar acceder sin autorización a cuentas, sistemas o datos.",
            "Extraer datos de forma masiva (scraping), o sobrecargar o interferir con el servicio.",
            "Suplantar a otro negocio o persona, o manipular valoraciones y visitas.",
          ]}
        />
      </>
    ),
  },
  {
    id: "propiedad",
    title: "Propiedad intelectual",
    icon: Copyright,
    body: (
      <>
        <P>
          La plataforma, su diseño, código, marca y logotipos pertenecen a
          rouMenu y no se transfiere ningún derecho sobre ellos por usar el
          servicio.
        </P>
        <P>
          El contenido que subes sigue siendo tuyo. Al publicarlo nos concedes
          una licencia limitada, no exclusiva y revocable para mostrarlo,
          almacenarlo y distribuirlo dentro de la plataforma y en las funciones
          de compartir que actives, como los enlaces y el envío por WhatsApp.
        </P>
      </>
    ),
  },
  {
    id: "responsabilidad",
    title: "Disponibilidad y limitación de responsabilidad",
    icon: ShieldAlert,
    body: (
      <>
        <P>
          Hacemos lo posible por mantener rouMenu disponible, pero el servicio
          se ofrece «tal cual» y puede sufrir interrupciones por mantenimiento o
          causas ajenas a nuestro control.
        </P>
        <P>
          En la medida permitida por la ley, rouMenu no será responsable por
          daños indirectos, pérdida de ventas o de datos derivados del uso del
          servicio, ni por el contenido o la conducta de negocios y usuarios.
        </P>
      </>
    ),
  },
  {
    id: "suspension",
    title: "Suspensión y terminación",
    icon: PowerOff,
    body: (
      <>
        <P>
          Puedes dejar de usar rouMenu y solicitar el cierre de tu cuenta en
          cualquier momento. Podemos suspender o cancelar cuentas que incumplan
          estos términos, con aviso cuando sea posible.
        </P>
      </>
    ),
  },
  {
    id: "cambios",
    title: "Cambios en estos términos",
    icon: RefreshCw,
    body: (
      <>
        <P>
          Podemos actualizar estos términos para reflejar cambios en el servicio
          o en la normativa. Publicaremos la versión vigente con su fecha de
          actualización; si sigues usando rouMenu después, se entenderá que la
          aceptas.
        </P>
      </>
    ),
  },
  {
    id: "ley",
    title: "Ley aplicable y contacto",
    icon: Gavel,
    body: (
      <>
        <P>
          Estos términos se rigen por las leyes de la República de Cuba. Para
          consultas, reclamaciones o solicitudes relacionadas con ellos, puedes
          escribirnos desde la página de contacto.
        </P>
        <P>
          El tratamiento de tus datos se describe en nuestra política de
          <Link href="/privacidad" className="underline underline-offset-2">
            privacidad
          </Link>
          .
        </P>
      </>
    ),
  },
];

export default function TerminosPage() {
  return (
    <LegalLayout
      eyebrow="Legal"
      title="Términos y condiciones de uso"
      intro="Estas condiciones explican cómo funciona rouMenu y qué esperamos de los negocios y visitantes que lo usan."
      updatedAt="3 de octubre de 2026"
      sections={sections}
      related={{ href: "/privacidad", label: "Política de privacidad" }}
    />
  );
}
