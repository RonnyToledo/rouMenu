import type { ScheduleEntry } from "@/types/domains/schedule";
import {
  DEFAULT_STORE_TIME_ZONE,
  getScheduleState,
  getStoreParts,
  nowUTC,
  resolveStoreTimeZone,
} from "@/lib/time";

const DAY_NAMES = [
  "domingo",
  "lunes",
  "martes",
  "miércoles",
  "jueves",
  "viernes",
  "sábado",
];

export function isOpenNow(
  horario: ScheduleEntry[],
  now: Date = nowUTC(),
  timeZone: string = DEFAULT_STORE_TIME_ZONE,
): boolean {
  return getScheduleState(horario ?? [], now, timeZone).isOpen;
}

export function minutosParaCierre(
  horario: ScheduleEntry[],
  now: Date = nowUTC(),
  timeZone: string = DEFAULT_STORE_TIME_ZONE,
): number | null {
  const state = getScheduleState(horario ?? [], now, timeZone);
  return state.isOpen ? (state.minutesToClose ?? null) : null;
}

export function minutosParaApertura(
  horario: ScheduleEntry[],
  now: Date = nowUTC(),
  timeZone: string = DEFAULT_STORE_TIME_ZONE,
): number | null {
  const state = getScheduleState(horario ?? [], now, timeZone);
  return state.isOpen ? null : (state.minutesToOpen ?? null);
}

export function estadoCierre(
  horario: ScheduleEntry[],
  now: Date = nowUTC(),
  timeZone: string = DEFAULT_STORE_TIME_ZONE,
): Date | null {
  const state = getScheduleState(horario ?? [], now, timeZone);
  return state.closesAtUtc ? new Date(state.closesAtUtc) : null;
}

export function estadoApertura(
  horario: ScheduleEntry[],
  now: Date = nowUTC(),
  timeZone: string = DEFAULT_STORE_TIME_ZONE,
): Date | null {
  const state = getScheduleState(horario ?? [], now, timeZone);
  return state.opensAtUtc ? new Date(state.opensAtUtc) : null;
}

export interface IsOpenStoreInteface {
  week: number;
  open: boolean;
}

export function isOpen(
  horario: ScheduleEntry[],
  now: Date = nowUTC(),
  timeZone: string = DEFAULT_STORE_TIME_ZONE,
): IsOpenStoreInteface {
  const tz = resolveStoreTimeZone(timeZone).timeZone;
  const parts = getStoreParts(now, tz);
  return {
    week: parts?.weekday ?? 0,
    open: isOpenNow(horario, now, tz),
  };
}

export function isOpen24HoursToday(
  horario: ScheduleEntry[],
  now: Date = nowUTC(),
  timeZone: string = DEFAULT_STORE_TIME_ZONE,
): boolean {
  const tz = resolveStoreTimeZone(timeZone).timeZone;
  const parts = getStoreParts(now, tz);
  if (!parts) return false;
  const today = (horario ?? []).find(
    (schedule) =>
      Number(schedule?.dia) === parts.weekday ||
      String(schedule?.nombre ?? "").toLocaleLowerCase("es") === DAY_NAMES[parts.weekday],
  );
  return today?.turnos?.some((turn) => turn.open && turn.es_24h) ?? false;
}

export function isOpen24Hours(horario: ScheduleEntry[]): boolean {
  if (!horario?.length) return false;
  return Array.from({ length: 7 }, (_, day) =>
    (horario ?? []).find(
      (schedule) =>
        Number(schedule?.dia) === day ||
        String(schedule?.nombre ?? "").toLocaleLowerCase("es") === DAY_NAMES[day],
    ),
  ).every((schedule) => schedule?.turnos?.some((turn) => turn.open && turn.es_24h));
}
