import { format as tempoFormat, tzDate } from "@formkit/tempo";

export type InstantInput = Date | string | number | null | undefined;
export type ResolvedTimeZone = {
  timeZone: string;
  source: "store" | "fallback" | "invalid-fallback";
  valid: boolean;
};
type FormatStoreOptions = {
  locale?: string;
  format?: string | { date?: string; time?: string };
  fallback?: string;
};
type StoreDateParts = {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
  weekday: number;
  dateKey: string;
  timeKey: string;
  timeZone: string;
};
type StoreDayRange = {
  startUtc: string;
  endUtc: string;
  start: Date;
  end: Date;
  dateKey: string;
  timeZone: string;
};
type StoreWeekRange = {
  startUtc: string;
  endUtc: string;
  start: Date;
  end: Date;
  startDateKey: string;
  endDateKey: string;
  timeZone: string;
};
type ScheduleTurn = {
  open?: boolean;
  es_24h?: boolean;
  apertura?: string;
  cierre?: string;
  cruza_medianoche?: boolean;
};
type ScheduleEntryLike = {
  dia?: number | string;
  nombre?: string;
  turnos?: ScheduleTurn[];
};
type ScheduleInterval = {
  start: Date;
  end: Date;
  es_24h: boolean;
  turn: ScheduleTurn;
};
type ScheduleState = {
  isOpen: boolean;
  is24h: boolean;
  nowUtc: string;
  timeZone: string;
  reason?: string;
  storeDateKey?: string;
  closesAtUtc?: string | null;
  minutesToClose?: number | null;
  currentTurn?: ScheduleTurn | null;
  opensAtUtc?: string | null;
  minutesToOpen?: number | null;
};
type ValidateDateTimeResult =
  | { ok: true; value: Date | string }
  | { ok: false; error: string };

export const DEFAULT_STORE_TIME_ZONE = "America/Havana";

export function isValidTimeZone(timeZone: unknown): boolean {
  if (typeof timeZone !== "string" || !timeZone.trim()) return false;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone }).format(new Date(0));
    return true;
  } catch {
    return false;
  }
}

export function resolveStoreTimeZone(timeZone: unknown, fallback: string = DEFAULT_STORE_TIME_ZONE): ResolvedTimeZone {
  if (isValidTimeZone(timeZone)) {
    return { timeZone: String(timeZone).trim(), source: "store", valid: true };
  }
  const validFallback = isValidTimeZone(fallback);
  return {
    timeZone: validFallback ? fallback : "UTC",
    source: validFallback ? "fallback" : "invalid-fallback",
    valid: false,
  };
}

export function nowUTC(): Date {
  return new Date();
}

