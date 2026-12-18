/**
 * Pure Pomodoro logic: phase durations, labels, and the focus/break cycle rules.
 * No Chrome APIs here, so it's easy to reason about and unit-test. The background
 * controller (`background/pomodoro.js`) drives the timers on top of this.
 */

import { PomodoroPhase } from './constants.js';

/** Whether a phase is a break (as opposed to focus / idle). */
export function isBreakPhase(phase) {
  return phase === PomodoroPhase.SHORT_BREAK || phase === PomodoroPhase.LONG_BREAK;
}

/** Human label for a phase, e.g. "Focus", "Short break", "Long break". */
export function phaseLabel(phase) {
  switch (phase) {
    case PomodoroPhase.FOCUS:
      return 'Focus';
    case PomodoroPhase.SHORT_BREAK:
      return 'Short break';
    case PomodoroPhase.LONG_BREAK:
      return 'Long break';
    default:
      return 'Idle';
  }
}

/** Configured length of a phase in minutes (0 for idle). */
export function phaseDurationMinutes(phase, settings) {
  const p = settings?.pomodoro ?? {};
  switch (phase) {
    case PomodoroPhase.FOCUS:
      return Math.max(1, p.focusMinutes ?? 25);
    case PomodoroPhase.SHORT_BREAK:
      return Math.max(1, p.shortBreakMinutes ?? 5);
    case PomodoroPhase.LONG_BREAK:
      return Math.max(1, p.longBreakMinutes ?? 15);
    default:
      return 0;
  }
}

/** Configured length of a phase in seconds. */
export function phaseDurationSeconds(phase, settings) {
  return phaseDurationMinutes(phase, settings) * 60;
}

/**
 * Given the phase that just ended and how many focus blocks are done in the current
 * cycle, decide what runs next.
 * @returns {{ phase: string, completedInCycle: number }}
 */
export function planNextPhase(endedPhase, completedInCycle, settings) {
  const every = Math.max(1, settings?.pomodoro?.longBreakEvery ?? 4);

  if (endedPhase === PomodoroPhase.FOCUS) {
    const done = completedInCycle + 1;
    const phase = done % every === 0 ? PomodoroPhase.LONG_BREAK : PomodoroPhase.SHORT_BREAK;
    return { phase, completedInCycle: done };
  }
  if (endedPhase === PomodoroPhase.LONG_BREAK) {
    // A long break closes the cycle — start counting focus blocks fresh.
    return { phase: PomodoroPhase.FOCUS, completedInCycle: 0 };
  }
  // After a short break (or from idle), the next thing is a focus block.
  return { phase: PomodoroPhase.FOCUS, completedInCycle };
}
