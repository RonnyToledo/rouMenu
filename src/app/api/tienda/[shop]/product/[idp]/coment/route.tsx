// app/api/products/[specific]/comment/route.ts

import { NextResponse, type NextRequest } from "next/server";
import { createServerSupabaseClient } from "@/lib/core/supabase-server";

// Define la forma esperada del comentario
interface ComentarioPayload {
  name: string;
  star: number;
  cmt?: string;
  // añade aquí otros campos que envíes en el JSON
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ idp: string }> },
) {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const { idp } = await params;

  // 1. Parsear el body como JSON
  let comentario: ComentarioPayload;
  try {
    const body = await request.json();
    comentario = body.comentario;
    if (typeof comentario !== "object" || typeof comentario.star !== "number") {
      throw new Error("Payload de comentario inválido");
    }
  } catch (err) {
    return NextResponse.json(
      { message: err || "JSON inválido" },
      { status: 400 },
    );
  }

  // 2. Insertar en Supabase
  const { data: inserted, error } = await supabase
    .from("product_comments")
    .insert({
      product_id: idp,
      comment: comentario.cmt ?? null,
      rating: comentario.star,
      user_id: user?.id ?? null,
    })
    .select("id")
    .single(); // devuelve los registros insertados

  if (error) {
    console.error("[Supabase Insert Error]", error);
    return NextResponse.json(
      { message: error.message || "Error al insertar comentario" },
      { status: 500 },
    );
  }

  // 3. Responder con el comentario insertado
  return NextResponse.json(
    {
      message: "Comentario realizado",
      value: inserted, // normalmente un array con el nuevo registro
    },
    { status: 201 },
  );
}
