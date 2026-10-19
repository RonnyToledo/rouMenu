import Link from "next/link";
import { Home, Search } from "lucide-react";

export default function NotFound() {
  return (
    <main className="min-h-[70vh] bg-white px-5 py-20 lg:px-8">
      <div className="mx-auto flex max-w-3xl flex-col items-center text-center">
        <span className="text-sm font-semibold tracking-[0.24em] text-slate-400">
          404
        </span>
        <div className="mt-8 grid size-20 place-items-center rounded-3xl border border-slate-200 bg-slate-50 text-3xl font-semibold text-slate-300 shadow-sm">
          R
        </div>
        <h1 className="mt-8 text-4xl font-semibold tracking-[-0.05em] text-slate-950 sm:text-6xl">
          Esta página no existe
        </h1>
        <p className="mt-5 max-w-xl text-base leading-7 text-slate-600 sm:text-lg">
          El contenido que buscas pudo haber cambiado de dirección o todavía no
          está disponible en RouMenu.
        </p>
        <div className="mt-9 flex flex-col gap-3 sm:flex-row">
          <Link
            href="/"
            className="inline-flex items-center justify-center gap-2 rounded-full bg-slate-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-slate-300"
          >
            <Home className="size-4" />
            Ir al inicio
          </Link>
          <Link
            href="/productos"
            className="inline-flex items-center justify-center gap-2 rounded-full border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 transition hover:border-slate-400 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-slate-200"
          >
            <Search className="size-4" />
            Explorar productos
          </Link>
        </div>
      </div>
    </main>
  );
}
