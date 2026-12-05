"use client";

import Link from "next/link";
import {
  FormEvent,
  KeyboardEvent,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import {
  AlertCircle,
  ArrowUp,
  ArrowUpRight,
  Check,
  ChevronRight,
  Copy,
  Gift,
  MessageSquarePlus,
  MoreVertical,
  Package,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Square,
  Star,
  Trash2,
} from "lucide-react";
import { getSalesAgentTier } from "@/lib/agent/sales-agent";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupTextarea,
} from "@/components/ui/input-group";
import { Bubble, BubbleContent } from "@/components/ui/bubble";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemMedia,
  ItemTitle,
} from "@/components/ui/item";
import { Trace, TraceIcon, TraceLine, TraceTitle } from "@/components/ui/trace";
import {
  Message as ChatMessageRow,
  MessageAvatar,
  MessageContent,
  MessageFooter,
} from "@/components/ui/message";
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  MessageScrollerViewport,
} from "@/components/ui/message-scroller";
import { Spinner } from "@/components/ui/spinner";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldLabel,
} from "@/components/ui/field";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { MyContext } from "@/context/MyContext";
import { cn } from "@/lib/utils";
import {
  useRouAIChat,
  type Message,
  type RecommendedProduct,
} from "@/hooks/useRouAIChat";
import { useDockSlot } from "@/hooks/useDockSlot";
import { ROUAI_CSS, RouAIAnimatedIcon } from "./RouAIAnimatedIcon";

const suggestions = [
  { text: "¿Qué productos tienes disponibles?", icon: Package },
  { text: "Recomiéndame algo para regalar", icon: Gift },
  { text: "¿Cuáles son los productos más populares?", icon: Star },
];

/** Aura del orbe: la identidad de RouAI y su estado de un vistazo. */
const ORB_CSS = `
.rouai-aura {
  background: conic-gradient(from 0deg,
    var(--primary), color-mix(in oklab, var(--primary) 15%, transparent),
    var(--primary) 60%, color-mix(in oklab, var(--primary) 35%, transparent),
    var(--primary));
}
.rouai-spin { animation: rouai-spin 1.2s linear infinite; }
.rouai-breathe { animation: rouai-breathe 4s ease-in-out infinite; }
@keyframes rouai-spin { to { transform: rotate(360deg); } }
@keyframes rouai-breathe {
  0%, 100% { opacity: .2; transform: scale(1); }
  50% { opacity: .45; transform: scale(1.12); }
}
@media (prefers-reduced-motion: reduce) {
  .rouai-spin, .rouai-breathe { animation: none; }
}
`;

type OrbState = "idle" | "processing" | "error";

function RouOrb({
  state,
  size,
}: {
  state: OrbState;
  size: "sm" | "md" | "lg";
}) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "relative grid shrink-0 place-items-center",
        size === "sm" && "size-7",
        size === "md" && "size-9",
        size === "lg" && "size-20",
      )}
    >
      {size === "lg" && (
        <span className="rouai-aura rouai-breathe absolute -inset-2 rounded-full blur-xl" />
      )}
      <span
        className={cn(
          "absolute inset-0 rounded-full",
          state === "error" ? "bg-destructive" : "rouai-aura",
          state === "processing" && "rouai-spin",
        )}
      />
      <span className="absolute inset-0.5 rounded-full bg-primary" />
      <RouAIAnimatedIcon
        calm={state !== "processing"}
        className="relative size-[68%] text-primary-foreground"
      />
    </span>
  );
}

/** Renderiza **negritas** de forma segura (sin dangerouslySetInnerHTML). */
function renderMarkdown(text: string) {
  return text
    .split(/(\*\*.+?\*\*)/g)
    .map((part, index) =>
      part.length > 4 && part.startsWith("**") && part.endsWith("**") ? (
        <strong key={index}>{part.slice(2, -2)}</strong>
      ) : (
        <span key={index}>{part}</span>
      ),
    );
}

