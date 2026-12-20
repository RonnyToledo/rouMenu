export interface Sitio {
  name: string;
  sitioweb: string;
  tipo: string;
  urlPoster?: string | null;
  verified?: boolean;
  timezone_name?: string | null;
}

export interface Post {
  id: number;
  ui_store: string;
  image: string;
  slug: string;
  title: string;
  description: string;
  abstract: string;
  created_at: string;
  Sitios: Sitio | null;
  former: string;
  next: string;
}
