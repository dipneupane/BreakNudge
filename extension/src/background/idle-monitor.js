/**
 * Tracks "sit time" (seconds actively at the keyboard) using `chrome.idle`, and
 * exposes whether the user is currently active so the scheduler can avoid nudging
 * someone who already stepped away.
 *
 * The service worker sleeps, so we can't tick a timer. Instead we bank elapsed
 * active time at every wake-up (idle state change or heartbeat) via `reconcile`.
 */

import { getSettings } from '../shared/settings.js';
import { addActiveSeconds } from '../shared/stats.js';
import { getState, patchState } from '../shared/state.js';
import { createLogger } from '../shared/logger.js';
import { clamp } from '../shared/util.js';

const log = createLogger('idle');

const MIN_DETECTION_SECONDS = 15;
const MAX_DETECTION_SECONDS = 4 * 60 * 60;
const MAX_REASONABLE_GAP_SECONDS = 8 * 60 * 60; // guard against clock jumps / long sleeps

/** The user's "away after N seconds" threshold, clamped to chrome.idle's limits. */
async function awayAfterSeconds() {
  const settings = await getSettings();
  return clamp(settings.idle.awayAfterSeconds, MIN_DETECTION_SECONDS, MAX_DETECTION_SECONDS);
}

/** Apply the user's "away after N seconds" preference to chrome.idle. */
export function applyIdleSettings(settings) {
  const seconds = clamp(
    settings.idle.awayAfterSeconds,
    MIN_DETECTION_SECONDS,
    MAX_DETECTION_SECONDS,
  );
  chrome.idle.setDetectionInterval(seconds);
}

/**
 * Whether the user counts as active right now. Uses the user's own "away after N
 * seconds" threshold — not a fixed 15s — so quietly reading the screen (no key or
 * mouse input for a bit) still counts as active and doesn't cause a due break to
 * be silently skipped.
 */
export async function isActive() {
  const seconds = await awayAfterSeconds();
  const state = await new Promise((resolve) => chrome.idle.queryState(seconds, resolve));
  return state === 'active';
}

/**
 * Bank active seconds accrued since the last reconcile, then record the new status.
 * @param {boolean} nowActive
 */
export async function reconcile(nowActive) {
  const state = await getState();
  const now = Date.now();

  if (!state.idle && state.lastActiveTickAt) {
    const elapsed = Math.round((now - state.lastActiveTickAt) / 1000);
    if (elapsed > 0 && elapsed < MAX_REASONABLE_GAP_SECONDS) {
      await addActiveSeconds(elapsed);
      log.debug('banked active seconds', elapsed);
    }
  }

  await patchState({ idle: !nowActive, lastActiveTickAt: nowActive ? now : 0 });
}

/**
 * Register the idle state listener. `onChange(active)` lets the caller react
 * (e.g. re-evaluate scheduling).
 * @param {(active: boolean) => void} [onChange]
 */
export function registerIdleListener(onChange) {
  chrome.idle.onStateChanged.addListener(async (newState) => {
    const active = newState === 'active';
    await reconcile(active);
    onChange?.(active);
  });
}
