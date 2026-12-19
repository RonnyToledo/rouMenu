import {
  PageHero,
  SectionHeading,
  CTASection,
} from "@/components/home_UI/General/public-site";
import Link from "next/link";
import {
  ArrowRight,
  BriefcaseBusiness,
  Compass,
  Package,
  Clock3,
  Phone,
  Search,
  Store,
} from "lucide-react";
import { RiVerifiedBadgeFill } from "react-icons/ri";
import {
  getFeaturedStore,
  getPlatformStats,
  getSampleProducts,
  type FeaturedStore,
  type SampleProduct,
} from "@/lib/store/public-data";
import { createPageMetadata } from "@/lib/seo/siteMeta";

export const revalidate = 3600;

export const metadata = createPageMetadata({
  title: "Cómo funciona RouMenu",
  description:
    "Explora lugares, encuentra negocios locales, compara productos y consulta sus catálogos. Conoce cómo RouMenu ayuda a conectar clientes y comercios.",
  path: "/como-funciona",
  keywords: ["cómo funciona RouMenu", "descubrir negocios", "catálogo online"],
});

const discoveryModes = [
  {
    number: "01",
    icon: Compass,
    eyebrow: "Lugares",
    title: "Explora por lugar",
    description:
      "Comienza por un país, región o ciudad y descubre qué negocios, productos y servicios están disponibles allí.",
    href: "/lugares",
  },
  {
    number: "02",
    icon: Store,
    eyebrow: "Negocios",
    title: "Descubre negocios",
    description:
      "Encuentra negocios, conoce lo que ofrecen y consulta la información que necesitas antes de contactar.",
    href: "/#catalogos",
  },
  {
    number: "03",
    icon: Package,
    eyebrow: "Productos y servicios",
    title: "Busca lo que necesitas",
    description:
      "Busca un producto o servicio y descubre qué negocios lo ofrecen, junto con ubicación, precio y disponibilidad.",
    href: "/productos",
  },
] as const;

const journeySteps = [
  ["01", "Buscar", "Define qué necesitas o dónde quieres explorar."],
  [
    "02",
    "Descubrir",
    "Encuentra negocios, productos y servicios relacionados.",
  ],
  [
    "03",
    "Comparar",
    "Consulta diferentes opciones y la información disponible.",
  ],
  [
    "04",
    "Conocer",
    "Revisa horarios, ubicación, catálogo y otros datos públicos.",
  ],
  [
    "05",
    "Contactar",
    "Utiliza los medios disponibles para comunicarte con el negocio.",
  ],
] as const;

const businessSteps = [
  [
    "01",
    "Crea tu presencia",
    "Configura la información pública de tu negocio.",
  ],
  [
    "02",
    "Muestra lo que ofreces",
    "Presenta productos, servicios y otra información relevante.",
  ],
  [
    "03",
    "Mantén tu información actualizada",
    "Actualiza horarios, contacto y contenido cuando sea necesario.",
  ],
  [
    "04",
    "Hazte descubrible",
    "Permite que las personas encuentren tu negocio desde distintos puntos de entrada.",
  ],
] as const;

const startingPoints = [
  ["Explorar lugares", "/lugares", Compass],
  ["Buscar negocios", "/#catalogos", Store],
  ["Buscar productos y servicios", "/productos", Search],
] as const;

type Stats = Awaited<ReturnType<typeof getPlatformStats>>;
type OptionalStats = Stats | null;

