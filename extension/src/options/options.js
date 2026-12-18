import { BreakKind, MessageType, NotifyStyle } from '../shared/constants.js';
import { sendMessage } from '../shared/messaging.js';
import { getSettings, saveSettings } from '../shared/settings.js';
import { WEEKDAYS, formatHM, normalizeSlots } from '../shared/schedule.js';

/** The two notification styles a user can pick per feature. */
const NOTIFY_OPTIONS = [
  {
    value: NotifyStyle.NOTIFICATION,
    icon: '🔔',
    label: 'Quick nudge',
    desc: 'A small pop-up notification with Take / Snooze buttons.',
  },
  {
    value: NotifyStyle.WINDOW,
    icon: '🪟',
    label: 'Break window',
    desc: 'A full screen with stretch steps and a countdown to encourage you.',
  },
];

/**
 * Feature catalog. Each entry is one row on the home view (with an on/off toggle)
 * and one detail page (its own settings). Adding a feature is a single entry here —
 * home list and detail page both derive from it.
 *
 * `enabledPath` is the settings toggle shown on the home row. `fields` are the
 * per-feature settings shown on the detail page (`type: 'toggle' | 'number'`).
 */
const FEATURES = [
  {
    id: 'eyeStretch',
    kind: BreakKind.EYE_STRETCH,
    icon: '🧘',
    name: 'Eye rest & stretch',
    short: 'Look 20 ft away (20-20-20) and loosen up',
    enabledPath: 'eyeStretch.enabled',
    fields: [
      { path: 'eyeStretch.enabled', type: 'toggle', label: 'Enable eye rest & stretch reminders' },
      {
        path: 'eyeStretch.intervalMinutes',
        type: 'number',
        label: 'Remind every',
        unit: 'min',
        presets: [20, 30, 45, 60],
        min: 5,
        max: 120,
      },
      {
        path: 'eyeStretch.durationSeconds',
        type: 'number',
        label: 'Break length (auto-closes when it ends)',
        unit: 'sec',
        presets: [20, 40, 60, 120],
        min: 5,
        max: 600,
      },
    ],
  },
  {
    id: 'hydration',
    kind: BreakKind.HYDRATION,
    icon: '💧',
    name: 'Water reminder',
    short: 'Gentle nudges to stay hydrated',
    enabledPath: 'hydration.enabled',
    fields: [
      { path: 'hydration.enabled', type: 'toggle', label: 'Enable water reminders' },
      {
        path: 'hydration.intervalMinutes',
        type: 'number',
        label: 'Remind every',
        unit: 'min',
        presets: [30, 45, 60, 90],
        min: 20,
        max: 240,
      },
      {
        path: 'hydration.durationSeconds',
        type: 'number',
        label: 'Break length (auto-closes when it ends)',
        unit: 'sec',
        presets: [10, 15, 30, 60],
        min: 5,
        max: 600,
      },
    ],
  },
  {
    id: 'pomodoro',
    icon: '🍅',
    name: 'Pomodoro focus timer',
    short: 'Start focus/break cycles from the popup',
    enabledPath: 'pomodoro.enabled',
    fields: [
      { path: 'pomodoro.enabled', type: 'toggle', label: 'Show the Pomodoro timer' },
      {
        path: 'pomodoro.focusMinutes',
        type: 'number',
        label: 'Focus length',
        unit: 'min',
        presets: [15, 25, 45, 50],
        min: 1,
        max: 180,
      },
      {
        path: 'pomodoro.shortBreakMinutes',
        type: 'number',
        label: 'Short break',
        unit: 'min',
        presets: [3, 5, 10, 15],
        min: 1,
        max: 60,
      },
      {
        path: 'pomodoro.longBreakMinutes',
        type: 'number',
        label: 'Long break',
        unit: 'min',
        presets: [10, 15, 20, 30],
        min: 1,
        max: 120,
      },
      {
        path: 'pomodoro.longBreakEvery',
        type: 'number',
        label: 'Long break after',
        unit: 'blocks',
        presets: [3, 4, 5, 6],
        min: 2,
        max: 12,
      },
      {
        path: 'pomodoro.autoStart',
        type: 'toggle',
        label: 'Auto-start the next phase',
      },
    ],
  },
];

/** The "Working hours" detail page — custom UI (a slot + weekday editor). */
const SCHEDULE = {
  id: 'schedule',
  icon: '🗓️',
  name: 'Working hours',
  short: 'Only remind during the hours and days you choose',
};

