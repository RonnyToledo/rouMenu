# Arquitectura de RouMenu

## Propósito

Este documento registra el estado arquitectónico observado en la rama `refactor/roumenu-experience-architecture`, las decisiones de esta fase y la ruta de refactorización. La reorganización debe ser incremental, verificable y compatible con las rutas públicas y los contratos de datos existentes.

## Diagnóstico del estado actual

El inventario de Git del inicio de esta auditoría encontró aproximadamente 382 archivos bajo `src/`: 177 componentes, 68 módulos bajo `lib/`, 15 hooks, 4 archivos de contexto, 9 funciones, 8 servicios y 9 archivos de tipos. Las cifras describen el snapshot previo a las limpiezas incluidas en esta fase, no una métrica permanente.

### Hallazgos principales

| Área | Estado observado | Riesgo |
|---|---|---|
| `app/` | App Router, páginas y Route Handlers conviven con loaders y adaptadores de dominio | Medio: las rutas pueden acumular lógica de negocio |
| `components/` | `catalogo_UI` agrupa catálogo, carrito, opiniones, comparación, navegación y lógica de presentación | Alto: límites de módulo poco explícitos y componentes grandes |
| `lib/` | Ya existen subdominios útiles (`cart`, `pricing`, `store`, `search`, `compare`, etc.), pero también utilidades genéricas en la raíz | Medio: parte del dominio está fuera de su módulo |
| `context/` | `MyContext`, `AppContext`, `userContext` y `domainContexts` tienen responsabilidades diferentes; `domainContexts` concentra varios dominios en un único archivo | Alto: acoplamiento, tamaño y dificultad para probar cambios aislados |
| `hooks/` | Mezcla hooks de dominio (pedidos, reseñas, notificaciones) y hooks visuales (header, dock, scroll) | Medio: ubicación y límites inconsistentes |
| `types/` | `InitialStatus.ts` tiene alrededor de 530 líneas y funciona como contrato transversal para muchas áreas | Alto: cambios de un dominio pueden afectar a muchos consumidores |
| `functions/` | Contiene lógica de negocio, helpers y componentes React; algunos archivos de lógica usan extensión `.tsx` | Medio/alto: responsabilidad y ubicación poco claras |
| `services/` | Consultas de catálogo, acciones de servidor, localización y notificaciones conviven en una carpeta plana | Alto: no siempre queda clara la frontera server/client |
| Pruebas | Existen pruebas de reducer, carrito, normalización y estado de dominio, pero no cubren aún todos los flujos de negocio | Alto: refactors amplios carecen de red de seguridad suficiente |

### Problemas concretos verificados

Además, el inventario identificó archivos que requieren descomposición antes de una reorganización física masiva:
- `src/components/home_UI/Home/Home.tsx` (~51 KB): separar composición de página, secciones de marketing y modelos de demostración.
- `src/components/catalogo_UI/Specific/ProductDetailsPage.tsx` (~36 KB): separar selección de variante, disponibilidad, precio, acciones y contenido informativo.
- `src/components/home_UI/Home/CatalogsPage.tsx` (~35 KB): separar carga/filtrado de la vista de catálogo y sus estados.
- `src/components/catalogo_UI/About/ReviewCard.tsx` (~33 KB, más de 1.000 líneas): extraer hilo, respuestas, acciones de autor y validaciones.
- `src/context/domainContexts.tsx` (~33 KB antes de extraer contratos; sigue siendo un orquestador grande): separar la lógica de cada provider, no solo sus tipos.
- `src/lib/store/storeData.ts` (~30 KB): separar normalización de payloads, carga pública y ensamblado del modelo de tienda.