function DiscoveryMockup() {
  return (
    <div className="relative rounded-[2rem] border border-slate-200 bg-white p-4 shadow-[0_24px_70px_-35px_rgba(15,23,42,.45)] sm:p-6">
      <div className="flex items-center justify-between border-b border-slate-100 pb-4">
        <span className="text-sm font-semibold text-slate-900">
          Buscar en RouMenu
        </span>
        <span className="size-2 rounded-full bg-slate-300" aria-hidden="true" />
      </div>
      <div className="mt-5 flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-500">
        <Search className="size-4" aria-hidden="true" />
        <span>¿Qué estás buscando?</span>
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-slate-200 p-4">
          <Compass className="size-5 text-slate-700" aria-hidden="true" />
          <p className="mt-8 text-sm font-semibold text-slate-900">Lugares</p>
          <p className="mt-1 text-xs text-slate-500">Explora por ubicación</p>
        </div>
        <div className="rounded-xl border border-slate-200 p-4">
          <Store className="size-5 text-slate-700" aria-hidden="true" />
          <p className="mt-8 text-sm font-semibold text-slate-900">Negocios</p>
          <p className="mt-1 text-xs text-slate-500">Conoce quién ofrece</p>
        </div>
      </div>
      <div className="mt-3 flex items-center justify-between rounded-xl bg-slate-950 px-4 py-4 text-white">
        <div className="flex items-center gap-3">
          <Package className="size-5" aria-hidden="true" />
          <span className="text-sm font-medium">Productos y servicios</span>
        </div>
        <ArrowRight className="size-4" aria-hidden="true" />
      </div>
    </div>
  );
}