/** The "General & behavior" detail page — global settings, not a single feature. */
const GENERAL = {
  id: 'general',
  icon: '⚙️',
  name: 'General & behavior',
  short: 'Notifications, idle handling, sound, and logging',
  fields: [
    {
      path: 'idle.awayAfterSeconds',
      type: 'number',
      label: 'Treat me as away after (seconds)',
      min: 60,
      max: 3600,
    },
    { path: 'notifications.sound', type: 'toggle', label: 'Play notification sound' },
    { path: 'debug', type: 'toggle', label: 'Verbose console logging' },
  ],
};

/** Extra "More" rows that navigate like features but have bespoke detail pages. */
const LINK_PAGES = [SCHEDULE, GENERAL];

const PAGES = new Map([...FEATURES.map((f) => [f.id, f]), ...LINK_PAGES.map((p) => [p.id, p])]);

const view = document.getElementById('view');
const savedIndicator = document.getElementById('saved-indicator');

// --- settings path helpers ------------------------------------------------
const getByPath = (obj, path) => path.split('.').reduce((acc, key) => acc?.[key], obj);

/** Build a nested patch from a dotted path + value, e.g. "a.b" -> { a: { b: v } }. */
const patchFromPath = (path, value) =>
  path.split('.').reduceRight((acc, key) => ({ [key]: acc }), value);

let savedTimer = null;
async function persist(path, value) {
  await saveSettings(patchFromPath(path, value));
  savedIndicator.textContent = 'Saved';
  savedIndicator.classList.add('is-visible');
  clearTimeout(savedTimer);
  savedTimer = setTimeout(() => savedIndicator.classList.remove('is-visible'), 1200);
}

// --- reusable controls ----------------------------------------------------
/** A toggle switch bound to `path`; `onChange(checked)` fires after persist. */
function toggleSwitch(path, checked, { disabled = false, onChange } = {}) {
  const box = document.createElement('span');
  box.className = 'switch';
  const input = document.createElement('input');
  input.type = 'checkbox';
  input.checked = Boolean(checked);
  input.disabled = disabled;
  input.addEventListener('change', async () => {
    if (disabled) return;
    await persist(path, input.checked);
    onChange?.(input.checked);
  });
  const track = document.createElement('span');
  track.className = 'switch__track';
  box.append(input, track);
  return box;
}

function clampToField(n, field) {
  if (Number.isNaN(n)) return field.min ?? 0;
  return Math.min(field.max ?? Infinity, Math.max(field.min ?? -Infinity, Math.round(n)));
}

/** One labeled setting row on a detail page. */
function fieldRow(field, settings) {
  // Number fields that offer quick presets get their own stacked layout.
  if (field.type === 'number' && field.presets) return presetField(field, settings);

  const wrapper = document.createElement('label');
  wrapper.className = 'field';

  const label = document.createElement('span');
  label.className = 'field__label';
  label.textContent = field.label;
  wrapper.append(label);

  const value = getByPath(settings, field.path);

  if (field.type === 'toggle') {
    wrapper.append(toggleSwitch(field.path, value, { disabled: field.disabled }));
  } else {
    const input = document.createElement('input');
    input.type = 'number';
    input.value = String(value);
    if (field.min != null) input.min = String(field.min);
    if (field.max != null) input.max = String(field.max);
    input.addEventListener('change', () => {
      const n = clampToField(Number(input.value), field);
      input.value = String(n);
      persist(field.path, n);
    });
    wrapper.append(input);
  }
  return wrapper;
}

/**
 * A number field rendered as quick-pick preset chips plus a "Custom" input, all
 * bound to the same setting. Picking a chip or typing a custom value persists
 * immediately and keeps the two in sync.
 */
