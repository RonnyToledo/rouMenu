import { Metadata } from "next";
import { notFound } from "next/navigation";
import { EventsExplorer } from "@/components/events/EventsExplorer";
import { getEventsByStore, getEventStoreBySlug } from "@/lib/store/event-data";
import { buildShopMetadata } from "@/lib/seo/shopMeta";

export const revalidate = 600;

interface PageProps {
  params: Promise<{ shop: string }>;
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { shop } = await params;
  return await buildShopMetadata(shop, "Eventos y agenda", {
    path: "/eventos",
    description:
      "Consulta los próximos eventos y actividades de este negocio en RouMenu: fechas, lugares y toda la información para participar.",
  });
}

export default async function Page({ params }: PageProps) {
  const { shop } = await params;
  const store = await getEventStoreBySlug(shop);
  if (!store) notFound();

  const events = await getEventsByStore(store.id_uuid);
  // El estado (próximo / en curso / finalizado) se calcula al renderizar la
  // página en el servidor, no en el cliente.
  // eslint-disable-next-line react-hooks/purity
  const now = Date.now();

  return (
    <EventsExplorer
      events={events}
      storeName={store.name ?? shop}
      basePath={`/t/${shop}/eventos`}
      now={now}
      timeZone={store.timezone_name || "America/Havana"}
    />
  );
}
