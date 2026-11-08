# RouMenu

**RouMenu** es una plataforma SaaS para que negocios creen y administren catálogos digitales y presenten sus productos en una experiencia web accesible desde un enlace.

El proyecto busca facilitar la presencia digital de pequeños negocios y conectar el catálogo público con las herramientas de administración de RouAdmin.

## Producto

- Sitio público: [roumenu.vercel.app](https://roumenu.vercel.app)
- Panel administrativo: [rouadmin.vercel.app](https://rouadmin.vercel.app)
- Organización y desarrollo: [RouDev](https://roudev.vercel.app)

## Funcionalidades principales

- Catálogos públicos independientes por negocio.
- Visualización de productos, categorías, imágenes y variantes.
- Experiencia de compra y carrito.
- Flujos de pedido y contacto con el negocio.
- Configuración de monedas, horarios, datos comerciales y opciones de entrega o recogida.
- Gestión de catálogo conectada con RouAdmin.
- Planes de suscripción y límites de funcionalidades.
- Descubrimiento de negocios y catálogos.
- Integración con mapas y servicios de analítica.
- Optimización de imágenes y recursos para la experiencia web.

Las funciones disponibles pueden depender de la configuración y el plan contratado por cada negocio.

## Tecnologías

- Next.js 16 — App Router
- React 19
- TypeScript
- Tailwind CSS 4
- Supabase — PostgreSQL, autenticación y acceso a datos
- Supabase SSR
- MapLibre GL y React Map GL
- Framer Motion
- Vercel
- Cloudinary y servicios complementarios según los módulos utilizados

## Requisitos

- Node.js compatible con Next.js 16.
- npm.
- Proyecto de Supabase configurado.
- Variables de entorno y servicios externos que utilice la instalación.

## Instalación local

```bash
git clone https://github.com/RonnyToledo/rouMenu.git
cd rouMenu
npm install
```

Crea un archivo `.env.local` en la raíz:

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
```

Configura los valores de tu proyecto Supabase. Si habilitas integraciones adicionales, revisa sus módulos y añade las variables requeridas. Nunca expongas claves privadas o `service_role` en variables públicas.

## Desarrollo

```bash
npm run dev
```

Abre [http://localhost:3000](http://localhost:3000).

## Scripts

| Comando | Descripción |
| --- | --- |
| `npm run dev` | Inicia el entorno de desarrollo |
| `npm run build` | Compila la aplicación |
| `npm run start` | Ejecuta el servidor de producción |
| `npm run lint` | Ejecuta ESLint |

Los scripts `predev` y `prebuild` preparan el worker de MapLibre antes del desarrollo y la compilación.

## Arquitectura del ecosistema

RouMenu se encarga de la experiencia pública de los catálogos. RouAdmin proporciona las herramientas privadas para gestionar los negocios y su información. Ambos proyectos comparten la plataforma de datos y los servicios configurados en Supabase.

## Seguridad

- Configura las políticas RLS de Supabase para proteger los datos de cada negocio.
- No subas archivos de entorno ni credenciales privadas.
- No utilices claves `service_role` en el cliente.
- Valida permisos y operaciones sensibles en el servidor.

## Autor

Creado y desarrollado por **Ronny Toledo Ramos** · [GitHub](https://github.com/RonnyToledo) · [RouDev](https://roudev.vercel.app)