function presetField(field, settings) {
  const unit = field.unit ? ` ${field.unit}` : '';
  const wrapper = document.createElement('div');
  wrapper.className = 'field field--stacked';

  const label = document.createElement('span');
  label.className = 'field__label';
  label.textContent = field.label;
  wrapper.append(label);

  const row = document.createElement('div');
  row.className = 'presets';

  const chips = new Map();
  const input = document.createElement('input');

  /** Highlight the chip matching the current value (none, if it's custom). */
  function reflect(value) {
    for (const [preset, chip] of chips) {
      const on = preset === value;
      chip.classList.toggle('is-on', on);
      chip.setAttribute('aria-pressed', String(on));
    }
  }

  for (const preset of field.presets) {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'preset';
    chip.textContent = `${preset}${unit}`;
    chip.addEventListener('click', () => {
      input.value = String(preset);
      reflect(preset);
      persist(field.path, preset);
    });
    chips.set(preset, chip);
    row.append(chip);
  }

  // Custom value input.
  const custom = document.createElement('span');
  custom.className = 'preset preset--custom';
  input.type = 'number';
  input.className = 'preset__input';
  input.setAttribute('aria-label', `${field.label} — custom value${unit}`);
  input.value = String(getByPath(settings, field.path));
  if (field.min != null) input.min = String(field.min);
  if (field.max != null) input.max = String(field.max);
  input.addEventListener('change', () => {
    const n = clampToField(Number(input.value), field);
    input.value = String(n);
    reflect(n);
    persist(field.path, n);
  });
  custom.append(input);
  if (field.unit) custom.append(document.createTextNode(field.unit));
  row.append(custom);

  wrapper.append(row);
  reflect(getByPath(settings, field.path));
  return wrapper;
}

// --- home view (feature list) --------------------------------------------
function featureRow(feature, settings) {
  const row = document.createElement('div');
  row.className = 'feature';
  row.dataset.id = feature.id;
  if (feature.comingSoon) row.classList.add('is-soon');

  const icon = document.createElement('div');
  icon.className = 'feature__icon';
  icon.textContent = feature.icon;

  const text = document.createElement('div');
  text.className = 'feature__text';
  const name = document.createElement('div');
  name.className = 'feature__name';
  name.textContent = feature.name;
  if (feature.comingSoon) {
    const badge = document.createElement('span');
    badge.className = 'badge';
    badge.textContent = 'Soon';
    name.append(badge);
  }
  const desc = document.createElement('div');
  desc.className = 'feature__desc';
  desc.textContent = feature.short;
  text.append(name, desc);

  // Navigating region: icon + text (a11y button). Toggle/chevron are separate.
  const nav = document.createElement('button');
  nav.type = 'button';
  nav.className = 'feature__nav';
  nav.setAttribute('aria-label', `Open ${feature.name} settings`);
  nav.append(icon, text);
  nav.addEventListener('click', () => {
    location.hash = `#/feature/${feature.id}`;
  });

  const controls = document.createElement('div');
  controls.className = 'feature__controls';
  const enabled = getByPath(settings, feature.enabledPath);
  row.classList.toggle('is-off', !enabled);
  controls.append(
    toggleSwitch(feature.enabledPath, enabled, {
      disabled: feature.comingSoon,
      onChange: (checked) => row.classList.toggle('is-off', !checked),
    }),
  );

  const chevron = document.createElement('span');
  chevron.className = 'feature__chevron';
  chevron.textContent = '›';
  chevron.setAttribute('aria-hidden', 'true');

  row.append(nav, controls, chevron);
  return row;
}

function renderHome(settings) {
  const frag = document.createDocumentFragment();

  // Master switch card.
  const master = document.createElement('section');
  master.className = 'master';
  const masterText = document.createElement('div');
  masterText.innerHTML =
    '<div class="master__title">BreakNudge is on</div>' +
    '<div class="master__desc">Master switch for every reminder below.</div>';
  const masterToggle = toggleSwitch('enabled', settings.enabled, {
    onChange: (checked) => {
      masterText.querySelector('.master__title').textContent = checked
        ? 'BreakNudge is on'
        : 'BreakNudge is off';
      master.classList.toggle('is-off', !checked);
    },
  });
  master.classList.toggle('is-off', !settings.enabled);
  masterText.querySelector('.master__title').textContent = settings.enabled
    ? 'BreakNudge is on'
    : 'BreakNudge is off';
  master.append(masterText, masterToggle);
  frag.append(master);

  // Feature list.
  const heading = document.createElement('h2');
  heading.className = 'list-heading';
  heading.textContent = 'Reminders';
  frag.append(heading);

  const list = document.createElement('div');
  list.className = 'features';
  for (const feature of FEATURES) list.append(featureRow(feature, settings));
  frag.append(list);

  // "More" entries (navigate like a feature, no toggle).
  const moreHeading = document.createElement('h2');
  moreHeading.className = 'list-heading';
  moreHeading.textContent = 'More';
  frag.append(moreHeading);

  frag.append(linkRow(SCHEDULE, scheduleSummary(settings.schedule)));
  frag.append(linkRow(GENERAL, GENERAL.short));

  view.replaceChildren(frag);
}

