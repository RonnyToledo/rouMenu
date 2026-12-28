import { expect, test, type Page } from "@playwright/test";

const pageErrors = new WeakMap<Page, string[]>();

test.beforeEach(async ({ page }) => {
  pageErrors.set(page, []);
  page.on("pageerror", (error) => {
    pageErrors.get(page)?.push(error.message);
  });

  // No se conecta a Supabase real: los tests controlan la única RPC necesaria.
  await page.route("https://**.supabase.co/**", async (route) => {
    const request = route.request();
    const url = request.url();

    if (url.includes("/rest/v1/rpc/search_public_knowledge")) {
      const corsHeaders = {
        "access-control-allow-origin": "*",
        "access-control-allow-headers":
          "apikey, authorization, content-type, x-client-info",
        "access-control-allow-methods": "GET, POST, OPTIONS",
      };

      if (request.method() === "OPTIONS") {
        await route.fulfill({ status: 204, headers: corsHeaders });
        return;
      }

      await route.fulfill({
        status: 200,
        contentType: "application/json",
        headers: corsHeaders,
        body: "[]",
      });
      return;
    }

    await route.abort();
  });
});

test.afterEach(async ({ page }) => {
  expect(pageErrors.get(page) ?? []).toEqual([]);
});

test("la portada carga y navega a los planes desde el menú principal", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");

  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "Lleva tu negocio",
  );

  const navigation = page.getByRole("navigation", {
    name: "Navegación principal",
  });
  await expect(navigation.getByRole("link", { name: "Planes" })).toBeVisible();

  await navigation.getByRole("link", { name: "Planes" }).click();
  await expect(page).toHaveURL(/\/planes$/);
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "Haz crecer tu negocio con RouMenu.",
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", {
      name: "Los planes no están disponibles temporalmente.",
    }),
  ).toBeVisible();
});

test("el menú móvil abre, navega y se cierra al cambiar de sección", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");

  await page.getByRole("button", { name: "Abrir menú" }).click();
  await expect(page.getByText("Navegación RouMenu")).toBeVisible();

  await page.getByRole("link", { name: "Funcionalidades", exact: true }).click();
  await expect(page).toHaveURL(/\/funcionalidades$/);
  await expect(
    page.getByRole("heading", {
      name: "Tres formas de llegar a lo que buscas",
    }),
  ).toBeVisible();
  await expect(page.getByText("Navegación RouMenu")).toBeHidden();
});

test("la búsqueda conserva el término en la URL y maneja una respuesta vacía", async ({
  page,
}) => {
  await page.goto("/buscar");

  const search = page.getByRole("textbox", { name: "Buscar" });
  await expect(search).toBeFocused();
  await search.fill("cafetería");

  await expect(page).toHaveURL(/\/buscar\?buscar=cafeter/);
  await expect(
    page.getByText("No encontramos resultados para “cafetería”."),
  ).toBeVisible();
});

test("la página de funcionalidades conserva su contenido público", async ({
  page,
}) => {
  await page.goto("/funcionalidades");

  await expect(
    page.getByRole("heading", {
      name: "Tres formas de llegar a lo que buscas",
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: /Registrar mi negocio/ }).last(),
  ).toHaveAttribute("href", "/registrar-negocio");
});

test("planes conserva una página útil si no se puede cargar el catálogo de precios", async ({
  page,
}) => {
  await page.goto("/planes");

  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "Haz crecer tu negocio con RouMenu.",
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", {
      name: "Los planes no están disponibles temporalmente.",
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Contactar con RouMenu" }),
  ).toHaveAttribute("href", "/contacto");
  await expect(
    page.getByRole("link", { name: "Ver funcionalidades" }),
  ).toHaveAttribute("href", "/funcionalidades");
});
