This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Agente de ventas por tienda

RouAI Sales está disponible en los cuatro planes comerciales vigentes: `starter` (capacidad básica), `growth` (estándar), `pro` (alta) y `business` (superior). La prueba `trial` no incluye el agente. La facturación anual es una periodicidad de `pro` o cualquier otro nivel comercial, no un plan independiente. La API vuelve a comprobar el nivel y la vigencia en cada mensaje.

Configura `GEMINI_API_KEY` como variable de entorno **solo del servidor**. `GEMINI_MODEL` es opcional; por defecto se usa `gemini-3.8-flash`. Google ofrece un nivel gratuito para modelos seleccionados, pero sus modelos, cuotas y condiciones pueden cambiar. Si el proyecto usa el nivel gratuito, Google puede usar el contenido enviado para mejorar sus productos. El widget solicita consentimiento antes de enviar mensajes y recomienda no compartir información personal, credenciales ni datos de pago. Revisa las [condiciones y precios vigentes de Gemini](https://ai.google.dev/gemini-api/docs/pricing) antes de habilitarlo en producción.

Las conversaciones no se guardan en el servidor de RouMenu: con consentimiento, se guardan hasta 30 días en el almacenamiento local de ese navegador, separadas por tienda y limitadas a los últimos 20 mensajes. El botón de nueva conversación borra el historial local y el consentimiento de esa tienda. El historial puede ser visible a otras personas que usen el mismo navegador. Para cada petición, el servidor carga solo la tienda de la ruta, filtra productos visibles y categorías activas, y permite productos Premium únicamente cuando la sesión autenticada los habilita mediante `get_store_shell`. Primero busca localmente hasta seis productos candidatos y envía a Gemini solo sus datos rápidos (nombre, categoría, variantes y precios); si para responder hacen falta detalles, hace una segunda consulta con los detalles de esos productos candidatos únicamente. Ambas fases comparten un límite máximo de 25 segundos. No se envían identificadores, correos ni datos de pedidos del cliente al modelo. El límite temporal de solicitudes es local a cada instancia de la aplicación; despliegues con varias instancias deben usar un limitador compartido si necesitan cuotas globales.

La función `get_store_shell` incluye `plan`, `plan_vence`, `billing_period` e `isPremiumMember`. El catálogo público de planes procede de `public_subscription_plans`; `plan_config` se conserva temporalmente como compatibilidad de límites y prestaciones que aún consumen rutinas antiguas. Los identificadores comerciales vigentes son `starter`, `growth`, `pro` y `business`; `basico` y `anual` se conservan únicamente como identificadores históricos. La periodicidad (`monthly` o `yearly`) se almacena separada del nivel del plan. La referencia comercial es USD. La equivalencia en CUP se calcula con la tasa global configurable en `platform_pricing_settings`; si no hay una tasa definida, el sitio muestra USD y no inventa una conversión.

## Recordatorios push de carrito

En `/t/[shop]`, el cliente puede aceptar recordatorios push desde el carrito. Una actividad nueva reinicia los plazos; si el carrito sigue activo, el servidor intenta enviar recordatorios al cumplir 1 y 24 horas desde la última actividad. Un workflow programado de GitHub Actions ejecuta la ruta cada cinco minutos; la hora efectiva también depende de la latencia del scheduler. Vaciar o completar el carrito cancela los recordatorios.

Antes de habilitarlo:

1. Ejecuta `scripts/migrations/20261111_cart_push_reminders.sql` en Supabase.
2. Configura `SUPABASE_SERVICE_ROLE_KEY`, `CRON_SECRET`, `NEXT_PUBLIC_VAPID_PUBLIC_KEY` y `VAPID_PRIVATE_KEY` en el entorno de producción de Vercel. La clave privada debe permanecer solo en variables server-side.
3. En GitHub, agrega `CRON_SECRET` como Actions secret y `ROUMENU_BASE_URL` como Actions variable, con el origen HTTPS estable del despliegue de producción (sin `/` final). El workflow `.github/workflows/cart-push-reminders.yml` llama la ruta cada cinco minutos usando esos valores. Los workflows programados corren desde la rama predeterminada `main`.
4. Como la clave privada VAPID anterior estuvo incluida en el código de Admin, genera un par nuevo y actualiza las variables en ambos despliegues antes de enviar notificaciones.

RouAdmin usa el mismo esquema de suscripciones y un Service Worker propio para avisos de la cuenta autenticada. En `/notifications` se puede activar el dispositivo y enviar una prueba a la cuenta actual. También se envían Web Push al aprobar/rechazar solicitudes de tienda, aprobar owners, transferir tiendas y agregar miembros existentes. Configura en Admin las mismas variables server-side de Supabase y VAPID; nunca reutilices una clave privada publicada como `NEXT_PUBLIC_*`.

## Ofertas por correo

El pie de cada catálogo con marketing activo permite suscribirse con consentimiento explícito y confirmación por correo. Las ofertas se envían desde RouAdmin únicamente a suscriptores confirmados; cada correo incluye un enlace de baja y la baja de un cliente no se reutiliza como consentimiento promocional. El segmento de compradores del panel exige además un pedido no cancelado asociado a una cuenta; nunca se envían ofertas a direcciones sin consentimiento confirmado.

Aplica la migración `adminWebShop/scripts/migrations/20261201_store_marketing_subscribers.sql` en Supabase antes de habilitar la función. En desarrollo local, si falta `RESEND_FROM_EMAIL`, RouMenu usa `RouMenu <onboarding@resend.dev>` y restringe los envíos a las direcciones simuladas de Resend (por ejemplo, `delivered@resend.dev`). Para suscripciones, alertas de stock y mensajes de contacto a direcciones reales, configura `RESEND_FROM_EMAIL` con un dominio verificado; el remitente sandbox nunca se usa con clientes. Configura además `RESEND_API_KEY`, `NEXT_PUBLIC_SITE_URL` y `SUPABASE_SERVICE_ROLE_KEY` en este despliegue. El mismo `MARKETING_UNSUBSCRIBE_SECRET` debe existir en RouMenu y RouAdmin para que los enlaces de baja funcionen. Mantén todas las claves solo en variables server-side.

Los iconos de aplicación y de notificación usan el SVG local `/icon-192x192.svg`, coherente con el símbolo de bolsa y la “R” de RouMenu/RouAdmin.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