/** A single navigating "More" row with a custom subtitle. */
function linkRow(page, subtitle) {
  const row = document.createElement('button');
  row.type = 'button';
  row.className = 'feature feature--link';
  row.innerHTML =
    `<div class="feature__nav"><div class="feature__icon">${page.icon}</div>` +
    `<div class="feature__text"><div class="feature__name">${page.name}</div>` +
    `<div class="feature__desc">${subtitle}</div></div></div>` +
    '<span class="feature__chevron" aria-hidden="true">›</span>';
  row.addEventListener('click', () => {
    location.hash = `#/feature/${page.id}`;
  });
  return row;
}

/** One-line summary of the working-hours setting for the home row. */
function scheduleSummary(schedule) {
  if (!schedule?.enabled) return 'Off — reminders run any time you’re active';
  const slots = normalizeSlots(schedule.slots);
  if (slots.length === 0 || (schedule.days ?? []).length === 0) return 'On — no active hours set';
  const dayLabel = summarizeDays(schedule.days);
  const first = slots[0].raw;
  const times =
    slots.length === 1
      ? `${formatHM(first.start)}–${formatHM(first.end)}`
      : `${slots.length} time slots`;
  return `${dayLabel} · ${times}`;
}

/** Compact weekday summary, e.g. "Mon–Fri", "Weekends", or "Mon, Wed, Fri". */
function summarizeDays(days = []) {
  const set = [...days].sort((a, b) => a - b);
  const key = set.join(',');
  if (key === '1,2,3,4,5') return 'Weekdays';
  if (key === '0,6') return 'Weekends';
  if (key === '0,1,2,3,4,5,6') return 'Every day';
  if (set.length === 0) return 'No days';
  return set.map((d) => WEEKDAYS[d].short).join(', ');
}

// --- notification style chooser (with live preview) -----------------------
/**
 * A "How you're notified" block: two selectable cards (nudge vs. window) bound to
 * `<feature>.notifyStyle`, plus a Preview button that shows the current choice
 * exactly as it will appear at break time.
 * @param {{ id: string, kind: string, comingSoon?: boolean }} feature
 * @param {object} settings
 */
/**
 * @param {object} opts
 * @param {string} opts.stylePath   Settings path to the notify style.
 * @param {string} opts.enforcePath Settings path to the enforce flag.
 * @param {string} opts.kind        A break kind to use when previewing.
 * @param {object} opts.settings    Current settings snapshot.
 */
function renderNotifyChooser({ stylePath, enforcePath, kind, settings }) {
  let selected = getByPath(settings, stylePath) ?? NotifyStyle.NOTIFICATION;
  const soon = false;

  const section = document.createElement('section');
  section.className = 'section notify';

  const heading = document.createElement('div');
  heading.className = 'notify__heading';
  heading.textContent = 'How you’re notified';
  section.append(heading);

  const sub = document.createElement('p');
  sub.className = 'notify__sub';
  sub.textContent = 'Applies to every reminder.';
  section.append(sub);

  // Style cards (nudge vs. window).
  const cards = document.createElement('div');
  cards.className = 'notify__options';
  const cardEls = new Map();
  for (const option of NOTIFY_OPTIONS) {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'notify-card';
    card.disabled = soon;
    card.innerHTML =
      `<span class="notify-card__icon">${option.icon}</span>` +
      `<span class="notify-card__label">${option.label}</span>` +
      `<span class="notify-card__desc">${option.desc}</span>`;
    card.addEventListener('click', async () => {
      selected = option.value;
      applySelected();
      await persist(stylePath, selected);
    });
    cardEls.set(option.value, card);
    cards.append(card);
  }
  section.append(cards);

  // Enforce toggle — meaningful only for the Break window style.
  const enforceRow = document.createElement('label');
  enforceRow.className = 'field enforce-field';
  const enforceLabel = document.createElement('span');
  enforceLabel.className = 'field__label';
  enforceLabel.innerHTML =
    'Enforce this break' +
    '<span class="field__sub">Hides Skip so the break window can’t be dismissed early</span>';
  const enforceSwitch = document.createElement('span');
  enforceSwitch.className = 'switch';
  const enforceInput = document.createElement('input');
  enforceInput.type = 'checkbox';
  enforceInput.checked = Boolean(getByPath(settings, enforcePath));
  enforceInput.addEventListener('change', () => {
    if (enforceInput.disabled) return;
    persist(enforcePath, enforceInput.checked);
  });
  const enforceTrack = document.createElement('span');
  enforceTrack.className = 'switch__track';
  enforceSwitch.append(enforceInput, enforceTrack);
  enforceRow.append(enforceLabel, enforceSwitch);
  section.append(enforceRow);

  // Preview.
  const previewRow = document.createElement('div');
  previewRow.className = 'notify__preview';
  const hint = document.createElement('span');
  hint.className = 'notify__hint';
  hint.textContent = soon
    ? 'Preview available once this feature ships.'
    : 'See how it looks right now.';
  const previewBtn = document.createElement('button');
  previewBtn.type = 'button';
  previewBtn.className = 'btn btn--primary';
  previewBtn.textContent = 'Preview';
  previewBtn.disabled = soon;
  previewBtn.addEventListener('click', () => {
    sendMessage({ type: MessageType.PREVIEW_BREAK, kind, style: selected });
  });
  previewRow.append(hint, previewBtn);
  section.append(previewRow);

  /** Reflect the current style choice in the cards and enforce availability. */
  function applySelected() {
    for (const [value, el] of cardEls) {
      const isSel = value === selected;
      el.classList.toggle('is-selected', isSel);
      el.setAttribute('aria-pressed', String(isSel));
    }
    const canEnforce = !soon && selected === NotifyStyle.WINDOW;
    enforceInput.disabled = !canEnforce;
    enforceRow.classList.toggle('is-disabled', !canEnforce);
    enforceRow.title = canEnforce ? '' : 'Enforcement applies to the Break window style.';
  }
  applySelected();

  return section;
}