function ModeMockup({
  number,
  stats,
  store,
  products,
}: {
  number: string;
  stats: OptionalStats;
  store: FeaturedStore | null;
  products: SampleProduct[];
}) {
  if (number === "01")
    return (
      <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
          <Compass className="size-4" aria-hidden="true" /> Lugares
        </div>
        <div className="mt-5 flex flex-wrap items-center gap-2 text-sm font-medium text-slate-900">
          <span className="rounded-lg bg-white px-3 py-2 shadow-sm">País</span>
          <span className="text-slate-600">/</span>
          <span className="rounded-lg bg-white px-3 py-2 shadow-sm">
            Región
          </span>
          <span className="text-slate-600">/</span>
          <span className="rounded-lg bg-white px-3 py-2 shadow-sm">
            Ciudad
          </span>
        </div>
        <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-2 border-t border-slate-200 pt-4 text-center text-xs text-slate-500">
          <span>
            <b className="block text-lg text-slate-900">
              {stats?.stores ?? "—"}
            </b>
            negocios
          </span>
          <span>
            <b className="block text-lg text-slate-900">
              {stats?.products ?? "—"}
            </b>
            productos
          </span>
          <span>
            <b className="block text-lg text-slate-900">
              {stats?.regions ?? "—"}
            </b>
            regiones
          </span>
        </div>
      </div>
    );

  if (number === "02")
    return (
      <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
        <span className="text-xs font-semibold text-slate-500">Negocio</span>
        <h4 className="mt-6 text-2xl font-semibold tracking-tight text-slate-950">
          {store?.name ?? "Tu negocio"}
        </h4>
        {store?.tipo && (
          <p className="mt-1 text-sm text-slate-500">{store.tipo}</p>
        )}
        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-2 text-xs text-slate-600">
          <span className="rounded-lg bg-white px-3 py-3">Productos</span>
          <span className="rounded-lg bg-white px-3 py-3">Horarios</span>
          <span className="rounded-lg bg-white px-3 py-3">Ubicación</span>
          <span className="rounded-lg bg-white px-3 py-3">Contacto</span>
        </div>
      </div>
    );

  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
      <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
        <Search className="size-4" aria-hidden="true" />
        {products[0] ? `“${products[0].title}”` : "Buscar productos"}
      </div>
      <div className="mt-5 flex flex-col gap-3">
        {products.length === 0 ? (
          <p className="rounded-xl bg-white px-3 py-4 text-sm text-slate-600">
            No hay productos de muestra disponibles.
          </p>
        ) : (
          products.map((p) => (
            <div
              key={p.id}
              className="flex items-center justify-between gap-3 rounded-xl bg-white px-3 py-3"
            >
              <div className="min-w-0">
                <p className="truncate max-w-20 text-sm font-semibold text-slate-900">
                  {p.title}
                </p>
                <p className="mt-1 flex items-center gap-1 truncate text-xs text-slate-500">
                  {p.store}
                  {p.verified && (
                    <RiVerifiedBadgeFill
                      aria-label="Negocio verificado"
                      className="shrink-0 text-blue-500"
                    />
                  )}
                </p>
              </div>
              <span className="shrink-0 text-xs font-medium text-slate-600">
                {p.price ?? p.municipio}
              </span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export default async function HowPage() {
  const [statsResult, storeResult, productsResult] = await Promise.allSettled([
    getPlatformStats(),
    getFeaturedStore(),
    getSampleProducts(3),
  ]);
  const stats = statsResult.status === "fulfilled" ? statsResult.value : null;
  const store = storeResult.status === "fulfilled" ? storeResult.value : null;
  const products =
    productsResult.status === "fulfilled" ? productsResult.value : [];
  const hasLiveDataError =
    statsResult.status === "rejected" ||
    storeResult.status === "rejected" ||
    productsResult.status === "rejected";

  const p0 = products[0];
  const storeName = store?.name ?? "Tu negocio";

  return (
    <main>
      <PageHero
        eyebrow="Cómo funciona"
        title="Descubre lo que necesitas. Conecta con quien lo ofrece."
        description="RouMenu conecta personas con lugares, negocios, productos y servicios desde una experiencia simple de descubrir y explorar."
      />

      {hasLiveDataError && (
        <p
          className="mx-auto max-w-7xl px-5 pt-4 text-sm text-slate-600 lg:px-8"
          role="status"
        >
          No se pudieron cargar algunos datos en vivo. El resto de la página
          sigue disponible; vuelve a intentarlo más tarde.
        </p>
      )}

      <section className="mx-auto grid max-w-7xl grid-cols-1 gap-12 px-5 py-16 lg:grid-cols-[.9fr_1.1fr] lg:items-center lg:px-8 lg:py-28">
        <div>
          <span className="text-xs font-bold uppercase tracking-[.2em] text-slate-500">
            La idea
          </span>
          <h2 className="mt-5 max-w-xl text-3xl font-semibold tracking-tight text-slate-950 sm:text-5xl">
            Una búsqueda puede llevarte mucho más lejos.
          </h2>
          <p className="mt-6 max-w-lg text-base leading-8 text-slate-600">
            Puedes comenzar por un lugar, buscar directamente un negocio o
            encontrar el producto o servicio que necesitas. RouMenu conecta esas
            posibilidades para ayudarte a descubrir opciones relevantes.
          </p>
        </div>
        <DiscoveryMockup />
      </section>

      <section className="border-y border-slate-200 bg-slate-50">
        <div className="mx-auto max-w-7xl px-5 py-16 lg:px-8 lg:py-24">
          <SectionHeading
            eyebrow="Tres formas de empezar"
            title="Encuentra lo que buscas desde el punto de partida que prefieras."
          />
          <div className="mt-12 grid grid-cols-1 gap-5 lg:grid-cols-3">
            {discoveryModes.map((mode) => {
              const Icon = mode.icon;
              return (
                <Link
                  href={mode.href}
                  key={mode.number}
                  className="group rounded-3xl border border-slate-200 bg-white p-5 transition duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-slate-900/5 sm:p-6"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold tracking-[.18em] text-slate-600">
                      {mode.number}
                    </span>
                    <Icon
                      className="size-5 text-slate-600"
                      aria-hidden="true"
                    />
                  </div>
                  <h3 className="mt-12 text-2xl font-semibold tracking-tight text-slate-950">
                    {mode.title}
                  </h3>
                  <p className="mt-3 min-h-20 text-sm leading-6 text-slate-600">
                    {mode.description}
                  </p>
                  <ModeMockup
                    number={mode.number}
                    stats={stats}
                    store={store}
                    products={products}
                  />
                  <span className="mt-5 flex items-center gap-2 text-sm font-semibold text-slate-800">
                    Explorar{" "}
                    <ArrowRight
                      className="size-4 transition-transform group-hover:translate-x-1"
                      aria-hidden="true"
                    />
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-16 lg:px-8 lg:py-28">
        <SectionHeading
          eyebrow="El recorrido"
          title="De una necesidad a una decisión."
          description="RouMenu acompaña el descubrimiento sin complicarlo."
        />
        <div className="mt-14 grid gap-0 md:grid-cols-5">
          {journeySteps.map(([number, title, description], index) => (
            <div
              key={number}
              className="relative border-l border-slate-200 py-5 pl-6 md:border-l-0 md:border-t md:pl-0 md:pr-5 md:pt-8"
            >
              <span
                className="absolute -left-2 top-5 size-4 rounded-full border-4 border-white bg-slate-800 md:-top-2 md:left-0"
                aria-hidden="true"
              />
              <p className="text-xs font-bold tracking-[.18em] text-slate-600">
                {number}
              </p>
              <h3 className="mt-3 text-lg font-semibold text-slate-950">
                {title}
              </h3>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                {description}
              </p>
              {index < 4 && (
                <ArrowRight
                  className="absolute right-4 top-8 hidden size-4 text-slate-300 md:block"
                  aria-hidden="true"
                />
              )}
            </div>
          ))}
        </div>
      </section>

      <section className="bg-slate-950 text-white">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-12 px-5 py-16 lg:grid-cols-[.7fr_1.3fr] lg:items-center lg:px-8 lg:py-24">
          <div>
            <span className="text-xs font-bold uppercase tracking-[.2em] text-slate-600">
              La información importa
            </span>
            <h2 className="mt-5 text-3xl font-semibold tracking-tight sm:text-5xl">
              Más que un nombre y una dirección.
            </h2>
            <p className="mt-6 max-w-md leading-7 text-slate-300">
              Cada negocio puede mostrar la información que ayuda a las personas
              a decidir qué opción explorar o contactar.
            </p>
            <p className="mt-6 text-sm text-slate-600">
              La información disponible depende de cada negocio.
            </p>
          </div>
          <div className="relative min-h-75 rounded-3xl border border-slate-700 bg-slate-900 p-6">
            <div className="mx-auto flex max-w-xs flex-col gap-3 rounded-2xl border border-slate-700 bg-slate-950 p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-600">
                  Perfil del negocio
                </span>
                <span className="size-2 rounded-full bg-slate-500" />
              </div>
              <h3 className="mt-4 flex items-center gap-2 text-xl font-semibold">
                {storeName}
                {store?.verified && (
                  <RiVerifiedBadgeFill
                    aria-label="Negocio verificado"
                    className="text-blue-500"
                  />
                )}
              </h3>
              {store?.tipo && (
                <p className="text-sm text-slate-600">{store.tipo}</p>
              )}
              <div className="mt-5 grid grid-cols-2 gap-2 text-xs text-slate-300">
                {[
                  "Ubicación",
                  "Horarios",
                  "Productos",
                  "Servicios",
                  "Precios",
                  "Contacto",
                ].map((item) => (
                  <span
                    key={item}
                    className="rounded-lg border border-slate-800 px-3 py-2"
                  >
                    {item}
                  </span>
                ))}
              </div>
            </div>
            <span className="absolute left-6 top-8 rounded-full border border-slate-700 px-3 py-1.5 text-xs text-slate-300">
              Ubicación
            </span>
            <span className="absolute right-6 top-20 rounded-full border border-slate-700 px-3 py-1.5 text-xs text-slate-300">
              Disponibilidad
            </span>
            <span className="absolute bottom-8 left-10 rounded-full border border-slate-700 px-3 py-1.5 text-xs text-slate-300">
              Descripción
            </span>
            <span className="absolute bottom-6 right-10 rounded-full border border-slate-700 px-3 py-1.5 text-xs text-slate-300">
              Redes
            </span>
          </div>
        </div>
      </section>

      {p0 && store && (
        <section className="mx-auto max-w-7xl px-5 py-16 lg:px-8 lg:py-28">
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-[.8fr_1.2fr] lg:items-start">
            <div>
              <span className="text-xs font-bold uppercase tracking-[.2em] text-slate-500">
                Un ejemplo
              </span>
              <h2 className="mt-5 text-3xl font-semibold tracking-tight text-slate-950 sm:text-5xl">
                Supongamos que estás buscando algo.
              </h2>
              <p className="mt-6 max-w-md leading-7 text-slate-600">
                Una necesidad concreta puede convertirse en un recorrido claro
                para conocer y contactar una opción.
              </p>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5 sm:col-span-2">
                <p className="text-xs font-bold uppercase tracking-[.16em] text-slate-600">
                  Necesidad
                </p>
                <p className="mt-4 text-xl font-medium text-slate-900">
                  “Quiero encontrar {p0.title} cerca de mí.”
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 p-5">
                <p className="text-xs font-bold uppercase tracking-[.16em] text-slate-600">
                  RouMenu
                </p>
                <p className="mt-3 font-semibold text-slate-900">
                  {products.length}{" "}
                  {products.length === 1
                    ? "opción encontrada"
                    : "opciones encontradas"}
                </p>
                <div className="mt-4 flex flex-col gap-3">
                  {products.map((p) => (
                    <div
                      key={p.id}
                      className="flex justify-between gap-3 text-sm"
                    >
                      <span className="truncate text-slate-700">{p.title}</span>
                      <span className="shrink-0 text-slate-500">
                        {p.municipio ?? p.store}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="rounded-2xl bg-slate-950 p-5 text-white">
                <p className="flex items-center gap-1 text-xs font-bold uppercase tracking-[.16em] text-slate-600">
                  {store.name}
                  {store.verified && (
                    <RiVerifiedBadgeFill
                      aria-label="Negocio verificado"
                      className="text-blue-500"
                    />
                  )}
                </p>
                {store.tipo && (
                  <p className="mt-3 font-semibold">{store.tipo}</p>
                )}
                <p className="mt-1 text-sm text-slate-600">
                  Información pública
                </p>
                <div className="mt-5 flex flex-col gap-2 text-sm text-slate-300">
                  {store.products.map((title) => (
                    <span key={title} className="truncate">
                      {title}
                    </span>
                  ))}
                </div>
                <span className="mt-6 inline-flex items-center gap-2 text-sm font-semibold">
                  Contactar negocio{" "}
                  <ArrowRight className="size-4" aria-hidden="true" />
                </span>
              </div>
            </div>
          </div>
        </section>
      )}

      <section className="bg-slate-50">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-12 px-5 py-16 lg:grid-cols-[1fr_.9fr] lg:items-center lg:px-8 lg:py-24">
          <div>
            <span className="text-xs font-bold uppercase tracking-[.2em] text-slate-500">
              Para negocios
            </span>
            <h2 className="mt-5 text-3xl font-semibold tracking-tight text-slate-950 sm:text-5xl">
              Tu negocio también forma parte del descubrimiento.
            </h2>
            <p className="mt-6 max-w-lg leading-7 text-slate-600">
              RouMenu permite crear una presencia pública clara para que las
              personas puedan encontrar tu negocio, conocer lo que ofreces y
              acceder a tu información.
            </p>
            <div className="mt-10 flex flex-col gap-6">
              {businessSteps.map(([number, title, description]) => (
                <div key={number} className="flex gap-4">
                  <span className="text-xs font-bold tracking-[.16em] text-slate-600">
                    {number}
                  </span>
                  <div>
                    <h3 className="font-semibold text-slate-950">{title}</h3>
                    <p className="mt-1 text-sm leading-6 text-slate-600">
                      {description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-[2rem] border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <span className="text-sm font-semibold text-slate-900">
                Mi negocio
              </span>
              <BriefcaseBusiness
                className="size-5 text-slate-600"
                aria-hidden="true"
              />
            </div>
            <h3 className="mt-8 flex items-center gap-2 text-2xl font-semibold text-slate-950">
              {storeName}
              {store?.verified && (
                <RiVerifiedBadgeFill
                  aria-label="Negocio verificado"
                  className="shrink-0 text-blue-500"
                />
              )}
            </h3>
            {store?.tipo && (
              <p className="mt-1 text-sm text-slate-500">{store.tipo}</p>
            )}
            <div className="mt-8 border-t border-slate-100 pt-5">
              <p className="text-xs font-bold uppercase tracking-[.16em] text-slate-600">
                Productos / Servicios
              </p>
              {store && store.products.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-2">
                  {store.products.map((item) => (
                    <span
                      key={item}
                      className="rounded-lg bg-slate-100 px-3 py-2 text-sm text-slate-700"
                    >
                      {item}
                    </span>
                  ))}
                </div>
              )}
              <div className="mt-8 grid grid-cols-2 gap-4 text-sm text-slate-600">
                <span className="flex items-center gap-2">
                  <Clock3 className="size-4" aria-hidden="true" /> Horario
                </span>
                <span className="flex items-center gap-2">
                  <Phone className="size-4" aria-hidden="true" /> Contacto
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-16 lg:px-8 lg:py-24">
        <SectionHeading title="Una plataforma, dos perspectivas." />
        <div className="mt-12 grid grid-cols-1 items-center gap-5 md:grid-cols-[1fr_auto_1fr]">
          <div className="rounded-3xl border border-slate-200 p-7">
            <p className="text-xs font-bold uppercase tracking-[.18em] text-slate-600">
              Personas
            </p>
            <div className="mt-6 flex flex-wrap gap-2">
              {["Buscar", "Explorar", "Comparar", "Conocer", "Contactar"].map(
                (item) => (
                  <span
                    key={item}
                    className="rounded-lg bg-slate-100 px-3 py-2 text-sm text-slate-700"
                  >
                    {item}
                  </span>
                ),
              )}
            </div>
          </div>
          <div className="grid size-24 place-items-center rounded-full bg-slate-950 text-center text-sm font-semibold text-white">
            RouMenu
          </div>
          <div className="rounded-3xl border border-slate-200 p-7">
            <p className="text-xs font-bold uppercase tracking-[.18em] text-slate-600">
              Negocios
            </p>
            <div className="mt-6 flex flex-wrap gap-2">
              {[
                "Presentarse",
                "Mostrar",
                "Actualizar",
                "Ser descubiertos",
                "Conectar",
              ].map((item) => (
                <span
                  key={item}
                  className="rounded-lg bg-slate-100 px-3 py-2 text-sm text-slate-700"
                >
                  {item}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 pb-16 lg:px-8 lg:pb-28">
        <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-10">
          <span className="text-xs font-bold uppercase tracking-[.2em] text-slate-500">
            Empieza donde quieras
          </span>
          <h2 className="mt-4 text-3xl font-semibold tracking-tight text-slate-950">
            No importa cómo empieces.
          </h2>
          <p className="mt-4 max-w-2xl leading-7 text-slate-600">
            Puedes llegar a RouMenu buscando un lugar, un negocio, un producto o
            simplemente explorando. La plataforma está pensada para que puedas
            seguir descubriendo desde cualquier punto.
          </p>
          <div className="mt-8 grid grid-cols-1 gap-3 md:grid-cols-3">
            {startingPoints.map(([label, href, Icon]) => (
              <Link
                key={href}
                href={href}
                className="flex items-center justify-between rounded-xl border border-slate-200 px-4 py-4 text-sm font-semibold text-slate-800 transition hover:border-slate-400 hover:bg-slate-50"
              >
                <span className="flex items-center gap-3">
                  <Icon className="size-4 text-slate-500" aria-hidden="true" />
                  {label}
                </span>
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            ))}
          </div>
        </div>
      </section>

      <CTASection
        title="Empieza a descubrir RouMenu."
        description="Explora lugares, encuentra negocios y descubre productos y servicios cerca de donde los necesitas."
        button="Explorar RouMenu"
        href="/lugares"
      />
    </main>
  );
}
