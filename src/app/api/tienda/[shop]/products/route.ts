import { NextRequest, NextResponse } from "next/server";
import {
  getPublicCatalogPage,
  getPublicProductsByIds,
} from "@/lib/store/storeData";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function json(data: unknown, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: { "Cache-Control": "private, no-store, max-age=0" },
  });
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ shop: string }> },
) {
  const { shop } = await params;
  const query = request.nextUrl.searchParams;
  const page = Number.parseInt(query.get("page") ?? "1", 10);
  const pageSize = Number.parseInt(query.get("pageSize") ?? "60", 10);
  const categoryId = query.get("categoryId");
  const search = query.get("query");
  const onlyAvailable = query.get("onlyAvailable") === "true";

  if (!Number.isFinite(page) || !Number.isFinite(pageSize) || page < 1 || pageSize < 1) {
    return json({ error: "Parámetros de paginación no válidos." }, 400);
  }

  if (categoryId && !UUID_PATTERN.test(categoryId)) {
    return json({ error: "La categoría indicada no es válida." }, 400);
  }

  const result = await getPublicCatalogPage(shop, {
    categoryId,
    query: search,
    page,
    pageSize,
    onlyAvailable,
  });

  return json(result);
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ shop: string }> },
) {
  const { shop } = await params;
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return json({ error: "El cuerpo de la solicitud no es JSON válido." }, 400);
  }

  const productIds =
    body && typeof body === "object" && "productIds" in body
      ? (body as { productIds?: unknown }).productIds
      : null;

  if (
    !Array.isArray(productIds) ||
    productIds.length < 1 ||
    productIds.length > 50 ||
    productIds.some((id) => typeof id !== "string" || id.trim().length === 0 || id.length > 180)
  ) {
    return json(
      { error: "Se requiere una lista de entre 1 y 50 identificadores de producto." },
      400,
    );
  }

  const products = await getPublicProductsByIds(shop, productIds);
  return json({ products });
}
