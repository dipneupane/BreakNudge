/**
 * The break report dashboard. Reads the rolling stats directly from storage (via
 * the shared stats module) and renders an at-a-glance health view: headline KPIs,
 * highlighted records, a per-day sit-time chart, and a detailed day-by-day table.
 */

import { getReport } from '../shared/stats.js';
import { formatDuration } from '../shared/util.js';

const app = document.getElementById('app');
const rangeEl = document.getElementById('range');

const RANGES = [7, 14, 30];
let range = 14;

// --- date helpers ---------------------------------------------------------
/** Parse a "YYYY-MM-DD" stats key into a local Date. */
function parseDate(key) {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}
const fmtShort = (key) =>
  parseDate(key).toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });
const fmtWeekday = (key) => parseDate(key).toLocaleDateString([], { weekday: 'narrow' });
const fmtDayNum = (key) => String(parseDate(key).getDate());

/** Percentage label from a 0–1 ratio, or "—" when there's nothing to measure. */
const pct = (ratio) =>
  ratio === null || ratio === undefined ? '—' : `${Math.round(ratio * 100)}%`;

// --- small builders -------------------------------------------------------
function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function kpiCard({ value, label, sub, accent = false }) {
  const card = el('div', `kpi${accent ? ' kpi--accent' : ''}`);
  card.append(el('div', 'kpi__value', value), el('div', 'kpi__label', label));
  if (sub) card.append(el('div', 'kpi__sub', sub));
  return card;
}

// --- sit-time chart -------------------------------------------------------
/**
 * A responsive bar chart of sit time per day. Today is drawn in the brand color;
 * the longest-sit day gets a marker dot. Pure inline SVG — no chart library.
 */
function renderChart(report) {
  const days = report.days;
  const maxSeconds = Math.max(1, ...days.map((d) => d.activeSeconds));
  const longestKey = report.highlights.longestSitDay?.date;

  const W = 720;
  const H = 200;
  const padBottom = 28;
  const padTop = 8;
  const chartH = H - padBottom - padTop;
  const slot = W / days.length;
  const barW = Math.min(38, slot * 0.6);

  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.setAttribute('class', 'chart__svg');
  svg.setAttribute('role', 'img');
  svg.setAttribute(
    'aria-label',
    `Sit time per day for the last ${days.length} days, peaking at ${formatDuration(maxSeconds)}.`,
  );

  days.forEach((day, i) => {
    const cx = i * slot + slot / 2;
    const h = Math.round((day.activeSeconds / maxSeconds) * chartH);
    const y = padTop + chartH - h;

    const bar = document.createElementNS(ns, 'rect');
    bar.setAttribute('x', String(cx - barW / 2));
    bar.setAttribute('y', String(y));
    bar.setAttribute('width', String(barW));
    bar.setAttribute('height', String(Math.max(2, h)));
    bar.setAttribute('rx', '4');
    bar.setAttribute(
      'class',
      `chart__bar${day.isToday ? ' chart__bar--today' : ''}${
        day.activeSeconds === 0 ? ' chart__bar--empty' : ''
      }`,
    );
    const title = document.createElementNS(ns, 'title');
    title.textContent = `${fmtShort(day.date)} — ${formatDuration(day.activeSeconds)} sit, ${day.breaks} breaks`;
    bar.append(title);
    svg.append(bar);

    // Marker on the longest-sit day.
    if (day.date === longestKey && day.activeSeconds > 0) {
      const dot = document.createElementNS(ns, 'circle');
      dot.setAttribute('cx', String(cx));
      dot.setAttribute('cy', String(y - 8));
      dot.setAttribute('r', '3');
      dot.setAttribute('class', 'chart__peak');
      svg.append(dot);
    }

    // X-axis label — weekday initial, plus the date number on wider slots.
    const label = document.createElementNS(ns, 'text');
    label.setAttribute('x', String(cx));
    label.setAttribute('y', String(H - 10));
    label.setAttribute('text-anchor', 'middle');
    label.setAttribute('class', `chart__label${day.isToday ? ' chart__label--today' : ''}`);
    label.textContent =
      days.length > 20 ? fmtWeekday(day.date) : `${fmtWeekday(day.date)} ${fmtDayNum(day.date)}`;
    svg.append(label);
  });

  const card = el('section', 'card chart');
  const head = el('div', 'card__head');
  head.append(el('h2', 'card__title', 'Sit time per day'));
  const legend = el('div', 'chart__legend');
  legend.append(
    legendItem('chart__dot--today', 'Today'),
    legendItem('chart__dot--peak', 'Longest day'),
  );
  head.append(legend);
  card.append(head, svg);
  return card;
}

function legendItem(dotClass, text) {
  const item = el('span', 'chart__legend-item');
  item.append(el('span', `chart__dot ${dotClass}`), document.createTextNode(text));
  return item;
}

