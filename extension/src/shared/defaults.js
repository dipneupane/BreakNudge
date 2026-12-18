/**
 * Default shapes for every persisted store. Everything the rest of the code reads
 * is guaranteed present here, so features can add fields without migration code —
 * `mergeDefaults` fills gaps for existing users on the next read.
 */

import { BreakKind, BREAK_DURATION_SECONDS, NotifyStyle } from './constants.js';

/** User-configurable settings. */
export const DEFAULT_SETTINGS = Object.freeze({
  /** Master switch. When false, no breaks are scheduled or triggered. */
  enabled: true,

  /**
   * How every reminder announces itself (a single global behavior, applied to all
   * features — set on the General & behavior page):
   *  - `style` (see NotifyStyle): a quick OS notification, or the full-screen break
   *    window opened immediately.
   *  - `enforce`: when true, the break window hides Skip so the break must be waited
   *    out. Only meaningful for the WINDOW style (notifications are always
   *    dismissible). Previews are never enforced.
   */
  notify: { style: NotifyStyle.NOTIFICATION, enforce: false },

  /**
   * Combined eye rest (20-20-20) + a short stretch.
   *  - `intervalMinutes`: how often to nudge.
   *  - `durationSeconds`: how long the break screen runs before it auto-closes.
   */
  eyeStretch: {
    enabled: true,
    intervalMinutes: 20,
    durationSeconds: BREAK_DURATION_SECONDS[BreakKind.EYE_STRETCH],
  },

  /** Drink-water reminder. */
  hydration: {
    enabled: true,
    intervalMinutes: 60,
    durationSeconds: BREAK_DURATION_SECONDS[BreakKind.HYDRATION],
  },

  /**
   * Working hours. When `enabled`, reminders only fire on the selected weekdays
   * and inside one of the time `slots`; outside them the extension stays quiet.
   * When disabled (the default), reminders run any time you're active.
   *  - `days`: active weekdays, 0 = Sunday … 6 = Saturday.
   *  - `slots`: ordered `{ start, end }` windows, each a 24h "HH:MM" local time.
   */
  schedule: {
    enabled: false,
    days: [1, 2, 3, 4, 5],
    slots: [{ start: '09:00', end: '17:00' }],
  },

  /**
   * Pomodoro focus timer. A manually started work/break cycle: focus for
   * `focusMinutes`, then a short break, and a long break after every
   * `longBreakEvery` focus blocks. While a session runs, the regular interval
   * reminders stay quiet — the Pomodoro breaks cover resting.
   *  - `autoStart`: when true, each phase begins the next automatically; when
   *    false, the session waits for you to start the next phase.
   */
  pomodoro: {
    enabled: true,
    focusMinutes: 25,
    shortBreakMinutes: 5,
    longBreakMinutes: 15,
    longBreakEvery: 4,
    autoStart: true,
  },

  /** Idle handling. */
  idle: {
    /** Seconds of no input before we consider the user "away" and pause timers. */
    awayAfterSeconds: 300,
  },

  notifications: {
    /** Play the OS notification sound. */
    sound: false,
  },

  /** Verbose logging in the console (also toggled from the options page). */
  debug: false,
});

/** Empty per-break-kind counter map, e.g. `{ 'eye-stretch': 0, hydration: 0 }`. */
function emptyBreakCounts() {
  return Object.fromEntries(Object.values(BreakKind).map((kind) => [kind, 0]));
}

/** Today's rolling stats, reset at local midnight. */
export const DEFAULT_STATS = Object.freeze({
  /** Local date (YYYY-MM-DD) these numbers belong to; null before first use. */
  date: null,
  /** "Sit time": seconds the user was actively at the keyboard today. */
  activeSeconds: 0,
  /** Count of breaks actually taken, per kind. */
  breaksTaken: emptyBreakCounts(),
  /** Count of nudges snoozed (asked to be reminded again shortly). */
  breaksSnoozed: 0,
  /** Count of nudges skipped (dismissed until the next scheduled reminder). */
  breaksSkipped: 0,
  /** Count of Pomodoro focus blocks completed today. */
  pomodorosCompleted: 0,
  /** Rolling per-day summaries for the weekly report (see HISTORY_RETENTION_DAYS). */
  history: [],
});

/** Transient runtime state (not user-facing settings). */
export const DEFAULT_STATE = Object.freeze({
  /** Manually paused from the popup. */
  paused: false,
  /** Epoch ms the active-time accounting was last reconciled. */
  lastActiveTickAt: 0,
  /** Whether the user is currently idle/away per chrome.idle. */
  idle: false,

  /**
   * Live Pomodoro session (transient). `phase` is 'idle' when no session runs.
   *  - `pending`: when auto-start is off, the phase waiting to be started next.
   *  - `phaseEndsAt`: epoch ms the running phase ends (0 when idle/pending).
   *  - `completedInCycle`: focus blocks finished in the current long-break cycle.
   */
  pomodoro: {
    phase: 'idle',
    pending: null,
    phaseEndsAt: 0,
    phaseStartedAt: 0,
    completedInCycle: 0,
  },
});
