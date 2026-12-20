import Link from "next/link";
import { createPublicSupabaseClient } from "@/lib/core/supabase-server";
import { BannerApp } from "@/lib/core/image";
import { FaMapMarkerAlt, FaTools, FaMedrt } from "react-icons/fa";
import { FaMoneyBillTransfer } from "react-icons/fa6";
import {
  MdLocalShipping,
  MdDevices,
  MdOutlineCoffeeMaker,
  MdOutlineRestaurantMenu,
  MdMonetizationOn,
} from "react-icons/md";
import { IoColorPaletteOutline } from "react-icons/io5";
import { GiClothes } from "react-icons/gi";
import { RiVerifiedBadgeFill } from "react-icons/ri";
import AppImage from "@/components/ui/AppImage";
import { createPageMetadata } from "@/lib/seo/siteMeta";

const supabase = createPublicSupabaseClient();

export async function generateMetadata({ params }: ProvinciaPageProps) {
  const { location } = await params;
  const municipio = decodeURIComponent(location);
  const now = new Date().toISOString();

  const { data, count, error } = await supabase
    .from("stores")
    .select("name, poster_url, banner_url", {
      count: "exact",
    })
    .eq("municipality", municipio)
    .eq("active", true)
    .or(`plan_expires_at.is.null,plan_expires_at.gt.${now}`)
    .order("visitas", { ascending: false })
    .limit(1);

  if (error) {
    console.error("Municipality metadata error:", error);
  }

  const businessCount = count ?? 0;

  const description = businessCount
    ? `Encuentra ${businessCount} ${
        businessCount === 1 ? "negocio" : "negocios"
      } en ${municipio}, Cuba. Explora tiendas, productos y servicios locales en RouMenu y contacta directamente con cada comercio.`
    : `Explora negocios, tiendas, productos y servicios de ${municipio}, Cuba. Descubre comercios locales y sus catálogos digitales en RouMenu.`;

  const image = data?.[0]?.banner_url || data?.[0]?.poster_url;

  return createPageMetadata({
    title: `Negocios en ${municipio}, Cuba`,
    description,
    path: `/lugares/${encodeURIComponent(municipio)}`,
    keywords: [
      municipio,
      `negocios en ${municipio}`,
      `tiendas en ${municipio}`,
    ],
    ...(image
      ? {
          image,
          imageAlt: `Negocios locales en ${municipio}`,
        }
      : {}),
  });
}

interface ProvinciaPageProps {
  params: Promise<{ location: string }>;
}

// Modelo de presentación.
// Los nombres antiguos solo se conservan aquí para no
// obligar a modificar el diseño de las tarjetas.
interface SitioItem {
  UUID: string;
  name: string;
  sitioweb: string;
  urlPoster?: string | null;
  banner?: string | null;
  municipio?: string | null;
  region?: { name: string } | null;
  tipo?: string | null;
  domicilio?: boolean;
  plan?: string | null;
  verified?: boolean;
}

const TIPO_ICON: Record<string, React.ElementType> = {
  Maquillaje: IoColorPaletteOutline,
  Cafetería: MdOutlineCoffeeMaker,
  Restaurante: MdOutlineRestaurantMenu,
  Farmacia: FaMedrt,
  Ferretería: FaTools,
  Remesas: FaMoneyBillTransfer,
  Ropa: GiClothes,
  Tecnología: MdDevices,
};

const iconFor = (tipo?: string) => TIPO_ICON[tipo ?? ""] ?? MdMonetizationOn;

