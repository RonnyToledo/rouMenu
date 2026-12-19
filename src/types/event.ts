export type StoreEventStatus = "draft" | "published" | "cancelled";

export type EventStore = {
  UUID: string;
  name: string;
  sitioweb: string;
  tipo?: string | null;
  urlPoster?: string | null;
  verified?: boolean | null;
  timezone_name?: string | null;
};

export type StoreEvent = {
  id: string;
  store_id: string;
  title: string;
  slug: string;
  description: string | null;
  cover_image: string | null;
  location: string | null;
  event_url: string | null;
  starts_at: string;
  ends_at: string | null;
  status: StoreEventStatus;
  created_at: string;
  updated_at: string;
  Sitios?: EventStore | null;
};

export type EventTemporalState = "upcoming" | "ongoing" | "finished";

export function getEventTemporalState(
  event: Pick<StoreEvent, "starts_at" | "ends_at">,
  now = Date.now(),
): EventTemporalState {
  const start = new Date(event.starts_at).getTime();
  if (Number.isNaN(start)) return "upcoming";
  const end = event.ends_at
    ? new Date(event.ends_at).getTime()
    : start + 2 * 60 * 60 * 1000;

  if (now < start) return "upcoming";
  if (now <= end) return "ongoing";
  return "finished";
}
