# Changelog

All notable changes to BreakNudge are documented here. This project follows
[Semantic Versioning](https://semver.org/) and the format of
[Keep a Changelog](https://keepachangelog.com/).

## [1.0.0] — 2026-09-13

First public release.

### Added

- **Eye rest & stretch reminders** — the 20-20-20 rule plus a short wrist / neck /
  shoulder stretch, on a configurable interval.
- **Water reminders** — gentle, configurable hydration nudges.
- **Idle-aware scheduling** — timers pause when you step away, so BreakNudge never
  nudges an empty chair.
- **Pomodoro focus timer** — start focus/break cycles from the popup, with
  configurable focus, short-break, and long-break lengths and a long break after a
  set number of focus blocks. A running session drives the rhythm (the interval
  reminders stay quiet) and phases can auto-continue or wait for you; completed
  focus blocks are counted on the dashboard.
- **Working hours** — restrict reminders to the weekdays and time slots you choose,
  with multiple slots per day (e.g. a lunch gap); outside them BreakNudge stays quiet.
- **Skip or snooze** — snooze re-nudges in a few minutes; skip dismisses the current
  reminder and waits for the next scheduled one. Both are tracked separately.
- **Configurable break length** per reminder — quick presets or a custom value; the
  break screen runs for the chosen time and closes itself when it ends.
- **Interval presets** — quick-pick minute presets (with a custom option) per reminder.
- **Break report dashboard** — headline KPIs (sit time, breaks, current streak,
  follow-through), highlighted records (best day, longest sit day, daily average), a
  per-day sit-time chart, and a day-by-day table; over a 7/14/30-day range.
- **Rotating break copy** — each nudge draws from a large pool of prompts (~200 per
  reminder) so the message stays fresh.
- **Notification styles** — a quick OS notification (Take a break / Snooze) or a
  full break screen opened immediately, with a live preview; one global setting.
- **Break window** — a borderless takeover popup sized to the full display, covering
  the whole screen (taskbar included) without entering true OS fullscreen. Previews
  behave identically.
- **Enforced breaks** (optional) — hides Snooze/Skip so a break window must be waited
  out; previews are never enforced.
- **Settings home + popup** — per-reminder toggles and detail pages, a master switch,
  pause/resume, and an at-a-glance popup.

### Privacy

- Uses only `storage`, `alarms`, `notifications`, `idle`, and `system.display`
  permissions. No host access, no analytics, no network calls — nothing leaves the
  browser.
