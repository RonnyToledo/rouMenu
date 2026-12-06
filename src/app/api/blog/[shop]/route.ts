import { NextRequest, NextResponse } from "next/server";
import { authenticateStoreOwner } from "@/lib/auth/store-owner-api";
import { BlogService } from "./service";

// GET /api/blog/[shop]?page=1&limit=20
function privateJson(body: unknown, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ shop: string }> },
) {
  const { shop } = await params;

  const owner = await authenticateStoreOwner(request, shop);
  if (!owner.ok) return owner.response;

  // --- Query params ---
  const searchParams = request.nextUrl.searchParams;

  const page = Math.max(1, parseInt(searchParams.get("page") ?? "1", 10));
  const limit = Math.min(
    100, // máximo permitido para evitar abusos
    Math.max(1, parseInt(searchParams.get("limit") ?? "20", 10)),
  );

  if (!shop) {
    return NextResponse.json(
      { error: "El parámetro 'shop' es requerido" },
      { status: 400 },
    );
  }

  // Obtener posts paginados bajo el JWT del owner.
  const {
    posts,
    total,
    totalPages,
    error: postsError,
  } = await BlogService.getPostsBySite(
    owner.store.store_id,
    { page, limit },
    owner.client,
  );

  if (postsError) {
    return privateJson({ error: "Error al cargar los posts" }, 500);
  }

  // 3. Validar que la página pedida exista
  if (page > totalPages && totalPages > 0) {
    return privateJson(
      { error: `La página ${page} no existe. Total de páginas: ${totalPages}` },
      404,
    );
  }

  return privateJson({
    posts: posts ?? [],
    pagination: {
      page,
      limit,
      total,
      totalPages,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1,
    },
  });
}
