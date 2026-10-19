import { NextRequest, NextResponse } from "next/server";
import { getPostsPage } from "@/lib/store/blog-data";

export async function GET(request: NextRequest) {
  const offset = Number(request.nextUrl.searchParams.get("offset") ?? 0);
  const storeId = request.nextUrl.searchParams.get("storeId") ?? undefined;

  if (!Number.isSafeInteger(offset) || offset < 0) {
    return NextResponse.json({ error: "Offset inválido" }, { status: 400 });
  }

  if (storeId && storeId.length > 100) {
    return NextResponse.json({ error: "Tienda inválida" }, { status: 400 });
  }

  const page = await getPostsPage(offset, storeId, !storeId);
  return NextResponse.json(page, {
    headers: { "Cache-Control": "no-store" },
  });
}
