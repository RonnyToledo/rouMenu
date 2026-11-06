import type { ScheduleInterface } from "@/types/InitialStatus";

const DAY_NAMES = [
  "domingo",
  "lunes",
  "martes",
  "miércoles",
  "jueves",
  "viernes",
  "sábado",
];

function timeToMinutes(value: string): number | null {
  const match = /^(\d{1,2}):(\d{2})(?::\d{2})?$/.exec(value ?? "");
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours > 23 || minutes > 59) return null;
  return hours * 60 + minutes;
}

function getScheduleForDay(
  horario: ScheduleInterface[],
  day: number,
): ScheduleInterface | undefined {
  return horario.find(
    (schedule) =>
      schedule.dia === day ||
      schedule.nombre?.toLocaleLowerCase("es") === DAY_NAMES[day],
  );
}

function getIntervals(
  horario: ScheduleInterface[],
  now: Date,
  firstOffset: number,
  lastOffset: number,
): Array<{ start: Date; end: Date }> {
  const intervals: Array<{ start: Date; end: Date }> = [];
  const midnight = new Date(now);
  midnight.setHours(0, 0, 0, 0);

  for (let offset = firstOffset; offset <= lastOffset; offset++) {
    const date = new Date(midnight);
    date.setDate(midnight.getDate() + offset);
    const schedule = getScheduleForDay(horario, date.getDay());
    if (!schedule) continue;

    for (const turn of schedule.turnos ?? []) {
      if (!turn.open) continue;
      const start = new Date(date);
      const end = new Date(date);
      if (turn.es_24h) {
        end.setDate(end.getDate() + 1);
      } else {
        const opening = timeToMinutes(turn.apertura);
        const closing = timeToMinutes(turn.cierre);
        if (
          opening === null ||
          closing === null ||
          opening === closing
        ) {
          continue;
        }
        start.setMinutes(opening);
        end.setMinutes(closing);
        if (turn.cruza_medianoche || closing < opening) {
          end.setDate(end.getDate() + 1);
        }
      }
      intervals.push({ start, end });
    }
  }

  return intervals.sort((a, b) => a.start.getTime() - b.start.getTime());
}

export function isOpenNow(
  horario: ScheduleInterface[],
  now: Date = new Date(),
): boolean {
  if (!horario?.length) return false;
  return getIntervals(horario, now, -1, 0).some(
    ({ start, end }) => now >= start && now < end,
  );
}

export function minutosParaCierre(
  horario: ScheduleInterface[],
  now: Date = new Date(),
): number | null {
  if (!horario?.length) return null;
  const activeIntervals = getIntervals(horario, now, -1, 0).filter(
    ({ start, end }) => now >= start && now < end,
  );
  if (
    !activeIntervals.length ||
    activeIntervals.some(
      ({ start, end }) => end.getTime() - start.getTime() >= 24 * 60 * 60 * 1000,
    )
  ) {
    return null;
  }
  const latestClosing = Math.max(
    ...activeIntervals.map(({ end }) => end.getTime()),
  );
  return Math.ceil((latestClosing - now.getTime()) / 60000);
}

export function minutosParaApertura(
  horario: ScheduleInterface[],
  now: Date = new Date(),
): number | null {
  if (!horario?.length || isOpenNow(horario, now)) return null;
  const nextOpening = getIntervals(horario, now, 0, 7).find(
    ({ start }) => start > now,
  );
  if (!nextOpening) return null;
  return Math.ceil((nextOpening.start.getTime() - now.getTime()) / 60000);
}

export function estadoCierre(
  horario: ScheduleInterface[],
  now: Date = new Date(),
): Date | null {
  const mins = minutosParaCierre(horario, now);
  return mins === null ? null : new Date(now.getTime() + mins * 60000);
}

export function estadoApertura(
  horario: ScheduleInterface[],
  now: Date = new Date(),
): Date | null {
  const mins = minutosParaApertura(horario, now);
  return mins === null ? null : new Date(now.getTime() + mins * 60000);
}

export interface IsOpenStoreInteface {
  week: number;
  open: boolean;
}

export function isOpen(horario: ScheduleInterface[]): IsOpenStoreInteface {
  return {
    week: new Date().getDay(),
    open: isOpenNow(horario),
  };
}

export function isOpen24HoursToday(horario: ScheduleInterface[]): boolean {
  const today = getScheduleForDay(horario ?? [], new Date().getDay());
  return today?.turnos.some((turn) => turn.open && turn.es_24h) ?? false;
}

export function isOpen24Hours(horario: ScheduleInterface[]): boolean {
  if (!horario?.length) return false;
  return Array.from({ length: 7 }, (_, day) => getScheduleForDay(horario, day))
    .every((schedule) =>
      schedule?.turnos.some((turn) => turn.open && turn.es_24h),
    );
}
