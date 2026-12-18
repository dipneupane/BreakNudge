import { getRoutine } from '../shared/break-content.js';
import { randomMessage } from '../shared/break-messages.js';
import {
  BreakKind,
  BREAK_SETTINGS_KEY,
  MAX_BREAK_SECONDS,
  MessageType,
  MIN_BREAK_SECONDS,
  PomodoroPhase,
  SNOOZE_MINUTES,
} from '../shared/constants.js';
import { sendMessage } from '../shared/messaging.js';
import { getSettings } from '../shared/settings.js';
import { phaseLabel } from '../shared/pomodoro.js';
import { clamp } from '../shared/util.js';

const RING_RADIUS = 52;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

/** How long the finished ✓ state lingers before a break closes itself. */
const AUTO_CLOSE_LINGER_MS = 1500;

const els = {
  emoji: document.getElementById('emoji'),
  title: document.getElementById('title'),
  subtitle: document.getElementById('subtitle'),
  steps: document.getElementById('steps'),
  countdown: document.getElementById('countdown'),
  ring: document.getElementById('ring-progress'),
  done: document.getElementById('done'),
  defer: document.querySelector('.break__defer'),
  snooze: document.getElementById('snooze'),
  skip: document.getElementById('skip'),
  root: document.querySelector('.break'),
};

const params = new URLSearchParams(location.search);

/** Pomodoro break: a focus-cycle break driven by the Pomodoro controller. */
const isPomodoro = params.get('pomodoro') === '1';
const pomodoroPhase = params.get('phase');

const kind = params.get('kind') ?? BreakKind.EYE_STRETCH;
/** Preview mode: show the screen but don't record stats or schedule snoozes. */
const isPreview = params.get('preview') === '1';
/** Enforced break: no Skip, must be waited out. Never for previews or Pomodoro. */
const isEnforced = params.get('enforce') === '1' && !isPreview && !isPomodoro;

/** Build the screen's content + length for the current mode. */
const view = await buildView();
let remaining = view.duration;
let timerId = null;
let finished = false;

async function buildView() {
  if (isPomodoro) {
    const isLong = pomodoroPhase === PomodoroPhase.LONG_BREAK;
    const seconds = clamp(Number(params.get('secs')) || 300, MIN_BREAK_SECONDS, MAX_BREAK_SECONDS);
    return {
      emoji: isLong ? '🌿' : '☕',
      title: phaseLabel(pomodoroPhase),
      subtitle: isLong
        ? 'Long break — step away, move, and recharge.'
        : 'Short break — rest your eyes and loosen up.',
      steps: isLong
        ? [
            'Stand up and walk around for a bit',
            'Look out a window and let your eyes relax',
            'Drink some water and take a few deep breaths',
          ]
        : [
            'Look away from the screen',
            'Roll your shoulders and stretch',
            'Take a few slow breaths',
          ],
      accent: isLong ? '#22c55e' : '#0ea5e9',
      duration: seconds,
    };
  }

  const routine = getRoutine(kind);
  const settings = await getSettings();
  const configured = settings[BREAK_SETTINGS_KEY[kind]]?.durationSeconds;
  return {
    emoji: routine.emoji,
    title: routine.title,
    subtitle: randomMessage(kind),
    steps: routine.steps,
    accent: routine.accent,
    duration: clamp(
      Number(configured ?? routine.durationSeconds),
      MIN_BREAK_SECONDS,
      MAX_BREAK_SECONDS,
    ),
  };
}

function paint() {
  els.emoji.textContent = view.emoji;
  els.title.textContent = view.title;
  els.subtitle.textContent = view.subtitle;
  els.root.style.setProperty('--accent', view.accent);
  els.steps.replaceChildren(
    ...view.steps.map((step) => {
      const li = document.createElement('li');
      li.textContent = step;
      return li;
    }),
  );
  els.ring.style.strokeDasharray = String(RING_CIRCUMFERENCE);

  els.snooze.textContent = `Snooze ${SNOOZE_MINUTES} min`;

  if (isPomodoro) {
    document.title = `${view.title} — BreakNudge`;
    els.snooze.hidden = true; // snoozing doesn't apply to a Pomodoro break
    els.skip.textContent = 'Skip break';
  } else if (isPreview) {
    // A preview just demonstrates the screen — no deferring, only a way out.
    document.title = 'Preview — BreakNudge';
    els.root.prepend(makeBadge('preview-badge', 'Preview'));
    els.snooze.hidden = true;
    els.skip.textContent = 'Close preview';
  } else if (isEnforced) {
    // No deferring out: hide Snooze/Skip and explain why, so it doesn't feel broken.
    els.defer.hidden = true;
    const note = document.createElement('p');
    note.className = 'enforce-note';
    note.textContent = '🔒 Enforced break — hang in there until the timer ends.';
    els.defer.insertAdjacentElement('beforebegin', note);
  }

  updateRing();
}

function makeBadge(className, text) {
  const badge = document.createElement('div');
  badge.className = className;
  badge.textContent = text;
  return badge;
}

/** Countdown label: seconds under a minute, m:ss at a minute or more. */
function formatCountdown(seconds) {
  if (seconds < 60) return String(seconds);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

function updateRing() {
  const progress = 1 - remaining / view.duration;
  els.ring.style.strokeDashoffset = String(RING_CIRCUMFERENCE * progress);
  els.countdown.textContent = formatCountdown(remaining);
}

function tick() {
  remaining -= 1;
  if (remaining <= 0) {
    remaining = 0;
    updateRing();
    complete();
    return;
  }
  updateRing();
}

async function complete() {
  if (finished) return;
  finished = true;
  clearInterval(timerId);
  els.countdown.textContent = '✓';
  els.defer.hidden = true;
  els.done.hidden = false;
  els.done.focus();

  if (isPreview) return;
  if (isPomodoro) {
    // The controller advances the cycle and closes this window; close as a fallback.
    setTimeout(() => window.close(), AUTO_CLOSE_LINGER_MS);
    return;
  }
  await sendMessage({ type: MessageType.BREAK_COMPLETED, kind });
  setTimeout(() => window.close(), AUTO_CLOSE_LINGER_MS);
}

/** Snooze: ask to be reminded again shortly, then close (reminder breaks only). */
async function snooze() {
  clearInterval(timerId);
  if (!isPreview) {
    await sendMessage({ type: MessageType.SNOOZE_BREAK, kind, minutes: SNOOZE_MINUTES });
  }
  window.close();
}

/** Skip: end this break. Pomodoro skips advance the cycle; reminder skips wait. */
async function skip() {
  clearInterval(timerId);
  if (!isPreview) {
    if (isPomodoro) await sendMessage({ type: MessageType.POMODORO_SKIP });
    else await sendMessage({ type: MessageType.SKIP_BREAK, kind });
  }
  window.close();
}

els.done.addEventListener('click', () => window.close());
els.snooze.addEventListener('click', snooze);
els.skip.addEventListener('click', skip);

// The break opens as a borderless takeover popup, so give Escape an exit path:
// close when done or previewing, otherwise skip — but an enforced, still-running
// break ignores Escape (that's the point).
document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return;
  if (finished || isPreview) window.close();
  else if (!isEnforced) skip();
});

paint();
timerId = setInterval(tick, 1000);
