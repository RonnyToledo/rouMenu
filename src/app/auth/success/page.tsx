"use client";

import { useEffect } from "react";
import { useSearchParams } from "next/navigation";

const SAFE_ORIGINS = [
  "http://localhost:3000",
  "https://roumenu.vercel.app",
  "https://www.roumenu.vercel.app",
];

function isSafeRedirect(value: string | null) {
  if (!value || value.startsWith("//")) return "/dashboard";

  if (value.startsWith("/")) {
    return value;
  }

  try {
    const url = new URL(value);
    return SAFE_ORIGINS.includes(url.origin) ? url.pathname + url.search : "/dashboard";
  } catch {
    return "/dashboard";
  }
}

export default function AuthSuccess() {
  const searchParams = useSearchParams();
  const redirectTo = isSafeRedirect(searchParams.get("redirectTo"));

  useEffect(() => {
    if (window.opener && !window.opener.closed) {
      window.opener.postMessage(
        { type: "supabase-auth-success" },
        window.location.origin,
      );
      window.close();
    } else {
      window.location.href = redirectTo;
    }
  }, [redirectTo]);

  return (
    <div className="flex items-center justify-center min-h-screen bg-slate-50">
      <div className="text-center">
        <div className="mb-4">
          <svg
            className="w-16 h-16 text-green-500 mx-auto"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
        </div>
        <h1 className="text-2xl font-bold text-slate-800 mb-2">
          ¡Inicio de sesión exitoso!
        </h1>
        <p className="text-slate-600">Redirigiendo...</p>
      </div>
    </div>
  );
}
