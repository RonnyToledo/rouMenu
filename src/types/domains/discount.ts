export interface DiscountCode {
  id: number;
  code: string | null;
  discount: number | null;
  expires_at: string;
  store_id: string | null;
  visits?: number | null;
}