function ProductCard({ product }: { product: RecommendedProduct }) {
  const priced = product.variants.filter((v) => v.price > 0);
  const min = priced.length ? Math.min(...priced.map((v) => v.price)) : null;
  const onSale = priced.some((v) => v.oldPrice > v.price);
  const soldOut =
    product.variants.length > 0 && product.variants.every((v) => v.stock === 0);
  const fmt = (n: number) =>
    `${n.toLocaleString("es", { maximumFractionDigits: 2 })} ${product.currency}`.trim();

  return (
    <Link
      href={product.href}
      className="group block rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <Item
        variant="outline"
        size="sm"
        className="rounded-2xl bg-card transition-colors group-hover:border-primary group-hover:bg-accent/40"
      >
        <ItemMedia variant="icon">
          <ShoppingBag aria-hidden="true" />
        </ItemMedia>
        <ItemContent>
          <ItemTitle className="flex-wrap">
            {product.title}
            {product.isFavorite && (
              <Badge
                variant="secondary"
                className="bg-amber-100 text-[10px] text-amber-900 dark:bg-amber-900/40 dark:text-amber-200"
              >
                Favorito
              </Badge>
            )}
            {onSale && <Badge className="text-[10px]">Oferta</Badge>}
            {soldOut && (
              <Badge variant="outline" className="text-[10px]">
                Agotado
              </Badge>
            )}
          </ItemTitle>
          <ItemDescription>
            {min !== null ? (
              <>
                {priced.length > 1 && "Desde "}
                <span className="font-medium text-foreground">{fmt(min)}</span>
              </>
            ) : (
              "Consulta el precio en la tienda"
            )}
            {product.variants.length > 1 &&
              ` · ${product.variants.length} opciones`}
          </ItemDescription>
        </ItemContent>
        <ItemActions>
          <ChevronRight
            aria-hidden="true"
            className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5"
          />
        </ItemActions>
      </Item>
    </Link>
  );
}