export default async function ProvinciaPage({ params }: ProvinciaPageProps) {
  const { location } = await params;
  const municipio = decodeURIComponent(location);
  const now = new Date().toISOString();

  // Consulta usando exclusivamente el esquema canónico.
  const { data: sitios, error } = await supabase
    .from("stores")
    .select(
      `
      id_uuid,
      name,
      slug,
      poster_url,
      banner_url,
      municipality,
      category_type,
      delivery_enabled,
      plan_id,
      verified,
      region_code
    `,
    )
    .eq("municipality", municipio)
    .eq("active", true)
    .or(`plan_expires_at.is.null,plan_expires_at.gt.${now}`)
    .order("name", { ascending: true });

  if (error) {
    console.error("Error fetching stores for municipality:", error);

    return (
      <main className="min-h-screen bg-white p-4">
        <div className="mx-auto max-w-4xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h1 className="mb-2 text-2xl font-bold text-slate-900">
            {municipio}
          </h1>
          <p className="text-sm text-slate-500">
            No se pudieron cargar los negocios. Intenta de nuevo más tarde.
          </p>
        </div>
      </main>
    );
  }

  // Obtener códigos de región de las tiendas.
  const regionCodes = [
    ...new Set(
      (sitios ?? [])
        .map((site) => site.region_code)
        .filter((code): code is string => Boolean(code)),
    ),
  ];

  // Resolver nombres desde regions.
  const { data: regions, error: regionsError } = regionCodes.length
    ? await supabase
        .from("regions")
        .select("region_code, name")
        .in("region_code", regionCodes)
    : { data: [], error: null };

  if (regionsError) {
    console.error("Error fetching regions for municipality:", regionsError);
  }

  const regionNames = new Map(
    (regions ?? []).map((region) => [region.region_code, region.name]),
  );

  // Adaptación al modelo visual.
  const list: SitioItem[] = (sitios ?? []).map((site) => ({
    UUID: site.id_uuid,
    name: site.name ?? "Negocio",
    sitioweb: site.slug,
    urlPoster: site.poster_url,
    banner: site.banner_url,
    municipio: site.municipality,
    tipo: site.category_type,
    domicilio: site.delivery_enabled,
    plan: site.plan_id,
    verified: site.verified,
    region: site.region_code
      ? {
          name: regionNames.get(site.region_code) ?? "",
        }
      : null,
  }));

  return (
    <>
      <div className="noise-overlay" aria-hidden="true" />

      <main className="min-h-screen bg-white">
        <div className="relative overflow-hidden border-b border-slate-200 px-3 pb-8 pt-14">
          <div
            className="pointer-events-none absolute inset-0 opacity-[0.35]"
            style={{
              backgroundImage:
                "linear-gradient(#F1F5F9 1px, transparent 1px), linear-gradient(90deg, #F1F5F9 1px, transparent 1px)",
              backgroundSize: "56px 56px",
            }}
          />

          <div
            className="pointer-events-none absolute"
            style={{
              width: 520,
              height: 520,
              top: -240,
              left: "50%",
              transform: "translateX(-50%)",
              background:
                "radial-gradient(circle, rgba(15,23,42,0.10) 0%, transparent 70%)",
              filter: "blur(70px)",
            }}
          />

          <div className="relative z-10 mx-auto max-w-2xl">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-4 py-2">
              <FaMapMarkerAlt className="text-[11px] text-slate-500" />
              <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-600">
                {list.length > 0
                  ? `${list.length} ${
                      list.length === 1 ? "negocio" : "negocios"
                    }`
                  : "Territorio"}
              </span>
            </div>

            <h1
              className="mb-3 font-serif font-bold leading-[0.92] text-slate-900"
              style={{ fontSize: "clamp(2.4rem, 8vw, 4rem)" }}
            >
              Negocios en
              <br />
              <span className="text-slate-500">{municipio}</span>
            </h1>

            <p className="max-w-xs text-sm font-light leading-relaxed text-slate-500">
              Descubre los catálogos con presencia en este municipio. Toca
              cualquiera para verlo completo.
            </p>
          </div>
        </div>

        <section className="mx-auto max-w-2xl px-3 py-8">
          {list.length === 0 ? (
            <p className="py-10 text-center text-sm text-slate-500">
              No se encontraron negocios en {municipio}.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {list.map((sitio) => {
                const Icon = iconFor(sitio.tipo || "");

                return (
                  <Link
                    key={sitio.UUID}
                    href={`/t/${sitio.sitioweb}`}
                    className="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-shadow hover:shadow-md"
                  >
                    <div className="relative h-36 w-full overflow-hidden bg-slate-100">
                      <AppImage
                        src={sitio.banner || sitio.urlPoster || BannerApp}
                        alt={sitio.name}
                        width={100}
                        height={100}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />

                      {sitio.plan && (
                        <span className="absolute left-2 top-2 rounded bg-white/90 px-1.5 py-0.5 text-[10px] font-bold text-slate-600 shadow-sm">
                          {sitio.plan === "business"
                            ? "Business"
                            : sitio.plan === "pro"
                              ? "⭐ Pro"
                              : sitio.plan === "growth"
                                ? "Growth"
                                : sitio.plan === "starter"
                                  ? "Starter"
                                  : "Trial"}
                        </span>
                      )}
                    </div>

                    <div className="p-3.5">
                      <div className="mb-1 flex items-center gap-1.5">
                        <p className="truncate text-sm font-bold text-slate-900">
                          {sitio.name}
                        </p>

                        {sitio.verified && (
                          <RiVerifiedBadgeFill
                            aria-label="Negocio verificado"
                            className="shrink-0 text-blue-500"
                          />
                        )}
                      </div>

                      <p className="mb-3 flex items-center gap-1 text-[11px] text-slate-500">
                        <FaMapMarkerAlt className="text-[10px]" />
                        {sitio.municipio ? `${sitio.municipio}, ` : ""}
                        {sitio.region?.name ?? ""}

                        {sitio.domicilio && (
                          <MdLocalShipping className="ml-1 text-[12px] text-slate-500" />
                        )}
                      </p>

                      <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-2">
                        {sitio.tipo && (
                          <span className="flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2 py-1 text-[10px] font-semibold text-slate-600">
                            <Icon className="text-[11px]" />
                            {sitio.tipo}
                          </span>
                        )}

                        <span className="rounded-full bg-slate-100 px-2 py-1 text-[10px] font-semibold text-slate-700">
                          Ver catálogo →
                        </span>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </section>
      </main>
    </>
  );
}
