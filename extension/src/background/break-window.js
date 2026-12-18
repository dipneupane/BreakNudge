/**
 * Opens (and de-duplicates) the break experience as a borderless takeover window.
 * The break is a `popup` window (no tab strip, address bar, or menus) sized to the
 * full bounds of the active display — so it covers the entire screen, taskbar/dock
 * included, without entering true OS fullscreen (no "exit fullscreen" overlay and
 * no Space-switch animation). Real breaks and previews use the exact same window.
 * Only one break window is kept at a time — re-triggering reuses it.
 *
 * Covering the taskbar means sizing to the display's full `bounds` (not its
 * `workArea`), which needs `chrome.system.display`. If that is unavailable, we fall
 * back to a maximized window so the break still fills the screen.
 */

import { createLogger } from '../shared/logger.js';
import { getSettings } from '../shared/settings.js';

const log = createLogger('break-window');

let breakWindowId = null;

// Forget the window id once the user closes it.
chrome.windows.onRemoved.addListener((windowId) => {
  if (windowId === breakWindowId) breakWindowId = null;
});

/**
 * Open the break screen, reusing an open one if present.
 * @param {string|null} kind BreakKind value (ignored when `pomodoro` is given)
 * @param {{ preview?: boolean, pomodoro?: { phase: string, seconds: number } }} [options]
 *   `preview`: show the screen without recording stats/snoozes. `pomodoro`: render a
 *   Pomodoro break of the given phase and length instead of a reminder break. The
 *   window geometry is identical in every case.
 */
export async function openBreakWindow(kind, { preview = false, pomodoro = null } = {}) {
  const url = await breakUrl(kind, { preview, pomodoro });
  const bounds = await activeDisplayBounds();

  if (breakWindowId !== null) {
    try {
      // Point the existing window at the new break, then re-cover the screen.
      const [tab] = await chrome.tabs.query({ windowId: breakWindowId });
      if (tab) await chrome.tabs.update(tab.id, { url });
      await coverScreen(breakWindowId, bounds);
      return;
    } catch {
      breakWindowId = null; // window was gone; fall through to create a fresh one
    }
  }

  const win = await createBreakWindow(url, bounds);
  breakWindowId = win?.id ?? null;
  log.debug('opened break window', { kind, breakWindowId, preview, pomodoro: !!pomodoro });
}

/** Build the break.html URL with the right query params for the requested mode. */
async function breakUrl(kind, { preview, pomodoro }) {
  const params = new URLSearchParams();
  if (pomodoro) {
    params.set('pomodoro', '1');
    params.set('phase', pomodoro.phase);
    params.set('secs', String(Math.max(1, Math.round(pomodoro.seconds))));
  } else {
    params.set('kind', kind);
    if (preview) {
      params.set('preview', '1');
    } else {
      // Enforcement applies to real reminder breaks only — a preview stays exitable.
      const settings = await getSettings();
      if (settings.notify.enforce) params.set('enforce', '1');
    }
  }
  return chrome.runtime.getURL(`src/break/break.html?${params.toString()}`);
}

/** Close the break window if one is open (used by the Pomodoro controller). */
export async function closeBreakWindow() {
  if (breakWindowId === null) return;
  const id = breakWindowId;
  breakWindowId = null;
  try {
    await chrome.windows.remove(id);
  } catch {
    // Already gone — nothing to do.
  }
}

/**
 * Create a borderless popup covering the whole screen. Prefers explicit full-display
 * geometry; if that is unavailable or refused, falls back to a maximized popup.
 */
async function createBreakWindow(url, bounds) {
  if (bounds) {
    try {
      return await chrome.windows.create({ url, type: 'popup', focused: true, ...bounds });
    } catch (error) {
      log.warn('could not open at display bounds; falling back to maximized', error);
    }
  }
  return chrome.windows.create({ url, type: 'popup', focused: true, state: 'maximized' });
}

/** Move/size an existing window to cover the screen, or maximize it if bounds are unknown. */
async function coverScreen(windowId, bounds) {
  if (bounds) {
    await chrome.windows.update(windowId, { focused: true, ...bounds });
  } else {
    await chrome.windows.update(windowId, { focused: true, state: 'maximized' });
  }
}

/**
 * Full pixel bounds (`{ left, top, width, height }`) of the display the user is most
 * likely looking at — the one holding the last-focused window, else the primary.
 * Returns null when `chrome.system.display` isn't available (permission missing).
 */
async function activeDisplayBounds() {
  try {
    const displays = await chrome.system.display.getInfo();
    if (!displays?.length) return null;

    let target = displays.find((d) => d.isPrimary) ?? displays[0];
    try {
      const focused = await chrome.windows.getLastFocused();
      if (focused && typeof focused.left === 'number') {
        const cx = focused.left + (focused.width ?? 0) / 2;
        const cy = focused.top + (focused.height ?? 0) / 2;
        const hit = displays.find(
          (d) =>
            cx >= d.bounds.left &&
            cx < d.bounds.left + d.bounds.width &&
            cy >= d.bounds.top &&
            cy < d.bounds.top + d.bounds.height,
        );
        if (hit) target = hit;
      }
    } catch {
      // No focused window to locate; the primary display is a fine default.
    }

    const { left, top, width, height } = target.bounds;
    return { left, top, width, height };
  } catch (error) {
    log.warn('display info unavailable; will maximize instead', error);
    return null;
  }
}
