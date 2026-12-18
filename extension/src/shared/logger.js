/**
 * Tiny namespaced logger. `debug()` output is gated behind a runtime flag so the
 * console stays quiet in production but can be turned on from the options page.
 */

import { APP_NAME } from './constants.js';

let debugEnabled = false;

/** Toggle verbose `debug()` output globally (wired to settings.debug). */
export function setDebugEnabled(value) {
  debugEnabled = Boolean(value);
}

const badge = [
  `%c${APP_NAME}%c`,
  'background:#4f46e5;color:#fff;border-radius:3px;padding:1px 5px;font-weight:600',
  'color:inherit',
];

function prefix(scope) {
  return [`${badge[0]} %c${scope}`, badge[1], badge[2], 'color:#6b7280'];
}

/**
 * Create a logger bound to a `scope` label (e.g. "scheduler", "popup").
 * @param {string} scope
 */
export function createLogger(scope) {
  return {
    debug: (...args) => debugEnabled && console.debug(...prefix(scope), ...args),
    info: (...args) => console.info(...prefix(scope), ...args),
    warn: (...args) => console.warn(...prefix(scope), ...args),
    error: (...args) => console.error(...prefix(scope), ...args),
  };
}
