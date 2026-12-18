/**
 * Pomodoro session controller. Owns the focus/break cycle and its single one-shot
 * `chrome.alarms` timer (the source of truth for timing, so it survives the service
 * worker sleeping). Break phases open the shared break window as a visual countdown;
 * focus phases run quietly. The pure rules live in `shared/pomodoro.js`.
 */

import { AlarmName, PomodoroPhase } from '../shared/constants.js';
import { createLogger } from '../shared/logger.js';
import { getSettings } from '../shared/settings.js';
import { getState, patchState } from '../shared/state.js';
import * as stats from '../shared/stats.js';
import {
  isBreakPhase,
  phaseDurationSeconds,
  phaseLabel,
  planNextPhase,
} from '../shared/pomodoro.js';

import { closeBreakWindow, openBreakWindow } from './break-window.js';

const log = createLogger('pomodoro');
const ICON = chrome.runtime.getURL('src/assets/icons/icon-128.png');

/** Whether a session is active (a phase is running or a next phase is pending). */
export function isSessionActive(pomodoro) {
  return pomodoro.phase !== PomodoroPhase.IDLE || pomodoro.pending != null;
}

/** Persist a partial update to the pomodoro slice of state. */
function update(patch) {
  return patchState({ pomodoro: patch });
}

/** Fire a lightweight, silent transition notification (own id, replaces prior). */
function notify(title, message) {
  try {
    chrome.notifications.create(AlarmName.POMODORO, {
      type: 'basic',
      iconUrl: ICON,
      title,
      message,
      priority: 1,
      silent: true,
    });
  } catch (error) {
    log.warn('notification failed', error);
  }
}

/** Begin a phase now: set state, arm the alarm, and show/close the break window. */
async function beginPhase(phase, completedInCycle) {
  const settings = await getSettings();
  const seconds = phaseDurationSeconds(phase, settings);
  const now = Date.now();
  const phaseEndsAt = now + seconds * 1000;

  await update({ phase, pending: null, phaseStartedAt: now, phaseEndsAt, completedInCycle });
  chrome.alarms.create(AlarmName.POMODORO, { when: phaseEndsAt });

  if (isBreakPhase(phase)) {
    await openBreakWindow(null, { pomodoro: { phase, seconds } });
  } else {
    await closeBreakWindow();
    notify('Focus time', `Block ${completedInCycle + 1} — back to it.`);
  }
  log.debug('phase begin', { phase, seconds, completedInCycle });
}

/**
 * Move on from the phase that just ended.
 * @param {string} endedPhase
 * @param {number} completedInCycle
 * @param {boolean} record Whether to credit a completed focus block (natural end only).
 */
async function advance(endedPhase, completedInCycle, record) {
  const settings = await getSettings();
  if (record && endedPhase === PomodoroPhase.FOCUS) await stats.recordPomodoro();

  const next = planNextPhase(endedPhase, completedInCycle, settings);

  if (settings.pomodoro.autoStart) {
    await beginPhase(next.phase, next.completedInCycle);
    return;
  }

  // Auto-start off: wait for the user to start the next phase from the popup.
  await chrome.alarms.clear(AlarmName.POMODORO);
  await update({
    phase: PomodoroPhase.IDLE,
    pending: next.phase,
    phaseEndsAt: 0,
    phaseStartedAt: 0,
    completedInCycle: next.completedInCycle,
  });
  await closeBreakWindow();
  notify(`Time for your ${phaseLabel(next.phase).toLowerCase()}`, 'Open BreakNudge to start it.');
}

// ---------------------------------------------------------------------------
// Public controls (wired to messages in the service worker)
// ---------------------------------------------------------------------------

/** Start a fresh session at the first focus block. */
export async function start() {
  await beginPhase(PomodoroPhase.FOCUS, 0);
}

/** Stop the session entirely and clear its window/alarm. */
export async function stop() {
  await chrome.alarms.clear(AlarmName.POMODORO);
  await update({
    phase: PomodoroPhase.IDLE,
    pending: null,
    phaseEndsAt: 0,
    phaseStartedAt: 0,
    completedInCycle: 0,
  });
  await closeBreakWindow();
}

/** Skip the current (or pending) phase and move to the next — without crediting it. */
export async function skip() {
  const { pomodoro } = await getState();
  if (pomodoro.phase !== PomodoroPhase.IDLE) {
    await chrome.alarms.clear(AlarmName.POMODORO);
    await advance(pomodoro.phase, pomodoro.completedInCycle, false);
  } else if (pomodoro.pending) {
    // Skip the pending phase: jump to whatever would follow it.
    await advance(pomodoro.pending, pomodoro.completedInCycle, false);
  }
}

/** Start the pending phase (used when auto-start is off). */
export async function continuePending() {
  const { pomodoro } = await getState();
  if (pomodoro.pending) await beginPhase(pomodoro.pending, pomodoro.completedInCycle);
}

/** Called when the phase-end alarm fires: advance to the next phase. */
export async function onPhaseEnd() {
  const { pomodoro } = await getState();
  if (pomodoro.phase === PomodoroPhase.IDLE) return;
  await advance(pomodoro.phase, pomodoro.completedInCycle, true);
}

/**
 * Recover a session after the service worker restarts: if the running phase already
 * ended while asleep, advance; otherwise re-arm the alarm (and re-open the break
 * window for a still-running break).
 */
export async function reconcile() {
  const { pomodoro } = await getState();
  if (pomodoro.phase === PomodoroPhase.IDLE || !pomodoro.phaseEndsAt) return;

  const now = Date.now();
  if (now >= pomodoro.phaseEndsAt) {
    await advance(pomodoro.phase, pomodoro.completedInCycle, true);
    return;
  }
  chrome.alarms.create(AlarmName.POMODORO, { when: pomodoro.phaseEndsAt });
  if (isBreakPhase(pomodoro.phase)) {
    const seconds = Math.round((pomodoro.phaseEndsAt - now) / 1000);
    await openBreakWindow(null, { pomodoro: { phase: pomodoro.phase, seconds } });
  }
}
