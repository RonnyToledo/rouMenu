---
target: "RouMenu: revisión y mejora de todas las interfaces públicas"
total_score: 26
max_score: 40
na_heuristics: 
p0_count: 0
p1_count: 4
target_identity: "file:D:\\Codigos\\Next\\rouMenu\\src\\components\\home_UI\\Home\\Home.tsx"
target_fingerprint: "sha256:1ae4e9838af60ad7f30270a470d39bea8dbd21e54c456d93c067bcd8c50dba3c"
target_path: "D:\\Codigos\\Next\\rouMenu\\src\\components\\home_UI\\Home\\Home.tsx"
timestamp: 2026-11-14T15-53-40Z
slug: src-components-home-ui-home-home-tsx
---
Method: dual-agent (A: ef205d85-b287-4802-a95c-47e149db4ee0 · B: d0480757-817b-49cd-ad00-89294d7cfb9a)
# Revisión de interfaces públicas de RouMenu — línea base

Target: experiencia pública de RouMenu; evaluación centrada en la portada y contrastada con búsqueda, lugares, planes, registro y catálogo de tienda.

## Design Health Score

| # | Heuristic | Score | Key issue |
|---|---|---:|---|
| 1 | Visibility of System Status | 2 | La portada orienta con títulos, pero la navegación principal estaba oculta en un menú. |
| 2 | Match System / Real World | 4 | Lenguaje claro en español y referencias a comercios, municipios y catálogos locales. |
| 3 | User Control and Freedom | 3 | Hay búsqueda, filtros y rutas de salida; el acceso a secciones secundarias exigía abrir el menú. |
| 4 | Consistency and Standards | 2 | `/registrar-negocio` mostraba el centro de ayuda y los contadores de `/lugares` no coincidían con el listado. |
| 5 | Error Prevention | 2 | Una métrica ilustrativa parecía dato real; los planes tenían texto que sugería precios aún no configurados pese a mostrar datos. |
| 6 | Recognition Rather Than Recall | 3 | Tarjetas y secciones con contexto visible, con atajos de navegación poco visibles en escritorio. |
| 7 | Flexibility and Efficiency | 2 | Hay rutas alternativas y filtros básicos, pero falta navegación persistente en escritorio. |
| 8 | Aesthetic and Minimalist Design | 3 | Paleta sobria y buena composición; la portada era demasiado estrecha en escritorio y había microtexto. |
| 9 | Error Recovery | 2 | La ayuda existe, pero una ruta de registro llevaba a un objetivo distinto. |
| 10 | Help and Documentation | 3 | Centro de ayuda y preguntas frecuentes; algunos enlaces del pie se representaban como redes sociales aunque iban a soporte. |
| **Total** | | **26/40** | **Aceptable; hace falta corregir inconsistencias de navegación y contenido.** |

## Design Specificity Verdict

La interfaz es moderadamente específica: el mapa de Cuba, los municipios, los negocios y la compra/contacto local dan contexto propio. La ejecución combina convenciones conocidas de páginas SaaS con una identidad sobria de alto contraste y títulos serif. El marco global de 448 px impedía que las secciones responsivas de marketing y descubrimiento usaran el ancho de escritorio.

La evaluación A revisó el código de la portada y fue source-only en su propio contexto. La revisión visual independiente mostró la portada en escritorio y móvil, una página de planes, una tienda y el flujo de registro.

## Deterministic Scan

El detector recorrió `src` una vez: 10 hallazgos (3 warnings, 7 advisories): 2 `side-tab`, 7 `bounce-easing`, 1 `ai-color-palette`. Ubicaciones:

- [`globals.css`](/D:/Codigos/Next/rouMenu/src/app/globals.css) y [`LoginPopover.tsx`](/D:/Codigos/Next/rouMenu/src/components/GeneralComponents/LoginPopover.tsx) — `border-l-4`.
- [`loading.tsx`](/D:/Codigos/Next/rouMenu/src/components/GeneralComponents/loading.tsx), [`StoreSalesAgent.tsx`](/D:/Codigos/Next/rouMenu/src/components/catalogo_UI/General/StoreSalesAgent.tsx) y [`Unavailable.tsx`](/D:/Codigos/Next/rouMenu/src/components/catalogo_UI/General/Unavailable.tsx) — animaciones bounce/elastic.
- [`vault-context.tsx`](/D:/Codigos/Next/rouMenu/src/components/ui/vault-context.tsx) — gradiente violeta aislado.

