/** Thin promise-based wrapper over `chrome.storage.local`. */

/**
 * Read one key. Returns `fallback` when the key is absent.
 * @template T
 * @param {string} key
 * @param {T} [fallback]
 * @returns {Promise<T>}
 */
export async function get(key, fallback) {
  const result = await chrome.storage.local.get(key);
  return key in result ? result[key] : fallback;
}

/** Write one key. */
export async function set(key, value) {
  await chrome.storage.local.set({ [key]: value });
}

/**
 * Read-modify-write a key atomically-enough for a single service worker.
 * `updater` receives a structured clone of the current value and returns the next.
 * @template T
 * @param {string} key
 * @param {T} fallback
 * @param {(current: T) => T} updater
 * @returns {Promise<T>}
 */
export async function update(key, fallback, updater) {
  const current = await get(key, fallback);
  const next = updater(structuredClone(current));
  await set(key, next);
  return next;
}

/**
 * Subscribe to changes for a single key in `local`. Returns an unsubscribe fn.
 * @param {string} key
 * @param {(newValue: unknown, oldValue: unknown) => void} callback
 */
export function onChanged(key, callback) {
  const listener = (changes, areaName) => {
    if (areaName === 'local' && changes[key]) {
      callback(changes[key].newValue, changes[key].oldValue);
    }
  };
  chrome.storage.onChanged.addListener(listener);
  return () => chrome.storage.onChanged.removeListener(listener);
}
