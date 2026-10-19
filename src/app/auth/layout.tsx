import type { ReactNode } from "react";
import { createPageMetadata } from "@/lib/seo/siteMeta";

export const metadata = createPageMetadata({
  title: "Autenticación",
  description: "Verificación de acceso a RouMenu.",
  path: "/auth/success",
  noindex: true,
});

export default function AuthLayout({ children }: { children: ReactNode }) {
  return children;
}