export default function StoreSalesAgent({
  shop,
  storeName,
}: {
  shop?: string;
  storeName?: string;
}) {
  const { store } = useContext(MyContext);
  const {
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
  } = useRouAIChat(shop);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const copyTimeoutRef = useRef<number | null>(null);
  const inputId = `sales-agent-${useId()}`;
  const dockSlot = useDockSlot("dock-ai-slot");
  const tier = getSalesAgentTier(store.plan_id, store.plan_expires_at);
  const name = storeName?.trim() || store.name || "esta tienda";
  const tierLabel = tier ? ({ basic: "Básico", standard: "Estándar", high: "Avanzado", superior: "Superior" } as const)[tier] : "";

  const orbState: OrbState = isSending
    ? "processing"
    : error
      ? "error"
      : "idle";
  const statusText = isSending
    ? "Pensando…"
    : error
      ? "No se pudo responder"
      : historyLoaded
        ? "En línea"
        : "Cargando…";

  useEffect(() => {
    return () => {
      if (copyTimeoutRef.current) window.clearTimeout(copyTimeoutRef.current);
    };
  }, []);

  useEffect(() => {
    const textarea = inputRef.current;
    if (!textarea) return;

    textarea.style.height = "auto";
    const maxHeight = Number.parseFloat(getComputedStyle(textarea).maxHeight);
    const limit = Number.isFinite(maxHeight) ? maxHeight : 96;
    textarea.style.height = `${Math.min(textarea.scrollHeight, limit)}px`;
    textarea.style.overflowY =
      textarea.scrollHeight > limit ? "auto" : "hidden";
  }, [input, dockSlot, hasAcceptedNotice]);

  function sendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void send(input.trim(), messages);
  }

  async function copyMessage(message: Message, index: number) {
    try {
      if (!navigator.clipboard) return;
      await navigator.clipboard.writeText(message.content.replaceAll("**", ""));
      setCopiedIndex(index);
      if (copyTimeoutRef.current) window.clearTimeout(copyTimeoutRef.current);
      copyTimeoutRef.current = window.setTimeout(
        () => setCopiedIndex(null),
        1600,
      );
    } catch (copyError) {
      console.warn("Could not copy message:", copyError);
    }
  }

  function handleInputKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (
      event.key === "Enter" &&
      !event.shiftKey &&
      !event.nativeEvent.isComposing &&
      event.keyCode !== 229
    ) {
      event.preventDefault();
      event.currentTarget.form?.requestSubmit();
    }
  }

  function startNewConversation() {
    newConversation();
    window.setTimeout(() => inputRef.current?.focus(), 0);
  }

  if (!tier) {
    return (
      <Empty className="rounded-2xl border">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <Sparkles />
          </EmptyMedia>
          <EmptyTitle>RouAI no está disponible</EmptyTitle>
          <EmptyDescription>
            Esta tienda no tiene el asistente activo en su plan actual.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  // Barra del agente: identidad + acciones + composer. Vive dentro del Dock.
  const composer = (
    <div className="w-full px-0.5">
      {/* El margen lateral deja sitio a Inicio y Carrito del Dock */}
      <div
        className={cn(
          "flex min-h-10 items-center gap-2 pb-1.5",
          dockSlot && "px-11",
        )}
      >
        <RouOrb state={orbState} size="md" />
        <div className="min-w-0 flex-1">
          <p className="flex min-w-0 items-center gap-1.5 text-[13px] font-semibold leading-tight">
            RouAI
            <Badge
              variant="secondary"
              className="gap-1 px-1.5 py-0 text-[10px] max-[359px]:hidden"
            >
              <Sparkles aria-hidden="true" className="size-2.5" />
              {tierLabel}
            </Badge>
          </p>
          <p
            role="status"
            className={cn(
              "truncate text-[11px] leading-tight text-muted-foreground",
              error && !isSending && "text-destructive",
            )}
          >
            {statusText}
          </p>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          className="rounded-full"
          onClick={startNewConversation}
          disabled={messages.length === 0 && !isSending}
          aria-label="Nueva conversación"
          title="Nueva conversación"
        >
          <MessageSquarePlus aria-hidden="true" />
        </Button>
        <DropdownMenu>
          {/* Sin <Button> anidado: válido con Radix y con Base UI */}
          <DropdownMenuTrigger
            aria-label="Opciones de RouAI"
            className="grid min-h-11 min-w-11 shrink-0 place-items-center rounded-full outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
          >
            <MoreVertical aria-hidden="true" className="size-4" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" side="top" className="w-64">
            <DropdownMenuItem
              variant="destructive"
              onClick={() => setConfirmReset(true)}
            >
              <Trash2 aria-hidden="true" /> Borrar historial y revocar
              consentimiento
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <form onSubmit={sendMessage}>
        <label className="sr-only" htmlFor={inputId}>
          Escribe tu pregunta
        </label>
        <InputGroup className="rounded-3xl bg-background">
          <InputGroupTextarea
            ref={inputRef}
            id={inputId}
            value={input}
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={handleInputKeyDown}
            placeholder="Pregunta a RouAI…"
            maxLength={1_200}
            rows={1}
            disabled={!historyLoaded}
            // 16px en móvil: evita el zoom automático de iOS al enfocar
            className="max-h-24 min-h-10 py-2.5 pl-4 text-base md:text-sm"
          />
          <InputGroupAddon align="inline-end" className="self-end pb-1.5">
            {input.length > 900 && (
              <span className="text-[11px] tabular-nums text-muted-foreground">
                {input.length}/1200
              </span>
            )}
            {isSending ? (
              <InputGroupButton
                type="button"
                variant="default"
                size="icon-sm"
                className="rounded-full"
                onClick={stopGeneration}
                aria-label="Detener generación"
                title="Detener generación"
              >
                <Square aria-hidden="true" size={12} fill="currentColor" />
              </InputGroupButton>
            ) : (
              <InputGroupButton
                type="submit"
                variant="default"
                size="icon-sm"
                className="rounded-full"
                aria-label="Enviar mensaje"
                title="Enviar mensaje"
                disabled={!input.trim() || !historyLoaded}
              >
                <ArrowUp aria-hidden="true" size={16} />
              </InputGroupButton>
            )}
          </InputGroupAddon>
        </InputGroup>
      </form>
    </div>
  );

  return (
    <section
      aria-label={`RouAI, asistente de ${name}`}
      className="h-between-nav relative mx-auto flex w-full max-w-2xl flex-col overflow-hidden"
    >
      <style>{ROUAI_CSS + ORB_CSS}</style>
      {!hasAcceptedNotice ? (
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
          <div className="mx-auto flex max-w-md flex-col gap-4">
            <div className="flex flex-col items-center text-center">
              <RouOrb state="idle" size="lg" />
              <h2 className="mt-4 text-xl font-semibold tracking-tight">
                RouAI
              </h2>
              <p className="text-sm text-muted-foreground">
                Asistente de {name}
              </p>
            </div>
            <Alert className="rounded-2xl">
              <ShieldCheck aria-hidden="true" />
              <AlertTitle>Antes de empezar</AlertTitle>
              <AlertDescription>
                <p>
                  Tus mensajes y el catálogo público de esta tienda se enviarán
                  a RouAI para generar respuestas. El historial se guardará
                  hasta 30 días en este navegador; no se guarda en RouMenu ni se
                  sincroniza con tu cuenta. Otras personas con acceso a este
                  navegador podrían verlo.
                </p>
                <a
                  className="mt-1 inline-block underline underline-offset-4"
                  href="https://ai.google.dev/gemini-api/docs/pricing"
                  target="_blank"
                  rel="noreferrer"
                >
                  Consultar condiciones del nivel gratuito
                </a>
              </AlertDescription>
            </Alert>
            <Field orientation="horizontal" className="rounded-2xl border p-3">
              <Checkbox
                id={`${inputId}-consent`}
                checked={consent}
                onCheckedChange={(v) => setConsent(v === true)}
              />
              <FieldContent>
                <FieldLabel
                  htmlFor={`${inputId}-consent`}
                  className="font-normal leading-relaxed"
                >
                  Acepto procesar mis consultas con RouAI y guardar este chat
                  localmente.
                </FieldLabel>
                <FieldDescription>
                  No incluiré contraseñas, datos personales ni información de
                  pago.
                </FieldDescription>
              </FieldContent>
            </Field>
            <Button
              type="button"
              disabled={!consent}
              onClick={acceptNotice}
              className="h-11 rounded-full"
            >
              Continuar
            </Button>
            {storageWarning && (
              <p role="status" className="text-xs text-muted-foreground">
                {storageWarning}
              </p>
            )}
          </div>
        </div>
      ) : (
        <>
          {storageWarning && (
            <p
              role="status"
              className="px-4 pt-3 text-xs text-muted-foreground"
            >
              {storageWarning}
            </p>
          )}
          <MessageScrollerProvider
            autoScroll
            defaultScrollPosition="last-anchor"
            scrollPreviousItemPeek={32}
          >
            <MessageScroller className="flex-1">
              <MessageScrollerViewport className="px-4 py-3">
                <MessageScrollerContent
                  className="gap-3"
                  role="log"
                  aria-live="polite"
                  aria-label="Conversación con RouAI"
                >
                  {messages.length === 0 && !isSending ? (
                    <MessageScrollerItem messageId="empty-state">
                      <div className="flex flex-col items-center px-2 pt-[6vh] text-center">
                        <RouOrb state="idle" size="lg" />
                        <h2 className="mt-5 text-xl font-semibold tracking-tight text-balance">
                          ¿En qué puedo ayudarte?
                        </h2>
                        <p className="mt-1.5 max-w-xs text-sm leading-relaxed text-muted-foreground text-pretty">
                          Soy el asistente de {name}. Explora el catálogo o
                          pregúntame lo que necesites.
                        </p>
                        <div className="mt-6 grid w-full max-w-sm gap-2">
                          {suggestions.map(({ text, icon: Icon }) => (
                            <button
                              key={text}
                              type="button"
                              disabled={!historyLoaded}
                              onClick={() => void send(text, messages)}
                              className="flex items-center gap-3 rounded-2xl border border-border bg-card px-3 py-2.5 text-left text-sm outline-none transition-[background-color,transform] hover:bg-accent/60 focus-visible:ring-2 focus-visible:ring-ring active:scale-[0.98] disabled:opacity-50"
                            >
                              <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                                <Icon aria-hidden="true" className="size-4" />
                              </span>
                              <span className="min-w-0 flex-1">{text}</span>
                              <ArrowUpRight
                                aria-hidden="true"
                                className="size-4 shrink-0 text-muted-foreground"
                              />
                            </button>
                          ))}
                        </div>
                      </div>
                    </MessageScrollerItem>
                  ) : (
                    messages.map((message, index) => {
                      const isUser = message.role === "user";
                      return (
                        <MessageScrollerItem
                          key={`${message.role}-${index}`}
                          messageId={`${message.role}-${index}`}
                          scrollAnchor={isUser}
                        >
                          {isUser ? (
                            <ChatMessageRow align="end">
                              <MessageContent className="max-w-[85%]">
                                <Bubble
                                  align="end"
                                  variant="muted"
                                  className="max-w-full"
                                >
                                  <BubbleContent>
                                    <p className="whitespace-pre-wrap wrap-break-word">
                                      {renderMarkdown(message.content)}
                                    </p>
                                  </BubbleContent>
                                </Bubble>
                              </MessageContent>
                            </ChatMessageRow>
                          ) : (
                            <ChatMessageRow>
                              <MessageAvatar>
                                <RouOrb state="idle" size="sm" />
                              </MessageAvatar>
                              <MessageContent className="max-w-[92%] gap-2">
                                <p className="whitespace-pre-wrap text-sm leading-relaxed wrap-break-word">
                                  {renderMarkdown(message.content)}
                                </p>
                                {message.products &&
                                  message.products.length > 0 && (
                                    <div className="space-y-2">
                                      {message.products.map((product) => (
                                        <ProductCard
                                          key={product.productId}
                                          product={product}
                                        />
                                      ))}
                                    </div>
                                  )}
                                <MessageFooter className="gap-0.5">
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon-sm"
                                    onClick={() =>
                                      void copyMessage(message, index)
                                    }
                                    aria-label={
                                      copiedIndex === index
                                        ? "Respuesta copiada"
                                        : "Copiar respuesta"
                                    }
                                    title="Copiar respuesta"
                                    className="text-muted-foreground"
                                  >
                                    {copiedIndex === index ? (
                                      <Check aria-hidden="true" />
                                    ) : (
                                      <Copy aria-hidden="true" />
                                    )}
                                  </Button>
                                  {canRegenerate && index === lastIndex && (
                                    <Button
                                      type="button"
                                      variant="ghost"
                                      size="icon-sm"
                                      onClick={regenerate}
                                      aria-label="Regenerar respuesta"
                                      title="Regenerar respuesta"
                                      className="text-muted-foreground"
                                    >
                                      <RotateCcw aria-hidden="true" />
                                    </Button>
                                  )}
                                </MessageFooter>
                              </MessageContent>
                            </ChatMessageRow>
                          )}
                        </MessageScrollerItem>
                      );
                    })
                  )}
                  {error && !isSending && (
                    <MessageScrollerItem messageId="rouai-error">
                      <Alert variant="destructive" className="rounded-2xl py-2">
                        <AlertCircle aria-hidden="true" />
                        <AlertDescription>
                          <p>{error}</p>
                          {canRetry && (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={retry}
                              className="mt-1 rounded-full"
                            >
                              <RotateCcw aria-hidden="true" /> Reintentar
                            </Button>
                          )}
                        </AlertDescription>
                      </Alert>
                    </MessageScrollerItem>
                  )}
                  {isSending && (
                    <MessageScrollerItem messageId="rouai-progress">
                      <ChatMessageRow>
                        <MessageAvatar>
                          <RouOrb state="processing" size="sm" />
                        </MessageAvatar>
                        <MessageContent>
                          <Trace role="status">
                            <TraceLine>
                              <TraceIcon>
                                <Spinner aria-hidden="true" />
                              </TraceIcon>
                              <TraceTitle>
                                {progressText || "RouAI está trabajando..."}
                              </TraceTitle>
                            </TraceLine>
                          </Trace>
                        </MessageContent>
                      </ChatMessageRow>
                    </MessageScrollerItem>
                  )}
                </MessageScrollerContent>
              </MessageScrollerViewport>
              <MessageScrollerButton />
            </MessageScroller>
          </MessageScrollerProvider>
          <p className="px-4 pb-1 text-center text-[11px] leading-snug text-muted-foreground">
            RouAI puede cometer errores; verifica lo importante.
          </p>
          {/* Si no hay slot (sin Dock), el composer se muestra aquí */}
          {dockSlot ? createPortal(composer, dockSlot) : null}
          {dockSlot === null && <div className="border-t p-3">{composer}</div>}
        </>
      )}

      <AlertDialog open={confirmReset} onOpenChange={setConfirmReset}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              ¿Borrar historial y revocar consentimiento?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Se eliminará el chat guardado en este navegador y volverás al
              aviso inicial.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={resetAndRevokeConsent}>
              Borrar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
