"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import {
  isOpenNow,
  estadoCierre,
  estadoApertura,
  minutosParaCierre,
} from "@/functions/time";
import "@github/relative-time-element";
import { DEFAULT_STORE_TIME_ZONE } from "@/lib/time";

const CIERRE_PROXIMO_MIN = 60; // avisa "Cierra…" solo dentro de esta ventana
const subscribeToMount = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

function useScheduleStatus(
  horario,
  timeZone = DEFAULT_STORE_TIME_ZONE,
  serverNow,
) {
  const serverNowMs = Date.parse(serverNow ?? "");
  const [serverOffsetMs, setServerOffsetMs] = useState(0);
  const [now, setNow] = useState(
    () => new Date(Number.isFinite(serverNowMs) ? serverNowMs : Date.now()),
  );

  useEffect(() => {
    setServerOffsetMs(
      Number.isFinite(serverNowMs) ? serverNowMs - Date.now() : 0,
    );
  }, [serverNowMs]);

  useEffect(() => {
    const updateNow = () => setNow(new Date(Date.now() + serverOffsetMs));
    updateNow();
    const interval = setInterval(updateNow, 30_000);
    return () => clearInterval(interval);
  }, [serverOffsetMs]);

  const abierto = useMemo(
    () => isOpenNow(horario, now, timeZone),
    [horario, now, timeZone],
  );
  const cierre = useMemo(
    () => estadoCierre(horario, now, timeZone),
    [horario, now, timeZone],
  );
  const apertura = useMemo(
    () => estadoApertura(horario, now, timeZone),
    [horario, now, timeZone],
  );
  const minsCierre = useMemo(
    () => minutosParaCierre(horario, now, timeZone),
    [horario, now, timeZone],
  );
  return { abierto, cierre, apertura, minsCierre };
}

export function StoreState({ schedule, timeZone, serverNow }) {
  const { abierto } = useScheduleStatus(schedule, timeZone, serverNow);
  return (
    <div className="flex items-center gap-1.5">
      <span
        className={`size-1.5 rounded-full ring-2 ${
          abierto
            ? "bg-emerald-500 ring-emerald-500/20"
            : "bg-rose-500 ring-rose-500/20"
        }`}
        aria-hidden
      />
      <span
        className={`text-[11px] font-medium leading-none ${
          abierto
            ? "text-emerald-700 dark:text-emerald-400"
            : "text-rose-700 dark:text-rose-400"
        }`}
      >
        {abierto ? "Abierto" : "Cerrado"}
      </span>
    </div>
  );
}

// Detalle secundario: separador "·" + texto discreto.
// El estado ya dice "Abierto", así que aquí no se repite.
function Detail({ children }) {
  return (
    <span className="flex items-center gap-1.5 whitespace-nowrap text-[11px] leading-none text-muted-foreground">
      <span aria-hidden className="text-muted-foreground/40">
        ·
      </span>
      <span>{children}</span>
    </span>
  );
}

export function NextChange({ schedule, timeZone, serverNow }) {
  const { abierto, cierre, apertura, minsCierre } = useScheduleStatus(schedule, timeZone, serverNow);
  const mounted = useSyncExternalStore(
    subscribeToMount,
    getClientSnapshot,
    getServerSnapshot,
  );

  if (!mounted) return null;

  if (abierto) {
    const cierraPronto =
      cierre && minsCierre !== null && minsCierre <= CIERRE_PROXIMO_MIN;
    if (!cierraPronto) return null;
    return (
      <Detail>
        Cierra{" "}
        <relative-time
          datetime={cierre.toISOString()}
          tense="future"
          format="relative"
          lang="es"
        />
      </Detail>
    );
  }

  if (!apertura) return null;
  return (
    <Detail>
      Abre{" "}
      <relative-time
        datetime={apertura.toISOString()}
        tense="future"
        format="relative"
        lang="es"
      />
    </Detail>
  );
}
//este es el unico archivo q tiene q quedarse en javascript
