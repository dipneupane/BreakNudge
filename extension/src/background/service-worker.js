/**
 * BreakNudge service worker (MV3 background, ES module).
 *
 * This file is the composition root: it owns no business logic of its own, it just
 * wires the focused modules together and dispatches Chrome events to them.
 *
 *   alarms ──▶ break-scheduler ─┐
 *                                ├─▶ nudge (notification) ──▶ break-window
 *   idle ────▶ idle-monitor ────┘
 */

import { AlarmName, MessageType, NotifyStyle, StorageKey } from '../shared/constants.js';
import { DEFAULT_SETTINGS } from '../shared/defaults.js';
import { createLogger, setDebugEnabled } from '../shared/logger.js';
import { onMessage } from '../shared/messaging.js';
import { getSettings, onSettingsChanged } from '../shared/settings.js';
import { isWithinWorkingHours } from '../shared/schedule.js';
import { getState, patchState } from '../shared/state.js';
import * as stats from '../shared/stats.js';
import * as storage from '../shared/storage.js';

import { openBreakWindow } from './break-window.js';
import { registerNotificationHandlers, showBreakNudge } from './notification-manager.js';
import { applyIdleSettings, isActive, reconcile, registerIdleListener } from './idle-monitor.js';
import {
  alarmToBreakKind,
  getNextBreak,
  isSnoozeAlarm,
  reschedule,
  scheduleSnooze,
} from './break-scheduler.js';
import * as pomodoro from './pomodoro.js';

const log = createLogger('sw');

const HEARTBEAT_MINUTES = 5;
const ROLLOVER_MINUTES = 30;

// ---------------------------------------------------------------------------
// Break triggering
// ---------------------------------------------------------------------------

/**
 * Announce a break using the user's global notification style: a lightweight
 * notification, or opening the full break screen straight away.
 */
async function nudge(kind) {
  const settings = await getSettings();
  if (settings.notify.style === NotifyStyle.WINDOW) {
    await openBreakWindow(kind);
    return;
  }
  await showBreakNudge(kind, { silent: !settings.notifications.sound });
}

/** Immediately open the break screen (used when the user opts in). */
async function takeBreak(kind) {
  await openBreakWindow(kind);
}

/** Show what a given style looks like, without recording stats or cooldowns. */
async function previewBreak(kind, style) {
  if (style === NotifyStyle.WINDOW) {
    await openBreakWindow(kind, { preview: true });
    return;
  }
  const settings = await getSettings();
  await showBreakNudge(kind, { silent: !settings.notifications.sound });
}

// ---------------------------------------------------------------------------
// Lifecycle
// ---------------------------------------------------------------------------

/** Ensure defaults exist, apply prefs, and (re)build all alarms. */
async function bootstrap() {
  const settings = await getSettings();
  setDebugEnabled(settings.debug);

  // Persist defaults on first run so the options page reflects real values.
  if ((await storage.get(StorageKey.SETTINGS)) === undefined) {
    await storage.set(StorageKey.SETTINGS, DEFAULT_SETTINGS);
  }

  applyIdleSettings(settings);
  await stats.ensureToday();
  await reconcile(await isActive());
  await pomodoro.reconcile();

  const state = await getState();
  await reschedule(settings, state);

  chrome.alarms.create(AlarmName.HEARTBEAT, {
    delayInMinutes: HEARTBEAT_MINUTES,
    periodInMinutes: HEARTBEAT_MINUTES,
  });
  chrome.alarms.create(AlarmName.DAILY_ROLLOVER, {
    delayInMinutes: ROLLOVER_MINUTES,
    periodInMinutes: ROLLOVER_MINUTES,
  });

  log.info('bootstrapped', { enabled: settings.enabled, paused: state.paused });
}

chrome.runtime.onInstalled.addListener(bootstrap);
chrome.runtime.onStartup.addListener(bootstrap);

// ---------------------------------------------------------------------------
// Alarm dispatch
// ---------------------------------------------------------------------------

chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name === AlarmName.HEARTBEAT) {
    await reconcile(await isActive());
    await stats.ensureToday();
    return;
  }
  if (alarm.name === AlarmName.DAILY_ROLLOVER) {
    await stats.ensureToday();
    return;
  }
  if (alarm.name === AlarmName.POMODORO) {
    await pomodoro.onPhaseEnd();
    return;
  }

  const kind = alarmToBreakKind(alarm.name);
  if (!kind) return;

  const settings = await getSettings();
  const state = await getState();
  if (!settings.enabled || state.paused) return;

  // A running Pomodoro session owns the rhythm — its breaks replace interval nudges.
  if (pomodoro.isSessionActive(state.pomodoro)) {
    log.debug('skipping nudge — Pomodoro session active', { kind });
    return;
  }

  // Outside the user's working hours, stay quiet (applies to snoozes too — a
  // reminder shouldn't resurface after hours).
  if (!isWithinWorkingHours(settings.schedule)) {
    log.debug('skipping nudge — outside working hours', { kind });
    return;
  }

  // Don't nudge someone who is already away (unless it's a snooze they asked for).
  if (!isSnoozeAlarm(alarm.name) && !(await isActive())) {
    log.debug('skipping nudge — user is idle', { kind });
    return;
  }

  await nudge(kind);
});

// ---------------------------------------------------------------------------
// Notification button routing
// ---------------------------------------------------------------------------

registerNotificationHandlers({
  onTake: (kind) => takeBreak(kind),
  onSnooze: async (kind) => {
    await stats.recordSnooze();
    scheduleSnooze(kind);
  },
  onSkip: () => stats.recordSkip(),
});

// ---------------------------------------------------------------------------
// Idle handling
// ---------------------------------------------------------------------------

registerIdleListener((active) => log.debug('idle state changed', { active }));

// ---------------------------------------------------------------------------
// Settings changes → re-apply everything that depends on them
// ---------------------------------------------------------------------------

onSettingsChanged(async (settings) => {
  setDebugEnabled(settings.debug);
  applyIdleSettings(settings);
  await reschedule(settings, await getState());
  log.debug('settings applied');
});

// ---------------------------------------------------------------------------
// Messages from content script + UI pages
// ---------------------------------------------------------------------------

onMessage(async (message) => {
  switch (message?.type) {
    case MessageType.TAKE_BREAK_NOW:
      await takeBreak(message.kind);
      return { ok: true };

    case MessageType.PREVIEW_BREAK:
      await previewBreak(message.kind, message.style);
      return { ok: true };

    case MessageType.SNOOZE_BREAK:
      await stats.recordSnooze();
      scheduleSnooze(message.kind, message.minutes);
      return { ok: true };

    case MessageType.SKIP_BREAK:
      // Skip = dismiss this occurrence; the periodic alarm brings the next one.
      await stats.recordSkip();
      return { ok: true };

    case MessageType.BREAK_COMPLETED:
      await stats.recordBreakTaken(message.kind);
      return { ok: true };

    case MessageType.TOGGLE_PAUSE: {
      const next = await patchState({ paused: Boolean(message.paused) });
      await reschedule(await getSettings(), next);
      return { ok: true, paused: next.paused };
    }

    case MessageType.POMODORO_START:
      await pomodoro.start();
      return { ok: true };

    case MessageType.POMODORO_STOP:
      await pomodoro.stop();
      return { ok: true };

    case MessageType.POMODORO_SKIP:
      await pomodoro.skip();
      return { ok: true };

    case MessageType.POMODORO_CONTINUE:
      await pomodoro.continuePending();
      return { ok: true };

    case MessageType.GET_STATUS:
      return {
        settings: await getSettings(),
        stats: await stats.getStats(),
        state: await getState(),
        nextBreak: await getNextBreak(),
        active: await isActive(),
      };

    default:
      return undefined;
  }
});
