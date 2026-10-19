import { NextRequest } from "next/server";
import { getEditorStore, privateJson } from "../store-data";

// Qué campo identifica a cada item según el array en el que está.
const ARRAY_KEYS: Record<string, string> = {
  products: "productId",
  blogs: "slug",
  categorias: "id",
  codes: "code",
  envios: "lugar",
  monedas: "nombre",
  moneda: "nombre",
  redes: "tipo",
  horario: "nombre",
  turnos: "id",
  variants: "id",
  data: "id", // comentarios.data
};

// Si el array no está en el mapa, se prueban estos campos en orden.
const FALLBACK_KEYS = [
  "id",
  "slug",
  "productId",
  "code",
  "nombre",
  "name",
  "lugar",
  "tipo",
];

const NOT_FOUND = Symbol("not-found");

function isObj(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function safeDecode(s: string) {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
}

function getKey(obj: Record<string, unknown>, seg: string): unknown {
  if (seg === "__proto__" || seg === "constructor" || seg === "prototype") {
    return NOT_FOUND;
  }
  if (Object.prototype.hasOwnProperty.call(obj, seg)) return obj[seg];
  // fallback case-insensitive: /uuid -> UUID
  const lower = seg.toLowerCase();
  const match = Object.keys(obj).find((k) => k.toLowerCase() === lower);
  return match !== undefined ? obj[match] : NOT_FOUND;
}

function findInArray(arr: unknown[], field: string, seg: string): unknown {
  const keys = ARRAY_KEYS[field] ? [ARRAY_KEYS[field]] : FALLBACK_KEYS;
  for (const key of keys) {
    const found = arr.find((item) => isObj(item) && String(item[key]) === seg);
    if (found !== undefined) return found;
  }
  // último recurso: índice numérico (/envios/0)
  if (/^\d+$/.test(seg) && arr[Number(seg)] !== undefined) {
    return arr[Number(seg)];
  }
  return NOT_FOUND;
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ shop: string; path: string[] }> },
) {
  const { shop, path } = await params;

  const result = await getEditorStore(request, shop);
  if (!result.ok) return result.response;

  const segments = path.map(safeDecode).filter(Boolean);

  // Opcional: /products/<productId>?detail=1 -> usa el RPC get_product_detail
  if (
    segments.length === 2 &&
    segments[0] === "products" &&
    request.nextUrl.searchParams.get("detail") === "1"
  ) {
    // AJUSTA este import a donde tengas getProductDetail
    const { getProductDetail } = await import("@/lib/store/storeData");
    const product = await getProductDetail(shop, segments[1]);
    if (!product) {
      return privateJson({ error: "Product not found", path: segments }, 404);
    }
    return privateJson({ data: product });
  }

  let current: unknown = result.data;
  let field = ""; // nombre del campo actual (para saber con qué key buscar en arrays)

  for (const seg of segments) {
    let next: unknown = NOT_FOUND;

    if (Array.isArray(current)) {
      next = findInArray(current, field, seg);
      field = ""; // ya bajamos a un item
    } else if (isObj(current)) {
      next = getKey(current, seg);
      field = seg;
    }

    if (next === NOT_FOUND) {
      const available = Array.isArray(current)
        ? current
            .map((i) =>
              isObj(i)
                ? i[
                    ARRAY_KEYS[field] ??
                      FALLBACK_KEYS.find((k) => k in i) ??
                      "id"
                  ]
                : null,
            )
            .filter((v) => v != null)
        : isObj(current)
          ? Object.keys(current)
          : [];

      return privateJson(
        { error: "Not found", path: segments, failedAt: seg, available },
        404,
      );
    }

    current = next;
  }

  return privateJson({ data: current });
}
