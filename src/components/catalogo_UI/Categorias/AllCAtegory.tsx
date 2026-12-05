"use client";
import Image from "next/image";
import { useContext } from "react";
import { MyContext } from "@/context/MyContext";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { Category } from "@/types/InitialStatus";
import { usePathname } from "next/navigation";
import { BannerApp } from "@/lib/core/image";
import { getCategoriesWithProducts } from "@/lib/catalog/categorySelectors";

export default function AllCategoryShowcase() {
  const { store } = useContext(MyContext);
  const pathname = usePathname();

  const categories = getCategoriesWithProducts(
    store?.categories || [],
    store?.products || [],
    store?.isPremiumMember,
  );

  return (
    <section className="space-y-5 px-4 py-6">
      <header className="space-y-1 text-center">
        <span className="text-xs font-medium uppercase tracking-widest text-muted-foreground">
          Catálogo
        </span>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          Todas las categorías
        </h1>
      </header>

      <div className="grid gap-3">
        {categories.map((obj: Category) => {
          const count = store.products.filter(
            (prod) => prod.category_id === obj.id,
          ).length;

          return (
            <Link
              key={obj.id}
              href={`${pathname}/${obj.id}`}
              className="group overflow-hidden rounded-2xl border border-border bg-card shadow-sm transition-colors hover:bg-accent/40"
            >
              <Image
                src={obj?.image_url || store?.poster_url || BannerApp}
                alt={obj?.name || "Tienda"}
                width={300}
                height={300}
                className="aspect-video w-full object-cover"
              />
              <div className="flex items-center gap-3 p-4">
                <div className="min-w-0 flex-1">
                  <h2 className="line-clamp-2 text-sm font-semibold text-foreground">
                    {obj?.name}
                  </h2>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {count} {count === 1 ? "producto" : "productos"}
                  </p>
                  {obj?.description && (
                    <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                      {obj.description}
                    </p>
                  )}
                </div>
                <span className="grid size-8 shrink-0 place-items-center rounded-full border border-border bg-background text-muted-foreground transition-colors group-hover:text-foreground">
                  <ChevronRight className="size-4" />
                </span>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
