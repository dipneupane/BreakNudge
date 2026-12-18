// Central place for all editable site + extension details.
// Change these values once and they update across the whole site.
export const site = {
  extensionName: "BreakNudge",
  tagline: "Gentle nudges for a healthier workday.",
  description:
    "BreakNudge is a Chrome extension that reminds developers and desk workers to take breaks, rest their eyes, stretch, drink water, and stay focused with a built-in Pomodoro timer.",
  developer: "Dipendra Neupane",
  developerUrl: "https://www.linkedin.com/in/dipneupane/",
  email: "neupanedip3@gmail.com",
  website: "https://breaknudge.vercel.app",
  // Chrome Web Store listing — every "Add to Chrome" button links here.
  chromeStoreUrl:
    "https://chromewebstore.google.com/detail/jaedbiehneehklnpdbpclmkngdgiomfc",
  privacyLastUpdated: "September 16, 2026",
} as const;

export type Feature = {
  icon: string;
  title: string;
  description: string;
};

export const features: Feature[] = [
  {
    icon: "👀",
    title: "Eye rest & stretch",
    description:
      "Follow the 20-20-20 habit, then a quick wrist, neck, and shoulder stretch — with a guided countdown so you actually take the break.",
  },
  {
    icon: "💧",
    title: "Water reminders",
    description:
      "Stay hydrated with gentle nudges at intervals you choose — no more forgetting to drink water during deep work.",
  },
  {
    icon: "🍅",
    title: "Pomodoro focus",
    description:
      "Work in focused sprints with a built-in Pomodoro timer, with short and long breaks built into the cycle.",
  },
  {
    icon: "🗓️",
    title: "Working hours",
    description:
      "Choose the days and time slots you want reminders — even with a lunch gap. Outside them, BreakNudge stays quiet.",
  },
  {
    icon: "📊",
    title: "Break report",
    description:
      "See your sit time, breaks taken, streak, and follow-through over the last 7, 14, or 30 days.",
  },
  {
    icon: "🔔",
    title: "Smart, quiet nudges",
    description:
      "Timers pause when you step away, and you can snooze or skip any nudge. No browsing tracked — just reminders when you need them.",
  },
];
