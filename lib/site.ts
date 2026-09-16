// Central place for all editable site + extension details.
// Change these values once and they update across the whole site.
export const site = {
  extensionName: "BreakNudge",
  tagline: "Gentle nudges for a healthier workday.",
  description:
    "BreakNudge is a Chrome extension that reminds developers and desk workers to take breaks, drink water, rest their eyes, move, and stay focused with a built-in Pomodoro timer.",
  developer: "LoopStack",
  email: "iamloopstack@gmail.com",
  website: "https://break-nudge-website.vercel.app",
  // Chrome Web Store listing URL — update once the extension is published.
  chromeStoreUrl: "",
  privacyLastUpdated: "September 16, 2026",
} as const;

export type Feature = {
  icon: string;
  title: string;
  description: string;
};

export const features: Feature[] = [
  {
    icon: "💧",
    title: "Water reminders",
    description:
      "Stay hydrated with gentle nudges at intervals you choose — no more forgetting to drink water during deep work.",
  },
  {
    icon: "🧍",
    title: "Posture checks",
    description:
      "Quick reminders to sit up straight and reset your posture before the aches set in.",
  },
  {
    icon: "🚶",
    title: "Movement breaks",
    description:
      "Nudges to stand up, stretch, and get your blood flowing so long sessions feel lighter.",
  },
  {
    icon: "👀",
    title: "Eye-rest reminders",
    description:
      "Follow the 20-20-20 habit and give your eyes a rest from the screen to reduce strain.",
  },
  {
    icon: "🍅",
    title: "Pomodoro focus",
    description:
      "Work in focused sprints with a built-in Pomodoro timer, then take well-earned breaks.",
  },
  {
    icon: "🔔",
    title: "Smart, quiet nudges",
    description:
      "Reminders pause when you step away and never track your browsing — just helpful notifications when you need them.",
  },
];
