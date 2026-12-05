"use client";
import { MyContext } from "@/context/MyContext";
import React, { useContext } from "react";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import PhoneInput from "react-phone-input-2";
import { CompraInterface } from "@/types/interfaces_Cart";
import { MapPin, User, MessageSquare, Check } from "lucide-react";
import { Label } from "@/components/ui/label";
import style from "./style.module.css";
import { smartRound } from "@/functions/precios";
import { formatAmount } from "@/lib/pricing/currency";
import { Sends } from "@/types/InitialStatus";
import { requiresDeliveryAddress } from "@/lib/store/orderAvailability";

export type Props = {
  compra: CompraInterface;
  setCompra: React.Dispatch<React.SetStateAction<CompraInterface>>;
};

export default function Details({ compra, setCompra }: Props) {
  const { store } = useContext(MyContext);
  const needsDeliveryAddress = requiresDeliveryAddress(store, compra.lugar);

  return (
    <div className="space-y-2">
      {/* Destinatario */}
      <div className="bg-secondary/50 border border-border rounded-2xl p-4 space-y-4">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
          <span className="w-6 h-6 rounded-full bg-background border border-border flex items-center justify-center shrink-0">
            <User className="w-3 h-3 text-foreground" />
          </span>
          Datos de contacto
        </h3>
        <div className="space-y-3">
          <div>
            <Label
              htmlFor="recipient-name"
              className="mb-1.5 block text-sm text-foreground"
            >
              Nombre <span className="text-destructive">*</span>
            </Label>
            <Input
              id="recipient-name"
              autoComplete="name"
              required
              aria-required="true"
              placeholder="Nombre completo"
              className="w-full rounded-xl border-border bg-background text-base text-foreground"
              value={compra.people}
              onChange={(e) => setCompra({ ...compra, people: e.target.value })}
            />
            <p className="mt-1 text-xs text-muted-foreground">
              El nombre de la persona que recibe el pedido.
            </p>
          </div>
          <div>
            <Label
              htmlFor="recipient-phone"
              className="mb-1.5 block text-sm text-foreground"
            >
              Teléfono <span className="text-destructive">*</span>
            </Label>
            <PhoneInput
              placeholder="Número de teléfono"
              containerStyle={{ width: "100%" }}
              country="cu"
              value={compra.phonenumber}
              onChange={(e) => setCompra({ ...compra, phonenumber: e })}
              inputProps={{
                id: "recipient-phone",
                name: "recipient-phone",
                autoComplete: "tel",
                required: true,
                "aria-required": true,
                "aria-label": "Teléfono de contacto",
              }}
              dropdownClass={style.dropdownClass}
              inputClass={style.inputClass}
              buttonClass={style.ButtonClass}
            />
            <p className="mt-1 text-xs text-muted-foreground">
              El número de teléfono de la persona que recibe el pedido.
            </p>
          </div>
        </div>
      </div>

      {/* Zona de entrega */}
      <div className="bg-secondary/50 border border-border rounded-2xl p-4 space-y-3">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
          <span className="w-6 h-6 rounded-full bg-background border border-border flex items-center justify-center shrink-0">
            <MapPin className="w-3 h-3 text-foreground" />
          </span>
          ¿Cómo prefieres recibir el pedido?
        </h3>
        <div role="group" aria-label="Forma de entrega" className="space-y-1.5">
          {[
            ...(store.local_enabled || (store.envios?.length ?? 0) === 0
              ? [{ lugar: "Local", precio: 0 } as Sends]
              : []),
            ...(store.envios ?? []),
          ].map((obj, index) => {
            const isSelected = compra.lugar === obj.lugar;
            return (
              <button
                key={index}
                type="button"
                aria-pressed={isSelected}
                onClick={() =>
                  setCompra({
                    ...compra,
                    shipping: obj.precio,
                    lugar: obj.lugar,
                  })
                }
                className={`w-full flex items-center gap-3 p-3 border rounded-2xl transition text-left active:scale-[0.99] ${
                  isSelected
                    ? "border-primary bg-primary/5 shadow-sm"
                    : "border-border bg-background hover:bg-secondary"
                }`}
              >
                <span
                  className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 border transition-colors ${
                    isSelected
                      ? "bg-primary border-primary"
                      : "border-border bg-background"
                  }`}
                >
                  {isSelected && (
                    <Check className="w-3 h-3 text-primary-foreground" />
                  )}
                </span>
                <div
                  className="flex-1 min-w-0"
                  style={{ overflowWrap: "anywhere" }}
                >
                  <p className="text-sm font-medium text-foreground">
                    {obj.lugar === "Local" ? "Recoger en el local" : obj.lugar}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {obj.precio === 0
                      ? "Sin costo"
                      : `${formatAmount(smartRound(obj.precio))} ${
                          store.monedas.find((m) => m.defecto)?.nombre || ""
                        }`}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {needsDeliveryAddress && (
        <>
          <div className="bg-secondary/50 border border-border rounded-2xl p-4 space-y-2">
            <Label
              htmlFor="delivery-address"
              className="block text-sm font-semibold text-foreground"
            >
              Tu dirección exacta <span className="text-destructive">*</span>
            </Label>
            <Textarea
              id="delivery-address"
              required
              aria-required="true"
              aria-label="Dirección exacta de entrega"
              className="min-h-20 w-full resize-none rounded-xl border-border bg-background text-base text-foreground placeholder:text-muted-foreground"
              placeholder="Escribe tu dirección completa..."
              value={compra.direccion}
              onChange={(e) =>
                setCompra({ ...compra, direccion: e.target.value })
              }
            />
            <p className="text-xs text-muted-foreground">
              La dirección donde se entregará el pedido.
            </p>
          </div>
        </>
      )}

      <div className="space-y-2 rounded-2xl border border-border bg-secondary/50 p-4">
        <Label
          htmlFor="order-note"
          className="flex items-center gap-2 text-sm font-semibold text-foreground"
        >
          <span className="flex size-6 shrink-0 items-center justify-center rounded-full border border-border bg-background">
            <MessageSquare className="size-3 text-foreground" />
          </span>
          Nota para el comercio{" "}
          <span className="font-normal text-muted-foreground">(opcional)</span>
        </Label>
        <Textarea
          id="order-note"
          className="min-h-20 w-full resize-none rounded-xl border-border bg-background text-base text-foreground placeholder:text-muted-foreground"
          placeholder="Añade cualquier detalle que ayude a preparar tu pedido."
          value={compra.descripcion}
          onChange={(e) =>
            setCompra({ ...compra, descripcion: e.target.value })
          }
        />
      </div>
    </div>
  );
}