1. `src/context/domainContexts.tsx` concentra los contextos de catálogo, moneda, carrito, comparación e interfaz en un archivo grande. Debe dividirse por dominio manteniendo un proveedor de composición.
2. `src/types/InitialStatus.ts` es un contrato monolítico muy importado. Debe descomponerse por dominio y conservarse temporalmente como fachada de reexportación.
3. `src/services/home-products.ts` y `src/services/home-products.tsx` contenían implementaciones paralelas. La variante `.tsx` antigua se eliminó; la implementación server-only `.ts` queda como canónica.
4. Había dos fachadas de `SeoClient` dentro de `src/lib/seo`; se eliminó la variante duplicada `.tsx`. Se conserva `src/lib/SeoClient.ts` como compatibilidad para consumidores existentes.
5. `src/lib/store/storeApi.ts` y `src/scripts/copy-maplibre-worker.mjs` estaban vacíos y se eliminaron. El script real de build permanece en la carpeta raíz `scripts/`.
6. `src/app/layout.tsx` importaba `navigation.css` directamente y también a través de `globals.css`; se eliminó la importación redundante del layout.
7. `src/functions/precios.ts` contenía una operación pura de redondeo decimal. La implementación canónica se movió a `src/lib/pricing/rounding.ts`; el archivo antiguo queda como fachada de compatibilidad y los consumidores conocidos ya importan desde `lib/pricing`.
8. `src/lib/core/supabase.ts` es el cliente browser y no debe actuar como cliente SSR autenticado. `src/lib/core/supabase-server.ts` contiene los clientes públicos/server con cookies.
9. `src/services/querys.ts` importaba la función browser `createClient` y la nombraba `createServerClient`. Se corrigió para usar `createServerSupabaseClient` cuando `asUser` es true, reutilizar `createPublicSupabaseClient` para consultas anónimas y declarar `server-only`.
10. `src/lib/core/supabase-server.ts` ahora declara `server-only`, para evitar que el módulo de cookies de Next se importe accidentalmente desde un bundle cliente.
11. `src/services/actions.ts` usa el cliente público de servidor para la RPC pública de localización, no el cliente browser.

## Arquitectura objetivo

La arquitectura objetivo es modular por dominio, no una colección de carpetas técnicas desconectadas. No se deben mover cientos de archivos en una sola operación.

```text
src/
  app/                         # rutas, layouts, metadata y adaptadores HTTP
  modules/
    catalog/
      components/
      hooks/
      services/
      types/
      tests/
    cart/
    pricing/
    compare/
    store/
    orders/
    reviews/
    content/
    search/
    rouai/
    notifications/
  components/
    ui/                        # primitivas visuales reutilizables
    shared/                    # componentes realmente transversales
  context/
    providers/                 # composición de proveedores
  lib/
    core/                      # utilidades técnicas realmente compartidas
    supabase/                  # clientes con límites server/client explícitos
  types/
    shared/                    # contratos transversales residuales
```

La migración puede mantener las carpetas actuales mientras cada dominio se extrae. La estructura final debe evitar que `modules/*` dependa de `app/*`, y que un módulo importe implementaciones internas de otro módulo sin pasar por su API pública.

## Reglas de dependencias

1. `app/**` puede importar módulos y componentes compartidos; no debe contener reglas de precios, carrito o disponibilidad.
2. `modules/<dominio>/**` puede depender de `shared/lib` y de contratos públicos de otros dominios, pero no de páginas ni Route Handlers.
3. `components/ui/**` no consulta Supabase, no conoce la tienda y no importa contextos de negocio.
4. Los componentes de presentación reciben datos y callbacks; la lógica de negocio reside en servicios, funciones puras o hooks del dominio.
5. Las consultas de base de datos y los módulos que usan `next/headers`, cookies o credenciales privadas deben marcarse `server-only`.
6. El cliente browser de Supabase no se importa en Route Handlers, Server Actions ni servicios server-only.
7. Los Route Handlers validan entrada, autentican/autorizan y delegan; no duplican reglas de dominio.
8. Los tipos pertenecen al dominio que los define. Los tipos compartidos solo contienen contratos genuinamente transversales.
9. Se prohíben dependencias circulares entre dominios. Los contratos compartidos deben ser pequeños y explícitos.
10. Las fachadas antiguas se mantienen durante la transición; se eliminan solo cuando el grafo de imports y CI confirman que no hay consumidores.

## Plan de reestructuración por fases

### Fase A — Límites técnicos y limpieza segura (esta fase)

- Eliminar archivos vacíos y duplicados inequívocos.
- Establecer el cliente Supabase público/server y el guard `server-only`.
- Mover utilidades puras a su dominio canónico conservando fachadas.
- Documentar reglas de dependencias y mantener CI verde.

### Fase B — Contextos y estado

