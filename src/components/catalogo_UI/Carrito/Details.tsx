"use client";

import { MyContext } from "@/context/MyContext";
import { useCurrency } from "@/context/domainContexts";
import React, { useContext } from "react";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import PhoneInput from "react-phone-input-2";
import { CompraInterface } from "@/types/interfaces_Cart";
import { MapPin, User, MessageSquare, Check } from "lucide-react";
import { Label } from "@/components/ui/label";
import style from "./style.module.css";
import { smartRound } from "@/lib/pricing/rounding";
import { formatAmount } from "@/lib/pricing/currency";
import { Sends } from "@/types/InitialStatus";
import { requiresDeliveryAddress } from "@/lib/store/orderAvailability";

export type Props = {
  compra: CompraInterface;
  setCompra: React.Dispatch<React.SetStateAction<CompraInterface>>;
  mode?: "quick" | "detailed";
};

export default function Details({
  compra,
  setCompra,
  mode = "detailed",
}: Props) {
  const { store } = useContext(MyContext);
  const { selectedCurrency } = useCurrency();

  const isQuickMode = mode === "quick";
  const needsDeliveryAddress = requiresDeliveryAddress(store, compra.lugar);

  const deliveryOptions = [
    ...(store.local_enabled || (store.envios?.length ?? 0) === 0
      ? [{ lugar: "Local", precio: 0 } as Sends]
      : []),
    ...(store.envios ?? []),
  ];

  return (
    <div className={isQuickMode ? "space-y-3" : "space-y-2"}>
      {/* Datos de contacto */}
      <div className="space-y-3 rounded-2xl border border-border bg-secondary/50 p-4">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
          <span className="flex size-6 shrink-0 items-center justify-center rounded-full border border-border bg-background">
            <User className="size-3 text-foreground" />
          </span>
          Datos de contacto
        </h3>

        <div className={isQuickMode ? "space-y-2" : "space-y-3"}>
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
              onChange={(e) =>
                setCompra((prev) => ({
                  ...prev,
                  people: e.target.value,
                }))
              }
            />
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
              onChange={(value) =>
                setCompra((prev) => ({
                  ...prev,
                  phonenumber: value,
                }))
              }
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
          </div>
        </div>
      </div>

      {/* Forma de entrega */}
      <div className="space-y-3 rounded-2xl border border-border bg-secondary/50 p-4">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
          <span className="flex size-6 shrink-0 items-center justify-center rounded-full border border-border bg-background">
            <MapPin className="size-3 text-foreground" />
          </span>
          ¿Cómo prefieres recibir el pedido?
        </h3>

        <div role="group" aria-label="Forma de entrega" className="space-y-1.5">
          {deliveryOptions.map((obj) => {
            const isSelected = compra.lugar === obj.lugar;

            return (
              <button
                key={obj.lugar}
                type="button"
                aria-pressed={isSelected}
                onClick={() =>
                  setCompra((prev) => ({
                    ...prev,
                    shipping: obj.precio,
                    lugar: obj.lugar,
                    direccion: obj.lugar === prev.lugar ? prev.direccion : "",
                  }))
                }
                className={`flex w-full items-center gap-3 rounded-2xl border p-3 text-left transition active:scale-[0.99] ${
                  isSelected
                    ? "border-primary bg-primary/5 shadow-sm"
                    : "border-border bg-background hover:bg-secondary"
                }`}
              >
                <span
                  className={`flex size-5 shrink-0 items-center justify-center rounded-full border transition-colors ${
                    isSelected
                      ? "border-primary bg-primary"
                      : "border-border bg-background"
                  }`}
                >
                  {isSelected && (
                    <Check className="size-3 text-primary-foreground" />
                  )}
                </span>

                <div
                  className="min-w-0 flex-1"
                  style={{ overflowWrap: "anywhere" }}
                >
                  <p className="text-sm font-medium text-foreground">
                    {obj.lugar === "Local" ? "Recoger en el local" : obj.lugar}
                  </p>

                  <p className="text-xs text-muted-foreground">
                    {obj.precio === 0
                      ? "Sin costo"
                      : `${formatAmount(smartRound(obj.precio))} ${
                          selectedCurrency?.nombre || ""
                        }`}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Dirección obligatoria cuando la entrega la requiere */}
      {needsDeliveryAddress && (
        <div className="space-y-2 rounded-2xl border border-border bg-secondary/50 p-4">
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
              setCompra((prev) => ({
                ...prev,
                direccion: e.target.value,
              }))
            }
          />
        </div>
      )}

      {/* Nota opcional: solo en modalidad detallada */}
      {!isQuickMode && (
        <div className="space-y-2 rounded-2xl border border-border bg-secondary/50 p-4">
          <Label
            htmlFor="order-note"
            className="flex items-center gap-2 text-sm font-semibold text-foreground"
          >
            <span className="flex size-6 shrink-0 items-center justify-center rounded-full border border-border bg-background">
              <MessageSquare className="size-3 text-foreground" />
            </span>
            Nota para el comercio{" "}
            <span className="font-normal text-muted-foreground">
              (opcional)
            </span>
          </Label>

          <Textarea
            id="order-note"
            className="min-h-20 w-full resize-none rounded-xl border-border bg-background text-base text-foreground placeholder:text-muted-foreground"
            placeholder="Añade cualquier detalle que ayude a preparar tu pedido."
            value={compra.descripcion}
            onChange={(e) =>
              setCompra((prev) => ({
                ...prev,
                descripcion: e.target.value,
              }))
            }
          />
        </div>
      )}
    </div>
  );
}
