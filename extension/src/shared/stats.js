/**
 * Daily "sit time" + break stats, with automatic rollover at local midnight and a
 * rolling history window that powers the weekly health report.
 */

import { HISTORY_RETENTION_DAYS, StorageKey } from './constants.js';
import { DEFAULT_STATS } from './defaults.js';
import * as storage from './storage.js';
import { mergeDefaults, todayKey } from './util.js';

function withDefaults(partial) {
  return mergeDefaults(DEFAULT_STATS, partial ?? {});
}

/** @returns {Promise<typeof DEFAULT_STATS>} */
export async function getStats() {
  return withDefaults(await storage.get(StorageKey.STATS));
}

/**
 * Return today's stats, rolling the previous day into `history` if the date changed.
 * All mutators funnel through here so a day boundary is never missed.
 */
export async function ensureToday(now = new Date()) {
  const key = todayKey(now);
  return storage.update(StorageKey.STATS, DEFAULT_STATS, (stats) => {
    const s = withDefaults(stats);
    if (s.date === key) return s;

    // First run, or a new day: archive the finished day (if any) and reset counters.
    if (s.date) {
      s.history.unshift({
        date: s.date,
        activeSeconds: s.activeSeconds,
        breaksTaken: s.breaksTaken,
        breaksSnoozed: s.breaksSnoozed,
        breaksSkipped: s.breaksSkipped,
        pomodorosCompleted: s.pomodorosCompleted,
      });
      s.history = s.history.slice(0, HISTORY_RETENTION_DAYS);
    }
    s.date = key;
    s.activeSeconds = 0;
    s.breaksTaken = { ...DEFAULT_STATS.breaksTaken };
    s.breaksSnoozed = 0;
    s.breaksSkipped = 0;
    s.pomodorosCompleted = 0;
    return s;
  });
}

/** Record that a break of `kind` was completed. */
export async function recordBreakTaken(kind, now = new Date()) {
  await ensureToday(now);
  return storage.update(StorageKey.STATS, DEFAULT_STATS, (stats) => {
    const s = withDefaults(stats);
    s.breaksTaken[kind] = (s.breaksTaken[kind] ?? 0) + 1;
    return s;
  });
}

/** Record that a nudge was snoozed (user asked to be reminded again shortly). */
export async function recordSnooze(now = new Date()) {
  await ensureToday(now);
  return storage.update(StorageKey.STATS, DEFAULT_STATS, (stats) => {
    const s = withDefaults(stats);
    s.breaksSnoozed += 1;
    return s;
  });
}

/** Record that a nudge was skipped (dismissed until the next scheduled reminder). */
export async function recordSkip(now = new Date()) {
  await ensureToday(now);
  return storage.update(StorageKey.STATS, DEFAULT_STATS, (stats) => {
    const s = withDefaults(stats);
    s.breaksSkipped += 1;
    return s;
  });
}

/** Record that a Pomodoro focus block was completed. */
export async function recordPomodoro(now = new Date()) {
  await ensureToday(now);
  return storage.update(StorageKey.STATS, DEFAULT_STATS, (stats) => {
    const s = withDefaults(stats);
    s.pomodorosCompleted = (s.pomodorosCompleted ?? 0) + 1;
    return s;
  });
}

/** Add active ("sit") seconds to today's total. */
export async function addActiveSeconds(seconds, now = new Date()) {
  if (seconds <= 0) return;
  await ensureToday(now);
  await storage.update(StorageKey.STATS, DEFAULT_STATS, (stats) => {
    const s = withDefaults(stats);
    s.activeSeconds += seconds;
    return s;
  });
}

/** Sum a per-kind `breaksTaken` map into a single count. */
export function sumBreaks(breaksTaken) {
  return Object.values(breaksTaken ?? {}).reduce((a, b) => a + b, 0);
}

/** Flatten one raw day record (today or an archived entry) into report shape. */
function normalizeDay(raw, todayDate) {
  const taken = sumBreaks(raw.breaksTaken);
  const skipped = raw.breaksSkipped ?? 0;
  return {
    date: raw.date,
    isToday: raw.date === todayDate,
    activeSeconds: raw.activeSeconds ?? 0,
    breaksTaken: raw.breaksTaken ?? {},
    breaks: taken,
    snoozed: raw.breaksSnoozed ?? 0,
    skipped,
    pomodoros: raw.pomodorosCompleted ?? 0,
    // Follow-through: of the breaks you engaged with, how many you actually took.
    followThrough: taken + skipped > 0 ? taken / (taken + skipped) : null,
  };
}

/** Consecutive most-recent days with at least one break taken (a leading break-less
 * "today" doesn't end the streak — you may simply not have hit a break yet). */
function currentStreak(daysNewestFirst) {
  let streak = 0;
  let started = false;
  for (const day of daysNewestFirst) {
    if (!started) {
      if (day.breaks > 0) {
        started = true;
        streak = 1;
      }
      continue;
    }
    if (day.breaks > 0) streak += 1;
    else break;
  }
  return streak;
}

/**
 * Build the dashboard report from today + history: a chronological per-day series
 * plus roll-up totals, averages, and highlighted records.
 * @param {number} [rangeDays] How many recent days to include (default 14).
 */
export async function getReport(rangeDays = 14) {
  const stats = await getStats();
  const today = {
    date: stats.date,
    activeSeconds: stats.activeSeconds,
    breaksTaken: stats.breaksTaken,
    breaksSnoozed: stats.breaksSnoozed,
    breaksSkipped: stats.breaksSkipped,
    pomodorosCompleted: stats.pomodorosCompleted,
  };

  // Newest-first, de-duped by date (guards against a double-archived day).
  const seen = new Set();
  const newestFirst = [today, ...stats.history]
    .filter((d) => d.date && !seen.has(d.date) && seen.add(d.date))
    .slice(0, rangeDays)
    .map((d) => normalizeDay(d, stats.date));

  const tracked = newestFirst.filter((d) => d.activeSeconds > 0 || d.breaks > 0 || d.pomodoros > 0);
  const totals = {
    activeSeconds: newestFirst.reduce((sum, d) => sum + d.activeSeconds, 0),
    breaks: newestFirst.reduce((sum, d) => sum + d.breaks, 0),
    snoozed: newestFirst.reduce((sum, d) => sum + d.snoozed, 0),
    skipped: newestFirst.reduce((sum, d) => sum + d.skipped, 0),
    pomodoros: newestFirst.reduce((sum, d) => sum + d.pomodoros, 0),
    daysTracked: tracked.length,
  };

  const takenPlusSkipped = totals.breaks + totals.skipped;
  const highlights = {
    currentStreak: currentStreak(newestFirst),
    followThrough: takenPlusSkipped > 0 ? totals.breaks / takenPlusSkipped : null,
    avgActiveSeconds: tracked.length ? Math.round(totals.activeSeconds / tracked.length) : 0,
    bestBreakDay: pickMax(tracked, (d) => d.breaks),
    longestSitDay: pickMax(tracked, (d) => d.activeSeconds),
  };

  return { rangeDays, days: newestFirst.reverse(), totals, highlights };
}

/** Return the element with the greatest `score`, or null for an empty list. */
function pickMax(list, score) {
  let best = null;
  for (const item of list) {
    if (best === null || score(item) > score(best)) best = item;
  }
  return best && score(best) > 0 ? best : null;
}
