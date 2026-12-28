export type KnowledgeEntityType =
  | "product"
  | "category"
  | "store"
  | "blog"
  | "event"
  | "discount_code"
  | "store_review"
  | "product_review";

export type KnowledgeMetadata = Record<string, unknown>;

export interface PublicKnowledgeRecord {
  entity_type: KnowledgeEntityType;
  entity_id: string;
  store_id: string;
  store_slug: string;
  store_name: string;
  title: string;
  summary: string | null;
  content: string;
  href: string;
  score: number;
  metadata: KnowledgeMetadata;
}

export interface PublicKnowledgeSearchOptions {
  query: string;
  storeSlug?: string | null;
  scope?: "global" | "store";
  entityTypes?: KnowledgeEntityType[];
  includeStoreContext?: boolean;
  limit?: number;
}

export function normalizeKnowledgeRows(value: unknown): PublicKnowledgeRecord[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is PublicKnowledgeRecord => {
    if (!item || typeof item !== "object") return false;
    const row = item as Record<string, unknown>;
    return (
      typeof row.entity_type === "string" &&
      typeof row.entity_id === "string" &&
      typeof row.store_id === "string" &&
      typeof row.store_slug === "string" &&
      typeof row.title === "string" &&
      typeof row.content === "string" &&
      typeof row.href === "string" &&
      typeof row.score === "number" &&
      !!row.metadata &&
      typeof row.metadata === "object"
    );
  });
}

export function getProductIdFromKnowledge(record: PublicKnowledgeRecord): string | null {
  if (record.entity_type !== "product") return null;
  const match = record.href.match(/\/producto\/([^/?#]+)/);
  return match?.[1] ? decodeURIComponent(match[1]) : null;
}

export function getKnowledgeTypeLabel(type: KnowledgeEntityType): string {
  const labels: Record<KnowledgeEntityType, string> = {
    product: "Producto",
    category: "Categoría",
    store: "Tienda",
    blog: "Artículo",
    event: "Evento",
    discount_code: "Promoción",
    store_review: "Opinión de la tienda",
    product_review: "Opinión de producto",
  };
  return labels[type];
}