export function toUTC(value: InstantInput): Date | null {
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : new Date(value.getTime());
  }
  if (typeof value === "number") {
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  if (typeof value === "string") {
    const s = value.trim();
    if (!s) return null;
    // Date-only is ambiguous (JS parses as UTC). Force callers to be explicit.
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
    const d = new Date(s);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  return null;
}

export function compareInstants(a: InstantInput, b: InstantInput): number | null {
  const da = toUTC(a);
  const db = toUTC(b);
  if (!da || !db) return null;
  const ta = da.getTime();
  const tb = db.getTime();
  if (ta === tb) return 0;
  return ta < tb ? -1 : 1;
}

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

export function getStoreDateKey(value: InstantInput, timeZone: string = DEFAULT_STORE_TIME_ZONE): string | null {
  const d = toUTC(value);
  if (!d) return null;
  const tz = resolveStoreTimeZone(timeZone).timeZone;
  return tempoFormat({
    date: d,
    format: "YYYY-MM-DD",
    tz,
    locale: "en-US",
  });
}

export function getStoreParts(value: InstantInput, timeZone: string = DEFAULT_STORE_TIME_ZONE): StoreDateParts | null {
  const d = toUTC(value);
  if (!d) return null;
  const tz = resolveStoreTimeZone(timeZone).timeZone;
  // Tempo format tokens give store-local parts.
  const iso = tempoFormat({ date: d, format: "YYYY-MM-DDTHH:mm:ss", tz, locale: "en-US" });
  const [datePart, timePart] = iso.split("T");
  const [year, month, day] = datePart.split("-").map(Number);
  const [hour, minute, second] = timePart.split(":").map(Number);
  const weekdayShort = tempoFormat({ date: d, format: "ddd", tz, locale: "en-US" });
  const weekdayMap: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
  return {
    year,
    month,
    day,
    hour,
    minute,
    second,
    weekday: weekdayMap[weekdayShort] ?? new Date(tempoFormat({ date: d, format: "YYYY-MM-DD", tz, locale: "en-US" }) + "T00:00:00Z").getUTCDay(),
    dateKey: datePart,
    timeKey: `${pad2(hour)}:${pad2(minute)}:${pad2(second)}`,
    timeZone: tz,
  };
}

export function formatStoreDate(value: InstantInput, timeZone: string = DEFAULT_STORE_TIME_ZONE, opts: FormatStoreOptions = {}): string {
  const d = toUTC(value);
  if (!d) return opts.fallback ?? "—";
  const tz = resolveStoreTimeZone(timeZone).timeZone;
  const locale = opts.locale ?? "es-CU";
  const format = opts.format ?? "medium";
  return tempoFormat({ date: d, format: format as never, tz, locale });
}

export function formatStoreDateTime(value: InstantInput, timeZone: string = DEFAULT_STORE_TIME_ZONE, opts: FormatStoreOptions = {}): string {
  return formatStoreDate(value, timeZone, {
    locale: opts.locale ?? "es-CU",
    format: opts.format ?? { date: "medium", time: "short" },
    fallback: opts.fallback ?? "—",
  });
}

export function formatStoreTime(value: InstantInput, timeZone: string = DEFAULT_STORE_TIME_ZONE, opts: FormatStoreOptions = {}): string {
  return formatStoreDate(value, timeZone, {
    locale: opts.locale ?? "es-CU",
    format: opts.format ?? { time: "short" },
    fallback: opts.fallback ?? "—",
  });
}

/**
 * Interpreta una fecha civil YYYY-MM-DD como día de la tienda y devuelve
 * inicio/fin (instantes UTC) de ese día comercial en la TZ dada.
 */
export function getStoreDayRange(anchor: InstantInput, timeZone: string = DEFAULT_STORE_TIME_ZONE): StoreDayRange | null {
  const tz = resolveStoreTimeZone(timeZone).timeZone;
  let dateKey;
  if (typeof anchor === "string" && /^\d{4}-\d{2}-\d{2}$/.test(anchor.trim())) {
    dateKey = anchor.trim();
  } else {
    dateKey = getStoreDateKey(anchor, tz);
  }
  if (!dateKey) return null;
  // Medianoche de la tienda para ese dateKey, expresada como instante UTC.
  const start = tzDate(`${dateKey}T00:00:00`, tz);
  const nextDayKey = getStoreDateKey(new Date(start.getTime() + 36 * 3600 * 1000), tz);
  if (!nextDayKey) return null;
  // Compute next midnight by walking to next local day.
  let nextStart = tzDate(`${nextDayKey}T00:00:00`, tz);
  // Guard: if same (shouldn't happen), add 24h.
  if (nextStart.getTime() <= start.getTime()) {
    nextStart = new Date(start.getTime() + 24 * 3600 * 1000);
  }
  return {
    startUtc: start.toISOString(),
    endUtc: nextStart.toISOString(),
    start,
    end: nextStart,
    dateKey,
    timeZone: tz,
  };
}

export function getStoreWeekRange(anchor: InstantInput, timeZone: string = DEFAULT_STORE_TIME_ZONE, weekStartsOn: number = 1): StoreWeekRange | null {
  const tz = resolveStoreTimeZone(timeZone).timeZone;
  const d = typeof anchor === "string" && /^\d{4}-\d{2}-\d{2}$/.test(anchor.trim())
    ? tzDate(`${anchor.trim()}T12:00:00`, tz)
    : toUTC(anchor);
  if (!d) return null;
  const parts = getStoreParts(d, tz);
  if (!parts) return null;
  const diff = (parts.weekday - weekStartsOn + 7) % 7;
  const shiftDateKey = (dateKey: string, days: number) => {
    const [year, month, day] = dateKey.split("-").map(Number);
    const shifted = new Date(Date.UTC(year, month - 1, day + days));
    return [
      shifted.getUTCFullYear(),
      String(shifted.getUTCMonth() + 1).padStart(2, "0"),
      String(shifted.getUTCDate()).padStart(2, "0"),
    ].join("-");
  };
  const startDateKey = shiftDateKey(parts.dateKey, -diff);
  const start = getStoreDayRange(startDateKey, tz);
  if (!start) return null;
  const endDateKey = shiftDateKey(start.dateKey, 6);
  const endDay = getStoreDayRange(endDateKey, tz);
  if (!endDay) return null;
  return {
    startUtc: start.startUtc,
    endUtc: endDay.endUtc,
    start: start.start,
    end: endDay.end,
    startDateKey: start.dateKey,
    endDateKey: endDay.dateKey,
    timeZone: tz,
  };
}

/**
 * Interpreta un datetime-local (wall clock) como hora de la tienda y devuelve
 * el instante UTC correspondiente. NO usa getTimezoneOffset() del navegador.
 */
export function parseStoreWallDateTime(value: unknown, timeZone: string = DEFAULT_STORE_TIME_ZONE): Date | null {
  if (typeof value !== "string") return null;
  const match = /^(\\d{4})-(\\d{2})-(\\d{2})T(\\d{2}):(\\d{2})(?::(\\d{2}))?$/.exec(value.trim());
  if (!match) return null;

  const [, yearText, monthText, dayText, hourText, minuteText, secondText] = match;
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  const hour = Number(hourText);
  const minute = Number(minuteText);
  const second = Number(secondText ?? "0");
  if (
    month < 1 || month > 12 || day < 1 || day > 31 ||
    hour > 23 || minute > 59 || second > 59
  ) return null;

  const tz = resolveStoreTimeZone(timeZone).timeZone;
  const targetUtcMs = Date.UTC(year, month - 1, day, hour, minute, second);
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone: tz,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  });

  const readWallParts = (instantMs: number) => {
    const parts = Object.fromEntries(
      formatter.formatToParts(new Date(instantMs))
        .filter((part) => part.type !== "literal")
        .map((part) => [part.type, Number(part.value)]),
    );
    return {
      year: parts.year,
      month: parts.month,
      day: parts.day,
      hour: parts.hour,
      minute: parts.minute,
      second: parts.second,
    };
  };

  // Discover offsets on both sides of any nearby DST transition. This avoids
  // relying on the browser's local timezone or Tempo's ambiguous wall parser.
  const offsets = new Set<number>();
  for (let hours = -36; hours <= 36; hours += 6) {
    const sampleMs = targetUtcMs + hours * 60 * 60 * 1000;
    const local = readWallParts(sampleMs);
    const localAsUtcMs = Date.UTC(
      local.year, local.month - 1, local.day,
      local.hour, local.minute, local.second,
    );
    offsets.add(localAsUtcMs - sampleMs);
  }

  const candidates = [...offsets]
    .map((offsetMs) => new Date(targetUtcMs - offsetMs))
    .filter((candidate) => {
      const actual = readWallParts(candidate.getTime());
      return (
        actual.year === year &&
        actual.month === month &&
        actual.day === day &&
        actual.hour === hour &&
        actual.minute === minute &&
        actual.second === second
      );
    })
    .sort((a, b) => a.getTime() - b.getTime());

  // A spring-forward gap has no matching instant. During a fall-back overlap,
  // choose the first occurrence deterministically.
  return candidates[0] ?? null;
}

