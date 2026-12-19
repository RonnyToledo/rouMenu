import { getScheduleState, DEFAULT_STORE_TIME_ZONE } from "@/lib/time";

type LegacyHorario = { dia: string | number; apertura: string; cierre: string; open?: boolean };

const DAY_NAMES = [
  "Domingo",
  "Lunes",
  "Martes",
  "Miercoles",
  "Jueves",
  "Viernes",
  "Sabado",
];

function toScheduleEntries(horario: LegacyHorario[]) {
  return (horario ?? []).map((h) => {
    const diaIndex = typeof h.dia === "number" ? h.dia : DAY_NAMES.findIndex((d) => d.toLowerCase() === String(h.dia).toLowerCase());
    const apertura = String(h.apertura ?? "00:00:00");
    const cierre = String(h.cierre ?? "00:00:00");
    const open = h.open !== false && !(apertura === "0" && cierre === "0");
    const es24h = (apertura === "0" && cierre === "24") || (apertura === "00:00:00" && cierre === "23:59:59");
    return {
      dia: diaIndex >= 0 ? diaIndex : 0,
      nombre: DAY_NAMES[diaIndex >= 0 ? diaIndex : 0],
      turnos: [{ apertura: es24h ? "00:00:00" : (apertura.length === 5 ? `${apertura}:00` : apertura), cierre: es24h ? "23:59:59" : (cierre.length === 5 ? `${cierre}:00` : cierre), open, es_24h: es24h, cruza_medianoche: false }],
    };
  });
}

export function isOpen(
  horario: LegacyHorario[],
  now: Date = new Date(),
  timeZone: string = DEFAULT_STORE_TIME_ZONE,
): boolean {
  if (!horario?.length) return false;
  return getScheduleState(toScheduleEntries(horario) as any, now, timeZone).isOpen;
}
