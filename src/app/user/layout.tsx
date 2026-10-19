import React from "react";
import UserContextProvider from "@/context/userContext";
import { createPageMetadata } from "@/lib/seo/siteMeta";

export const metadata = createPageMetadata({
  title: "Mi cuenta",
  description: "Área privada de cuenta de RouMenu.",
  path: "/user",
  noindex: true,
});

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div>
      <UserContextProvider>{children}</UserContextProvider>
    </div>
  );
}