export function validateDateTime(value: unknown, kind: string = "instant"): ValidateDateTimeResult {
  if (kind === "instant") {
    const d = toUTC(value as InstantInput);
    return d ? { ok: true, value: d } : { ok: false, error: "INVALID_INSTANT" };
  }
  if (kind === "date-only") {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value.trim())) {
      return { ok: false, error: "INVALID_DATE_ONLY" };
    }
    return { ok: true, value: value.trim() };
  }
  if (kind === "time-only") {
    if (typeof value !== "string" || !/^\d{2}:\d{2}(?::\d{2})?$/.test(value.trim())) {
      return { ok: false, error: "INVALID_TIME_ONLY" };
    }
    return { ok: true, value: value.trim() };
  }
  if (kind === "store-wall") {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2})?$/.test(value.trim())) {
      return { ok: false, error: "INVALID_STORE_WALL_DATETIME" };
    }
    return { ok: true, value: value.trim() };
  }
  return { ok: false, error: "UNKNOWN_KIND" };
}

function toSecondsFromTime(value: string | null | undefined): number | null {
  if (!value) return null;
  const parts = String(value).split(":").map(Number);
  if (parts.some((n) => !Number.isFinite(n))) return null;
  const [h = 0, m = 0, s = 0] = parts;
  if (h < 0 || h > 23 || m < 0 || m > 59 || s < 0 || s > 59) return null;
  return h * 3600 + m * 60 + s;
}

