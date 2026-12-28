import { PageHero } from "@/components/home_UI/General/public-site";
import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  Check,
  Clock3,
  Globe2,
  LayoutDashboard,
  MapPin,
  Package,
  Search,
  Store,
  Users,
} from "lucide-react";
import { RiVerifiedBadgeFill } from "react-icons/ri";
import {
  getFeaturedStore,
  getSampleProducts,
  getWeeklyVisits,
  type FeaturedStore,
  type SampleProduct,
} from "@/lib/store/public-data";
import { createPageMetadata } from "@/lib/seo/siteMeta";

export const revalidate = 3600;

export const metadata = createPageMetadata({
  title: "Herramientas para descubrir y gestionar negocios",
  description:
    "Explora tiendas y productos por ubicación, consulta catálogos y conoce las herramientas de RouMenu para que los negocios compartan su oferta online.",
  path: "/funcionalidades",
  keywords: [
    "funcionalidades RouMenu",
    "herramientas para negocios",
    "catálogo digital",
  ],
});

type DiscoveryMode = {
  number: string;
  question: string;
  title: string;
  description: string;
  href: string;
  label: string;
  icon: typeof Globe2;
};

const modes: DiscoveryMode[] = [
  {
    number: "01",
    question: "¿Dónde?",
    title: "Explora por ubicación",
    description:
      "Descubre negocios y servicios que forman parte de cada país, región y ciudad.",
    href: "/lugares",
    label: "Explorar lugares",
    icon: Globe2,
  },
  {
    number: "02",
    question: "¿Qué negocio?",
    title: "Conoce quién está detrás",
    description:
      "Consulta perfiles públicos, horarios, productos, ubicación y formas de contacto.",
    href: "/#catalogos",
    label: "Explorar negocios",
    icon: Store,
  },
  {
    number: "03",
    question: "¿Qué necesito?",
    title: "Busca productos y servicios",
    description:
      "Encuentra aquello que necesitas y compara los negocios que pueden ofrecerlo cerca.",
    href: "/productos",
    label: "Buscar productos",
    icon: Search,
  },
];

const infoLayers = [
  ["Ubicación", MapPin],
  ["Horario", Clock3],
  ["Productos", Package],
  ["Contacto", Users],
  ["Gestión", LayoutDashboard],
] as const;

const businessBenefits = [
  ["Presencia pública", Store],
  ["Productos y servicios", Package],
  ["Ubicación", MapPin],
  ["Información actualizada", Clock3],
] as const;

function Label({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-xs font-bold uppercase tracking-[.22em] text-slate-500">
      {children}
    </p>
  );
}

function TextLink({
  href,
  children,
  light = false,
}: {
  href: string;
  children: React.ReactNode;
  light?: boolean;
}) {
  return (
    <Link
      href={href}
      className={`group inline-flex items-center gap-2 text-sm font-semibold ${light ? "text-white" : "text-slate-950"}`}
    >
      {children}
      <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-1" />
    </Link>
  );
}

function FlowCard({
  icon: Icon,
  label,
  value,
  variant = "light",
  offset = false,
}: {
  icon: typeof MapPin;
  label: string;
  value: string;
  variant?: "light" | "dark";
  offset?: boolean;
}) {
  const dark = variant === "dark";
  return (
    <div
      className={`rounded-2xl border p-4 shadow-xl ${offset ? "ml-auto w-[78%]" : "w-[82%]"} ${dark ? "border-slate-900 bg-slate-950 text-white shadow-slate-900/20" : "border-slate-200 bg-white shadow-slate-900/10"}`}
    >
      <div className="flex items-center gap-3">
        <div
          className={`grid size-10 shrink-0 place-items-center rounded-xl ${dark ? "bg-white/10" : "bg-slate-100 text-slate-700"}`}
        >
          <Icon className="size-5" />
        </div>
        <div className="min-w-0">
          <p className="text-[10px] font-bold uppercase tracking-[.18em] text-slate-400">
            {label}
          </p>
          <p
            className={`truncate font-semibold ${dark ? "" : "text-slate-900"}`}
          >
            {value}
          </p>
        </div>
      </div>
    </div>
  );
}

