import { Metadata } from "next";
import { notFound } from "next/navigation";
import { EventDetail } from "@/components/events/EventDetail";
import { getEventBySlug, getEventStoreBySlug } from "@/lib/store/event-data";
import { buildShopMetadata } from "@/lib/seo/shopMeta";
import { stripHtml } from "@/lib/events/event-format";

interface PageProps {
  params: Promise<{ shop: string; slug: string }>;
}

async function resolveEvent(shop: string, slug: string) {
  const store = await getEventStoreBySlug(shop);
  if (!store) return null;
  const event = await getEventBySlug(slug, store.id_uuid);
  if (!event) return null;
  return { store, event };
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { shop, slug } = await params;
  const resolved = await resolveEvent(shop, slug);

  if (!resolved) {
    return await buildShopMetadata(shop, "Eventos", {
      path: "/eventos",
      noindex: true,
    });
  }

  const { event } = resolved;
  const summary = stripHtml(event.description);

  return await buildShopMetadata(shop, event.title, {
    path: `/eventos/${encodeURIComponent(event.slug)}`,
    title: event.title,
    description: summary || undefined,
    imageFallback: event.cover_image ?? undefined,
  });
}

export default async function Page({ params }: PageProps) {
  const { shop, slug } = await params;
  const resolved = await resolveEvent(shop, slug);
  if (!resolved) notFound();

  // El estado (próximo / en curso / finalizado) se calcula al renderizar la
  // página en el servidor, no en el cliente.
  // eslint-disable-next-line react-hooks/purity
  const now = Date.now();

  return (
    <EventDetail
      event={resolved.event}
      basePath={`/t/${shop}/eventos`}
      now={now}
      timeZone={resolved.store.timezone_name || "America/Havana"}
    />
  );
}
