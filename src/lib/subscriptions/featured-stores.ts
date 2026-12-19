// Ubicación sugerida: src/lib/subscriptions/featured-stores.ts
//
// Tiendas REALES y activas que se muestran como prueba social en /planes.
// Mientras la lista esté vacía, la sección «Negocios que ya usan RouMenu» y el
// segundo botón del hero no se renderizan (no se inventan ejemplos).
//
// Añade solo negocios que existan y cuyo enlace funcione, por ejemplo:
//   { name: "Nombre real", href: "/t/slug-real", description: "Qué vende" }

export type FeaturedStore = {
  name: string;
  href: string;
  description?: string;
};

export const FEATURED_STORES: FeaturedStore[] = [];
