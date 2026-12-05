"use client";

import { useContext, useEffect, useRef, useState } from "react";
import { MyContext } from "@/context/MyContext";

export type RecommendedProduct = {
  productId: string;
  title: string;
  href: string;
  currency: string;
  isFavorite?: boolean;
  variants: Array<{
    label: string;
    price: number;
    oldPrice: number;
    stock: number | null;
  }>;
};

export type Message = {
  role: "user" | "assistant";
  content: string;
  products?: RecommendedProduct[];
};

const CHAT_HISTORY_VERSION = 1;
const CHAT_HISTORY_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const MAX_SAVED_MESSAGES = 20;

function getChatStorageKeys(shop: string) {
  const storeKey = encodeURIComponent(shop);
  return {
    history: `roumenu:sales-agent:${storeKey}:history`,
    consent: `roumenu:sales-agent:${storeKey}:consent`,
  };
}

function isRecommendedProduct(
  value: unknown,
  shop: string,
): value is RecommendedProduct {
  if (!value || typeof value !== "object") return false;
  const product = value as Partial<RecommendedProduct>;
  const expectedPrefix = `/t/${encodeURIComponent(shop)}/producto/`;
  return (
    typeof product.productId === "string" &&
    typeof product.title === "string" &&
    typeof product.href === "string" &&
    product.href.startsWith(expectedPrefix) &&
    typeof product.currency === "string" &&
    (product.isFavorite === undefined ||
      typeof product.isFavorite === "boolean") &&
    Array.isArray(product.variants)
  );
}

function restoreChatMessages(value: unknown, shop: string): Message[] {
  if (!Array.isArray(value)) return [];

  return value
    .filter(
      (item): item is Message =>
        Boolean(item) &&
        typeof item === "object" &&
        ((item as Message).role === "user" ||
          (item as Message).role === "assistant") &&
        typeof (item as Message).content === "string" &&
        (item as Message).content.length <= 2_000,
    )
    .slice(-MAX_SAVED_MESSAGES)
    .map((message) => ({
      role: message.role,
      content: message.content,
      products: Array.isArray(message.products)
        ? message.products
            .filter((product) => isRecommendedProduct(product, shop))
            .slice(0, 3)
        : undefined,
    }));
}

