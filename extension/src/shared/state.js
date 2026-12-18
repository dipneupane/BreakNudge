/** Typed accessors for transient runtime state (pause flag, cooldown timestamps). */

import { StorageKey } from './constants.js';
import { DEFAULT_STATE } from './defaults.js';
import * as storage from './storage.js';
import { mergeDefaults } from './util.js';

/** @returns {Promise<typeof DEFAULT_STATE>} */
export async function getState() {
  return mergeDefaults(DEFAULT_STATE, await storage.get(StorageKey.STATE));
}

/**
 * Shallow-merge `patch` into current state and persist.
 * @param {Partial<typeof DEFAULT_STATE>} patch
 */
export async function patchState(patch) {
  const next = mergeDefaults(await getState(), patch);
  await storage.set(StorageKey.STATE, next);
  return next;
}