function normalizeTurns(scheduleEntry: ScheduleEntryLike | null | undefined): ScheduleTurn[] {
  // Supports RouMenu shape: { turnos:[{apertura,cierre,open,es_24h,cruza_medianoche}] }
  // and admin row shape normalized before call.
  const turnos = Array.isArray(scheduleEntry?.turnos) ? scheduleEntry.turnos : [];
  return turnos
    .filter((t) => t && (t.open === true || t.es_24h === true))
    .map((t) => ({
      open: t.open !== false,
      es_24h: Boolean(t.es_24h) || (t.apertura === "00:00:00" && t.cierre === "23:59:59"),
      apertura: t.apertura ?? "00:00:00",
      cierre: t.cierre ?? "23:59:59",
      cruza_medianoche: Boolean(t.cruza_medianoche),
    }));
}

function getDaySchedule(schedule: ScheduleEntryLike[] | null | undefined, weekday: number, dayName: string): ScheduleEntryLike | null {
  if (!Array.isArray(schedule)) return null;
  return schedule.find((s) => Number(s?.dia) === weekday || (dayName && String(s?.nombre ?? "").toLowerCase() === dayName)) ?? null;
}

const DAY_NAMES_ES = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];

function buildIntervalsForDay(dateKey: string, scheduleEntry: ScheduleEntryLike | null | undefined, tz: string): ScheduleInterval[] {
  const intervals = [];
  const turns = normalizeTurns(scheduleEntry);
  for (const turn of turns) {
    if (!turn.open) continue;
    // simpler: build from hh:mm:ss
    const openStr = String(turn.apertura).length === 5 ? `${turn.apertura}:00` : String(turn.apertura).slice(0, 8);
    const closeStr = String(turn.cierre).length === 5 ? `${turn.cierre}:00` : String(turn.cierre).slice(0, 8);
    const startAt = tzDate(`${dateKey}T${openStr}`, tz);
    let endAt = tzDate(`${dateKey}T${closeStr}`, tz);
    if (turn.es_24h) {
      const next = getStoreDayRange(dateKey, tz);
      if (!next) continue;
      endAt = next.end;
      intervals.push({ start: startAt, end: endAt, es_24h: true, turn });
      continue;
    }
    const openSec = toSecondsFromTime(openStr);
    const closeSec = toSecondsFromTime(closeStr);
    if (openSec == null || closeSec == null || openSec === closeSec) continue;
    if (turn.cruza_medianoche || closeSec < openSec) {
      // Fin en el día calendario siguiente de la tienda (DST-safe).
      const nextRange = getStoreDayRange(dateKey, tz);
      if (!nextRange) continue;
      const nextDateKey = getStoreDateKey(new Date(nextRange.end.getTime() + 60 * 60 * 1000), tz);
      if (!nextDateKey) continue;
      endAt = tzDate(`${nextDateKey}T${closeStr}`, tz);
    }
    if (endAt > startAt) intervals.push({ start: startAt, end: endAt, es_24h: false, turn });
  }
  return intervals.sort((a, b) => a.start.getTime() - b.start.getTime());
}

