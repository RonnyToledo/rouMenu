import {
  BarChart3,
  Headset,
  MapPin,
  Package,
  Palette,
  ShoppingBag,
  Sparkles,
  Tag,
} from "lucide-react";
import type { HomePlan } from "./Home";

export const planFeatures = [
  {
    key: "max_productos",
    label: "Productos",
    getDescription: (plan: HomePlan) =>
      plan.max_productos === -1
        ? "Productos ilimitados"
        : `Hasta ${plan.max_productos} productos`,
    icon: Package,
    type: "limit",
  },
  {
    key: "cart",
    label: "Carrito y pedidos",
    type: "feature",
    description:
      "Permite que tus clientes armen su pedido directamente desde tu catálogo.",
    icon: ShoppingBag,
  },
  {
    key: "promotions",
    label: "Promociones y descuentos",
    type: "feature",
    description:
      "Crea códigos de descuento para promociones y campañas especiales.",
    icon: Tag,
  },
  {
    key: "inventory",
    label: "Inventario real",
    type: "feature",
    description: "Controla existencias y disponibilidad de los productos.",
    icon: Package,
  },
  {
    key: "stock_alerts",
    label: "Alertas de stock",
    type: "feature",
    description: "Recibe avisos cuando los productos necesitan reposición.",
    icon: Package,
  },
  {
    key: "delivery",
    label: "Entrega a domicilio",
    type: "feature",
    description:
      "Permite recibir y gestionar pedidos que requieren entrega a domicilio.",
    icon: MapPin,
  },
  {
    key: "analytics_basic",
    label: "Estadísticas básicas",
    type: "feature",
    description: "Consulta métricas básicas de actividad de tu catálogo.",
    icon: BarChart3,
  },
  {
    key: "analytics_advanced",
    label: "Estadísticas avanzadas",
    type: "feature",
    description:
      "Analiza métricas ampliadas y el comportamiento de los clientes.",
    icon: BarChart3,
  },
  {
    key: "theme_basic",
    label: "Personalización básica",
    type: "feature",
    description: "Adapta la apariencia básica de tu catálogo.",
    icon: Palette,
  },
  {
    key: "theme_advanced",
    label: "Personalización avanzada",
    type: "feature",
    description:
      "Accede a más opciones para adaptar la apariencia de tu catálogo.",
    icon: Palette,
  },
  {
    key: "rouai_sales",
    label: "RouAI Sales",
    type: "feature",
    description:
      "Responde solo sobre el catálogo y la información publicada de tu tienda.",
    icon: Sparkles,
  },
  {
    key: "rouai_guide",
    label: "RouAI Guide",
    type: "feature",
    description: "Asiste al propietario y al equipo desde RouAdmin.",
    icon: Sparkles,
  },
  {
    key: "priority_support",
    label: "Soporte prioritario",
    type: "feature",
    description: "Recibe atención priorizada cuando necesites ayuda.",
    icon: Headset,
  },
] as const;