// --- day table ------------------------------------------------------------
function renderTable(report) {
  const card = el('section', 'card');
  card.append(el('h2', 'card__title', 'Day by day'));

  const wrap = el('div', 'table-wrap');
  const table = el('table', 'table');
  const bestKey = report.highlights.bestBreakDay?.date;

  const thead = el('thead');
  const hr = el('tr');
  for (const h of ['Day', 'Sit time', 'Taken', 'Snoozed', 'Skipped', 'Follow-through']) {
    const th = el('th', undefined, h);
    if (h !== 'Day') th.className = 'num';
    hr.append(th);
  }
  thead.append(hr);
  table.append(thead);

  const tbody = el('tbody');
  // Most recent first for the table.
  for (const day of [...report.days].reverse()) {
    const tr = el('tr', day.isToday ? 'is-today' : undefined);

    const dayCell = el('td');
    dayCell.append(document.createTextNode(fmtShort(day.date)));
    if (day.isToday) dayCell.append(el('span', 'tag tag--today', 'Today'));
    if (day.date === bestKey) dayCell.append(el('span', 'tag tag--best', 'Best'));
    tr.append(dayCell);

    tr.append(
      el('td', 'num', day.activeSeconds ? formatDuration(day.activeSeconds) : '—'),
      el('td', 'num', String(day.breaks)),
      el('td', 'num', String(day.snoozed)),
      el('td', 'num', String(day.skipped)),
      el('td', 'num', pct(day.followThrough)),
    );
    tbody.append(tr);
  }
  table.append(tbody);
  wrap.append(table);
  card.append(wrap);
  return card;
}

// --- empty state ----------------------------------------------------------
function renderEmpty() {
  const empty = el('section', 'empty');
  empty.append(
    el('div', 'empty__emoji', '🌱'),
    el('h2', 'empty__title', 'No break data yet'),
    el(
      'p',
      'empty__text',
      'Once BreakNudge has run for a bit, your sit time and breaks will show up here. Try “Take a break now” from the popup to get started.',
    ),
  );
  return empty;
}

// --- highlights record strip ----------------------------------------------
function renderRecords(report) {
  const { highlights } = report;
  const card = el('section', 'card records');
  card.append(el('h2', 'card__title', 'Highlights'));

  const grid = el('div', 'records__grid');
  grid.append(
    recordItem('🏆', 'Best day', bestDayText(highlights.bestBreakDay)),
    recordItem('⏱️', 'Longest sit day', longestText(highlights.longestSitDay)),
    recordItem('📊', 'Average sit / day', formatDuration(highlights.avgActiveSeconds)),
  );
  card.append(grid);
  return card;
}

function recordItem(emoji, label, value) {
  const item = el('div', 'record');
  item.append(
    el('div', 'record__emoji', emoji),
    el('div', 'record__label', label),
    el('div', 'record__value', value),
  );
  return item;
}
function bestDayText(day) {
  return day ? `${fmtShort(day.date)} · ${day.breaks} breaks` : '—';
}
function longestText(day) {
  return day ? `${fmtShort(day.date)} · ${formatDuration(day.activeSeconds)}` : '—';
}

// --- render ---------------------------------------------------------------
async function render() {
  const report = await getReport(range);
  const frag = document.createDocumentFragment();

  if (report.totals.daysTracked === 0) {
    frag.append(renderEmpty());
    app.replaceChildren(frag);
    return;
  }

  // KPI row.
  const kpis = el('div', 'kpis');
  kpis.append(
    kpiCard({
      value: formatDuration(report.totals.activeSeconds),
      label: 'Sit time',
      sub: `over ${report.totals.daysTracked} active day${report.totals.daysTracked === 1 ? '' : 's'}`,
      accent: true,
    }),
    kpiCard({
      value: String(report.totals.breaks),
      label: 'Breaks taken',
      sub: `last ${range} days`,
    }),
    kpiCard({
      value: `${report.highlights.currentStreak}d`,
      label: 'Current streak',
      sub: 'days with a break',
    }),
    kpiCard({
      value: pct(report.highlights.followThrough),
      label: 'Follow-through',
      sub: 'taken vs skipped',
    }),
  );
  if (report.totals.pomodoros > 0) {
    kpis.append(
      kpiCard({
        value: String(report.totals.pomodoros),
        label: 'Focus sessions',
        sub: `Pomodoros · last ${range} days`,
      }),
    );
  }
  frag.append(kpis);

  frag.append(renderChart(report));
  frag.append(renderRecords(report));
  frag.append(renderTable(report));

  app.replaceChildren(frag);
}

// --- range control --------------------------------------------------------
function renderRangeControl() {
  rangeEl.replaceChildren();
  for (const value of RANGES) {
    const btn = el('button', `range__btn${value === range ? ' is-active' : ''}`, `${value}d`);
    btn.type = 'button';
    btn.setAttribute('aria-pressed', String(value === range));
    btn.addEventListener('click', () => {
      if (range === value) return;
      range = value;
      renderRangeControl();
      render();
    });
    rangeEl.append(btn);
  }
}

document
  .getElementById('open-options')
  .addEventListener('click', () => chrome.runtime.openOptionsPage());
document.getElementById('version').textContent = `v${chrome.runtime.getManifest().version}`;

renderRangeControl();
render();
