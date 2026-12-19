// @ts-nocheck
/**
 * @typedef {Date|string|number|null|undefined} InstantInput
 * @typedef {{ timeZone: string, source: "store"|"fallback"|"invalid-fallback", valid: boolean }} ResolvedTimeZone
 */

import {
  dayEnd,
  dayStart,
  format as tempoFormat,
  tzDate,
  weekEnd,
  weekStart,
} from "@formkit/tempo";

export const DEFAULT_STORE_TIME_ZONE = "America/Havana";

const VALIDATE_TZ_FORMATTER = new Intl.DateTimeFormat("en-US", {
  timeZone: "UTC",
});

export function isValidTimeZone(timeZone) {
  if (typeof timeZone !== "string" || !timeZone.trim()) return false;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone }).format(new Date(0));
    return true;
  } catch {
    return false;
  }
}

export function resolveStoreTimeZone(timeZone, fallback = DEFAULT_STORE_TIME_ZONE) {
  if (isValidTimeZone(timeZone)) {
    return { timeZone: String(timeZone).trim(), source: "store", valid: true };
  }
  return {
    timeZone: isValidTimeZone(fallback) ? fallback : "UTC",
    source: "fallback",
    valid: false,
  };
}

export function nowUTC() {
  return new Date();
}

export function toUTC(value) {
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

export function compareInstants(a, b) {
  const da = toUTC(a);
  const db = toUTC(b);
  if (!da || !db) return null;
  const ta = da.getTime();
  const tb = db.getTime();
  if (ta === tb) return 0;
  return ta < tb ? -1 : 1;
}

function pad2(n) {
  return String(n).padStart(2, "0");
}

export function getStoreDateKey(value, timeZone = DEFAULT_STORE_TIME_ZONE) {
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

export function getStoreParts(value, timeZone = DEFAULT_STORE_TIME_ZONE) {
  const d = toUTC(value);
  if (!d) return null;
  const tz = resolveStoreTimeZone(timeZone).timeZone;
  // Tempo format tokens give store-local parts.
  const iso = tempoFormat({ date: d, format: "YYYY-MM-DDTHH:mm:ss", tz, locale: "en-US" });
  const [datePart, timePart] = iso.split("T");
  const [year, month, day] = datePart.split("-").map(Number);
  const [hour, minute, second] = timePart.split(":").map(Number);
  const weekdayShort = tempoFormat({ date: d, format: "ddd", tz, locale: "en-US" });
  const weekdayMap = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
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

export function formatStoreDate(value, timeZone = DEFAULT_STORE_TIME_ZONE, opts = {}) {
  const d = toUTC(value);
  if (!d) return opts.fallback ?? "—";
  const tz = resolveStoreTimeZone(timeZone).timeZone;
  const locale = opts.locale ?? "es-CU";
  const format = opts.format ?? "medium";
  return tempoFormat({ date: d, format, tz, locale });
}

export function formatStoreDateTime(value, timeZone = DEFAULT_STORE_TIME_ZONE, opts = {}) {
  return formatStoreDate(value, timeZone, {
    locale: opts.locale ?? "es-CU",
    format: opts.format ?? { date: "medium", time: "short" },
    fallback: opts.fallback ?? "—",
  });
}

export function formatStoreTime(value, timeZone = DEFAULT_STORE_TIME_ZONE, opts = {}) {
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
export function getStoreDayRange(anchor, timeZone = DEFAULT_STORE_TIME_ZONE) {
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

export function getStoreWeekRange(anchor, timeZone = DEFAULT_STORE_TIME_ZONE, weekStartsOn = 1) {
  const tz = resolveStoreTimeZone(timeZone).timeZone;
  const d = typeof anchor === "string" && /^\d{4}-\d{2}-\d{2}$/.test(anchor.trim())
    ? tzDate(`${anchor.trim()}T12:00:00`, tz)
    : toUTC(anchor);
  if (!d) return null;
  const parts = getStoreParts(d, tz);
  const day = parts.weekday; // 0=Sun
  const diff = (day - weekStartsOn + 7) % 7;
  const startDateKey = getStoreDateKey(new Date(tzDate(`${parts.dateKey}T00:00:00`, tz).getTime() - diff * 86400000), tz);
  const start = getStoreDayRange(startDateKey, tz);
  const endAnchor = new Date(start.start.getTime() + 6 * 86400000);
  const endDay = getStoreDayRange(getStoreDateKey(endAnchor, tz), tz);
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
export function parseStoreWallDateTime(value, timeZone = DEFAULT_STORE_TIME_ZONE) {
  if (typeof value !== "string") return null;
  const s = value.trim();
  const m = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})(?::(\d{2}))?$/.exec(s);
  if (!m) return null;
  const tz = resolveStoreTimeZone(timeZone).timeZone;
  const isoLocal = `${m[1]}T${m[2]}:${m[3] ?? "00"}`;
  const d = tzDate(isoLocal, tz);
  if (Number.isNaN(d.getTime())) return null;

  // Rechaza horas civiles inexistentes (por ejemplo, el salto DST de primavera)
  // y fechas imposibles que la librería pudiera normalizar silenciosamente.
  const roundTrip = tempoFormat({
    date: d,
    format: "YYYY-MM-DDTHH:mm:ss",
    tz,
    locale: "en-US",
  });
  if (roundTrip !== isoLocal) return null;

  return d;
}

export function validateDateTime(value, kind = "instant") {
  if (kind === "instant") {
    const d = toUTC(value);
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

function toSecondsFromTime(value) {
  if (!value) return null;
  const parts = String(value).split(":").map(Number);
  if (parts.some((n) => !Number.isFinite(n))) return null;
  const [h = 0, m = 0, s = 0] = parts;
  if (h < 0 || h > 23 || m < 0 || m > 59 || s < 0 || s > 59) return null;
  return h * 3600 + m * 60 + s;
}

function normalizeTurns(scheduleEntry) {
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

function getDaySchedule(schedule, weekday, dayName) {
  if (!Array.isArray(schedule)) return null;
  return schedule.find((s) => Number(s?.dia) === weekday || (dayName && String(s?.nombre ?? "").toLowerCase() === dayName)) ?? null;
}

const DAY_NAMES_ES = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];

function buildIntervalsForDay(dateKey, scheduleEntry, tz) {
  const intervals = [];
  const turns = normalizeTurns(scheduleEntry);
  for (const turn of turns) {
    if (!turn.open) continue;
    const start = tzDate(`${dateKey}T${String(turn.apertura).slice(0, 8).padEnd(8, ":00".slice(String(turn.apertura).slice(0,8).length))}`, tz);
    // simpler: build from hh:mm:ss
    const openStr = String(turn.apertura).length === 5 ? `${turn.apertura}:00` : String(turn.apertura).slice(0, 8);
    const closeStr = String(turn.cierre).length === 5 ? `${turn.cierre}:00` : String(turn.cierre).slice(0, 8);
    const startAt = tzDate(`${dateKey}T${openStr}`, tz);
    let endAt = tzDate(`${dateKey}T${closeStr}`, tz);
    if (turn.es_24h) {
      const next = getStoreDayRange(dateKey, tz);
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
      const nextDateKey = getStoreDateKey(new Date(nextRange.end.getTime() + 60 * 60 * 1000), tz);
      endAt = tzDate(`${nextDateKey}T${closeStr}`, tz);
    }
    if (endAt > startAt) intervals.push({ start: startAt, end: endAt, es_24h: false, turn });
  }
  return intervals.sort((a, b) => a.start - b.start);
}

function collectIntervals(schedule, anchorDateKey, tz, dayOffsets) {
  const intervals = [];
  const base = tzDate(`${anchorDateKey}T12:00:00`, tz);
  for (const offsetDays of dayOffsets) {
    const d = new Date(base.getTime() + offsetDays * 86400000);
    const dateKey = getStoreDateKey(d, tz);
    const parts = getStoreParts(d, tz);
    const entry = getDaySchedule(schedule, parts.weekday, DAY_NAMES_ES[parts.weekday]);
    if (!entry) continue;
    intervals.push(...buildIntervalsForDay(dateKey, entry, tz));
  }
  return intervals.sort((a, b) => a.start - b.start);
}

/**
 * Estado de horario en la TZ de la tienda.
 * schedule: array de días (forma RouMenu o adaptada).
 */
export function getScheduleState(schedule, at = nowUTC(), timeZone = DEFAULT_STORE_TIME_ZONE) {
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

export function isOpenAt(schedule, at = nowUTC(), timeZone = DEFAULT_STORE_TIME_ZONE) {
  return getScheduleState(schedule, at, timeZone).isOpen;
}

