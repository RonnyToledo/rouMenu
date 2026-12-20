import { createServerClient } from "@supabase/ssr";
import { NextResponse } from "next/server";
import { monitoringFetch } from "@/lib/monitoring/capture";

/**
 * Next 16 Proxy owns the SSR refresh cycle.
 * Server Components cannot persist refreshed cookies; this Proxy writes the
 * rotated session to the downstream request and browser response.
 */
export async function proxy(request) {
  let supabaseResponse = NextResponse.next({ request });

  // OAuth callback exchanges its own code for a session.
  if (request.nextUrl.pathname === "/auth/callback") {
    return supabaseResponse;
  }

  // Router prefetches should not rotate tokens ahead of real navigation.
  if (
    request.headers.has("next-router-prefetch") ||
    request.headers.has("next-router-segment-prefetch")
  ) {
    return supabaseResponse;
  }

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      global: { fetch: monitoringFetch() },
      cookies: {
        getAll() {
          return request.cookies.getAll().map(({ name, value }) => ({ name, value }));
        },
        setAll(cookiesToSet, headers) {
          cookiesToSet.forEach(({ name, value }) => {
            request.cookies.set(name, value);
          });

          supabaseResponse = NextResponse.next({ request });

          cookiesToSet.forEach(({ name, value, options }) => {
            supabaseResponse.cookies.set(name, value, options);
          });

          Object.entries(headers || {}).forEach(([key, value]) => {
            supabaseResponse.headers.set(key, value);
          });

          // A response carrying rotated auth cookies must never be cached.
          if (cookiesToSet.length > 0) {
            supabaseResponse.headers.set("Cache-Control", "private, no-store");
          }
        },
      },
    },
  );

  try {
    await supabase.auth.getClaims();
  } catch (error) {
    console.warn(
      "[supabase-proxy] Session verification temporarily unavailable:",
      error instanceof Error ? error.name : "UnknownError",
    );
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
