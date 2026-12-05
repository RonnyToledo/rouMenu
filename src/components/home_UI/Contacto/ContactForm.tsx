"use client";

import { FormEvent, useRef, useState } from "react";
import { ArrowRight, Mail, Send } from "lucide-react";

type FormStatus = "idle" | "loading" | "success" | "error";
type FormValues = {
  name: string;
  email: string;
  reason: string;
  subject: string;
  message: string;
};

const initialValues: FormValues = {
  name: "",
  email: "",
  reason: "",
  subject: "",
  message: "",
};

function inputClass(error?: string) {
  return `mt-2 min-h-11 w-full rounded-xl border ${error ? "border-slate-700" : "border-slate-200"} bg-white px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus-visible:border-slate-500 focus-visible:ring-4 focus-visible:ring-slate-100`;
}

function Field({
  label,
  error,
  className = "",
  children,
}: {
  label: string;
  error?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <label
      className={`block text-sm font-semibold text-slate-700 ${className}`}
    >
      {label}
      {children}
      {error && (
        <span className="mt-2 block text-xs font-medium text-slate-600">
          {error}
        </span>
      )}
    </label>
  );
}

export function ContactForm() {
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState<
    Partial<Record<keyof FormValues, string>>
  >({});
  const [status, setStatus] = useState<FormStatus>("idle");
  const [submitError, setSubmitError] = useState("");
  const formRef = useRef<HTMLFormElement>(null);

  function update(field: keyof FormValues, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
    setSubmitError("");
    if (status !== "idle") setStatus("idle");
  }

  function validate() {
    const next: typeof errors = {};
    if (!values.name.trim()) next.name = "Escribe tu nombre.";
    if (!values.email.trim()) next.email = "Escribe tu email.";
    else if (!/^\S+@\S+\.\S+$/.test(values.email))
      next.email = "Introduce un email válido.";
    if (!values.reason) next.reason = "Selecciona un motivo.";
    if (!values.subject.trim()) next.subject = "Añade un asunto.";
    if (!values.message.trim())
      next.message = "Cuéntanos cómo podemos ayudarte.";
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!validate()) return;

    setStatus("loading");
    setSubmitError("");

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const result = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(result.error || "No se pudo enviar el mensaje.");
      }

      setStatus("success");
    } catch (error) {
      setSubmitError(
        error instanceof Error
          ? error.message
          : "No pudimos enviar el mensaje. Inténtalo nuevamente.",
      );
      setStatus("error");
    }
  }

  function reset() {
    setValues(initialValues);
    setErrors({});
    setSubmitError("");
    setStatus("idle");
    formRef.current?.reset();
  }

  if (status === "success")
    return (
      <div
        role="status"
        className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm sm:p-10"
      >
        <p className="text-xs font-bold uppercase tracking-[.2em] text-slate-500">
          Contacto
        </p>
        <h2 className="mt-4 text-3xl font-semibold tracking-tight text-slate-950">
          Mensaje enviado
        </h2>
        <p className="mt-4 leading-7 text-slate-600">
          Gracias por escribirnos. Hemos recibido tu mensaje y te responderemos
          al correo indicado.
        </p>
        <button
          type="button"
          onClick={reset}
          className="mt-8 inline-flex min-h-11 items-center gap-2 rounded-xl bg-slate-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
        >
          Enviar otro mensaje <ArrowRight className="size-4" />
        </button>
      </div>
    );

  return (
    <form
      id="contact-form"
      ref={formRef}
      onSubmit={handleSubmit}
      noValidate
      className="scroll-mt-24 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-9"
    >
      <div className="flex items-start gap-4 border-b border-slate-200 pb-7">
        <div className="grid size-11 shrink-0 place-items-center rounded-xl bg-slate-100 text-slate-700">
          <Mail className="size-5" />
        </div>
        <div>
          <h2 className="text-xl font-semibold text-slate-950">Escríbenos</h2>
          <p className="mt-1 text-sm text-slate-500">
            Revisaremos tu mensaje y te responderemos al correo que nos
            indiques.
          </p>
        </div>
      </div>
      <div className="mt-8 grid gap-5 sm:grid-cols-2">
        <Field label="Nombre" error={errors.name}>
          <input
            name="name"
            autoComplete="name"
            value={values.name}
            onChange={(e) => update("name", e.target.value)}
            placeholder="Tu nombre"
            className={inputClass(errors.name)}
          />
        </Field>
        <Field label="Email" error={errors.email}>
          <input
            name="email"
            type="email"
            autoComplete="email"
            value={values.email}
            onChange={(e) => update("email", e.target.value)}
            placeholder="tu@email.com"
            className={inputClass(errors.email)}
          />
        </Field>
        <Field label="Motivo" error={errors.reason}>
          <select
            name="reason"
            value={values.reason}
            onChange={(e) => update("reason", e.target.value)}
            className={inputClass(errors.reason)}
          >
            <option value="">Selecciona una opción</option>
            <option>Consulta general</option>
            <option>Para mi negocio</option>
            <option>Soporte</option>
            <option>Colaboración</option>
            <option>Otro</option>
          </select>
        </Field>
        <Field label="Asunto" error={errors.subject}>
          <input
            name="subject"
            value={values.subject}
            onChange={(e) => update("subject", e.target.value)}
            placeholder="¿Sobre qué quieres hablar?"
            inputMode="text"
            className={inputClass(errors.subject)}
          />
        </Field>
        <Field label="Mensaje" error={errors.message} className="sm:col-span-2">
          <textarea
            name="message"
            value={values.message}
            onChange={(e) => update("message", e.target.value)}
            placeholder="Cuéntanos cómo podemos ayudarte..."
            rows={5}
            className={`${inputClass(errors.message)} resize-y`}
          />
        </Field>
      </div>
      {status === "error" && (
        <p
          role="alert"
          className="mt-5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm leading-6 text-slate-700"
        >
          {submitError || "No pudimos enviar el mensaje. Inténtalo nuevamente."}
        </p>
      )}
      <button
        disabled={status === "loading"}
        className="mt-7 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-slate-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-wait disabled:opacity-60 sm:w-auto"
      >
        {status === "loading" ? "Enviando..." : "Enviar mensaje"}
        <Send className="size-4" />
      </button>
    </form>
  );
}
