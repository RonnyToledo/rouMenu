// seed-db.js - Ejecutar en tu terminal con `node seed-db.js`
import { createClient } from "@supabase/supabase-js";

// 🔑 Configuración
const SUPABASE_URL = "https://lwuooleghpdcgnmgubdt.supabase.co";
const SUPABASE_SERVICE_ROLE_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imx3dW9vbGVnaHBkY2dubWd1YmR0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3MDY1NTY3MjEsImV4cCI6MjAyMjEzMjcyMX0.dlXYpSUceF_4y1l-TXE6FZ5gsbSTxw_7XfXEk28C5Sk"; // Ponla aquí o en .env

const supa = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const COUNTRIES = [
  { code: "CU", name: "Cuba", description: "Isla caribeña..." },
  {
    code: "BR",
    name: "Brazil",
    description: "País más grande de Sudamérica...",
  },
  { code: "US", name: "United States", description: "País norteamericano..." },
  { code: "MX", name: "Mexico", description: "País de Centroamérica..." },
];

const CUBA_REGIONS = [
  {
    country_code: "CU",
    name: "Camagüey",
    description: "...",
    image: "...",
    capital: "Camagüey",
    population: 2,
    area_km2: "145000",
  },
  {
    country_code: "CU",
    name: "Cienfuegos",
    description: "...",
    image: "...",
    capital: "Cienfuegos",
    population: 2,
    area_km2: "145000",
  },
  {
    country_code: "CU",
    name: "Ciego de Avila",
    description: "...",
    image: "...",
    capital: "Ciego de Avila",
    population: 2,
    area_km2: "145000",
  },
  {
    country_code: "CU",
    name: "Villa Clara",
    description: "...",
    image: "...",
    capital: "Santa Clara",
    population: 2,
    area_km2: "145000",
  },
];

async function seedDatabase() {
  // 1. Insertar países
  const { error: countriesError } = await supa
    .from("countries")
    .upsert(COUNTRIES, { onConflict: "code" });
  if (countriesError) console.error("Error países:", countriesError.message);
  else console.log("✅ Países insertados");

  // 2. Insertar regiones de Cuba
  const { error: regionsError } = await supa
    .from("regions")
    .upsert(CUBA_REGIONS, { onConflict: "name, country_code" });
  if (regionsError) console.error("Error regiones:", regionsError.message);
  else console.log("✅ Regiones insertadas");

  console.log("\n🎉 Seed completado");
}

seedDatabase();
