import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { monitoringFetch } from "@/lib/monitoring/capture";

/**
 * Next 16 Proxy owns the SSR refresh cycle.
 *
 * Server Components cannot persist refreshed cookies. Keeping refresh here
 * ensures the rotated token is written to both the downstream request and the
 * browser response before any Server Component or Route Handler reads it.
 */
export async function proxy(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  // OAuth callback exchanges its own code for a session; do not race that
  // exchange with a refresh based on the previous cookie.
  if (request.nextUrl.pathname === "/auth/callback") {
    return supabaseResponse;
  }

  // Router prefetches should not rotate tokens ahead of the real navigation.
  if (
    request.headers.has("next-router-prefetch") ||
    request.headers.has("next-router-segment-prefetch")
  ) {
    return supabaseResponse;
  }

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      global: { fetch: monitoringFetch() },
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet, headers?: Record<string, string>) {
          cookiesToSet.forEach(({ name, value }) => {
            request.cookies.set(name, value);
          });

          supabaseResponse = NextResponse.next({ request });

          cookiesToSet.forEach(({ name, value, options }) => {
            supabaseResponse.cookies.set(name, value, options);
          });
          Object.entries(headers ?? {}).forEach(([key, value]) => {
            supabaseResponse.headers.set(key, value);
          });
        },
      },
    },
  );

  // This is the single refresh point for SSR requests. Do not replace with
  // getSession(): claims must be verified, and refreshed cookies must reach
  // the Server Components on this same request.
  try {
    await supabase.auth.getClaims();
  } catch (error) {
    // A transient Auth outage must not turn into a forced logout or redirect.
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
