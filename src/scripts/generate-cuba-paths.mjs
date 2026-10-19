// scripts/generate-cuba-paths.mjs
//
// Genera, UNA SOLA VEZ y de forma offline, los <path> SVG ya proyectados
// y simplificados de las provincias de Cuba, junto con el centroide de
// cada una. El resultado (cuba-paths.json) es lo único que se importa
// en el cliente: no hay d3, no hay react-simple-maps, no hay cálculo de
// proyección en runtime. Eso es lo que elimina el problema de
// compatibilidad con React 19 y la lentitud de carga.
//
// Uso:
//   1. npm install --no-save d3-geo   (solo temporal, para correr este script)
//   2. node scripts/generate-cuba-paths.mjs
//   3. Borra d3-geo y react-simple-maps de package.json, ya no se usan.
//
// Ajusta INPUT_PATH y OUTPUT_PATH según tu proyecto.

import { readFileSync, writeFileSync } from "fs";
import { geoMercator, geoPath, geoCentroid } from "d3-geo";

const INPUT_PATH = "./src/lib/map/cuba-provinces.json";
const OUTPUT_PATH = "./src/lib/map/cuba-paths.json";

const WIDTH = 900;
const HEIGHT = 380;
const PADDING = 24;

// ---------------------------------------------------------------------
// Simplificación Douglas-Peucker (sin dependencias externas).
// Reduce miles de puntos por polígono a unas pocas decenas, sin cambiar
// visualmente el contorno a la escala en que se va a mostrar el mapa.
// ---------------------------------------------------------------------
function perpendicularDistance(point, lineStart, lineEnd) {
  const [x, y] = point;
  const [x1, y1] = lineStart;
  const [x2, y2] = lineEnd;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const mag = Math.sqrt(dx * dx + dy * dy);
  if (mag === 0) return Math.hypot(x - x1, y - y1);
  const u = ((x - x1) * dx + (y - y1) * dy) / (mag * mag);
  const closestX = x1 + u * dx;
  const closestY = y1 + u * dy;
  return Math.hypot(x - closestX, y - closestY);
}

function douglasPeucker(points, epsilon) {
  if (points.length < 3) return points;
  let maxDist = 0;
  let index = 0;
  for (let i = 1; i < points.length - 1; i++) {
    const dist = perpendicularDistance(
      points[i],
      points[0],
      points[points.length - 1],
    );
    if (dist > maxDist) {
      maxDist = dist;
      index = i;
    }
  }
  if (maxDist > epsilon) {
    const left = douglasPeucker(points.slice(0, index + 1), epsilon);
    const right = douglasPeucker(points.slice(index), epsilon);
    return [...left.slice(0, -1), ...right];
  }
  return [points[0], points[points.length - 1]];
}

// Tolerancia en GRADOS lon/lat, antes de proyectar. 0.004 ~= reduce
// ~90-97% de los puntos en geometrías tipo geoBoundaries manteniendo la
// silueta reconocible a tamaño de mapa pequeño/mediano. Sube el valor
// si quieres archivos aún más chicos (ej. 0.008).
const EPSILON_DEGREES = 0.004;

function simplifyRing(ring) {
  if (ring.length <= 4) return ring;
  const simplified = douglasPeucker(ring, EPSILON_DEGREES);
  // Asegura que el anillo siga cerrado
  const first = simplified[0];
  const last = simplified[simplified.length - 1];
  if (first[0] !== last[0] || first[1] !== last[1]) {
    simplified.push(first);
  }
  return simplified;
}

function simplifyGeometry(geometry) {
  if (geometry.type === "Polygon") {
    return {
      type: "Polygon",
      coordinates: geometry.coordinates.map(simplifyRing),
    };
  }
  if (geometry.type === "MultiPolygon") {
    return {
      type: "MultiPolygon",
      coordinates: geometry.coordinates.map((poly) => poly.map(simplifyRing)),
    };
  }
  return geometry;
}

// ---------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------
const raw = JSON.parse(readFileSync(INPUT_PATH, "utf-8"));

const projection = geoMercator().fitExtent(
  [
    [PADDING, PADDING],
    [WIDTH - PADDING, HEIGHT - PADDING],
  ],
  raw,
);
const pathGenerator = geoPath(projection);

let totalBefore = 0;
let totalAfter = 0;

const provinces = raw.features.map((feature) => {
  const before = JSON.stringify(feature.geometry).length;
  const simplifiedGeometry = simplifyGeometry(feature.geometry);
  const after = JSON.stringify(simplifiedGeometry).length;
  totalBefore += before;
  totalAfter += after;

  const d = pathGenerator({
    type: "Feature",
    properties: {},
    geometry: simplifiedGeometry,
  });

  // Centroide calculado sobre la geometría ORIGINAL (más preciso) y
  // luego proyectado, para que los marcadores queden bien ubicados.
  const [lon, lat] = geoCentroid(feature);
  const [cx, cy] = projection([lon, lat]);

  return {
    shapeName: feature.properties.shapeName,
    d,
    centroid: [cx, cy],
  };
});

writeFileSync(
  OUTPUT_PATH,
  JSON.stringify({ width: WIDTH, height: HEIGHT, provinces }),
);
