import { NextRequest } from "next/server";
import { getEditorStore, privateJson } from "./store-data";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ shop: string }> },
) {
  const { shop } = await params;
  const result = await getEditorStore(request, shop);
  if (!result.ok) return result.response;

  return privateJson({ data: result.data });
}
