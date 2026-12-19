import { NextResponse, type NextRequest } from "next/server";
import { createServerSupabaseClient } from "@/lib/core/supabase-server";

interface ReviewPayload {
  rating: number;
  comment: string | null;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

function parsePayload(value: unknown): ReviewPayload | null {
  const body = asRecord(value);
  if (!body) return null;

  // Compatibilidad: payload nuevo {rating, comment} y legado
  // {comentario:{cmt,star}, uid/uuid}. El user_id se deriva de la sesión.
  const nested = asRecord(body.comentario);

  const ratingCandidate = body.rating ?? nested?.rating ?? nested?.star;
  const rawComment = body.comment ?? body.cmt ?? nested?.comment ?? nested?.cmt;

  const rating =
    typeof ratingCandidate === "number"
      ? ratingCandidate
      : typeof ratingCandidate === "string" && ratingCandidate.trim() !== ""
        ? Number(ratingCandidate)
        : NaN;

  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return null;
  }

  if (
    rawComment !== undefined &&
    rawComment !== null &&
    typeof rawComment !== "string"
  ) {
    return null;
  }

  const comment = typeof rawComment === "string" ? rawComment.trim() : "";
  if (comment.length > 500) return null;

  return { rating, comment: comment || null };
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ shop: string; idp: string }> },
) {
  const { shop, idp } = await params;
  const supabase = await createServerSupabaseClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json(
      { message: "Debes iniciar sesión para dejar una reseña." },
      { status: 401 },
    );
  }

  let payload: ReviewPayload | null;
  try {
    payload = parsePayload(await request.json());
  } catch {
    payload = null;
  }

  if (!payload) {
    return NextResponse.json(
      { message: "La puntuación o el comentario no son válidos." },
      { status: 400 },
    );
  }

  const { data: store, error: storeError } = await supabase
    .from("stores")
    .select("UUID")
    .eq("sitioweb", shop)
    .maybeSingle();

  if (storeError) {
    console.error("[Product review] Error resolving store:", storeError);
    return NextResponse.json(
      { message: "No se pudo identificar la tienda." },
      { status: 500 },
    );
  }

  if (!store?.UUID) {
    return NextResponse.json(
      { message: "La tienda no existe o no está disponible." },
      { status: 404 },
    );
  }

  // El producto debe pertenecer exactamente a la tienda indicada en la URL.
  const { data: product, error: productError } = await supabase
    .from("products")
    .select("product_id")
    .eq("product_id", idp)
    .eq("store_id", store.UUID)
    .maybeSingle();

  if (productError) {
    console.error("[Product review] Error resolving product:", productError);
    return NextResponse.json(
      { message: "No se pudo comprobar el producto." },
      { status: 500 },
    );
  }

  if (!product) {
    return NextResponse.json(
      { message: "El producto no existe en esta tienda o no está disponible." },
      { status: 404 },
    );
  }

  // status se fija explícitamente. No se devuelve la fila pending porque RLS
  // reserva su lectura al equipo de la tienda hasta que sea publicada.
  const { error: insertError } = await supabase
    .from("product_comments")
    .insert({
      product_id: product.product_id,
      user_id: user.id,
      rating: payload.rating,
      comment: payload.comment,
      status: "pending",
    });

  if (insertError) {
    console.error("[Product review] Insert failed:", insertError);
    return NextResponse.json(
      {
        message:
          "No se pudo registrar la reseña. Comprueba que el producto esté disponible e inténtalo nuevamente.",
      },
      { status: 403 },
    );
  }

  return NextResponse.json(
    {
      message: "La reseña fue recibida y está pendiente de aprobación.",
      status: "pending",
    },
    { status: 201 },
  );
}
