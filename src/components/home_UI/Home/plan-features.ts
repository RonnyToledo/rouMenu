import {
  BarChart3, Headset, MapPin, Package, Palette, ShoppingBag, Sparkles, Tag, WandSparkles,
} from "lucide-react";
import type { HomePlan } from "./Home";

export const planFeatures = [
  {
    key: "max_productos",
    label: "Productos",
    getDescription: (plan: HomePlan) => `Hasta ${plan.max_productos} productos`,
    icon: Package,
    type: "limit",
  },
  { key: "carrito", label: "Carrito y pedidos", type: "feature", description: "Permite que tus clientes preparen pedidos desde el catálogo.", icon: ShoppingBag },
  { key: "marketing", label: "Promociones y descuentos", type: "feature", description: "Crea códigos y campañas promocionales.", icon: Tag },
  { key: "stocks", label: "Inventario en tiempo real", type: "feature", description: "Controla existencias y disponibilidad.", icon: Package },
  { key: "domicilio", label: "Entrega a domicilio", type: "feature", description: "Gestiona pedidos con entrega.", icon: MapPin },
  { key: "analitycs", label: "Estadísticas básicas", type: "feature", description: "Consulta visitas y actividad de tu catálogo.", icon: BarChart3 },
  { key: "analytics_advanced", label: "Estadísticas avanzadas", type: "feature", description: "Analiza el rendimiento y las ventas de tu negocio.", icon: BarChart3 },
  { key: "theme_basic", label: "Personalización básica", type: "feature", description: "Ajusta la apariencia de tu catálogo.", icon: Palette },
  { key: "theme_advanced", label: "Personalización avanzada", type: "feature", description: "Accede a opciones avanzadas de apariencia.", icon: WandSparkles },
  { key: "sales_agent", label: "RouAI Sales", type: "feature", description: "Asiste a los clientes con el catálogo y los productos.", icon: Sparkles },
  { key: "rouai_guide", label: "RouAI Guide", type: "feature", description: "Ayuda al equipo a utilizar RouAdmin.", icon: Sparkles },
  { key: "soporte_prioritario", label: "Soporte prioritario", type: "feature", description: "Recibe atención priorizada.", icon: Headset },
] as const;