Estado en esta rama:
- Los contratos y objetos Context están separados por dominio en `src/context/domains/*`.
- `RouteCatalogProvider` vive en `src/context/providers/RouteCatalogProvider.tsx`.
- La persistencia, restauración, importación compartida y mutaciones del carrito viven en `useCartDomain.ts`.
- La conversión monetaria vive en `useCurrencyDomain.ts`.
- La selección e hidratación de comparación vive en `useCompareDomain.ts`.
- `domainContexts.tsx` se ha reducido a la composición de proveedores, identidad de tienda y catálogo raíz.
- Los contratos de contextos de catálogo/moneda/carrito/comparación importan tipos de sus dominios, evitando depender de la fachada `InitialStatus` para esos contratos.

En esta rama ya se crearon contratos separados para identidad de tienda, catálogo, moneda, carrito, comparación e interfaz, con una fachada de reexportación para preservar los imports actuales. El proveedor orquestador sigue concentrado y se dividirá en la siguiente iteración.

- Extraer los contratos y objetos Context a `src/context/domains/*` (ya realizado); dividir después la orquestación de proveedores que todavía permanece en `domainContexts.tsx`.
- Crear un proveedor de composición que preserve el orden y los límites actuales.
- Mantener `MyContext` como adaptador temporal de configuración y estado legado.
- Migrar consumidores de uno en uno, comenzando por carrito, moneda y comparación.
- Reducir los efectos de sincronización y evitar que el contexto global provoque renders de rutas que no necesitan esos datos.

### Fase C — Tipos y contratos

Estado en esta rama:
- `InitialStatus.ts` se ha reducido al valor `initialState` y reexportaciones compatibles; el agregado `AppState` vive en `src/types/domains/appState.ts`.
- Los tipos de catálogo, moneda, descuentos, reseñas, horarios, contenido y tienda están separados bajo `src/types/domains/*`.
- `Product` conserva su relación tipada con `ComentGeneral` a través del contrato de reseñas.
- La migración de consumidores desde la fachada antigua todavía es progresiva; se irán usando imports de dominio directos al tocar cada feature.

- Extraer tipos de producto/variante, tienda/horario, carrito/pedido, moneda/precio, reseñas y contenido.
- Mantener `InitialStatus.ts` como fachada de reexportación durante la migración.
- Introducir tipos de DTO separados de los modelos de dominio y validar datos externos en los límites.

### Fase D — Componentes y hooks

Estado en esta rama:
- `DomainContextsProvider` quedó reducido a la composición de proveedores, identidad, catálogo raíz y estado de interfaz.
- La hidratación/persistencia/mutación del carrito se aisló en `src/context/providers/useCartDomain.ts`; la moneda y comparación tienen hooks separados.
- `src/functions/StockAlertButton.tsx` quedó como fachada y el componente real pasó a `components/catalogo_UI/General`.
- Los helpers de negocio de horarios, tienda, reseñas, precios y navegación se trasladaron a sus dominios canónicos bajo `lib/`; se conservan fachadas antiguas mientras se completa la migración de consumidores.
- Se migraron consumidores principales de esos módulos a sus rutas canónicas.

- Extraer de los componentes grandes la lógica de consulta, transformación, estado y presentación. Prioridad: `Home.tsx`, `ProductDetailsPage.tsx`, `ReviewCard.tsx` y `CatalogsPage.tsx`.
- Separar componentes de catálogo, ficha, carrito, comparación y reseñas por feature.
- Mover hooks de dominio junto a su módulo y dejar en hooks compartidos solo comportamiento genérico de UI.
- Corregir nombres y extensiones solo cuando se actualicen todos los imports y se compruebe el build.

### Fase E — Servicios y API

- Agrupar servicios por dominio y diferenciar claramente funciones server-only, browser y compartidas.
- Reducir Route Handlers a adaptadores con validación, autenticación y delegación.
- Unificar los clientes Supabase y eliminar accesos ambiguos tras verificar cada consumidor.

### Fase F — Verificación y retiro del legado

- Añadir pruebas unitarias de funciones puras y contratos (ya existen pruebas de estado de dominio; ampliar los casos de contratos y normalización al migrar cada feature).
- Añadir pruebas de integración para RLS, RPC, carrito, moneda, pedidos y disponibilidad.
- Ejecutar build y pruebas E2E de las rutas públicas y privadas.
- Retirar fachadas antiguas solo después de que el grafo de imports esté limpio y las regresiones pasen.


## Carga progresiva automática por prioridad

La carga progresiva se aplica en límites declarativos de ruta y de componente. No se debe convertir todo el catálogo en una aplicación cliente ni retrasar datos que determinan contenido indexable, precio, disponibilidad o una acción iniciada por el usuario.

