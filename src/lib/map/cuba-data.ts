// Tipos y datos para el mapa de Cuba.
// Puedes reemplazar `samplePoints` por cualquier JSON con la misma forma,
// o pasar tu propio arreglo al componente <CubaMap points={...} />.

// Mapa de nombres de provincia en inglés (como vienen en el GeoJSON de geoBoundaries)
// hacia el nombre en español que mostramos en la interfaz.
export const PROVINCE_EN_TO_ES: Record<string, string> = {
  "Pinar del Rio": "Pinar del Río",
  Artemisa: "Artemisa",
  Havana: "La Habana",
  Mayabeque: "Mayabeque",
  Matanzas: "Matanzas",
  "Villa Clara": "Villa Clara",
  Cienfuegos: "Cienfuegos",
  "Sancti Spiritus": "Sancti Spíritus",
  "Ciego de Avila": "Ciego de Ávila",
  Camagüey: "Camagüey",
  "Las Tunas": "Las Tunas",
  Holguín: "Holguín",
  Granma: "Granma",
  "Santiago de Cuba": "Santiago de Cuba",
  Guantánamo: "Guantánamo",
  "Isle of Youth": "Isla de la Juventud",
};

/** Normaliza un nombre de provincia para poder compararlo sin acentos ni mayúsculas. */
export function normalizeName(name: string): string {
  return name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]/g, "");
}

/**
 * Devuelve el nombre en español de una provincia a partir del nombre
 * (en inglés) que trae el GeoJSON.
 */
export function toSpanish(englishName: string): string {
  return PROVINCE_EN_TO_ES[englishName] ?? englishName;
}
