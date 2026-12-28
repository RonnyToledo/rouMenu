export interface StarDistribution {
  "0": number;
  "1": number;
  "2": number;
  "3": number;
  "4": number;
  "5": number;
}

export interface ComentGeneral {
  porEstrellas: StarDistribution;
  promedio: number;
  total: number;
}

export interface ProductComment {
  id: number;
  comment: string | null;
  rating: number | null;
  created_at: string;
  user_id: string | null;
}

export interface StoreComment {
  id: string;
  comment: string;
  rating: number;
  created_at: string;
  user_id: string;
  user_name: string | null;
  avatar_url: string | null;
}
export type Estrella = "0" | "1" | "2" | "3" | "4" | "5";
export type PorEstrellas = Record<Estrella, number>;
export interface StoreComments {
  promedio: number;
  total: number;
  data: StoreComment[];
  porEstrellas?: PorEstrellas;
}