export interface Blog {
  id: number;
  ui_store: string;
  slug: string | null;
  title: string | null;
  image: string | null;
  description: string | null;
  abstract: string | null;
  created_at: string | null;
  published: boolean;
  publish_at: string | null;
  visits: number | null;
  next: string | null;
  former: string | null;
}