### Niveles de carga

| Nivel | Contenido | Política |
|---|---|---|
| P0 — shell | Identidad, estado activo de la tienda, tema, navegación y configuración pública mínima | Resolver en servidor antes de mostrar la tienda. No cargar el catálogo completo aquí. |
| P1 — estado personal | Carrito persistido, moneda elegida y comparación | Hidratar en paralelo en el cliente, aislado por dominio. No bloquear el primer render del catálogo. |
| P2 — contenido de ruta | Primera página del catálogo, categoría o producto solicitado | Resolver en el servidor de la ruta. Mantener HTML inicial y metadatos útiles para SEO. Paginar el resto bajo demanda. |
| P3 — contenido secundario | Reseñas, contenido editorial, recomendaciones no esenciales y actividad realtime | Cargar en límites independientes; un error o latencia no debe bloquear P0/P2. |
| P4 — interacción diferida | Drawer de carrito, selectores pesados y módulos que el usuario todavía no abrió | Separar el bundle con importación dinámica y cargar al primer uso. |

### Límites y reglas de implementación

1. `src/app/t/[shop]/layout.tsx` obtiene únicamente `getStorePublicContext`; no añadir allí una consulta del catálogo completo.
2. `src/app/t/[shop]/loading.tsx` es el fallback del segmento de tienda. Debe preservar el layout (identidad, cabecera y navegación) y sustituir solo el contenido de la ruta mientras se resuelve la página.
3. Las rutas de inicio y categoría entregan su primera página desde servidor a `RouteCatalogProvider`. `loadMore` y `searchCatalog` consultan páginas posteriores; no duplicar la consulta inicial si no hay filtros.
4. La hidratación del carrito y la recuperación de comparación son tareas independientes. Sus estados de carga y error no deben condicionar la disponibilidad del shell.
5. Los módulos exclusivos del navegador, como la suscripción realtime, no deben bloquear SSR. Los drawers y diálogos de interacción se importan cuando el usuario los necesita.
6. Para reseñas, blog y módulos secundarios, crear un `Suspense` local con fallback propio. No envolver toda la tienda en un único fallback por una consulta secundaria.
7. Usar `next/dynamic` para separar JavaScript de módulos de interacción; usar `IntersectionObserver` solo cuando exista una relación real con visibilidad y una estrategia de accesibilidad. No retrasar contenido principal solo por estar debajo del pliegue.
8. Las políticas de caché deben ser explícitas por dominio. Carrito, disponibilidad, inventario y precios variables no deben heredar caché estática por conveniencia.
9. Toda carga diferida debe tener estado vacío, error recuperable y protección contra respuestas obsoletas al cambiar de tienda o ruta.
10. Añadir una regresión de navegación lenta: shell visible primero, fallback de ruta durante la consulta, contenido al resolverse y ninguna duplicación de petición inicial.

### Aplicación en esta rama

- El layout público ya usa `getStorePublicContext` y no precarga el catálogo; su fallback de arranque es estático y server-rendered, sin cargar Framer Motion ni lógica de reseñas.
- Inicio y categoría resuelven 60 productos iniciales por ruta.
- `RouteCatalogProvider` gestiona búsqueda y paginación posteriores.
- `useCartDomain` restaura IndexedDB y recupera por ID solo los productos del carrito.
- `useCompareDomain` recupera como máximo los productos seleccionados, sin exigir el catálogo global.
- Se añadió el fallback segmentado `src/app/t/[shop]/loading.tsx`.
- `SitioRealtime` y `DrawerCart` se separaron del bundle inicial; el drawer se monta cuando se abre.

La siguiente fase debe añadir límites locales para reseñas/recomendaciones y medir con navegador real LCP, INP, TTFB y tamaño de chunks. No se considerará terminada por el mero hecho de que aparezca un skeleton.


## Descomposición de componentes de alto impacto

La extracción debe preservar el contrato externo de cada pantalla y mover responsabilidades completas, no fragmentos arbitrarios de JSX.

### Extracciones aplicadas