function collectIntervals(schedule: ScheduleEntryLike[] | null | undefined, anchorDateKey: string, tz: string, dayOffsets: number[]): ScheduleInterval[] {
  const intervals = [];
  const base = tzDate(`${anchorDateKey}T12:00:00`, tz);
  for (const offsetDays of dayOffsets) {
    const d = new Date(base.getTime() + offsetDays * 86400000);
    const dateKey = getStoreDateKey(d, tz);
    const parts = getStoreParts(d, tz);
    if (!dateKey || !parts) continue;
    const entry = getDaySchedule(schedule, parts.weekday, DAY_NAMES_ES[parts.weekday]);
    if (!entry) continue;
    intervals.push(...buildIntervalsForDay(dateKey, entry, tz));
  }
  return intervals.sort((a, b) => a.start.getTime() - b.start.getTime());
}

/**
 * Estado de horario en la TZ de la tienda.
 * schedule: array de días (forma RouMenu o adaptada).
 */
export function getScheduleState(schedule: ScheduleEntryLike[] | null | undefined, at: InstantInput = nowUTC(), timeZone: string = DEFAULT_STORE_TIME_ZONE): ScheduleState {
  const tz = resolveStoreTimeZone(timeZone).timeZone;
  const atDate = toUTC(at) ?? nowUTC();
  const parts = getStoreParts(atDate, tz);
  if (!parts || !Array.isArray(schedule) || schedule.length === 0) {
    return { isOpen: false, is24h: false, nowUtc: atDate.toISOString(), timeZone: tz, reason: "NO_SCHEDULE" };
  }

  const intervals = collectIntervals(schedule, parts.dateKey, tz, [-1, 0, 1, 2, 3, 4, 5, 6, 7]);
  const active = intervals.filter(({ start, end }) => atDate >= start && atDate < end);
  if (active.length > 0) {
    const latestClose = active.reduce((max, it) => (it.end > max ? it.end : max), active[0].end);
    const is24h = active.some((it) => it.es_24h || it.end.getTime() - it.start.getTime() >= 24 * 60 * 60 * 1000);
    return {
      isOpen: true,
      is24h,
      nowUtc: atDate.toISOString(),
      timeZone: tz,
      storeDateKey: parts.dateKey,
      closesAtUtc: is24h ? null : latestClose.toISOString(),
      minutesToClose: is24h ? null : Math.ceil((latestClose.getTime() - atDate.getTime()) / 60000),
      currentTurn: active[0].turn ?? null,
    };
  }

  const next = intervals.find(({ start }) => start > atDate);
  return {
    isOpen: false,
    is24h: false,
    nowUtc: atDate.toISOString(),
    timeZone: tz,
    storeDateKey: parts.dateKey,
    opensAtUtc: next ? next.start.toISOString() : null,
    minutesToOpen: next ? Math.ceil((next.start.getTime() - atDate.getTime()) / 60000) : null,
  };
}

export function isOpenAt(schedule: ScheduleEntryLike[] | null | undefined, at: InstantInput = nowUTC(), timeZone: string = DEFAULT_STORE_TIME_ZONE): boolean {
  return getScheduleState(schedule, at, timeZone).isOpen;
}

