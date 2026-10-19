"use client";
import Link from "next/link";
import { ArrowLeft, Building2, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

export default function BusinessNotFound() {
  const router = useRouter();
  return (
    <main className="min-h-[70vh] bg-slate-50 px-5 py-20 lg:px-8">
      <div className="mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-[0.8fr_1.2fr]">
        <div className="relative mx-auto grid aspect-square w-full max-w-sm place-items-center rounded-[2rem] border border-slate-200 bg-white shadow-[0_24px_70px_rgba(15,23,42,0.08)]">
          <div className="absolute inset-8 rounded-[1.5rem] border border-dashed border-slate-300" />
          <div className="relative grid size-24 place-items-center rounded-3xl bg-slate-950 text-white shadow-xl shadow-slate-900/20">
            <Building2 className="size-10" />
          </div>
          <span className="absolute left-10 top-12 text-xs font-semibold tracking-[0.2em] text-slate-400">
            NEGOCIO
          </span>
          <span className="absolute bottom-12 right-10 text-5xl font-semibold tracking-[-0.08em] text-slate-200">
            404
          </span>
        </div>
        <div>
          <span className="text-sm font-semibold tracking-[0.24em] text-slate-400">
            NEGOCIO NO ENCONTRADO
          </span>
          <h1 className="mt-6 max-w-2xl text-4xl font-semibold tracking-[-0.055em] text-slate-950 sm:text-6xl">
            No encontramos este negocio
          </h1>
          <p className="mt-6 max-w-xl text-base leading-8 text-slate-600 sm:text-lg">
            Puede que el perfil haya cambiado de dirección, esté pendiente de
            publicación o ya no forme parte del directorio.
          </p>
          <div className="mt-9 flex flex-col gap-3 sm:flex-row">
            <Button
              onClick={() => router.back()}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-slate-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-slate-300"
            >
              <ArrowLeft className="size-4" />
              Regresar
            </Button>
            <Link
              href="/"
              className="inline-flex items-center justify-center gap-2 rounded-full border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:border-slate-500 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-slate-200"
            >
              <Search className="size-4" />
              Buscar productos
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