// --- detail view ----------------------------------------------------------
function renderDetail(page, settings) {
  const frag = document.createDocumentFragment();

  const back = document.createElement('button');
  back.type = 'button';
  back.className = 'backlink';
  back.innerHTML = '<span aria-hidden="true">‹</span> All features';
  back.addEventListener('click', () => {
    location.hash = '';
  });
  frag.append(back);

  const header = document.createElement('div');
  header.className = 'detail__header';
  header.innerHTML =
    `<div class="detail__icon">${page.icon}</div>` +
    `<div><h2 class="detail__title">${page.name}</h2>` +
    `<p class="detail__desc">${page.short}</p></div>`;
  frag.append(header);

  if (page.comingSoon) {
    const note = document.createElement('p');
    note.className = 'soon-note';
    note.textContent =
      'This runs a pose model entirely on your device — no video ever leaves the browser. It’s on the roadmap and not active yet.';
    frag.append(note);
  }

  // The global notification style + enforce + preview live on the behavior page.
  if (page.id === GENERAL.id) {
    frag.append(
      renderNotifyChooser({
        stylePath: 'notify.style',
        enforcePath: 'notify.enforce',
        kind: BreakKind.EYE_STRETCH,
        settings,
      }),
    );
  }

  // Working hours has a bespoke editor rather than the generic field rows.
  if (page.id === SCHEDULE.id) {
    frag.append(renderScheduleEditor(settings));
    view.replaceChildren(frag);
    return;
  }

  const section = document.createElement('section');
  section.className = 'section';
  for (const field of page.fields) section.append(fieldRow(field, settings));
  frag.append(section);

  view.replaceChildren(frag);
}

// --- working-hours editor -------------------------------------------------
/**
 * Editor for `settings.schedule`: a master toggle, a weekday chip row, and a list
 * of add/removable time slots. Structural changes persist the whole schedule and
 * re-render the page so enabled/disabled state stays consistent.
 * @param {object} settings
 */
