import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

const root = path.resolve(process.cwd(), "src");
const files = [];

async function walk(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      await walk(fullPath);
    } else if (/\.(?:[cm]?[jt]sx?)$/.test(entry.name)) {
      files.push(fullPath);
    }
  }
}

function importsOf(source) {
  const imports = [];
  const statements = /(?:^|\n)\s*import\s+([\s\S]*?)\s+from\s*["']([^"']+)["']/g;
  for (const match of source.matchAll(statements)) {
    const clause = match[1].trimStart();
    if (!clause.startsWith("type ")) imports.push(match[2]);
  }

  const sideEffects = /(?:^|\n)\s*import\s*["']([^"']+)["']/g;
  for (const match of source.matchAll(sideEffects)) imports.push(match[1]);
  return imports;
}

function report(file, message) {
  violations.push(`- ${path.relative(process.cwd(), file).replaceAll(path.sep, "/")}: ${message}`);
}

const violations = [];
await walk(root);

for (const file of files) {
  const relative = path.relative(root, file).replaceAll(path.sep, "/");
  const source = await readFile(file, "utf8");
  const imports = importsOf(source);
  const isClient = /^\s*["']use client["'];/m.test(source);

  if (relative.startsWith("components/ui/")) {
    for (const specifier of imports) {
      if (
        specifier.startsWith("@/context/") ||
        specifier.startsWith("@/reducer/") ||
        specifier.startsWith("@/services/") ||
        specifier.startsWith("@/lib/server/") ||
        specifier === "@/lib/core/supabase" ||
        specifier === "@/lib/core/supabase-server"
      ) {
        report(file, `UI primitive imports business/server module "${specifier}"`);
      }
    }
  }

  if (relative.startsWith("app/api/") && imports.includes("@/lib/core/supabase")) {
    report(file, 'Route Handler imports the browser Supabase client; use the SSR or public server client');
  }

  if (isClient) {
    for (const specifier of imports) {
      if (
        specifier === "server-only" ||
        specifier === "@/lib/core/supabase-server" ||
        specifier.startsWith("@/lib/server/") ||
        specifier === "@/services/querys" ||
        specifier === "@/services/home-products" ||
        specifier === "@/lib/store/storeData"
      ) {
        report(file, `client module imports server-only dependency "${specifier}"`);
      }
    }
  }

  if (relative.startsWith("types/domains/")) {
    for (const specifier of imports) {
      if (specifier === "@/types/InitialStatus" || specifier.endsWith("/InitialStatus")) {
        report(file, "domain type imports the legacy InitialStatus facade (would create a type cycle)");
      }
    }
  }

  if (relative.startsWith("lib/pricing/") && imports.includes("@/functions/precios")) {
    report(file, 'pricing domain imports the legacy facade "@/functions/precios"');
  }
}

const requiredServerOnly = [
  ["lib/core/supabase-server.ts", 'import "server-only"'],
  ["lib/server/supabase-admin.ts", 'import "server-only"'],
  ["lib/store/storeData.ts", 'import "server-only"'],
  ["services/querys.ts", 'import "server-only"'],
  ["services/home-products.ts", 'import "server-only"'],
  ["services/blogService.tsx", 'import "server-only"'],
  ["app/api/blog/[shop]/service.ts", 'import "server-only"'],
];
for (const [relative, marker] of requiredServerOnly) {
  const fullPath = path.join(root, relative);
  const source = await readFile(fullPath, "utf8");
  if (!source.includes(marker)) report(fullPath, `missing required server boundary: ${marker}`);
}

if (violations.length) {
  console.error("Architecture boundary checks failed:");
  console.error(violations.join("\n"));
  process.exitCode = 1;
} else {
  console.log(`Architecture boundary checks passed (${files.length} source files scanned).`);
}