function ProductPreview({ products }: { products: SampleProduct[] }) {
  return (
    <div className="rounded-[2rem] border border-slate-200 bg-slate-50 p-3 shadow-2xl shadow-slate-900/10 sm:p-5">
      <div className="rounded-[1.5rem] border border-slate-200 bg-white p-4 sm:p-6">
        <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3 text-sm font-semibold text-slate-950">
            <Search className="size-4 text-slate-500" />
            {products[0]?.title ?? "Buscar productos"}
          </div>
          <span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs text-slate-500">
            Cerca de ti
          </span>
        </div>
        <div className="mt-4 flex flex-wrap gap-2 text-xs text-slate-500">
          <span className="rounded-full border border-slate-200 px-3 py-1.5">
            Ubicación
          </span>
          <span className="rounded-full border border-slate-200 px-3 py-1.5">
            Precio
          </span>
          <span className="rounded-full border border-slate-200 px-3 py-1.5">
            Disponible
          </span>
        </div>
        <div className="mt-5 flex flex-col gap-3">
          {products.map((product) => (
            <div
              key={product.id}
              className="flex items-center gap-3 rounded-2xl border border-slate-100 p-3 transition duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md"
            >
              <div className="grid size-11 shrink-0 place-items-center rounded-xl bg-slate-950 text-white">
                <Package className="size-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <p className="truncate text-sm font-semibold text-slate-900">
                    {product.title}
                  </p>
                  {product.municipio && (
                    <span className="text-xs text-slate-400">
                      {product.municipio}
                    </span>
                  )}
                </div>
                <p className="mt-1 flex items-center gap-1 truncate text-xs text-slate-500">
                  {product.store}
                  {product.verified && (
                    <RiVerifiedBadgeFill
                      aria-label="Negocio verificado"
                      className="shrink-0 text-blue-500"
                    />
                  )}
                  {product.price ? ` · ${product.price}` : ""}
                </p>
              </div>
              <span className="hidden text-xs font-medium text-slate-500 sm:block">
                {product.available ? "Disponible" : "Agotado"}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function LocationPreview() {
  return (
    <div className="rounded-[2rem] border border-slate-200 bg-white p-5 shadow-xl shadow-slate-900/5 sm:p-7">
      <div className="flex items-center gap-3 border-b border-slate-100 pb-5">
        <MapPin className="size-5 text-slate-500" />
        <span className="font-semibold text-slate-900">Explorar lugares</span>
      </div>
      <div className="relative ml-4 mt-7 border-l border-dashed border-slate-300 pl-7">
        <div className="pb-8">
          <p className="text-xs font-bold uppercase tracking-[.16em] text-slate-400">
            País
          </p>
          <p className="mt-2 font-semibold text-slate-900">
            Selecciona un país
          </p>
        </div>
        <div className="pb-8">
          <p className="text-xs font-bold uppercase tracking-[.16em] text-slate-400">
            Región
          </p>
          <p className="mt-2 font-semibold text-slate-900">
            Explora sus regiones
          </p>
        </div>
        <div>
          <p className="text-xs font-bold uppercase tracking-[.16em] text-slate-400">
            Ciudad
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <span className="rounded-full bg-slate-950 px-3 py-1.5 text-xs font-medium text-white">
              Negocios
            </span>
            <span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-600">
              Productos
            </span>
            <span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-600">
              Servicios
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

function BusinessPreview({ store }: { store: FeaturedStore }) {
  const place = [store.municipio, store.region].filter(Boolean).join(", ");
  return (
    <div className="overflow-hidden rounded-[2rem] border border-slate-200 bg-white shadow-xl shadow-slate-900/10">
      <div className="bg-slate-950 p-6 text-white sm:p-8">
        <p className="text-xs uppercase tracking-[.2em] text-slate-400">
          Perfil público
        </p>
        <h3 className="mt-6 flex items-center gap-2 text-3xl font-semibold tracking-tight">
          {store.name}
          {store.verified && (
            <RiVerifiedBadgeFill
              aria-label="Negocio verificado"
              className="shrink-0 text-blue-500"
            />
          )}
        </h3>
      </div>
      <div className="p-6 sm:p-8">
        {store.tipo && (
          <div className="flex flex-wrap gap-2 text-xs text-slate-500">
            <span className="rounded-full bg-slate-100 px-3 py-1.5">
              {store.tipo}
            </span>
          </div>
        )}
        <div className="mt-6 grid gap-3 text-sm text-slate-600 sm:grid-cols-3">
          <span className="flex items-center gap-2">
            <MapPin className="size-4 text-slate-400" />
            {place || "Ubicación"}
          </span>
          <span className="flex items-center gap-2">
            <Clock3 className="size-4 text-slate-400" />
            Horario
          </span>
          <span className="flex items-center gap-2">
            <Users className="size-4 text-slate-400" />
            Contacto
          </span>
        </div>
        {store.products.length > 0 && (
          <div className="mt-7 border-t border-slate-100 pt-6">
            <p className="text-xs font-semibold uppercase tracking-[.15em] text-slate-400">
              Productos
            </p>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {store.products.slice(0, 2).map((title) => (
                <span
                  key={title}
                  className="truncate rounded-xl bg-slate-50 px-3 py-2 text-sm text-slate-700"
                >
                  {title}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default async function FeaturesPage() {
  const [products, store, weekly] = await Promise.all([
    getSampleProducts(3).catch((error: unknown) => {
      console.error(
        "[funcionalidades] No se pudieron cargar productos de muestra.",
        error,
      );
      return [];
    }),
    getFeaturedStore().catch((error: unknown) => {
      console.error(
        "[funcionalidades] No se pudo cargar la tienda destacada.",
        error,
      );
      return null;
    }),
    getWeeklyVisits().catch((error: unknown) => {
      console.error(
        "[funcionalidades] No se pudieron cargar las visitas semanales.",
        error,
      );
      return null;
    }),
  ]);

  const place = store
    ? [store.municipio, store.region].filter(Boolean).join(" · ")
    : "";
  const maxBar = weekly ? Math.max(...weekly.bars, 1) : 1;

  return (
    <main className="overflow-hidden bg-white">
      <section className="border-b border-slate-200 bg-slate-50">
        <div className="mx-auto grid max-w-7xl gap-14 px-5 py-20 lg:grid-cols-[.9fr_1.1fr] lg:items-center lg:px-8 lg:py-28">
          <PageHero
            eyebrow="El producto"
            title="Todo lo que necesitas para descubrir y mostrar negocios"
            description="Una plataforma diseñada para conectar lugares, negocios y personas."
          />
          {store && (
            <div className="relative mx-auto w-full max-w-xl">
              <div
                className="absolute left-1/2 top-1/2 size-56 -translate-x-1/2 -translate-y-1/2 rounded-full bg-slate-200/70 blur-3xl"
                aria-hidden="true"
              />
              <div className="relative flex flex-col gap-3">
                {place && (
                  <>
                    <FlowCard
                      icon={MapPin}
                      label="Lugar"
                      value={place}
                      offset
                    />
                    <div
                      className="mx-auto h-8 w-px bg-slate-300"
                      aria-hidden="true"
                    />
                  </>
                )}
                <FlowCard icon={Store} label="Negocio" value={store.name} />
                {store.products[0] && (
                  <>
                    <div
                      className="mx-auto h-8 w-px bg-slate-300"
                      aria-hidden="true"
                    />
                    <FlowCard
                      icon={Package}
                      label="Producto"
                      value={store.products[0]}
                      variant="dark"
                      offset
                    />
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-20 lg:px-8 lg:py-28">
        <div className="max-w-2xl">
          <Label>Descubrimiento</Label>
          <h2 className="mt-4 text-4xl font-semibold tracking-[-.055em] text-slate-950 sm:text-5xl">
            Tres formas de llegar a lo que buscas
          </h2>
          <p className="mt-5 text-lg leading-8 text-slate-600">
            RouMenu conecta diferentes formas de explorar para que puedas
            comenzar desde un lugar, un negocio o directamente desde aquello que
            necesitas.
          </p>
        </div>
        <div className="mt-14 grid gap-5 lg:grid-cols-3">
          {modes.map(
            (
              { number, question, title, description, href, label, icon: Icon },
              index,
            ) => {
              const dark = index === 2;
              return (
                <article
                  key={number}
                  className={`relative overflow-hidden rounded-[1.75rem] border p-6 transition duration-300 hover:-translate-y-1 sm:p-8 ${dark ? "border-slate-900 bg-slate-950 text-white shadow-xl shadow-slate-900/15" : "border-slate-200 bg-white hover:shadow-xl hover:shadow-slate-900/5"}`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold tracking-[.2em] text-slate-400">
                      {number}
                    </span>
                    <Icon
                      className={
                        dark ? "size-5 text-white" : "size-5 text-slate-500"
                      }
                    />
                  </div>
                  <p
                    className={`mt-12 text-sm font-medium ${dark ? "text-slate-400" : "text-slate-500"}`}
                  >
                    {question}
                  </p>
                  <h3 className="mt-2 text-2xl font-semibold tracking-tight">
                    {title}
                  </h3>
                  <p
                    className={`mt-4 min-h-20 text-sm leading-6 ${dark ? "text-slate-300" : "text-slate-600"}`}
                  >
                    {description}
                  </p>
                  <TextLink href={href} light={dark}>
                    {label}
                  </TextLink>
                </article>
              );
            },
          )}
        </div>
      </section>

      <section className="border-y border-slate-200 bg-slate-50">
        <div className="mx-auto grid max-w-7xl gap-14 px-5 py-20 lg:grid-cols-[1.1fr_.9fr] lg:items-center lg:px-8 lg:py-28">
          <LocationPreview />
          <div>
            <Label>Explora por ubicación</Label>
            <h2 className="mt-4 text-4xl font-semibold tracking-[-.055em] text-slate-950">
              Empieza por el lugar
            </h2>
            <p className="mt-5 max-w-lg leading-8 text-slate-600">
              Explora una ciudad o región para descubrir los negocios que forman
              parte de ella y todo lo que ofrecen.
            </p>
            <div className="mt-7">
              <TextLink href="/lugares">Explorar lugares</TextLink>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-20 lg:px-8 lg:py-28">
        <div className="grid gap-12 lg:grid-cols-[.8fr_1.2fr] lg:items-center">
          <div>
            <Label>Busca lo que necesitas</Label>
            <h2 className="mt-4 text-4xl font-semibold tracking-[-.055em] text-slate-950 sm:text-5xl">
              No busques solo negocios. Busca lo que necesitas.
            </h2>
            <p className="mt-5 leading-8 text-slate-600">
              Encuentra un producto o servicio y descubre los negocios que lo
              ofrecen, teniendo en cuenta su ubicación y la información
              disponible.
            </p>
            <div className="mt-7">
              <TextLink href="/productos">Explorar productos</TextLink>
            </div>
          </div>
          {products.length > 0 && <ProductPreview products={products} />}
        </div>
      </section>

      <section className="border-y border-slate-200 bg-slate-50">
        <div className="mx-auto grid max-w-7xl gap-12 px-5 py-20 lg:grid-cols-[1fr_.9fr] lg:items-center lg:px-8 lg:py-28">
          {store && <BusinessPreview store={store} />}
          <div>
            <Label>Negocios</Label>
            <h2 className="mt-4 text-4xl font-semibold tracking-[-.055em] text-slate-950">
              Conoce quién está detrás de lo que buscas
            </h2>
            <p className="mt-5 leading-8 text-slate-600">
              Cada negocio puede reunir en un solo espacio la información que
              sus clientes necesitan para decidir.
            </p>
            <div className="mt-7">
              <TextLink href="/#catalogos">Explorar negocios</TextLink>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-20 lg:px-8 lg:py-28">
        <div className="mx-auto max-w-2xl text-center">
          <Label>Información útil</Label>
          <h2 className="mt-4 text-4xl font-semibold tracking-[-.055em] text-slate-950">
            Menos preguntas. Más información útil.
          </h2>
          <p className="mt-5 leading-8 text-slate-600">
            RouMenu reúne los detalles que ayudan a una persona a decidir qué
            hacer después.
          </p>
        </div>
        <div className="relative mx-auto mt-16 max-w-3xl">
          <div className="mx-auto grid size-36 place-items-center rounded-full bg-slate-950 text-center text-sm font-semibold text-white shadow-xl shadow-slate-900/20">
            Perfil
            <br />
            público
          </div>
          <div className="mt-8 grid gap-3 sm:grid-cols-5">
            {infoLayers.map(([label, Icon]) => (
              <div
                key={label}
                className="flex flex-col items-center gap-2 rounded-2xl border border-slate-200 bg-white p-4 text-center shadow-sm"
              >
                <Icon className="size-5 text-slate-500" />
                <span className="text-xs font-medium text-slate-600">
                  {label}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-slate-950 text-white">
        <div className="mx-auto grid max-w-7xl gap-14 px-5 py-20 lg:grid-cols-[.9fr_1.1fr] lg:items-center lg:px-8 lg:py-28">
          <div>
            <Label>Para negocios</Label>
            <h2 className="mt-4 text-4xl font-semibold tracking-[-.055em] sm:text-5xl">
              Tu negocio también merece ser fácil de encontrar.
            </h2>
            <p className="mt-5 max-w-xl leading-8 text-slate-300">
              Crea una presencia pública clara, actualizada y conectada con los
              lugares y productos que las personas buscan.
            </p>
            <div className="mt-8 flex flex-wrap gap-4">
              <Link
                href="/registrar-negocio"
                className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-slate-200"
              >
                Registrar mi negocio <ArrowRight className="size-4" />
              </Link>
              <Link
                href="/como-funciona"
                className="inline-flex items-center gap-2 rounded-full border border-slate-700 px-5 py-3 text-sm font-semibold text-white transition hover:border-slate-400"
              >
                Conocer cómo funciona
              </Link>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {businessBenefits.map(([title, Icon], index) => (
              <div
                key={title}
                className={`rounded-3xl border border-slate-700 bg-slate-900 p-6 ${index === 1 ? "sm:translate-y-8" : ""}`}
              >
                <Icon className="size-6 text-slate-300" />
                <p className="mt-8 text-lg font-semibold">{title}</p>
                <p className="mt-2 text-sm leading-6 text-slate-400">
                  Una presencia clara que conecta con lugares, productos y
                  personas.
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="border-b border-slate-200 bg-slate-50">
        <div className="mx-auto grid max-w-7xl gap-12 px-5 py-20 lg:grid-cols-[1fr_1.1fr] lg:items-center lg:px-8 lg:py-28">
          <div>
            <Label>Gestión y estadísticas</Label>
            <h2 className="mt-4 text-4xl font-semibold tracking-[-.055em] text-slate-950">
              Todo lo necesario para mantener tu presencia actualizada.
            </h2>
            <p className="mt-5 leading-8 text-slate-600">
              Administra la información que tus clientes encuentran y consulta
              datos sobre cómo interactúan con tu presencia pública.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-slate-700">
                  Visitas
                </span>
                <BarChart3 className="size-5 text-slate-500" />
              </div>
              {weekly ? (
                <>
                  <p className="mt-8 text-4xl font-semibold tracking-tight text-slate-950">
                    {weekly.change !== null
                      ? `${weekly.change > 0 ? "+" : ""}${weekly.change}%`
                      : "—"}
                  </p>
                  <p className="mt-2 text-xs text-slate-500">Últimos 7 días</p>
                  <div className="mt-6 flex h-12 items-end gap-1">
                    {weekly.bars.map((v, i) => (
                      <span
                        key={i}
                        className="flex-1 rounded-t bg-slate-300"
                        style={{
                          height: `${Math.max(6, (v / maxBar) * 100)}%`,
                        }}
                      />
                    ))}
                  </div>
                </>
              ) : (
                <p className="mt-8 text-sm leading-6 text-slate-500">
                  Aquí verás cómo evolucionan las visitas a tu presencia
                  pública.
                </p>
              )}
            </div>
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <LayoutDashboard className="size-5 text-slate-500" />
              <p className="mt-8 text-lg font-semibold text-slate-900">
                Gestiona tu presencia
              </p>
              <div className="mt-4 flex flex-col gap-3 text-sm text-slate-600">
                {["Información", "Catálogo", "Horarios", "Contacto"].map(
                  (item) => (
                    <span key={item} className="flex items-center gap-2">
                      <Check className="size-4 text-slate-500" />
                      {item}
                    </span>
                  ),
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-5 py-20 text-center lg:px-8 lg:py-28">
        <Label>El ecosistema</Label>
        <h2 className="mt-4 text-4xl font-semibold tracking-[-.055em] text-slate-950 sm:text-5xl">
          Todo está conectado.
        </h2>
        <p className="mx-auto mt-5 max-w-2xl leading-8 text-slate-600">
          Un lugar puede contener negocios. Un negocio puede ofrecer productos.
          Y una persona puede llegar a cualquiera de ellos según lo que
          necesite.
        </p>
        <div className="mt-14 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <MapPin className="mx-auto size-5 text-slate-500" />
            <p className="mt-3 text-sm font-semibold text-slate-900">Lugar</p>
          </div>
          <ArrowRight className="rotate-90 text-slate-300 sm:rotate-0" />
          <div className="rounded-2xl border-2 border-slate-900 bg-slate-950 p-5 text-white shadow-xl shadow-slate-900/15">
            <Globe2 className="mx-auto size-5" />
            <p className="mt-3 text-sm font-semibold">RouMenu</p>
          </div>
          <ArrowRight className="rotate-90 text-slate-300 sm:rotate-0" />
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <Store className="mx-auto size-5 text-slate-500" />
            <p className="mt-3 text-sm font-semibold text-slate-900">Negocio</p>
          </div>
          <ArrowRight className="rotate-90 text-slate-300 sm:rotate-0" />
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <Package className="mx-auto size-5 text-slate-500" />
            <p className="mt-3 text-sm font-semibold text-slate-900">
              Producto
            </p>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 pb-20 lg:px-8 lg:pb-28">
        <div className="rounded-[2rem] bg-slate-100 px-6 py-14 text-center sm:px-12">
          <Label>Empieza ahora</Label>
          <h2 className="mx-auto mt-4 max-w-3xl text-4xl font-semibold tracking-[-.055em] text-slate-950 sm:text-5xl">
            Encuentra lo que buscas. Haz que encuentren lo que ofreces.
          </h2>
          <p className="mx-auto mt-5 max-w-xl leading-8 text-slate-600">
            Explora RouMenu o crea la presencia pública de tu negocio.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link
              href="/lugares"
              className="inline-flex items-center gap-2 rounded-full bg-slate-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
            >
              Explorar RouMenu <ArrowRight className="size-4" />
            </Link>
            <Link
              href="/registrar-negocio"
              className="inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-800 transition hover:border-slate-500"
            >
              Registrar mi negocio
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
