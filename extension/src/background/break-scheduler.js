/**
 * Owns the `chrome.alarms` that drive time-based breaks. Given the current settings
 * and runtime state, it (re)creates one repeating alarm per enabled break type.
 */

import { AlarmName, BREAK_ALARMS, BreakKind, SNOOZE_MINUTES } from '../shared/constants.js';
import { createLogger } from '../shared/logger.js';
import { clamp } from '../shared/util.js';

const log = createLogger('scheduler');

/** Maps a break-timer alarm name to its BreakKind and settings sub-object key. */
const ALARM_CONFIG = [
  { alarm: AlarmName.EYE_STRETCH_BREAK, kind: BreakKind.EYE_STRETCH, settingsKey: 'eyeStretch' },
  { alarm: AlarmName.HYDRATION, kind: BreakKind.HYDRATION, settingsKey: 'hydration' },
];

/** One-shot snooze alarms are named `breaknudge:snooze:<kind>`. */
const SNOOZE_PREFIX = 'breaknudge:snooze:';

/** Resolve an alarm name to the break kind it should trigger, or null. */
export function alarmToBreakKind(alarmName) {
  if (alarmName.startsWith(SNOOZE_PREFIX)) return alarmName.slice(SNOOZE_PREFIX.length);
  return ALARM_CONFIG.find((c) => c.alarm === alarmName)?.kind ?? null;
}

/** Re-nudge for `kind` after `minutes` (default SNOOZE_MINUTES) via a one-shot alarm. */
export function scheduleSnooze(kind, minutes = SNOOZE_MINUTES) {
  chrome.alarms.create(`${SNOOZE_PREFIX}${kind}`, { delayInMinutes: clamp(minutes, 1, 60) });
  log.debug('snoozed', { kind, minutes });
}

/** Whether an alarm is a one-shot snooze (so it is not re-created after firing). */
export function isSnoozeAlarm(alarmName) {
  return alarmName.startsWith(SNOOZE_PREFIX);
}

/** Clear only the break-timer alarms (leaves housekeeping alarms intact). */
export async function clearBreakAlarms() {
  await Promise.all(BREAK_ALARMS.map((name) => chrome.alarms.clear(name)));
}

/**
 * Rebuild all break-timer alarms from scratch. Called on install, on settings
 * change, and on pause/resume.
 * @param {object} settings
 * @param {{ paused: boolean }} state
 */
export async function reschedule(settings, state) {
  await clearBreakAlarms();

  if (!settings.enabled || state.paused) {
    log.debug('scheduling skipped', { enabled: settings.enabled, paused: state.paused });
    return;
  }

  for (const { alarm, settingsKey } of ALARM_CONFIG) {
    const cfg = settings[settingsKey];
    if (!cfg?.enabled) continue;
    const minutes = clamp(cfg.intervalMinutes, 1, 24 * 60);
    chrome.alarms.create(alarm, { delayInMinutes: minutes, periodInMinutes: minutes });
    log.debug('alarm scheduled', { alarm, minutes });
  }
}

/**
 * The soonest upcoming break, for the popup countdown.
 * @returns {Promise<{ kind: string, scheduledTime: number } | null>}
 */
export async function getNextBreak() {
  const alarms = await chrome.alarms.getAll();
  const upcoming = alarms
    .map((a) => ({ kind: alarmToBreakKind(a.name), scheduledTime: a.scheduledTime }))
    .filter((a) => a.kind !== null)
    .sort((a, b) => a.scheduledTime - b.scheduledTime);
  return upcoming[0] ?? null;
}
