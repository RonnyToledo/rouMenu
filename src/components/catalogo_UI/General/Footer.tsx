"use client";
import React, { useContext, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { CheckCircle2, Loader2, Plus } from "lucide-react";
import Link from "next/link";
import Footer from "./FooterDesc";
import { MyContext } from "@/context/MyContext";
import {
  ContactIcon,
  buildContactUrl,
  contactDisplayLabel,
  socialHandleLabel,
} from "@/lib/content/contactLinks";

export function CatalogFooter() {
  const { store } = useContext(MyContext);

  const contacts = useMemo(
    () =>
      [
        { tipo: "wa", url: String(store?.phone) },
        { tipo: "mail", url: store?.email },
        ...(store?.contacts ?? []),
      ].filter((c) => c.url),
    [store?.phone, store?.email, store?.contacts],
  );

  const redes = store?.social_links ?? [];

  return (
    <footer className="bg-primary/80 mt-auto transition-colors duration-300">
      <div className="px-4 py-8 space-y-4">
        <Footer />

        {store?.marketing && store.slug && (
          <MarketingSignup
            shop={store.slug}
            storeName={store.name}
          />
        )}

        <div className="mb-6">
          {contacts.length > 0 && (
            <div className="flex flex-col items-start mt-4 space-y-2">
              <div className="text-white/70 text-[10px] uppercase tracking-widest font-semibold">
                Contacto
              </div>
              {contacts.map((obj, index) => (
                <Link
                  href={buildContactUrl(obj.tipo, obj.url || "")}
                  key={index}
                  className="flex items-center gap-2 text-white/90 hover:text-white transition-colors text-sm"
                >
                  <ContactIcon iconName={obj.tipo} className="w-4 h-4" />
                  <span className="line-clamp-1 text-xs">
                    {contactDisplayLabel(obj.tipo, obj.url || "")}
                  </span>
                </Link>
              ))}
            </div>
          )}

          {redes.length > 0 && (
            <div className="flex flex-col items-start mt-4 space-y-2">
              <div className="text-white/70 text-[10px] uppercase tracking-widest font-semibold">
                Redes Sociales
              </div>
              {redes.map((obj, index) => (
                <Link
                  href={obj.url}
                  key={index}
                  className="flex items-center gap-2 text-white/90 hover:text-white transition-colors"
                >
                  <ContactIcon iconName={obj.tipo} className="w-4 h-4" />
                  <span className="truncate text-xs">
                    {socialHandleLabel(obj.tipo, obj.user || "")}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </div>

        <Button
          size="sm"
          render={<Link href="https://rouadmin.vercel.app/createAccount" />}
          className="rounded-full border-0 bg-white/20 text-white transition-colors hover:bg-white/30"
        >
          <Plus className="w-3.5 h-3.5" />
          Registra tu catálogo
        </Button>

        <div className="mt-4 text-center text-[10px] text-white/60">
          <p>
            © {new Date().getFullYear()} {store?.name}. Todos los derechos
            reservados.
          </p>
          <div className="mt-2 flex justify-center gap-4">
            <Link
              href="/privacidad"
              className="text-white/70 underline-offset-2 hover:text-white hover:underline"
            >
              Privacidad
            </Link>
            <Link
              href="/terminos"
              className="text-white/70 underline-offset-2 hover:text-white hover:underline"
            >
              Términos y condiciones
            </Link>
          </div>
          <p className="mt-0.5">
            Diseñado por{" "}
            <Link
              className="text-white/80 hover:text-white transition-colors underline"
              href="/"
            >
              rou-dev
            </Link>
          </p>
        </div>
      </div>
    </footer>
  );
}

function MarketingSignup({
  shop,
  storeName,
}: {
  shop?: string;
  storeName?: string | null;
}) {
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    setMessage("");
    setError("");

    try {
      const response = await fetch("/api/marketing/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ shop, email, consent }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.message || "No se pudo procesar la suscripción.");
      }
      setEmail("");
      setConsent(false);
      setMessage(data.message);
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "No se pudo procesar la suscripción.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="rounded-2xl border border-white/20 bg-black/10 p-4 text-white">
      <h2 className="text-base font-semibold">Ofertas y novedades</h2>
      <p className="mt-1 text-sm text-white/85">
        Recibe noticias de {storeName || "esta tienda"}. Confirma tu correo para
        activar la suscripción y podrás cancelarla cuando quieras.
      </p>
      <form onSubmit={handleSubmit} className="mt-4 space-y-3">
        <label htmlFor="marketing-email" className="sr-only">
          Correo electrónico
        </label>
        <input
          id="marketing-email"
          type="email"
          autoComplete="email"
          required
          maxLength={254}
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="tu@correo.com"
          className="min-h-11 w-full rounded-xl border border-white/30 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
        />
        <label className="flex items-start gap-2 text-xs leading-5 text-white/90">
          <input
            type="checkbox"
            required
            checked={consent}
            onChange={(event) => setConsent(event.target.checked)}
            className="mt-1 size-4 shrink-0 accent-white"
          />
          <span>
            Acepto recibir correos promocionales de {storeName || "esta tienda"}.
          </span>
        </label>
        <Button
          type="submit"
          disabled={submitting}
          className="min-h-10 rounded-xl bg-white px-4 text-sm font-medium text-slate-900 hover:bg-white/90 disabled:opacity-60"
        >
          {submitting ? (
            <Loader2 className="mr-2 size-4 animate-spin" />
          ) : message ? (
            <CheckCircle2 className="mr-2 size-4" />
          ) : null}
          {submitting ? "Enviando…" : "Recibir ofertas"}
        </Button>
        {message && (
          <p role="status" className="text-sm text-white">
            {message}
          </p>
        )}
        {error && (
          <p role="alert" className="text-sm text-white">
            {error}
          </p>
        )}
      </form>
    </section>
  );
}
