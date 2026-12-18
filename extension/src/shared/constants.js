/** Central, dependency-free constants shared across the service worker and UI pages. */

export const APP_NAME = 'BreakNudge';

/** Top-level keys inside `chrome.storage.local`. */
export const StorageKey = Object.freeze({
  SETTINGS: 'settings',
  STATS: 'stats',
  STATE: 'state',
});

/** `chrome.alarms` names. Namespaced to avoid collisions with other code. */
export const AlarmName = Object.freeze({
  EYE_STRETCH_BREAK: 'breaknudge:eye-stretch-break',
  HYDRATION: 'breaknudge:hydration',
  DAILY_ROLLOVER: 'breaknudge:daily-rollover',
  HEARTBEAT: 'breaknudge:heartbeat',
  /** One-shot alarm that ends the current Pomodoro phase. */
  POMODORO: 'breaknudge:pomodoro',
});

/** Break-timer alarms (excludes housekeeping alarms like rollover/heartbeat). */
export const BREAK_ALARMS = Object.freeze([AlarmName.EYE_STRETCH_BREAK, AlarmName.HYDRATION]);

/** `chrome.runtime` message types (the `type` field on every message). */
export const MessageType = Object.freeze({
  TAKE_BREAK_NOW: 'take-break-now',
  SNOOZE_BREAK: 'snooze-break',
  SKIP_BREAK: 'skip-break',
  BREAK_COMPLETED: 'break-completed',
  TOGGLE_PAUSE: 'toggle-pause',
  GET_STATUS: 'get-status',
  PREVIEW_BREAK: 'preview-break',
  /** Pomodoro controls. */
  POMODORO_START: 'pomodoro-start',
  POMODORO_STOP: 'pomodoro-stop',
  POMODORO_SKIP: 'pomodoro-skip',
  POMODORO_CONTINUE: 'pomodoro-continue',
});

/** Pomodoro phases. `IDLE` means no session is running. */
export const PomodoroPhase = Object.freeze({
  IDLE: 'idle',
  FOCUS: 'focus',
  SHORT_BREAK: 'short-break',
  LONG_BREAK: 'long-break',
});

/** Default snooze length, in minutes, for the "Snooze" action everywhere. */
export const SNOOZE_MINUTES = 5;

/** How a break announces itself. Chosen globally on the options page. */
export const NotifyStyle = Object.freeze({
  /** A lightweight OS notification with Take / Snooze buttons. */
  NOTIFICATION: 'notification',
  /** Skip the notification and open the full break screen immediately. */
  WINDOW: 'window',
});

/** Kinds of break the extension can trigger. Drives copy, icon, and stats buckets. */
export const BreakKind = Object.freeze({
  /** Combined eye rest (20-20-20) + a short stretch. */
  EYE_STRETCH: 'eye-stretch',
  /** Drink-water reminder. */
  HYDRATION: 'hydration',
});

/** How long, by default, a break screen lasts per kind (seconds). */
export const BREAK_DURATION_SECONDS = Object.freeze({
  [BreakKind.EYE_STRETCH]: 40,
  [BreakKind.HYDRATION]: 15,
});

/** Maps a break kind to its settings sub-object key (e.g. for interval/duration). */
export const BREAK_SETTINGS_KEY = Object.freeze({
  [BreakKind.EYE_STRETCH]: 'eyeStretch',
  [BreakKind.HYDRATION]: 'hydration',
});

/** Bounds a configurable break length is clamped to (seconds). */
export const MIN_BREAK_SECONDS = 5;
export const MAX_BREAK_SECONDS = 3600;

/** How many daily summaries to retain for the weekly report. */
export const HISTORY_RETENTION_DAYS = 30;