export function useRouAIChat(shop?: string) {
  const { store } = useContext(MyContext);
  const [consent, setConsent] = useState(false);
  const [hasAcceptedNotice, setHasAcceptedNotice] = useState(false);
  const [input, setInput] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [progressText, setProgressText] = useState("");
  const [error, setError] = useState("");
  const [storageWarning, setStorageWarning] = useState("");
  const [historyLoaded, setHistoryLoaded] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const abortRef = useRef<AbortController | null>(null);
  // Conversación a restaurar si se detiene o falla una regeneración
  const restoreRef = useRef<Message[] | null>(null);
  const copyTimeoutRef = useRef<number | null>(null);
  const lastIndex = messages.length - 1;
  const canRegenerate =
    !isSending &&
    lastIndex >= 1 &&
    messages[lastIndex].role === "assistant" &&
    messages.some((message) => message.role === "user");

  useEffect(() => {
    const keys = getChatStorageKeys(shop ?? store.slug);
    abortRef.current?.abort();
    abortRef.current = null;
    restoreRef.current = null;
    setIsSending(false);
    setProgressText("");
    setError("");
    setConsent(false);
    setHasAcceptedNotice(false);
    setHistoryLoaded(false);
    setMessages([]);

    try {
      const consentAccepted = localStorage.getItem(keys.consent) === "accepted";
      const storedHistory = localStorage.getItem(keys.history);
      if (consentAccepted) {
        setConsent(true);
        setHasAcceptedNotice(true);
      }
      if (consentAccepted && storedHistory) {
        const parsed: unknown = JSON.parse(storedHistory);
        if (
          parsed &&
          typeof parsed === "object" &&
          "version" in parsed &&
          parsed.version === CHAT_HISTORY_VERSION &&
          "savedAt" in parsed &&
          typeof parsed.savedAt === "number" &&
          parsed.savedAt <= Date.now() &&
          Date.now() - parsed.savedAt <= CHAT_HISTORY_TTL_MS &&
          "messages" in parsed
        ) {
          const restored = restoreChatMessages(
            parsed.messages,
            shop ?? store.slug,
          );
          if (restored.length > 0) setMessages(restored);
        } else {
          localStorage.removeItem(keys.history);
        }
      } else if (storedHistory) {
        localStorage.removeItem(keys.history);
      }
    } catch (storageError) {
      console.warn(
        "Sales agent chat history could not be restored:",
        storageError,
      );
      setStorageWarning(
        "No se pudo recuperar el historial guardado en este navegador.",
      );
    } finally {
      setHistoryLoaded(true);
    }
  }, [shop, store.slug]);

  // Cancela peticiones y timers pendientes al desmontar
  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      if (copyTimeoutRef.current) window.clearTimeout(copyTimeoutRef.current);
    };
  }, []);

  /**
   * Envía `content` como nuevo mensaje de usuario sobre `baseMessages`.
   * Si `previous` se pasa (regenerar), se restaura ante error o cancelación.
   */
  async function send(
    content: string,
    baseMessages: Message[],
    previous?: Message[],
  ) {
    if (!content || isSending || !hasAcceptedNotice || !historyLoaded) return;

    const nextMessages = [...baseMessages, { role: "user" as const, content }];
    const controller = new AbortController();
    abortRef.current = controller;
    restoreRef.current = previous ?? null;

    setMessages(nextMessages);
    setInput("");
    setError("");
    setIsSending(true);
    setProgressText("Conectando con el catálogo de la tienda...");

    try {
      const response = await fetch(
        `/api/tienda/${encodeURIComponent(shop ?? store.slug)}/agent`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: controller.signal,
          body: JSON.stringify({
            consent: true,
            messages: nextMessages.slice(-8).map(({ role, content: text }) => ({
              role,
              content: text,
            })),
          }),
        },
      );
      let result: {
        error?: string;
        reply?: string;
        products?: RecommendedProduct[];
      };

      if (response.headers.get("content-type")?.includes("text/event-stream")) {
        const reader = response.body?.getReader();
        if (!reader) {
          throw new Error("No se pudo leer la respuesta de RouAI.");
        }

        const decoder = new TextDecoder();
        let buffered = "";
        let streamedResult:
          | { reply: string; products: RecommendedProduct[] }
          | undefined;
        let streamedError: string | undefined;

        const readEvent = (block: string) => {
          const dataLine = block
            .split(/\r?\n/)
            .find((line) => line.startsWith("data:"));
          if (!dataLine) return;

          const event: unknown = JSON.parse(dataLine.slice(5).trim());
          if (!event || typeof event !== "object") {
            throw new Error("RouAI envió un evento inválido.");
          }
          const record = event as Record<string, unknown>;

          if (record.type === "status" && typeof record.message === "string") {
            setProgressText(record.message);
          } else if (
            record.type === "result" &&
            typeof record.reply === "string"
          ) {
            streamedResult = {
              reply: record.reply,
              products: Array.isArray(record.products)
                ? record.products
                    .filter((product) =>
                      isRecommendedProduct(product, shop ?? store.slug),
                    )
                    .slice(0, 3)
                : [],
            };
          } else if (
            record.type === "error" &&
            typeof record.error === "string"
          ) {
            streamedError = record.error;
          } else {
            throw new Error("RouAI envió un evento inesperado.");
          }
        };

        while (true) {
          const { done, value } = await reader.read();
          buffered += decoder.decode(value, { stream: !done });
          const blocks = buffered.split(/\r?\n\r?\n/);
          buffered = blocks.pop() ?? "";
          blocks.forEach(readEvent);
          if (done) {
            if (buffered.trim()) readEvent(buffered);
            break;
          }
        }

        if (controller.signal.aborted) return;
        result = streamedError
          ? { error: streamedError }
          : (streamedResult ?? {
              error: "El agente no terminó de responder. Inténtalo otra vez.",
            });
      } else {
        result = (await response.json()) as {
          error?: string;
          reply?: string;
          products?: RecommendedProduct[];
        };
      }

      if (!response.ok || result.error) {
        if (previous) setMessages(previous);
        setError(
          result.error || "No se pudo enviar el mensaje. Inténtalo otra vez.",
        );
        return;
      }

      if (typeof result.reply !== "string") {
        if (previous) setMessages(previous);
        setError(
          "El agente devolvió una respuesta inválida. Inténtalo otra vez.",
        );
        return;
      }

      const assistantMessage: Message = {
        role: "assistant",
        content: result.reply,
        products: Array.isArray(result.products) ? result.products : [],
      };
      const completedMessages = [...nextMessages, assistantMessage].slice(
        -MAX_SAVED_MESSAGES,
      );
      setMessages(completedMessages);
      setStorageWarning("");
      try {
        localStorage.setItem(
          getChatStorageKeys(shop ?? store.slug).history,
          JSON.stringify({
            version: CHAT_HISTORY_VERSION,
            savedAt: Date.now(),
            messages: completedMessages,
          }),
        );
      } catch (storageError) {
        console.warn(
          "Sales agent chat history could not be saved:",
          storageError,
        );
        setStorageWarning(
          "El chat sigue activo, pero no se pudo guardar en este navegador.",
        );
      }
    } catch (requestError) {
      // Cancelación voluntaria (botón detener / nueva conversación): sin error
      if (
        requestError instanceof DOMException &&
        requestError.name === "AbortError"
      ) {
        return; // stopGeneration ya restauró lo necesario
      }
      if (controller.signal.aborted) return;
      console.error("Sales agent request failed:", requestError);
      if (previous) setMessages(previous);
      setError(
        "No se pudo conectar con el agente. Revisa tu conexión e inténtalo otra vez.",
      );
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
        restoreRef.current = null;
        setIsSending(false);
        setProgressText("");
      }
    }
  }

  function acceptNotice() {
    try {
      localStorage.setItem(
        getChatStorageKeys(shop ?? store.slug).consent,
        "accepted",
      );
      setHasAcceptedNotice(true);
      setStorageWarning("");
    } catch (storageError) {
      console.warn(
        "Sales agent privacy preference could not be saved:",
        storageError,
      );
      setStorageWarning(
        "No se pudo guardar tu consentimiento local. Revisa la configuración del navegador e inténtalo de nuevo.",
      );
    }
  }

  function stopGeneration() {
    abortRef.current?.abort();
    abortRef.current = null;
    if (restoreRef.current) setMessages(restoreRef.current);
    restoreRef.current = null;
    setIsSending(false);
    setProgressText("");
  }

  function regenerate() {
    if (!canRegenerate) return;
    let lastUserIndex = -1;
    for (let i = messages.length - 1; i >= 0; i--) {
      if (messages[i].role === "user") {
        lastUserIndex = i;
        break;
      }
    }
    if (lastUserIndex === -1) return;
    void send(
      messages[lastUserIndex].content,
      messages.slice(0, lastUserIndex),
      messages,
    );
  }

  /** Reintenta el último mensaje del usuario que se quedó sin respuesta. */
  const canRetry =
    !isSending && Boolean(error) && messages[lastIndex]?.role === "user";

  function retry() {
    if (!canRetry) return;
    void send(messages[lastIndex].content, messages.slice(0, lastIndex));
  }

  /** Nueva conversación: borra el chat y el historial guardado, conserva el consentimiento. */
  function newConversation() {
    abortRef.current?.abort();
    abortRef.current = null;
    restoreRef.current = null;
    setIsSending(false);
    setProgressText("");
    setMessages([]);
    setInput("");
    setError("");
    setStorageWarning("");
    try {
      localStorage.removeItem(getChatStorageKeys(shop ?? store.slug).history);
    } catch (storageError) {
      console.warn(
        "Sales agent chat history could not be cleared:",
        storageError,
      );
      setStorageWarning(
        "No se pudo borrar el historial local. Elimina los datos del sitio desde tu navegador.",
      );
    }
  }

  /** Borra el historial Y revoca el consentimiento (vuelve al aviso inicial). */
  function resetAndRevokeConsent() {
    abortRef.current?.abort();
    abortRef.current = null;
    restoreRef.current = null;
    setIsSending(false);
    setProgressText("");
    setMessages([]);
    setInput("");
    setError("");
    setStorageWarning("");
    setHasAcceptedNotice(false);
    setConsent(false);
    try {
      const keys = getChatStorageKeys(shop ?? store.slug);
      localStorage.removeItem(keys.history);
      localStorage.removeItem(keys.consent);
    } catch (storageError) {
      console.warn(
        "Sales agent chat history could not be cleared:",
        storageError,
      );
      setStorageWarning(
        "No se pudo borrar el historial local. Elimina los datos del sitio desde tu navegador.",
      );
    }
  }
  return {
    consent,
    setConsent,
    hasAcceptedNotice,
    acceptNotice,
    input,
    setInput,
    isSending,
    progressText,
    error,
    storageWarning,
    historyLoaded,
    messages,
    lastIndex,
    canRegenerate,
    canRetry,
    send,
    stopGeneration,
    regenerate,
    retry,
    newConversation,
    resetAndRevokeConsent,
  };
}
