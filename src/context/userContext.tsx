"use client";

import React, { createContext, useState, ReactNode, useEffect } from "react";
import { sileo } from "sileo";
import PageLoading from "@/components/GeneralComponents/loading";
import { useAuth } from "./AppContext";
import SeoClient from "@/lib/SeoClient";
import { logoUser } from "@/lib/core/image";
import { fetchUserOrders, type UserOrder } from "@/lib/orders/userOrders";

/** Alias de compatibilidad: antes era una fila de "Events". */
export type EventRow = UserOrder;

type ContextType = {
  orders: UserOrder[];
  setOrders: React.Dispatch<React.SetStateAction<UserOrder[]>>;
  events: UserOrder[];
  setEvents: React.Dispatch<React.SetStateAction<UserOrder[]>>;
  loading: boolean;
  error: string | null;
  refetchOrders: () => Promise<void>;
  refetchEvents: () => Promise<void>;
};

export const userContext = createContext<ContextType>({
  orders: [],
  setOrders: () => null,
  events: [],
  setEvents: () => null,
  loading: false,
  error: null,
  refetchOrders: async () => {},
  refetchEvents: async () => {},
});

export default function UserContextProvider({
  children,
}: {
  children: ReactNode;
}) {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [orders, setOrders] = useState<UserOrder[]>([]);

  //SEO
  const title = `${user?.user_metadata.full_name || "Usuario"} — Catálogo | rouMenu`;
  const description = `Pagina de usuario para ${user?.user_metadata.full_name || "Usuario"}.`;
  const image =
    user?.user_metadata.avatar || user?.user_metadata.picture || logoUser;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: user?.user_metadata.full_name || "Usuario",
    url: `https://roumenu.vercel.app/user`,
    logo: user?.user_metadata.avatar || user?.user_metadata.picture || logoUser,
  };
  // Muestra toast de error cuando cambia
  useEffect(() => {
    if (error) {
      sileo.error({
        title: "Error",
        description: error,
      });
    }
  }, [error]);

  /**
   * Carga los pedidos del comprador desde `orders` + tablas hijas (RLS).
   */
  const loadOrders = async (userId: string) => {
    setLoading(true);
    setError(null);

    try {
      setOrders(await fetchUserOrders(userId));
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "Ocurrió un error desconocido";

      setError(errorMessage);
      setOrders([]);
      console.error("Error loading orders:", err);
    } finally {
      setLoading(false);
    }
  };

  // Carga pedidos cuando el usuario cambia
  useEffect(() => {
    let isMounted = true;

    if (user?.id) {
      void loadOrders(user.id).then(() => {
        if (!isMounted) return;
      });
    } else {
      setOrders([]);
      setLoading(false);
    }

    return () => {
      isMounted = false;
    };
  }, [user?.id]);

  /** Permite refetching manual desde componentes. */
  const refetchOrders = async () => {
    if (user?.id) {
      await loadOrders(user.id);
    }
  };

  const value: ContextType = {
    orders,
    setOrders,
    events: orders,
    setEvents: setOrders,
    loading,
    error,
    refetchOrders,
    refetchEvents: refetchOrders,
  };

  return (
    <userContext.Provider value={value}>
      <SeoClient
        title={title}
        description={description}
        image={image}
        canonical={`https://roumenu.vercel.app/user`}
        jsonLd={jsonLd}
      />
      {loading ? (
        <PageLoading title="Usuario" subtitle="Cargando datos" />
      ) : (
        children
      )}
    </userContext.Provider>
  );
}
