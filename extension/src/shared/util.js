/** Small, pure helpers with no Chrome API dependency (easy to unit test later). */

/** Clamp `n` into the inclusive range [min, max]. */
export function clamp(n, min, max) {
  return Math.min(max, Math.max(min, n));
}

/** Local date key, e.g. "2026-09-11". Used to bucket daily stats. */
export function todayKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Recursively merge `source` onto a deep clone of `base`. Plain objects are merged;
 * arrays and primitives from `source` replace those in `base`. Used to layer stored
 * (possibly partial / outdated) data over the current defaults.
 */
export function mergeDefaults(base, source) {
  if (!isPlainObject(base)) return source ?? base;
  const out = Array.isArray(base) ? [...base] : { ...base };
  if (!isPlainObject(source)) return out;
  for (const key of Object.keys(source)) {
    const s = source[key];
    out[key] = isPlainObject(s) && isPlainObject(out[key]) ? mergeDefaults(out[key], s) : s;
  }
  return out;
}

function isPlainObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Format a duration in seconds as a compact human string, e.g. "1h 24m" or "45s". */
export function formatDuration(totalSeconds) {
  const s = Math.max(0, Math.round(totalSeconds));
  const hours = Math.floor(s / 3600);
  const minutes = Math.floor((s % 3600) / 60);
  const seconds = s % 60;
  if (hours > 0) return `${hours}h ${minutes}m`;
  if (minutes > 0) return `${minutes}m`;
  return `${seconds}s`;
}

/** Title-case a break kind / word for display. */
export function titleCase(value) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}
