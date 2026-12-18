/**
 * Wraps `chrome.notifications` to show a break nudge with "Take a break" / "Snooze"
 * actions and route the button clicks back to the caller. Keeps a map of the
 * in-flight notification ids to the break kind that created them.
 */

import { SNOOZE_MINUTES } from '../shared/constants.js';
import { getRoutine } from '../shared/break-content.js';
import { randomMessage } from '../shared/break-messages.js';
import { createLogger } from '../shared/logger.js';

const log = createLogger('notifications');
const ICON = chrome.runtime.getURL('src/assets/icons/icon-128.png');

/** notificationId -> BreakKind for click routing. */
const pending = new Map();

const BUTTON = { TAKE: 0, SNOOZE: 1 };

/**
 * Show a nudge for a break kind.
 * @param {string} kind BreakKind value
 * @param {{ silent?: boolean }} [options]
 */
export async function showBreakNudge(kind, { silent = true } = {}) {
  const routine = getRoutine(kind);
  const id = `breaknudge:${kind}:${Date.now()}`;
  pending.set(id, kind);

  await chrome.notifications.create(id, {
    type: 'basic',
    iconUrl: ICON,
    title: `${routine.emoji}  ${routine.title}`,
    message: randomMessage(kind),
    priority: 1,
    silent,
    requireInteraction: false,
    buttons: [{ title: 'Take a break' }, { title: `Snooze ${SNOOZE_MINUTES} min` }],
  });
  log.debug('nudge shown', { kind, id });
}

/**
 * Register click routing. Call once from the service worker. Clicking the body or
 * "Take a break" takes it; the second button snoozes; dismissing the nudge (the OS
 * close/X) counts as a skip — the reminder simply returns at its next interval.
 * @param {{
 *   onTake: (kind: string) => void,
 *   onSnooze: (kind: string) => void,
 *   onSkip: (kind: string) => void,
 * }} handlers
 */
export function registerNotificationHandlers({ onTake, onSnooze, onSkip }) {
  chrome.notifications.onClicked.addListener((id) => {
    const kind = pending.get(id);
    if (!kind) return;
    pending.delete(id);
    chrome.notifications.clear(id);
    onTake(kind);
  });

  chrome.notifications.onButtonClicked.addListener((id, buttonIndex) => {
    const kind = pending.get(id);
    if (!kind) return;
    pending.delete(id);
    chrome.notifications.clear(id);
    if (buttonIndex === BUTTON.SNOOZE) onSnooze(kind);
    else onTake(kind);
  });

  // If the id is still pending here, no button handled it — the user dismissed it.
  chrome.notifications.onClosed.addListener((id, byUser) => {
    const kind = pending.get(id);
    if (!kind) return;
    pending.delete(id);
    if (byUser) onSkip?.(kind);
  });
}
