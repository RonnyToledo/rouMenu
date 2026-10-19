export type BlogPost = {
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  date: string;
  readingTime: number;
  tone: string;
  mark: string;
};
export const productSlugData = {
  cafe: {
    title: "Café",
    description: "Productos de café encontrados cerca de ti",
  },
  pizza: {
    title: "Pizza",
    description: "Opciones de pizza disponibles cerca de ti",
  },
  "iphone-15": {
    title: "iPhone 15",
    description: "Encuentra este producto y alternativas relacionadas",
  },
} as const;
export const posts: BlogPost[] = [
  {
    slug: "preparar-negocio-recibir-clientes",
    title: "Cómo preparar tu negocio para recibir más clientes",
    excerpt:
      "Pequeños cambios en tu presencia digital pueden hacer que más personas encuentren y elijan tu negocio.",
    category: "Consejos",
    date: "12 septiembre 2026",
    readingTime: 5,
    tone: "from-slate-200 via-slate-100 to-white",
    mark: "01",
  },
  {
    slug: "descubrir-lo-local",
    title: "Descubrir lo local también es una forma de conectar",
    excerpt:
      "Lugares, historias y negocios que hacen especial cada provincia de Cuba.",
    category: "Lugares",
    date: "04 septiembre 2026",
    readingTime: 4,
    tone: "from-slate-300 to-slate-100",
    mark: "02",
  },
  {
    slug: "catalogo-vivo",
    title: "Un catálogo vivo para un negocio que no se detiene",
    excerpt:
      "Por qué mantener tu información actualizada cambia la experiencia de tus clientes.",
    category: "Negocios",
    date: "28 agosto 2026",
    readingTime: 6,
    tone: "from-slate-400/60 to-slate-100",
    mark: "03",
  },
  {
    slug: "roumenu-cuba",
    title: "RouMenu está creciendo provincia por provincia",
    excerpt:
      "Conoce nuestra visión para hacer más visible el ecosistema local.",
    category: "RouMenu",
    date: "18 agosto 2026",
    readingTime: 3,
    tone: "from-slate-700 to-slate-400",
    mark: "04",
  },
];
export type FAQ = {
  question: string;
  answer: string;
  category: string;
};

export const faqs: FAQ[] = [
  {
    question: "¿Qué es RouMenu?",
    answer:
      "RouMenu es una plataforma para descubrir lugares, negocios, productos y servicios, y para que los negocios tengan una presencia pública clara y actualizada.",
    category: "Explorar RouMenu",
  },
  {
    question: "¿Necesito una cuenta para explorar RouMenu?",
    answer:
      "No. Puedes explorar lugares, consultar negocios y descubrir productos y servicios disponibles sin crear una cuenta.",
    category: "Cuenta y configuración",
  },
  {
    question: "¿Cómo puedo encontrar un negocio?",
    answer:
      "Puedes explorar por ubicación desde Lugares, descubrir negocios desde Negocios o encontrar opciones a través de los productos y servicios que ofrecen.",
    category: "Explorar RouMenu",
  },
  {
    question: "¿Cómo puedo encontrar un producto o servicio?",
    answer:
      "Puedes explorar Productos para buscar lo que necesitas y consultar las opciones disponibles en diferentes negocios y ubicaciones.",
    category: "Productos y servicios",
  },
  {
    question: "¿Cómo puedo explorar por ubicación?",
    answer:
      "Desde Lugares puedes comenzar por un país, continuar hacia una región y llegar a una ciudad para descubrir los negocios disponibles en cada zona.",
    category: "Lugares",
  },
  {
    question: "¿Qué información puedo consultar de un negocio?",
    answer:
      "La información depende de cada negocio y puede incluir descripción, ubicación, horarios, productos, servicios, formas de contacto y otros datos que el negocio haya decidido publicar.",
    category: "Negocios y perfiles",
  },
  {
    question: "¿Puedo buscar negocios de diferentes categorías?",
    answer:
      "Sí. RouMenu está pensado para ayudarte a descubrir diferentes tipos de negocios, productos y servicios según lo que estés buscando.",
    category: "Explorar RouMenu",
  },
  {
    question: "¿Cómo puedo encontrar negocios cerca de una ubicación?",
    answer:
      "Puedes comenzar explorando una ubicación en Lugares y consultar los negocios disponibles en esa zona. La disponibilidad de información depende de los negocios registrados.",
    category: "Lugares",
  },
  {
    question: "¿Cómo registro mi negocio?",
    answer:
      "Puedes comenzar desde Registrar negocio y completar la información inicial necesaria para crear la presencia de tu negocio en RouMenu.",
    category: "Para negocios",
  },
  {
    question: "¿Cómo puedo administrar mi negocio?",
    answer:
      "Desde las herramientas de gestión puedes administrar la información pública de tu negocio y mantener actualizados los contenidos que quieres mostrar a tus clientes.",
    category: "Para negocios",
  },
  {
    question: "¿Cómo actualizo la información de mi negocio?",
    answer:
      "Accede a las herramientas de gestión de tu negocio y modifica la información que quieras actualizar, como datos públicos, productos, categorías u horarios.",
    category: "Para negocios",
  },
  {
    question: "¿Puedo actualizar los productos de mi negocio?",
    answer:
      "Sí. Las herramientas de gestión permiten mantener actualizado el contenido de tu catálogo, incluyendo los productos y la información que quieras mostrar públicamente.",
    category: "Para negocios",
  },
  {
    question: "¿Puedo mostrar los horarios de mi negocio?",
    answer:
      "Sí. Puedes configurar los horarios disponibles para que las personas puedan consultar cuándo está abierto tu negocio.",
    category: "Para negocios",
  },
  {
    question: "¿Necesito una cuenta para registrar un negocio?",
    answer:
      "Para administrar una presencia de negocio necesitarás utilizar las herramientas de cuenta y gestión correspondientes.",
    category: "Cuenta y configuración",
  },
];

export const helpCategories = [
  [
    "Empezar con RouMenu",
    "Conoce cómo explorar lugares, negocios y productos.",
    "BookOpen",
  ],
  [
    "Descubrir lugares",
    "Encuentra negocios y productos según tu ubicación.",
    "MapPin",
  ],
  [
    "Buscar productos y servicios",
    "Descubre qué negocios ofrecen lo que necesitas.",
    "Search",
  ],
  [
    "Para negocios",
    "Guías para registrar y hacer crecer tu presencia en RouMenu.",
    "Store",
  ],
  [
    "Administrar mi negocio",
    "Actualiza tu perfil, productos, horarios y contenido público.",
    "LayoutDashboard",
  ],
  [
    "Cuenta y seguridad",
    "Inicio de sesión, configuración, privacidad y seguridad.",
    "ShieldCheck",
  ],
] as const;
