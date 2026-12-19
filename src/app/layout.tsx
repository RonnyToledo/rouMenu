import React from "react";
import { Metadata, Viewport } from "next";
import { Inter, Geist, Fraunces } from "next/font/google";
import "./globals.css";
import "./navigation.css";
import "react-phone-input-2/lib/style.css";
import { Toaster } from "@/components/ui/sonner";
import { GoogleAnalytics } from "@next/third-parties/google";
import Header from "@/components/home_UI/Home/Header";
import { Analytics } from "@vercel/analytics/next";
import { buildSiteMetadata } from "@/lib/seo/siteMeta";
import { AppProvider } from "@/context/AppContext";
import { NotificationWrapper } from "@/components/NotificationWrapper";
import { PushNotificationInitializer } from "@/components/PushNotificationInitializer";
import { JsonLd } from "@/components/seo/JsonLd";
import ErrorReporter from "@/components/monitoring/ErrorReporter";
import { cn } from "@/lib/utils";

const geist = Geist({ subsets: ["latin"], variable: "--font-sans" });

const inter = Inter({ subsets: ["latin"] });

// Voz editorial para titulares: una serif real, no la serif del sistema.
const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  display: "swap",
});

function getRootMetadata() {
  return buildSiteMetadata({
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

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0a0a" },
  ],
};

export async function generateMetadata(): Promise<Metadata> {
  const { jsonLd, ...metadata } = await getRootMetadata();
  void jsonLd;
  return {
    ...metadata,
    icons: {
      icon: "/icon-192x192.svg",
    },
  };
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
    <html
      lang="es"
      className={cn("font-sans", geist.variable, fraunces.variable)}
    >
      <body className={inter.className}>
        <ErrorReporter />
        <RootStructuredData />
        <div className="flex justify-center bg-secondary transition-colors duration-200 font-normal font-serif leading-none tracking-tighters">
          <div className="w-full max-w-360 bg-background shadow-xl/30 min-h-dvh transition-colors duration-200">
            <AppProvider>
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

async function RootStructuredData() {
  const { jsonLd } = await getRootMetadata();
  return <JsonLd data={jsonLd} />;
}
