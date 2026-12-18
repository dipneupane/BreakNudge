/**
 * Working-hours logic: pure helpers that decide whether reminders should fire
 * right now, and when they next resume. Kept free of any Chrome API so it stays
 * easy to reason about and unit-test.
 *
 * A schedule is `{ enabled, days, slots }` (see `defaults.js`). When `enabled` is
 * false, reminders run any time — every helper here treats that as "always on".
 */

/** Weekday labels, index 0 = Sunday … 6 = Saturday. */
export const WEEKDAYS = Object.freeze([
  { index: 0, short: 'Sun', letter: 'S' },
  { index: 1, short: 'Mon', letter: 'M' },
  { index: 2, short: 'Tue', letter: 'T' },
  { index: 3, short: 'Wed', letter: 'W' },
  { index: 4, short: 'Thu', letter: 'T' },
  { index: 5, short: 'Fri', letter: 'F' },
  { index: 6, short: 'Sat', letter: 'S' },
]);

/** Parse an "HH:MM" 24h string to minutes-since-midnight, or null if malformed. */
export function parseHM(value) {
  const match = /^(\d{1,2}):(\d{2})$/.exec(String(value ?? '').trim());
  if (!match) return null;
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (h < 0 || h > 23 || m < 0 || m > 59) return null;
  return h * 60 + m;
}

/** Format an "HH:MM" string as a localized clock time, e.g. "9:00 AM". */
export function formatHM(value, locale = undefined) {
  const minutes = parseHM(value);
  if (minutes === null) return String(value ?? '');
  const d = new Date(2000, 0, 1, Math.floor(minutes / 60), minutes % 60);
  return d.toLocaleTimeString(locale, { hour: 'numeric', minute: '2-digit' });
}

/** Valid, non-empty slots (`end` strictly after `start`), sorted by start time. */
export function normalizeSlots(slots) {
  return (Array.isArray(slots) ? slots : [])
    .map((slot) => ({ start: parseHM(slot?.start), end: parseHM(slot?.end), raw: slot }))
    .filter((slot) => slot.start !== null && slot.end !== null && slot.end > slot.start)
    .sort((a, b) => a.start - b.start);
}

/**
 * Whether reminders should fire at `date`. True when the schedule is disabled or
 * when `date` falls on an active weekday inside one of the slots.
 * @param {object} schedule
 * @param {Date} [date]
 */
export function isWithinWorkingHours(schedule, date = new Date()) {
  if (!schedule?.enabled) return true;
  const days = Array.isArray(schedule.days) ? schedule.days : [];
  if (!days.includes(date.getDay())) return false;
  const nowMin = date.getHours() * 60 + date.getMinutes();
  return normalizeSlots(schedule.slots).some((slot) => nowMin >= slot.start && nowMin < slot.end);
}

/**
 * The next moment reminders resume, as a Date, or null if none is reachable
 * (schedule enabled but no valid days/slots, or already inside a window).
 * Searches today's remaining slots, then the next 7 days.
 * @param {object} schedule
 * @param {Date} [date]
 */
export function nextWindowStart(schedule, date = new Date()) {
  if (!schedule?.enabled) return null;
  const days = Array.isArray(schedule.days) ? schedule.days : [];
  const slots = normalizeSlots(schedule.slots);
  if (days.length === 0 || slots.length === 0) return null;

  const nowMin = date.getHours() * 60 + date.getMinutes();
  for (let offset = 0; offset <= 7; offset++) {
    const day = new Date(date);
    day.setDate(day.getDate() + offset);
    day.setHours(0, 0, 0, 0);
    if (!days.includes(day.getDay())) continue;
    for (const slot of slots) {
      // Today: only slots that haven't started yet count as "next".
      if (offset === 0 && slot.start <= nowMin) continue;
      return new Date(day.getTime() + slot.start * 60_000);
    }
  }
  return null;
}