- `CatalogsPage.tsx` conserva la composición y el estado de búsqueda de la página; el grid, filtros por tipo, ordenación y tarjetas viven en `CatalogsGridSection.tsx`.
- `ProductDetailsPage.tsx` conserva el controlador de producto, selección de variantes y operaciones de carrito; la galería vive en `ProductGallery.tsx` y el encabezado/precio/acciones de producto en `ProductSummary.tsx`, con estado y datos pasados mediante props tipadas.
- `ReviewCard.tsx` conserva el ciclo de vida de la opinión; los elementos de autor/estrellas, acciones y validación se comparten desde `ReviewCardParts.tsx`; la gestión de respuestas se aisló en `ReviewReplyItem.tsx`.
- `HomeContent.tsx` ya funciona como compositor de secciones y no necesita dividirse más hasta que una sección requiera carga diferida independiente.

### Siguiente descomposición, en orden de riesgo

1. Extraer el controlador de selección de variantes y cantidad de `ProductDetailsPage` a un hook puro de dominio/UI, sin mover reglas de precio ni stock a componentes visuales.
2. Dividir `CatalogsPage` en secciones autónomas (hero, spotlight, trending, municipios y productos) y mantener la consulta/estado en el compositor.
3. Añadir pruebas de render y comportamiento para autoría de reseñas, respuestas anidadas, cambio de variante, disponibilidad y actualización del carrito.
4. Medir bundles por ruta antes de aplicar `dynamic()` adicional; una extracción de archivo no garantiza por sí sola un chunk separado.
5. Mantener las acciones de Supabase y las reglas de autorización fuera de componentes puramente visuales en una fase separada, con pruebas de regresión de RLS y RPC.

No se debe convertir cada subcomponente en un provider ni fragmentar JSX sin una frontera de responsabilidad clara. Los contextos se reservan para estado compartido; los props tipados son preferibles para estado local de una sección.

## Criterios de aceptación

- No cambian las URLs públicas ni los contratos de API sin una migración explícita.
- Ningún componente visual realiza consultas directas de negocio que correspondan al servidor.
- No hay importaciones de módulos server-only desde componentes cliente.
- El estado del carrito conserva variantes, stock, descuentos, moneda, embalaje y persistencia IndexedDB.
- La moneda respeta `default`, `fixed` y `disabled`.
- Comparación y catálogo están aislados por tienda y no dependen del catálogo global completo.
- `npm ci`, ESLint, TypeScript, pruebas unitarias y `next build` pasan.
- Las pruebas E2E críticas pasan antes de integrar en `main`.

## Fuera de alcance de esta fase

No se hace una reescritura total de componentes grandes, no se cambian contratos de Supabase ni se eliminan fachadas ampliamente importadas sin migración gradual. Tampoco se considera aprobada la integración por el mero hecho de que TypeScript compile.


### Continuación: separación de presentación y lógica de variantes

- `CatalogsPage.tsx` queda como compositor de datos y estado de búsqueda; las secciones editoriales y de descubrimiento se agrupan en `CatalogsHighlights.tsx`, mientras que el grid filtrable conserva su frontera en `CatalogsGridSection.tsx`.
- `ProductDetailsPage.tsx` delega selección, validación y resolución de variantes en `useProductVariants`; las reglas puras de variante viven en `lib/catalog/variant-selection.ts`.
- Se añadieron pruebas de regresión para la elección inicial de variante disponible, la variante por defecto y los casos sin stock.
- La extracción mantiene el contrato visual de las páginas; no convierte todavía las secciones en chunks dinámicos. La carga diferida se aplicará después de medir el bundle y confirmar las dependencias de cada sección.

- Los controles de selección de variantes se aislaron en `ProductVariantSelector.tsx`; el controlador de página solo conecta estado de dominio, carrito y presentación.

- Las sugerencias de `/buscar` son datos auxiliares: si falla su consulta, la página conserva el buscador operativo con listas vacías y registra el error. Esto evita que una indisponibilidad temporal del backend bloquee la generación estática o la revalidación.

- La página pública `/funcionalidades` trata productos de muestra, tienda destacada y visitas como contenido ilustrativo opcional; si el backend no responde, mantiene el contenido informativo y omite solo esos módulos dinámicos.


## Carga bajo demanda de interacciones secundarias

Implementación añadida en la fase de optimización progresiva:

- `CompareView` se importa mediante `next/dynamic` y no se monta hasta abrir el drawer de comparación desde el dock o el menú. El drawer muestra un estado accesible mientras se prepara el módulo.
- El formulario de reseñas (`RatingModal`) se separó del contrato ligero `ratingTypes.ts` y se carga dinámicamente solo después de que el usuario inicia el flujo de reseña.
- `PreviewRatingGeneral` también se monta bajo demanda desde el menú; su modal interno conserva su propio límite dinámico.
- Los drawers de comparación y reseñas se desmontan cuando están cerrados. Esto evita montar contenido interactivo pesado durante la navegación normal.
- No se difieren el catálogo inicial, los datos de producto, el carrito canónico, la moneda ni los precios. Esos datos determinan contenido, disponibilidad o acciones inmediatas y permanecen disponibles en el primer render.

La división de chunks se considera una optimización estructural; el tamaño real y el comportamiento de carga deben confirmarse en el build y en una sesión de navegador. No se atribuye una reducción numérica de JavaScript hasta disponer de mediciones comparables.


### Carga progresiva por proximidad al viewport

- Se creó el componente compartido `src/components/ui/DeferredViewport.tsx`, basado en `IntersectionObserver`, con margen configurable, montaje único y fallback compatible con SSR.
- El directorio público mantiene en el primer render el encabezado, el catálogo destacado, los productos populares y el grid principal de catálogos.
- Las secciones complementarias de tendencia, actividad, provincias y categorías se separaron en `CatalogsDiscoverySections.tsx` y se cargan como chunk independiente al aproximarse al viewport (margen de 500 px).
- El fallback conserva espacio visual y estado accesible durante la espera. Si el navegador no soporta `IntersectionObserver`, el contenido se monta inmediatamente.
- No se difieren enlaces principales ni el grid indexable. El comportamiento real de red, desplazamiento y accesibilidad debe verificarse en navegador antes de integrar.


### Menú global bajo demanda

- El proveedor de navegación conserva el estado global y el contrato `useDrawer` en `DrawerComponent.tsx`.
- El panel visual se extrajo a `DrawerPanel.tsx` y se importa con `next/dynamic` solo después de la primera apertura.
- Tras la primera carga, el panel permanece montado aunque esté cerrado. Esto preserva los estados internos de reseñas y comparación cuando el menú se cierra para continuar esas acciones.
- Los tipos compartidos del panel se encuentran en `drawerTypes.ts`. El cambio no modifica rutas ni la API pública del contexto.


## Regresión E2E en navegador

La suite de Playwright cubre los flujos públicos que no requieren una tienda real ni operaciones persistentes:

- Render e hidratación de la portada y navegación de escritorio hacia planes.
- Apertura del menú móvil, navegación a funcionalidades y cierre del panel.
- Búsqueda global: sincronización del término con `?buscar=` y estado vacío con una respuesta RPC simulada.
- Render del contenido informativo de funcionalidades.
- La página de planes conserva su contenido y ofrece una salida de contacto cuando el catálogo público no está disponible; no inventa ni presenta precios de respaldo.

Las peticiones Supabase de los tests se interceptan en el navegador. La prueba de búsqueda devuelve una lista vacía determinista; el resto de peticiones Supabase se bloquean. Ningún test crea pedidos, modifica carritos persistidos ni escribe en el proyecto de producción.

### Ejecución local

```bash
npm ci
npm run test:e2e:install
npx playwright install chromium
npm run test:e2e
```

En local, Playwright inicia el servidor de desarrollo. En CI, el servidor usa el build de producción ya validado por el workflow.

La herramienta `@playwright/test` se instala con versión exacta como herramienta de QA sin modificar las dependencias de runtime ni el lockfile de la aplicación. El workflow instala Chromium y conserva los diagnósticos de fallos como artifact.

### Cobertura que sigue dependiendo de una tienda de prueba

Estos cinco tests no sustituyen la regresión de tienda/checkout. Para probar carrito, variantes, inventario, moneda, descuentos, envío, checkout, comparación ligada a una tienda, reseñas autenticadas y realtime hacen falta fixtures aislados de Supabase y una identidad de prueba. No se envían pedidos ni se prueban mutaciones contra la base de datos de producción.


### Resiliencia de la página de planes

- `/planes` ya no devuelve un 404 cuando falla la consulta del catálogo público.
- Mantiene el encabezado comercial informativo y muestra un estado recuperable con enlaces a contacto y funcionalidades.
- No presenta importes, límites ni condiciones comerciales inventadas mientras el backend no entregue un catálogo válido.
- El test E2E comprueba expresamente este comportamiento usando el entorno Supabase no resoluble de CI.
