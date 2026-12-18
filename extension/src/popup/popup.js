import { BreakKind, MessageType, PomodoroPhase } from '../shared/constants.js';
import { sendMessage } from '../shared/messaging.js';
import { isWithinWorkingHours, nextWindowStart } from '../shared/schedule.js';
import { phaseLabel } from '../shared/pomodoro.js';
import { formatDuration, titleCase } from '../shared/util.js';

const els = {
  pauseToggle: document.getElementById('pause-toggle'),
  nextBreak: document.getElementById('next-break-value'),
  sitTime: document.getElementById('sit-time'),
  breaksTaken: document.getElementById('breaks-taken'),
  takeBreak: document.getElementById('take-break'),
  openDashboard: document.getElementById('open-dashboard'),
  openOptions: document.getElementById('open-options'),
  statusNote: document.getElementById('status-note'),
  pomodoro: document.getElementById('pomodoro'),
  pomoPhase: document.getElementById('pomo-phase'),
  pomoCount: document.getElementById('pomo-count'),
  pomoTime: document.getElementById('pomo-time'),
  pomoPrimary: document.getElementById('pomo-primary'),
  pomoSecondary: document.getElementById('pomo-secondary'),
};

const DASHBOARD_URL = 'src/dashboard/dashboard.html';

/** Turn a break kind like "eye-stretch" into a display label like "Eye Stretch". */
function labelForKind(kind) {
  return kind.split('-').map(titleCase).join(' ');
}

/** Short "resumes at…" clock label from a Date, e.g. "Mon 9:00 AM" or "9:00 AM". */
function resumeLabel(date) {
  const time = date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  const sameDay = date.toDateString() === new Date().toDateString();
  return sameDay ? time : `${date.toLocaleDateString([], { weekday: 'short' })} ${time}`;
}

/** Human label for the "next break" line. */
function describeNextBreak(nextBreak, state, settings) {
  if (!settings.enabled) return 'Disabled';
  if (state.paused) return 'Paused';
  // Working hours: if we're outside a window, timers stay quiet until it reopens.
  if (settings.schedule?.enabled && !isWithinWorkingHours(settings.schedule)) {
    const next = nextWindowStart(settings.schedule);
    return next ? `Resumes ${resumeLabel(next)}` : 'Outside working hours';
  }
  if (!nextBreak) return 'No timers set';
  const minutes = Math.max(0, Math.round((nextBreak.scheduledTime - Date.now()) / 60_000));
  const label = labelForKind(nextBreak.kind);
  return minutes <= 0 ? `${label} — any moment` : `${label} in ${minutes}m`;
}

function sumBreaks(breaksTaken) {
  return Object.values(breaksTaken).reduce((a, b) => a + b, 0);
}

/** Whether a Pomodoro session is active (a phase running or a next phase pending). */
function pomodoroActive(pomodoro) {
  return pomodoro.phase !== PomodoroPhase.IDLE || pomodoro.pending != null;
}

/** Format seconds as m:ss. */
function mmss(totalSeconds) {
  const s = Math.max(0, Math.round(totalSeconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** Render the Pomodoro card from settings + live state. */
function renderPomodoro(settings, state) {
  const pomo = state.pomodoro;
  if (!settings.pomodoro?.enabled) {
    els.pomodoro.hidden = true;
    return;
  }
  els.pomodoro.hidden = false;
  const every = settings.pomodoro.longBreakEvery;

  if (pomo.phase === PomodoroPhase.IDLE && !pomo.pending) {
    // No session running.
    els.pomoPhase.textContent = 'Pomodoro';
    els.pomoCount.textContent = `${settings.pomodoro.focusMinutes}-min focus blocks`;
    els.pomoTime.hidden = true;
    els.pomoPrimary.textContent = 'Start focus';
    els.pomoPrimary.onclick = () => send(MessageType.POMODORO_START);
    els.pomoSecondary.hidden = true;
    return;
  }

  if (pomo.pending) {
    // Auto-start is off; waiting to begin the next phase.
    els.pomoPhase.textContent = `${phaseLabel(pomo.pending)} ready`;
    els.pomoCount.textContent = '';
    els.pomoTime.hidden = true;
    els.pomoPrimary.textContent = `Start ${phaseLabel(pomo.pending).toLowerCase()}`;
    els.pomoPrimary.onclick = () => send(MessageType.POMODORO_CONTINUE);
    els.pomoSecondary.hidden = false;
    els.pomoSecondary.textContent = 'Stop';
    els.pomoSecondary.onclick = () => send(MessageType.POMODORO_STOP);
    return;
  }

  // A phase is actively counting down.
  const remaining = (pomo.phaseEndsAt - Date.now()) / 1000;
  els.pomoPhase.textContent = phaseLabel(pomo.phase);
  els.pomoCount.textContent =
    pomo.phase === PomodoroPhase.FOCUS
      ? `Block ${pomo.completedInCycle + 1} of ${every}`
      : `${pomo.completedInCycle}/${every} done`;
  els.pomoTime.hidden = false;
  els.pomoTime.textContent = mmss(remaining);
  els.pomoPrimary.textContent = pomo.phase === PomodoroPhase.FOCUS ? 'Skip' : 'Skip break';
  els.pomoPrimary.onclick = () => send(MessageType.POMODORO_SKIP);
  els.pomoSecondary.hidden = false;
  els.pomoSecondary.textContent = 'Stop';
  els.pomoSecondary.onclick = () => send(MessageType.POMODORO_STOP);
}

/** Send a message and immediately re-render so the UI reflects the change. */
async function send(type) {
  await sendMessage({ type });
  await render();
}

async function render() {
  const status = await sendMessage({ type: MessageType.GET_STATUS });
  if (!status) {
    els.statusNote.textContent = 'Starting up…';
    return;
  }

  const { settings, stats, state, nextBreak } = status;
  const inPomodoro = pomodoroActive(state.pomodoro);

  els.nextBreak.textContent = inPomodoro
    ? 'Paused for Pomodoro'
    : describeNextBreak(nextBreak, state, settings);
  els.sitTime.textContent = formatDuration(stats.activeSeconds);
  els.breaksTaken.textContent = String(sumBreaks(stats.breaksTaken));

  els.pauseToggle.textContent = state.paused ? 'Resume' : 'Pause';
  els.pauseToggle.dataset.paused = String(state.paused);
  els.statusNote.textContent = state.paused ? 'Nudges paused. Resume when you’re ready.' : '';

  renderPomodoro(settings, state);
}

els.pauseToggle.addEventListener('click', async () => {
  const paused = els.pauseToggle.dataset.paused !== 'true';
  await sendMessage({ type: MessageType.TOGGLE_PAUSE, paused });
  await render();
});

els.takeBreak.addEventListener('click', async () => {
  await sendMessage({ type: MessageType.TAKE_BREAK_NOW, kind: BreakKind.EYE_STRETCH });
  window.close();
});

els.openDashboard.addEventListener('click', () => {
  chrome.tabs.create({ url: chrome.runtime.getURL(DASHBOARD_URL) });
  window.close();
});

els.openOptions.addEventListener('click', () => chrome.runtime.openOptionsPage());

// Refresh every second so the Pomodoro countdown and phase stay live while open.
const REFRESH_MS = 1000;
const refresh = setInterval(render, REFRESH_MS);
window.addEventListener('unload', () => clearInterval(refresh));

document.addEventListener('DOMContentLoaded', render);
render();
