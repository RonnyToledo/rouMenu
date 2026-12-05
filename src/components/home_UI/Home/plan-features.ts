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
    key: "carrito",
    label: "Carrito y pedidos",
    type: "feature",
    description:
      "Permite que tus clientes armen su pedido directamente desde tu catálogo.",
    icon: ShoppingBag,
  },
  {
    key: "marketing",
    label: "Promociones y descuentos",
    type: "feature",
    description:
      "Crea códigos de descuento para promociones y campañas especiales.",
    icon: Tag,
  },
  {
    key: "stocks",
    label: "Stock en tiempo real",
    type: "feature",
    description:
      "Controla la disponibilidad de tus productos y evita vender artículos agotados.",
    icon: Package,
  },
  {
    key: "domicilio",
    label: "Entrega a domicilio",
    type: "feature",
    description:
      "Permite recibir y gestionar pedidos que requieren entrega a domicilio.",
    icon: MapPin,
  },
  {
    key: "analitycs",
    label: "Estadísticas",
    type: "feature",
    description:
      "Consulta las visitas y el comportamiento de los clientes en tu catálogo.",
    icon: BarChart3,
  },
  {
    key: "theme",
    label: "Personalización avanzada",
    type: "feature",
    description:
      "Accede a más opciones para adaptar la apariencia de tu catálogo.",
    icon: Palette,
  },
  {
    key: "sales_agent",
    label: "Agente de ventas",
    type: "feature",
    description:
      "Responde solo sobre el catálogo y la información publicada de tu tienda.",
    icon: Sparkles,
  },
  {
    key: "soporte_prioritario",
    label: "Soporte prioritario",
    type: "feature",
    description: "Recibe atención priorizada cuando necesites ayuda.",
    icon: Headset,
  },
] as const;
