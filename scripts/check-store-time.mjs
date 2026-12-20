import assert from "node:assert/strict";
import { tzDate } from "@formkit/tempo";
import {
  getStoreDayRange,
  getStoreWeekRange,
  parseStoreWallDateTime,
} from "../src/lib/time/index.ts";

const zone = "America/New_York";

assert.equal(
  parseStoreWallDateTime("2026-03-08T02:30", zone),
  null,
  "A civil time skipped by the spring DST transition must be rejected.",
);
const debugValid = tzDate("2026-03-08T03:30:00", zone);
console.log("DST debug", debugValid.toISOString(), new Intl.DateTimeFormat("en-CA", { timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" }).format(debugValid));
assert.ok(
  parseStoreWallDateTime("2026-03-08T03:30", zone),
  "A valid civil time after the spring DST transition must parse.",
);

const springDay = getStoreDayRange("2026-03-08", zone);
assert.ok(springDay);
assert.equal(
  (Date.parse(springDay.endUtc) - Date.parse(springDay.startUtc)) / 3_600_000,
  23,
  "The spring transition day must contain 23 elapsed hours.",
);

const fallDay = getStoreDayRange("2026-11-01", zone);
assert.ok(fallDay);
assert.equal(
  (Date.parse(fallDay.endUtc) - Date.parse(fallDay.startUtc)) / 3_600_000,
  25,
  "The fall transition day must contain 25 elapsed hours.",
);

const springWeek = getStoreWeekRange("2026-03-08", zone, 1);
assert.ok(springWeek);
assert.equal(
  (Date.parse(springWeek.endUtc) - Date.parse(springWeek.startUtc)) / 3_600_000,
  167,
  "A Monday-to-Monday week containing spring DST must contain 167 elapsed hours.",
);

console.log("Store timezone/DST regression checks passed.");