No hubo hallazgos del detector en los componentes editados. Las coincidencias de animación podrían ser estados de carga o feedback intencionales; los bordes laterales podrían ser semánticos y el gradiente de `vault-context` no implica una paleta general. El overlay no está visible: la política CSP bloqueó la inyección desde `localhost:8400`. El helper del overlay se detuvo.

## Overall Impression

La propuesta se entiende y los datos reales de tiendas y productos hacen útil el descubrimiento. El problema más grave era la inconsistencia entre intención y destino: el registro abría ayuda, un contador decía cero frente a nueve tiendas listadas y el contenido de escritorio estaba atrapado en un marco móvil.

## What's Working

- Los negocios, productos, municipios y precios proceden de datos publicados; las tarjetas ayudan a pasar directamente al catálogo.
- El mapa y la exploración por municipio hacen que la experiencia se sienta local, no genérica.
- Hay opciones de planes dinámicas y una ruta de ayuda con búsqueda, FAQ y accesos rápidos.

## Priority Issues

1. **[P1] El marco global limitaba el sitio a ancho móvil.** Las secciones con `lg:` no podían activarse plenamente. **Fix:** ampliar el shell público y conservar el ancho compacto solo para catálogos de tienda; aplicado.
2. **[P1] `/registrar-negocio` mostraba el centro de ayuda.** El título, el destino y el contenido se contradecían. **Fix:** página de registro con un siguiente paso claro hacia planes vigentes; aplicado.
3. **[P1] `/lugares` mostraba “0+ negocios activos” pese a listar nueve, y el mapa recibía datos de tiendas vacíos.** El orden de resultados de `Promise.all` no correspondía a las variables asignadas. **Fix:** alinear el orden de desempaquetado; aplicado.
4. **[P1] La navegación de escritorio estaba escondida dentro del menú.** Para explorar había que descubrir un botón iconográfico. **Fix:** mostrar enlaces principales en escritorio y mantener el menú en móvil; aplicado.
5. **[P2] Microtexto y señales de confianza confusas.** Los planes usaban texto de 9–11 px, la maqueta mostraba “24 visitas hoy” sin ser un dato real y el pie usaba glifos de Instagram/Facebook para abrir ayuda/contacto. **Fix:** subir tamaños, quitar la métrica y rotular los destinos reales; aplicado.

## Cognitive Load

Fallan 4 de 8 puntos (carga moderada/alta): el inicio mezclaba objetivos de descubrimiento y promoción para negocios; la navegación principal no era visible en escritorio; el menú exponía seis destinos secundarios juntos; y la comparación de planes requería leer muchas características en texto pequeño. La estructura por secciones y el FAQ desplegable sí aportan agrupación y divulgación progresiva.

## Emotional Journey

La portada promete una presencia digital más simple y el mapa/listado aportan contexto. La confianza cae al llegar a planes con texto demasiado pequeño y al intentar registrar un negocio desde una ruta que lleva a ayuda. En `/lugares`, el cero contradice las tiendas visibles. Las correcciones alinean navegación, siguiente paso y datos mostrados.

## Persona Red Flags

- **Jordan, primera vez:** encuentra un enlace de registro, pero el contenido original era el centro de ayuda. La ruta ahora presenta el registro y dirige a planes disponibles.
- **Comprador local:** el contador cero y el mapa vacío contradicen los nueve negocios visibles. El conteo y el mapeo ahora reciben sus resultados correctos.
- **Alex, usuario de escritorio:** tenía que abrir un menú para descubrir secciones principales. Los enlaces persistentes aparecen en escritorio; móvil conserva el menú compacto.

## Minor Observations

- Los botones de FAQ no anunciaban `aria-expanded`; ya lo exponen.
- [`button.tsx`](/D:/Codigos/Next/rouMenu/src/components/ui/button.tsx): `Button asChild` podía perder el `render` previsto y emitía advertencias de semántica de Base UI; se corrigió la composición y se indica `nativeButton={false}` en enlaces renderizados.
- En [`Home.tsx`](/D:/Codigos/Next/rouMenu/src/components/home_UI/Home/Home.tsx), el título SEO habla de descubrir tiendas mientras que el hero se dirige a quienes registran un negocio. Conviene decidir si la portada debe servir primero a compradores o a comercios antes de cambiar esa promesa.
- La tienda conserva deliberadamente el ancho móvil existente; merece una iteración aparte si se quiere una experiencia de catálogo de escritorio.

## Questions to Consider

- ¿La portada debe priorizar a quienes buscan negocios o a quienes desean publicar uno?
- ¿En una próxima iteración conviene adaptar también el catálogo de tienda a escritorio o preservar su presentación móvil?
- ¿Qué diferencia de planes debería quedar visible de inmediato para que un comercio elija sin leer toda la lista?
