// app/api/image-color/route.ts
import { NextResponse } from "next/server";
import { getDarkDominantColor } from "@/lib/core/get-dark-dominant-color";
import { supabase } from "@/lib/core/supabase";

export async function POST(req: Request) {
  try {
    const { imageUrl, shop } = await req.json();
    const { data, error: errorSupabase } = await supabase
      .from("Sitios")
      .select("colorAutomatic,color")
      .eq("sitioweb", shop)
      .single();
    if (errorSupabase) {
      console.error(
        "Error fetching colorAutomatic from Supabase:",
        errorSupabase,
      );
    }

    if (!imageUrl) {
      return NextResponse.json(
        { error: "imageUrl is required" },
        { status: 400 },
      );
    }
    if (data?.colorAutomatic && data?.color) {
      const darkColor = await getDarkDominantColor(imageUrl);
      return NextResponse.json({ darkColor });
    }
  } catch (error) {
    console.error("Error extracting color:", error);
    return NextResponse.json(
      { error: "Could not extract color" },
      { status: 500 },
    );
  }
}
