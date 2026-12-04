import React from "react";
import { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import "react-phone-input-2/lib/style.css";
import { Toaster } from "sileo";
import { GoogleAnalytics } from "@next/third-parties/google";
import Header from "@/components/home_UI/Home/Header";
import { Analytics } from "@vercel/analytics/next";
import { buildSiteMetadata } from "@/lib/seo/siteMeta";
import { AppProvider } from "@/context/AppContext";
import { NotificationWrapper } from "@/components/NotificationWrapper";
import { PushNotificationInitializer } from "@/components/PushNotificationInitializer";
import { ErrorMonitoring } from "@/components/monitoring/ErrorMonitoring";

const inter = Inter({ subsets: ["latin"] });

export async function generateMetadata(): Promise<Metadata> {
  return await buildSiteMetadata({
    pageTitle: "Descubre negocios, tiendas y productos",
    description:
      "RouMenu conecta personas con negocios locales: explora tiendas, productos y servicios por ubicación, consulta catálogos digitales y encuentra dónde comprar.",
    url: "https://roumenu.vercel.app",
    path: "/",
    locale: "es_ES",
    language: "es-ES",
    twitterHandle: "@roumenu",
    keywords: [
      "descubrir tiendas",
      "catálogos de negocios",
      "comprar local",
      "directorio de negocios cubanos",
    ],
  });
}

// Ya no se resuelve get_home_content aquí: cada página pide, en su
// propio Server Component, únicamente los datos que va a usar (ver
// app/page.tsx). AppProvider ahora arranca sin storeSSD; lo que siga
// leyendo generalData en otras páginas debe migrar a pedir sus datos
// igual que Home, o seguir poblando generalData desde ese mismo lugar.
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const GA_ID = process.env.NEXT_PUBLIC_GOOGLE_ANALITYCS;

  return (
    <html lang="es ">
      <body className={inter.className}>
        <div className="flex justify-center bg-secondary transition-colors duration-500 font-normal font-serif leading-none tracking-tighters">
          <div className="max-w-md w-full bg-background shadow-xl/30 min-h-dvh transition-colors duration-500">
            <AppProvider>
              <ErrorMonitoring />
              <PushNotificationInitializer autoRequest={false} debug={false} />

              <NotificationWrapper
                autoRequestPermission={false}
                enableAutoMonitoring={false}
              />
              <Header>
                {children}
                <Toaster position="top-center" />
              </Header>
            </AppProvider>
          </div>
        </div>
        <GoogleAnalytics gaId={GA_ID || ""} />
        <Analytics />
      </body>
    </html>
  );
}
