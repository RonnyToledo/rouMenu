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

  // Compatibilidad: el cliente actual envía {rating, comment}; versiones
  // anteriores enviaban {comentario:{cmt,star}, uid/uuid}. El usuario siempre
  // se deriva de la sesión y se ignora cualquier identificador del navegador.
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
  { params }: { params: Promise<{ shop: string }> },
) {
  const { shop } = await params;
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

  // El store_id se resuelve por el slug de la URL; nunca se acepta del cliente.
  const { data: store, error: storeError } = await supabase
    .from("stores")
    .select("UUID")
    .eq("sitioweb", shop)
    .maybeSingle();

  if (storeError) {
    console.error("[Store review] Error resolving store:", storeError);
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

  // status se fija explícitamente. El trigger completa author_name_snapshot.
  // No se solicita SELECT después del INSERT: RLS no permite leer filas pending.
  const { error: insertError } = await supabase.from("store_comments").insert({
    store_id: store.UUID,
    user_id: user.id,
    rating: payload.rating,
    comment: payload.comment,
    status: "pending",
  });

  if (insertError) {
    console.error("[Store review] Insert failed:", insertError);
    return NextResponse.json(
      {
        message:
          "No se pudo registrar la reseña. Comprueba que la tienda esté disponible e inténtalo nuevamente.",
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
