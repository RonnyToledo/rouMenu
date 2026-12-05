import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/core/supabase-server";
import type { NextRequest } from "next/server";

// Tipamos el comentario si tienes una interfaz (opcional pero recomendado)
interface Comentario {
  name: string;
  star: number;
  cmt?: string;
  // puedes agregar más propiedades si tu estructura lo requiere
}

export async function POST(request: NextRequest) {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let comentario: Comentario;
  let uid: string;

  try {
    const body = await request.json();
    comentario = body.comentario;
    uid = body.uid;
    if (typeof comentario !== "object" || typeof comentario.star !== "number") {
      throw new Error("Payload de comentario inválido");
    }
  } catch (err) {
    return NextResponse.json(
      { message: err || "JSON inválido" },
      { status: 400 },
    );
  }
  const { data: tienda, error } = await supabase
    .from("store_comments")
    .insert({ comment: comentario.cmt ?? null, star: comentario.star, store_id: uid, user_id: user?.id ?? null })
    .select("id")
    .single();

  if (error) {
    console.error(error);
    return NextResponse.json({ message: error.message }, { status: 401 });
  }

  return NextResponse.json({ message: "Producto creado", value: tienda });
}
