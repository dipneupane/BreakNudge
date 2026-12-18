/**
 * Copy + exercise routines shown on the break screen, keyed by BreakKind.
 *
 * This is deliberately data-only so new routines, localized copy, or premium
 * "custom exercise packs" can be added without touching UI logic. The `emoji`
 * field is a placeholder visual — swap for real GIF/Lottie animations later.
 */

import { BreakKind, BREAK_DURATION_SECONDS } from './constants.js';

/**
 * @typedef {Object} BreakRoutine
 * @property {string} title       Short headline.
 * @property {string} subtitle    One-line context.
 * @property {string} emoji       Placeholder visual until real animations exist.
 * @property {string[]} steps     Ordered instructions shown during the break.
 * @property {number} durationSeconds
 * @property {string} accent      CSS accent color for the break screen.
 */

/** @type {Record<string, BreakRoutine>} */
export const BREAK_ROUTINES = {
  [BreakKind.EYE_STRETCH]: {
    title: 'Rest your eyes & stretch',
    subtitle: 'Look 20 ft away (20-20-20) and loosen up',
    emoji: '🧘',
    steps: [
      'Look at the farthest point in the room for 20 seconds',
      'Roll your shoulders back, then tilt your head to each side',
      'Open and close your fists, then shake out your wrists',
    ],
    durationSeconds: BREAK_DURATION_SECONDS[BreakKind.EYE_STRETCH],
    accent: '#0ea5e9',
  },
  [BreakKind.HYDRATION]: {
    title: 'Drink some water',
    subtitle: 'A quick hydration check-in',
    emoji: '💧',
    steps: ['Take a few sips of water', 'Top up your glass so the next one is easy'],
    durationSeconds: BREAK_DURATION_SECONDS[BreakKind.HYDRATION],
    accent: '#06b6d4',
  },
};

/** Safe lookup with a fallback to the eye-rest-and-stretch routine. */
export function getRoutine(kind) {
  return BREAK_ROUTINES[kind] ?? BREAK_ROUTINES[BreakKind.EYE_STRETCH];
}
