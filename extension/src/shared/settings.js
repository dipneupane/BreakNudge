/** Typed accessors for user settings, layered over the raw storage wrapper. */

import { StorageKey } from './constants.js';
import { DEFAULT_SETTINGS } from './defaults.js';
import * as storage from './storage.js';
import { mergeDefaults } from './util.js';

/** Layer stored settings over defaults so new fields always exist. */
export function withDefaults(partial) {
  return mergeDefaults(DEFAULT_SETTINGS, partial ?? {});
}

/** @returns {Promise<typeof DEFAULT_SETTINGS>} */
export async function getSettings() {
  return withDefaults(await storage.get(StorageKey.SETTINGS));
}

/**
 * Deep-merge `patch` into current settings and persist. Returns the full new object.
 * @param {object} patch
 */
export async function saveSettings(patch) {
  const next = mergeDefaults(await getSettings(), patch);
  await storage.set(StorageKey.SETTINGS, next);
  return next;
}

/** Subscribe to settings changes. Callback gets the fully-defaulted object. */
export function onSettingsChanged(callback) {
  return storage.onChanged(StorageKey.SETTINGS, (newValue) => callback(withDefaults(newValue)));
}