function renderScheduleEditor(settings) {
  // Work on a clone so edits are staged, then persisted as a whole object.
  const schedule = structuredClone(settings.schedule);

  async function save(next) {
    await saveSettings({ schedule: next });
    route(); // re-render from fresh settings
  }

  const section = document.createElement('section');
  section.className = 'section';

  // Master toggle row.
  const toggleRow = document.createElement('label');
  toggleRow.className = 'field';
  const toggleLabel = document.createElement('span');
  toggleLabel.className = 'field__label';
  toggleLabel.innerHTML =
    'Only remind during working hours' +
    '<span class="field__sub">When off, reminders run any time you’re active.</span>';
  toggleRow.append(
    toggleLabel,
    toggleSwitch('schedule.enabled', schedule.enabled, {
      onChange: (checked) => save({ ...schedule, enabled: checked }),
    }),
  );
  section.append(toggleRow);

  // The rest is only meaningful when the schedule is on.
  const body = document.createElement('div');
  body.className = 'schedule__body';
  if (!schedule.enabled) body.classList.add('is-disabled');

  // Weekday chips.
  const daysBlock = document.createElement('div');
  daysBlock.className = 'schedule__block';
  const daysLabel = document.createElement('div');
  daysLabel.className = 'schedule__block-label';
  daysLabel.textContent = 'Active days';
  const chips = document.createElement('div');
  chips.className = 'daychips';
  const activeDays = new Set(schedule.days ?? []);
  for (const day of WEEKDAYS) {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'daychip';
    chip.textContent = day.letter;
    chip.title = day.short;
    chip.setAttribute('aria-label', day.short);
    const on = activeDays.has(day.index);
    chip.classList.toggle('is-on', on);
    chip.setAttribute('aria-pressed', String(on));
    chip.disabled = !schedule.enabled;
    chip.addEventListener('click', () => {
      const days = new Set(schedule.days ?? []);
      days.has(day.index) ? days.delete(day.index) : days.add(day.index);
      save({ ...schedule, days: [...days].sort((a, b) => a - b) });
    });
    chips.append(chip);
  }
  daysBlock.append(daysLabel, chips);
  body.append(daysBlock);

  // Time slots.
  const slotsBlock = document.createElement('div');
  slotsBlock.className = 'schedule__block';
  const slotsLabel = document.createElement('div');
  slotsLabel.className = 'schedule__block-label';
  slotsLabel.textContent = 'Time slots';
  slotsBlock.append(slotsLabel);

  const slots = Array.isArray(schedule.slots) ? schedule.slots : [];
  slots.forEach((slot, index) => {
    slotsBlock.append(
      slotRow(slot, {
        disabled: !schedule.enabled,
        canRemove: slots.length > 1,
        onChange: (patch) => {
          const nextSlots = slots.map((s, i) => (i === index ? { ...s, ...patch } : s));
          save({ ...schedule, slots: nextSlots });
        },
        onRemove: () => save({ ...schedule, slots: slots.filter((_, i) => i !== index) }),
      }),
    );
  });

  const addBtn = document.createElement('button');
  addBtn.type = 'button';
  addBtn.className = 'btn schedule__add';
  addBtn.textContent = '＋ Add time slot';
  addBtn.disabled = !schedule.enabled;
  addBtn.addEventListener('click', () => {
    const last = slots[slots.length - 1] ?? { start: '09:00', end: '17:00' };
    save({ ...schedule, slots: [...slots, { start: last.end, end: '18:00' }] });
  });
  slotsBlock.append(addBtn);

  // Gentle validation hint for slots the scheduler will ignore.
  if (schedule.enabled && normalizeSlots(slots).length < slots.length) {
    const warn = document.createElement('p');
    warn.className = 'schedule__warn';
    warn.textContent = 'Each slot’s end time must be after its start time.';
    slotsBlock.append(warn);
  }

  body.append(slotsBlock);
  section.append(body);
  return section;
}

/** One editable time-slot row: start – end, with an optional remove button. */
function slotRow(slot, { disabled, canRemove, onChange, onRemove }) {
  const row = document.createElement('div');
  row.className = 'slot';

  const start = document.createElement('input');
  start.type = 'time';
  start.className = 'slot__time';
  start.value = slot.start ?? '';
  start.disabled = disabled;
  start.addEventListener('change', () => onChange({ start: start.value }));

  const dash = document.createElement('span');
  dash.className = 'slot__dash';
  dash.textContent = '–';

  const end = document.createElement('input');
  end.type = 'time';
  end.className = 'slot__time';
  end.value = slot.end ?? '';
  end.disabled = disabled;
  end.addEventListener('change', () => onChange({ end: end.value }));

  const remove = document.createElement('button');
  remove.type = 'button';
  remove.className = 'slot__remove';
  remove.setAttribute('aria-label', 'Remove this time slot');
  remove.textContent = '✕';
  remove.disabled = disabled || !canRemove;
  remove.addEventListener('click', onRemove);

  row.append(start, dash, end, remove);
  return row;
}

// --- router ---------------------------------------------------------------
function parseRoute() {
  const match = location.hash.match(/^#\/feature\/([\w-]+)$/);
  return match ? { name: 'detail', id: match[1] } : { name: 'home' };
}

async function route() {
  const settings = await getSettings();
  const current = parseRoute();
  if (current.name === 'detail' && PAGES.has(current.id)) {
    renderDetail(PAGES.get(current.id), settings);
  } else {
    renderHome(settings);
  }
  view.scrollTo?.(0, 0);
}

window.addEventListener('hashchange', route);
document.getElementById('version').textContent = `v${chrome.runtime.getManifest().version}`;
route();
