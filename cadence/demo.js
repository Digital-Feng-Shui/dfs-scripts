/* Cadence (/cadence): the hero demo. One module, loaded only on that page (page head code):
   <script type="module" src="https://cdn.jsdelivr.net/gh/Digital-Feng-Shui/dfs-scripts@cadence-v0.5.0/cadence/demo.min.js"></script>

   [data-cadence-demo]: an empty Webflow div. This fills it with Cadence's panel as the app draws it (DFS/timer:
   Theme.swift for the colours, TimerView / TodoPane / Overview for the sizes): the timer, then To do sliding out from
   behind its handle, then Insights with its columns growing in.

   It works like the app, with your own keys while it is on screen (Rim, 1 Dec: "the tab can actually control them"):
   tab / shift-tab walk the panes (to do, insights, close), space stops and starts the clock (stopped, the field empties
   and space opens the project list: project first), esc steps back and at last closes Cadence, c makes a to-do,
   up / down light a to-do, return puts the clock on it, space finishes it (the one the clock is on hands over to
   "Next up"), s and p open its stage and priority lists, delete removes it and cmd Z takes the last change back,
   left / right and 0 to 4 switch To do's project. A web page gets no fn key, so fn is its keycap in the strip above
   the panel: it opens a closed Cadence, and in an open one the project list (as fn does on the Mac).
   By pointer: the keycaps, the handles and the x; a to-do's tick, play, stage and priority, and a click opens its card
   (rename, bin); the project and the task in the timer's field open their lists (digits pick); the play on a day's row
   switches to that project. In Insights: Week / Month / Year, the steppers and Today, a column under the pointer
   splits into its projects, a project's tick takes it out of the chart, and further down the Rhythm check.
   Keys: tab, space and c are taken while the panel is at least half in view, nothing on the page has the focus and a
   mouse or finger has been used at all (someone who only uses the keyboard keeps every key and works the demo's real
   buttons); everything else, and the wheel over its lists, only once you've clicked or pressed a key in the demo.

   Sizes: everything is drawn in "u", one point of the app. Wide (the box is 1000px or more) = the three panes side by
   side, 1240u in all, kept 40px inside the page's side lines; narrower = one pane at a time, the next one coming in
   from the right, with a switch underneath.
   Day and night follow the site (html.dfs-night), with the app's own light and dark colours.
   It plays once when it comes into view; the clock and the breathing row only run while it's on screen.
   Further down the page the same script draws the parts that show Cadence instead of describing it, into
   [data-cadence-show="..."] hosts: "insights" (a board: the per-day chart to hover, "When you work", the projects
   as bars or a donut with their tick list, the All projects table, the Rhythm check), "step-timer" / "step-todo" /
   "step-insights" (a piece of each pane for How It Works), "fn" and "merge" (two small loops for the problem section), "menubar" (Why Cadence: the menu bar close up), "rhythms" and
   "rhythms-stop" (Works With Rhythms: the clock starts and Rhythms closes distractions; it stops and they open again).
   All names, to-dos and hours are made up (Rim's real projects never go on the page). */

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const HERE = new URL('.', import.meta.url).href;
// CSS in "u" units (1u = one point of the app's panel): u() turns 12u into calc(var(--u)*12)
const u = css => css.replace(/(-?\d*\.?\d+)u\b/g, 'calc(var(--u)*$1)');
// Each part of the page may bring its own CSS: EXTRA_CSS.push(u(`...`)) next to its own code; injectCSS adds them after the main sheet.
const EXTRA_CSS = [];

/* ---------- sample data ---------- */

const PROJECTS = [
  { key: 'dfs', name: 'Digital Feng Shui', tag: 'DFS' },
  { key: 'cw', name: 'Client work', tag: 'CW' },
  { key: 'adm', name: 'Admin', tag: 'ADM' },
  { key: 'lea', name: 'Learning', tag: 'LEA' },
];
const P = Object.fromEntries(PROJECTS.map(p => [p.key, p]));
const TASK = 'Write the script for lesson 3';
// project, stage (doing | waiting | next | later), title, priority (4 urgent, 3 high, 2 medium, 1 low, 0 none)
const TODOS = [
  ['dfs', 'doing', TASK, 4], ['dfs', 'doing', 'Test the new onboarding', 3], ['dfs', 'doing', 'Finish module 2', 2],
  ['dfs', 'waiting', 'Feedback on the landing page', 2],
  ['dfs', 'next', 'Plan the beta test', 3], ['dfs', 'next', 'Draft the launch email', 3], ['dfs', 'next', 'Update the pricing page', 3],
  ['dfs', 'later', 'Record the intro video', 2], ['dfs', 'later', 'Tidy the lesson notes', 2], ['dfs', 'later', 'Write the welcome email', 1],
  ['cw', 'doing', 'Homepage wireframes', 3], ['cw', 'next', 'Send the proposal', 3], ['cw', 'next', 'Prepare the review call', 2], ['cw', 'later', 'Collect testimonials', 1],
  ['adm', 'waiting', 'Reply from the accountant', 2], ['adm', 'next', 'Send this month\'s invoices', 4], ['adm', 'next', 'Renew the domain', 2],
  ['lea', 'doing', 'Typography course, chapter 4', 2], ['lea', 'next', 'Read up on spring animations', 1],
].map(([p, stage, title, prio], id) => ({ id, p, stage, title, prio }));
const STAGES = [['doing', 'Doing'], ['waiting', 'Waiting'], ['next', 'To do'], ['later', 'Backlog']];
const STAGE_NAME = { doing: 'Doing', waiting: 'Waiting', next: 'To do', later: 'Backlog', done: 'Done' };
// The arrow on a row: one stage up or down (TodoRow.stepping)
const STEP = { next: ['doing', 'arrowUp', 'Start doing it: to Doing'], doing: ['next', 'arrowDown', 'Not now: back to To do'], later: ['next', 'arrowUp', 'Pick it up: to To do'] };
const STAGE_MENU = ['later', 'next', 'doing', 'waiting', 'done'];   // the stage menu, in Linear's order, numbered 1 to 5
const PRIO_NAME = ['No priority', 'Low', 'Medium', 'High', 'Urgent'];
const PRIO_MENU = [0, 4, 3, 2, 1];                                  // No priority, Urgent, High, Medium, Low, numbered 0 to 4
// Each stage sorts Urgent first and No priority last
const byPriority = (a, b) => (a.prio ? 5 - a.prio : 9) - (b.prio ? 5 - b.prio : 9);
const TODAY = { dfs: 190, cw: 125, adm: 25 };   // minutes, before the running hour

/* ---------- time ---------- */

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const midnight = d => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const dayNumber = d => Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
const monday = d => addDays(d, -((d.getDay() + 6) % 7));
const NOW = new Date(), TODAY0 = midnight(NOW);
const FIRST = monday(addDays(TODAY0, 7 - 400)), HISTORY = dayNumber(TODAY0) - dayNumber(FIRST) + 1;   // the sample's first day, always a Monday (so the first week, month and year hold time): the charts and the table's All time cover the same days
function isoWeek(d) {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const wd = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - wd);
  return Math.ceil(((t - Date.UTC(t.getUTCFullYear(), 0, 1)) / 864e5 + 1) / 7);
}
// "1h 20m", "45m", "3h" (Format.hours)
function hm(min) { min = Math.max(0, Math.floor(min)); const h = Math.floor(min / 60), m = min % 60; return h === 0 ? m + 'm' : m === 0 ? h + 'h' : h + 'h ' + m + 'm'; }
const hhmm = min => String(Math.floor(min / 60)).padStart(2, '0') + ':' + String(min % 60).padStart(2, '0');
function clockText(s) { const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return h + ':' + String(m).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); }

// The same made-up day every time, for any date: weekdays 5.5 to 8.5 hours over the four projects, a short Saturday
// now and then, Sundays off, nothing in the future; today is what the timer's list shows.
function rng(seed) { let a = (seed * 2654435761) >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const dayCache = new Map();
function dayParts(d) {
  const n = dayNumber(d);
  if (dayCache.has(n)) return dayCache.get(n);
  let parts = {};
  if (n === dayNumber(TODAY0)) parts = { ...TODAY };
  else if (n < dayNumber(TODAY0) && n >= dayNumber(FIRST)) {
    const r = rng(n), wd = d.getDay(), five = x => Math.round(x / 5) * 5;
    if (wd === 6) { if (r() < 0.3) parts = { dfs: five(80 + r() * 100) }; }
    else if (wd !== 0) {
      const total = 330 + r() * 180, a = 0.45 + r() * 0.2, b = 0.2 + r() * 0.14, c = 0.05 + r() * 0.07, learn = r() < 0.55;
      parts = { dfs: five(total * a), cw: five(total * b), adm: five(total * c) };
      if (learn) parts.lea = five(total * Math.max(0.04, 1 - a - b - c));
    }
  }
  dayCache.set(n, parts);
  return parts;
}
const sum = parts => Object.values(parts).reduce((a, b) => a + b, 0);

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/* ---------- small drawings ---------- */

const svg = (box, body, cls = '') => `<svg class="cd-i ${cls}" viewBox="0 0 ${box} ${box}" fill="none" aria-hidden="true">${body}</svg>`;
const ICON = {
  x: svg(12, '<path d="M2.5 2.5l7 7M9.5 2.5l-7 7" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>'),
  left: svg(12, '<path d="M7.5 2.5L4 6l3.5 3.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>'),
  right: svg(12, '<path d="M4.5 2.5L8 6 4.5 9.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>'),
  down: svg(8, '<path d="M1.5 3L4 5.5 6.5 3" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/>'),
  plus: svg(12, '<path d="M6 2v8M2 6h8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>'),
  play: svg(12, '<path d="M3.2 1.8v8.4L10.4 6z" fill="currentColor"/>'),
  stop: svg(12, '<rect x="2.2" y="2.2" width="7.6" height="7.6" rx="1.2" fill="currentColor"/>'),
  back: svg(12, '<path d="M4.4 3h6.1v6H4.4L1.5 6z" stroke="currentColor" stroke-width="1.1" stroke-linejoin="round"/><path d="M6.2 4.8l2.4 2.4M8.6 4.8L6.2 7.2" stroke="currentColor" stroke-width="1" stroke-linecap="round"/>'),
  cog: svg(16, '<circle cx="8" cy="8" r="5.6" stroke="currentColor" stroke-width="2.2" stroke-dasharray="2.2 2.2"/><circle cx="8" cy="8" r="4.3" stroke="currentColor" stroke-width="1.3"/><circle cx="8" cy="8" r="1.7" stroke="currentColor" stroke-width="1.2"/>'),
  check: svg(12, '<path d="M2.4 6.4l2.4 2.4 4.8-5.4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>'),
  enter: svg(12, '<path d="M9.5 2.5v4.2h-6M5.6 4.4L3.2 6.7l2.4 2.3" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/>'),
  shift: svg(12, '<path d="M6 1.8L1.8 6.2h2.3v3.6h3.8V6.2h2.3z" stroke="currentColor" stroke-width="1.1" stroke-linejoin="round"/>'),
  globe: svg(12, '<circle cx="6" cy="6" r="4.4" stroke="currentColor" stroke-width="1"/><path d="M1.6 6h8.8M6 1.6c-2.2 2.4-2.2 6.4 0 8.8M6 1.6c2.2 2.4 2.2 6.4 0 8.8" stroke="currentColor" stroke-width="1"/>'),
  arrowUp: svg(12, '<path d="M6 9.8V2.4M2.8 5.4L6 2.2l3.2 3.2" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>'),
  arrowDown: svg(12, '<path d="M6 2.2v7.4M2.8 6.6L6 9.8l3.2-3.2" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>'),
  bin: svg(12, '<path d="M2.2 3.4h7.6M4.6 3.4V2.2h2.8v1.2M3.2 3.4l.5 6.4h4.6l.5-6.4" stroke="currentColor" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round"/>'),
  out: svg(8, '<path d="M2 6l4-4M2.8 2H6v3.2" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/>'),
  donut: svg(12, '<circle cx="6" cy="6" r="4.4" stroke="currentColor" stroke-width="1.2"/><path d="M6 1.6V6h4.4" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/>'),
  sortDown: svg(8, '<path d="M4 1.4v5M1.8 4.4L4 6.6l2.2-2.2" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/>'),
  sortUp: svg(8, '<path d="M4 6.6v-5M1.8 3.6L4 1.4l2.2 2.2" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/>'),
  bars: svg(12, '<rect x="1.5" y="6" width="2.4" height="4.5" rx=".5" fill="currentColor"/><rect x="4.8" y="3.5" width="2.4" height="7" rx=".5" fill="currentColor"/><rect x="8.1" y="1.5" width="2.4" height="9" rx=".5" fill="currentColor"/>'),
};
// A stage's diamond (StageIcon): Doing half filled in blue, Waiting violet with a dot, To do an outline, Backlog dashed
const DIA = 'M7 1.4L12.6 7 7 12.6 1.4 7z';
function stageIcon(stage) {
  const s = 'stroke-width="1.4" stroke-linejoin="round"';
  const body = stage === 'doing' ? `<path d="M1.4 7h11.2L7 12.6z" fill="var(--calm)"/><path d="${DIA}" stroke="var(--calm)" ${s}/>`
    : stage === 'waiting' ? `<path d="${DIA}" stroke="var(--p-violet)" ${s}/><circle cx="7" cy="7" r="1.7" fill="var(--p-violet)"/>`
    : stage === 'done' ? `<path d="${DIA}" fill="var(--calm)" stroke="var(--calm)" ${s}/>`
    : stage === 'later' ? `<path d="${DIA}" stroke="var(--soft)" ${s} stroke-dasharray="2 1.8"/>`
    : `<path d="${DIA}" stroke="var(--soft)" ${s}/>`;
  return svg(14, body, 'cd-stage-i');
}
// Priority (PriorityIcon): three small diamonds, as many filled as it matters; all three vermilion for urgent
function priorityIcon(p) {
  if (!p) return '<span class="cd-prio"></span>';
  const filled = p >= 3 ? 3 : p, tint = p === 4 ? 'var(--p-vermilion)' : 'var(--soft)';
  let out = '';
  for (let i = 0; i < 3; i++) out += i < filled ? `<path d="M${3.5 + i * 9} 0.5l3 3-3 3-3-3z" fill="${tint}"/>` : `<path d="M${3.5 + i * 9} 1l2.5 2.5-2.5 2.5-2.5-2.5z" stroke="${tint}" stroke-opacity=".6"/>`;
  return `<svg class="cd-prio" viewBox="0 0 25 7" fill="none" aria-hidden="true">${out}</svg>`;
}
const dia = (size, cls = '', inner = '') => `<span class="cd-dia ${cls}" style="--s:${size}">${inner ? `<b>${inner}</b>` : ''}</span>`;
const KEYFACE = { del: ICON.back, enter: ICON.enter, fn: ICON.globe + 'fn', '⇧': ICON.shift };
const key = (label, act) => act ? `<button type="button" class="cd-key is-live" data-act="${act}" aria-label="${label}">${KEYFACE[label] || label}</button>` : `<span class="cd-key">${KEYFACE[label] || label}</span>`;

/* ---------- the panes ---------- */

function timerPane() {
  return `<div class="cd-pane cd-timer">
  <div class="cd-thead">
    <div class="cd-row1"><div class="cd-clock" data-clock>1:02:41</div><span class="cd-sq cd-cog">${ICON.cog}</span></div>
    <div class="cd-hints" data-hints></div>
    <div class="cd-row3">
      <div class="cd-field" data-field><button type="button" class="cd-proj" data-act="picker" data-proj aria-label="Pick a project"></button><i class="cd-vr"></i><button type="button" class="cd-task" data-act="tasks" data-task aria-label="Pick or change the task"></button></div>
      <button type="button" class="cd-go" data-act="go" data-go aria-label="Stop the clock">${ICON.stop}</button>
      <div class="cd-menu" data-menu></div>
      <div class="cd-tasks" data-tasks></div>
    </div>
  </div>
  <div class="cd-hr"></div>
  <div class="cd-list" data-list></div>
</div>`;
}

// One day's rows, one per project: how many entries, first start to last stop. The one worked on last is on top
function dayRows(d) {
  const parts = dayParts(d), r = rng(dayNumber(d) + 7);
  let at = 520 + Math.round(r() * 8) * 5;   // from about 08:40
  return Object.keys(parts).map(k => {
    const count = k === 'adm' ? 1 : 1 + Math.floor(r() * 3), pause = count > 1 ? 10 + Math.round(r() * 5) * 5 : 0;
    const row = { key: k, min: parts[k], count, from: at, to: at + parts[k] + pause };
    at = row.to + (r() < 0.5 ? 0 : 15 + Math.round(r() * 6) * 5);
    return row;
  }).reverse();
}
// The last three days with time (the app's list goes on; the pane scrolls)
function listDays() {
  const days = [];
  for (let back = 0; days.length < 3 && back < 12; back++) {
    const d = addDays(TODAY0, -back), rows = dayRows(d);
    if (!rows.length) continue;
    if (back === 0) rows.sort((a, b) => (b.key === 'dfs') - (a.key === 'dfs'));   // the clock is on it: worked on last
    days.push({ label: back === 0 ? 'Today' : back === 1 ? 'Yesterday' : `${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)}`, rows, today: back === 0 });
  }
  return days;
}
// The last 30 days in three numbers (Insights: Average day, Days off, Switches a day)
function recent() {
  let worked = 0, total = 0, switches = 0;
  for (let back = 0; back < 30; back++) { const rows = dayRows(addDays(TODAY0, -back)); if (!rows.length) continue; worked++; total += rows.reduce((a, r) => a + r.min, 0); switches += rows.reduce((a, r) => a + r.count, 0) - 1; }
  return { average: worked ? total / worked : 0, off: 30 - worked, switches: worked ? switches / worked : 0 };
}
function listHTML(days) {
  return days.map(day => `<div class="cd-day"><div class="cd-day-h"><span>${day.label}</span><span${day.today ? ' data-today-total' : ''}>${hm(day.rows.reduce((a, r) => a + r.min, 0))}</span></div>
  <div class="cd-card">${day.rows.map(r => `<div class="cd-entry p-${r.key}"><span class="cd-lead">${dia(28, '', r.count)}</span><span class="cd-entry-t"><span>${P[r.key].name}</span><small>${r.count === 1 && r.text ? `<span>${esc(r.text)}</span> · ` : ''}${hhmm(r.from)} – ${hhmm(r.to)}</small></span><button type="button" class="cd-again" data-again="${r.key}" aria-label="Switch the clock to ${P[r.key].name}">${ICON.play}</button><span class="cd-entry-d">${hm(r.min)}</span></div>`).join('')}</div></div>`).join('');
}

function todoPane() {
  return `<div class="cd-pane cd-todos">
  <div class="cd-head"><span class="cd-title">To do</span><i class="cd-grow"></i><button type="button" class="cd-ghost" data-act="new" aria-label="New to-do">+ New ${key('c')}</button><button type="button" class="cd-sq" data-act="close-todo" aria-label="Close To do">${ICON.x}</button></div>
  <div class="cd-chips" data-chips></div>
  <div class="cd-secs" data-secs></div>
  <div class="cd-drop" data-drop></div>
</div>`;
}
function chipsHTML(picked) {
  return `<button type="button" class="cd-chip is-all${picked ? '' : ' is-on'}" data-chip="" aria-pressed="${!picked}">All</button>` + PROJECTS.map(p => `<button type="button" class="cd-chip p-${p.key}${picked === p.key ? ' is-on' : ''}" data-chip="${p.key}" aria-label="${p.name}" aria-pressed="${picked === p.key}"><span class="cd-tag">${p.tag}</span>${picked === p.key ? `<span>${p.name}</span>` : ''}</button>`).join('') + `<span class="cd-chip is-plus">${ICON.plus}</span>`;
}
// One to-do: its stage, its title, tick and play (they come with the pointer or the keys; the one the clock is on
// keeps its tick), its project's tag in All, its priority
function todoHTML(t, st) {
  const mv = t.done ? null : STEP[t.stage], current = st.clock.todo === t.id, cls = (current ? ' is-current' : '') + (st.lit === t.id ? ' is-lit' : '') + (t.done ? ' is-done' : '');
  return `<div class="cd-todo${cls}" data-todo="${t.id}"><button type="button" class="cd-lead" data-stage-of="${t.id}" aria-label="Stage: ${STAGE_NAME[t.stage]}">${stageIcon(t.done ? 'done' : t.stage)}</button><span class="cd-todo-t">${esc(t.title)}</span><span class="cd-do">${mv ? `<button type="button" data-move="${t.id}" data-to="${mv[0]}" aria-label="${mv[2]}">${ICON[mv[1]]}</button>` : ''}<button type="button" data-done="${t.id}" aria-label="Done: ${esc(t.title)}">${ICON.check}</button>${current ? '' : `<button type="button" class="is-play" data-start="${t.id}" aria-label="Start the clock on: ${esc(t.title)}">${ICON.play}</button>`}</span>${st.project ? '' : `<span class="cd-tag p-${t.p}">${P[t.p].tag}</span>`}<button type="button" class="cd-prio-b" data-prio-of="${t.id}" aria-label="Priority: ${PRIO_NAME[t.prio]}">${priorityIcon(t.prio)}</button></div>`;
}
// The to-do's card (TodoForm), at the top of the list: the title with its bin, notes, then stage, priority and project;
// return, esc or a click elsewhere keep it
function formHTML(st, t) {
  const p = t ? t.p : st.project || 'dfs', stage = t ? t.stage : 'next', prio = t ? t.prio : 0;
  return `<form class="cd-form${t ? ' is-edit' : ''}" data-form="${t ? t.id : 'new'}"><div class="cd-form-top"><input type="text" data-new maxlength="60" placeholder="What needs doing?" aria-label="${t ? 'To-do' : 'New to-do'}" autocomplete="off" enterkeyhint="done" value="${t ? esc(t.title) : ''}">${t ? `<button type="button" class="cd-bin" data-bin="${t.id}" aria-label="Delete">${ICON.bin}</button>` : ''}</div><input type="text" class="cd-form-notes" placeholder="Notes, if you want them" aria-label="Notes" autocomplete="off" tabindex="-1"><div class="cd-form-row"><span class="cd-form-chip">${stageIcon(stage)}${STAGE_NAME[stage]}</span><span class="cd-form-chip">${prio ? priorityIcon(prio) : PRIO_NAME[0]}</span><span class="cd-form-chip"><span class="cd-tag p-${p}">${P[p].tag}</span></span><i class="cd-grow"></i><button type="submit" class="cd-solid">${t ? 'Save' : 'Add'} ${key('enter')}</button></div></form>`;
}
function todosHTML(st) {
  const mine = st.todos.filter(t => !st.project || t.p === st.project);
  const ed = st.editing != null ? st.todos.find(t => t.id === st.editing) : null;
  const form = st.adding ? formHTML(st) : ed ? formHTML(st, ed) : '';
  const secs = STAGES.map(([stage, title]) => {
    const rows = mine.filter(t => t.stage === stage).sort(byPriority);
    return rows.length ? `<div class="cd-sec"><div class="cd-sec-h">${stageIcon(stage)}<span>${title}</span><span class="cd-soft">${rows.filter(t => !t.done).length}</span></div><div class="cd-card">${rows.map(t => todoHTML(t, st)).join('')}</div></div>` : '';
  }).join('');
  // Ticked off the one the clock was on: what's next in that project, one key away (NextUpCard)
  const nu = st.nextUp, next = nu && nu.next != null ? st.todos.find(t => t.id === nu.next && t.stage !== 'done') : null;
  const card = nu && !st.adding && !ed ? `<div class="cd-next"><div class="cd-next-h">${stageIcon('done')}<span>Done · ${esc(nu.done)}</span><button type="button" data-act="next-close" aria-label="Not now">${ICON.x}</button></div>${next
    ? `<div class="cd-next-l">Next up</div><div class="cd-next-row">${stageIcon(next.stage)}<span>${esc(next.title)}</span>${priorityIcon(next.prio)}<button type="button" class="cd-solid" data-start="${next.id}">${ICON.play}Start ${key('enter')}</button></div>`
    : `<div class="cd-next-last">That was the last one in ${P[nu.p].tag}. Pick another below, or press C for a new one.</div>`}</div>` : '';
  const done = mine.filter(t => t.stage === 'done').length;
  const doneHead = done ? `<div class="cd-sec"><div class="cd-sec-h">${stageIcon('done')}<span>Done</span><span class="cd-soft">${done}</span>${ICON.right}</div></div>` : '';
  // nothing open here: say so, with the way to make one
  const empty = mine.some(t => t.stage !== 'done') || st.adding ? '' : `<div class="cd-card cd-empty"><div>${st.project ? `No to-dos for ${P[st.project].name} yet.` : 'No to-dos yet.'}</div><button type="button" class="cd-ghost" data-act="new">+ New ${key('c')}</button></div>`;
  return form + card + empty + secs + doneHead;
}

function insightsPane() {
  return `<div class="cd-pane cd-ins" data-ins>
  <div class="cd-head"><span class="cd-title">Insights</span><i class="cd-grow"></i>
    <div class="cd-seg" data-seg><i class="cd-seg-pill"></i>${['Days', 'Week', 'Month', 'Year'].map(t => `<button type="button" data-tab="${t.toLowerCase()}"${t === 'Days' ? ' tabindex="-1" aria-disabled="true"' : ''}>${t}</button>`).join('')}</div>
    <button type="button" class="cd-sq" data-act="close-ins" aria-label="Close Insights">${ICON.x}</button></div>
  <div class="cd-range"><button type="button" class="cd-sq" data-step="-1" aria-label="Earlier">${ICON.left}</button><span class="cd-range-t" data-range></span><button type="button" class="cd-sq" data-step="1" aria-label="Later">${ICON.right}</button><i class="cd-grow"></i><button type="button" class="cd-link" data-act="today" hidden>Today</button></div>
  <div class="cd-body" data-body>
    <div class="cd-tiles"><div class="cd-card cd-tile"><small data-logged-l>Logged</small><span data-logged></span></div><div class="cd-card cd-tile"><small>Daily average</small><span data-average></span></div></div>
    <div class="cd-card cd-chart"><div class="cd-cap" data-unit></div>
      <div class="cd-plotrow"><div class="cd-axis" data-axis></div><div class="cd-plot" data-plot></div></div>
      <div class="cd-xl" data-xl></div><div class="cd-detail" data-detail></div></div>
    <div class="cd-card cd-projects"><div class="cd-cap cd-phead"><span>Projects</span><span class="cd-pswitch"><button type="button" data-chart="donut" aria-label="As a donut">${ICON.donut}</button><button type="button" data-chart="bars" aria-label="As bars">${ICON.bars}</button></span><i class="cd-grow"></i><span data-ptotal></span></div><div class="cd-pbars" data-pbars></div><div class="cd-pdonut" data-pdonut hidden></div><div class="cd-prows" data-prows></div><div class="cd-pfoot"><span class="cd-hint"><span class="cd-keys">${key('⌥')}${key('click')}</span>only this one</span></div></div>
    <div class="cd-rule"></div>
    ${heatHTML()}
    <div class="cd-tiles" data-recent></div>
    <div class="cd-card cd-rhythm" data-rhythm></div>
  </div>
</div>`;
}

/* ---------- Insights: ranges, the chart, the projects ---------- */

// A week, month or year, as the app's TimeRange has them
function rangeOf(kind, d) {
  if (d < FIRST) d = FIRST;   // nothing before the sample's first day: a tab switched on the earliest range opens around that day
  const start = kind === 'week' ? monday(d) : kind === 'month' ? new Date(d.getFullYear(), d.getMonth(), 1) : new Date(d.getFullYear(), 0, 1);
  const end = kind === 'week' ? addDays(start, 7) : kind === 'month' ? new Date(start.getFullYear(), start.getMonth() + 1, 1) : new Date(start.getFullYear() + 1, 0, 1);
  return { kind, start, end };
}
const stepRange = (r, n) => rangeOf(r.kind, r.kind === 'week' ? addDays(r.start, 7 * n) : r.kind === 'month' ? new Date(r.start.getFullYear(), r.start.getMonth() + n, 1) : new Date(r.start.getFullYear() + n, 0, 1));
const holdsNow = r => r.start <= NOW && NOW < r.end;
function rangeTitle(r) {
  if (r.kind === 'week') {
    const w = 'W' + isoWeek(r.start);
    if (holdsNow(r)) return 'This week · ' + w;
    if (+stepRange(r, 1).start === +monday(TODAY0)) return 'Last week · ' + w;
    return `${r.start.getDate()} ${MONTHS[r.start.getMonth()].slice(0, 3)} · ${w}`;
  }
  if (r.kind === 'month') return holdsNow(r) ? 'This month · ' + MONTHS[r.start.getMonth()] : MONTHS[r.start.getMonth()] + ' ' + r.start.getFullYear();
  return holdsNow(r) ? 'This year · ' + r.start.getFullYear() : String(r.start.getFullYear());
}
// The range a tab opens on: the one around today, or the one before while today's has hardly begun (an empty chart
// on the 2nd of the month would show nothing)
function firstRange(kind) {
  const r = rangeOf(kind, TODAY0);
  const young = kind === 'week' ? (TODAY0.getDay() + 6) % 7 < 2 : kind === 'month' ? TODAY0.getDate() < 8 : TODAY0.getMonth() < 2;
  return young ? stepRange(r, -1) : r;
}
function buckets(r) {
  const out = [];
  if (r.kind === 'year') {
    for (let s = monday(r.start); s < r.end; s = addDays(s, 7)) {
      const parts = {}; let days = 0;
      for (let i = 0; i < 7; i++) { const d = addDays(s, i); if (d < r.start || d >= r.end) continue; const p = dayParts(d); if (sum(p)) days++; for (const k in p) parts[k] = (parts[k] || 0) + p[k]; }
      const i = out.length;
      out.push({ parts, days, label: i % 4 === 0 ? 'W' + isoWeek(s) : '', name: `W${isoWeek(s)} · ${spanText(s, addDays(s, 6))}`, now: s <= NOW && NOW < addDays(s, 7) });
    }
    return out;
  }
  for (let d = r.start; d < r.end; d = addDays(d, 1)) {
    const parts = dayParts(d), i = out.length;
    const label = r.kind === 'week' ? `${DAYS[d.getDay()]}<br>${d.getDate()}` : (d.getDay() === 1 || (i === 0 && (8 - d.getDay()) % 7 > 2) ? String(d.getDate()) : '');
    out.push({ parts, days: sum(parts) ? 1 : 0, label, name: +d === +TODAY0 ? 'Today' : +d === +addDays(TODAY0, -1) ? 'Yesterday' : `${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)}`, now: +d === +TODAY0 });
  }
  return out;
}
// "23–29 Nov", "28 Sep – 3 Oct" (TimeRange.span)
function spanText(a, b) {
  const m = d => MONTHS[d.getMonth()].slice(0, 3);
  return a.getMonth() === b.getMonth() ? `${a.getDate()}–${b.getDate()} ${m(b)}` : `${a.getDate()} ${m(a)} – ${b.getDate()} ${m(b)}`;
}
// Whole-hour lines, five at most, with room on top for the caps (RangeChart.scale)
function scaleFor(maxMin) {
  const hours = Math.max(maxMin / 60, 1), step = [1, 2, 4, 8, 12, 24, 48, 100, 200].find(s => hours / s <= 4) || 200;
  let top = Math.ceil(hours / step) * step;
  if (hours > top - step * 0.2) top += step;
  const ticks = [];
  for (let t = 0; t <= top; t += step) ticks.push(t);
  return { top: top * 60, ticks };
}

function drawRange(host, r, extra, hidden, chart = 'bars') {
  const q = s => host.querySelector(s), list = buckets(r), n = list.length;
  const more = sum(extra || {});
  if (more) { const t = list.find(b => b.now); if (t) { t.parts = { ...t.parts }; for (const k in extra) t.parts[k] = (t.parts[k] || 0) + extra[k]; t.days = t.days || 1; } }
  // every project's own time in the range, whatever is unticked: its row keeps showing it
  const all = PROJECTS.map(p => ({ p, min: list.reduce((a, b) => a + (b.parts[p.key] || 0), 0) })).filter(x => x.min).sort((a, b) => b.min - a.min);
  if (hidden.size) list.forEach(b => { b.parts = Object.fromEntries(Object.entries(b.parts).filter(([k]) => !hidden.has(k))); });
  list.forEach(b => { b.total = sum(b.parts); });
  const total = list.reduce((a, b) => a + b.total, 0);
  // days worked, counted after the filter (a year's columns are weeks, so the days are counted one by one)
  const seen = parts => Object.keys(parts).some(k => parts[k] && !hidden.has(k));
  let days = 0;
  for (let d = r.start; d < r.end; d = addDays(d, 1)) if (seen(dayParts(d)) || (+d === +TODAY0 && seen(extra || {}))) days++;
  const scale = scaleFor(Math.max(...list.map(b => b.total))), values = n <= 14, inset = n <= 7 ? 7 : n <= 14 ? 4 : n <= 31 ? 2 : 1;
  q('[data-range]').textContent = rangeTitle(r);
  q('[data-act="today"]').hidden = holdsNow(r);
  q('[data-logged-l]').textContent = hidden.size ? 'Logged · filtered' : 'Logged';
  q('[data-logged]').textContent = hm(total);
  q('[data-average]').textContent = hm(days ? total / days : 0);
  q('[data-unit]').textContent = r.kind === 'year' ? 'Per week' : 'Per day';
  q('[data-axis]').innerHTML = scale.ticks.map(t => `<span style="bottom:${t * 60 / scale.top * 100}%">${t}h</span>`).join('');
  const plot = q('[data-plot]');
  plot.style.setProperty('--inset', inset);
  plot.classList.toggle('is-thin', n > 31);
  plot.innerHTML = scale.ticks.map(t => `<i class="cd-grid" style="bottom:${t * 60 / scale.top * 100}%"></i>`).join('') + list.map((b, i) => {
    const h = b.total ? Math.max(1.4, b.total / scale.top * 100) : 0;
    const segs = PROJECTS.filter(p => b.parts[p.key]).sort((x, y) => b.parts[y.key] - b.parts[x.key]).map(p => `<i class="cd-seg-p p-${p.key}" style="flex-grow:${b.parts[p.key]}"></i>`).join('');
    const big = PROJECTS.filter(p => b.parts[p.key]).sort((x, y) => b.parts[y.key] - b.parts[x.key])[0];   // its colour is the column's glow
    return `<div class="cd-col${big ? ' p-' + big.key : ''}" data-i="${i}" style="--i:${Math.min(i, 40)}">${values && b.total ? `<span class="cd-val" style="bottom:${h}%">${hm(b.total)}</span>` : ''}<div class="cd-bar" style="height:${h}%">${segs}</div></div>`;
  }).join('');
  q('[data-xl]').innerHTML = list.map(b => `<span class="cd-x${b.now ? ' is-now' : ''}"><span>${b.label}</span></span>`).join('');
  q('[data-detail]').innerHTML = '';
  const next = q('[data-step="1"]'), can = stepRange(r, 1).start <= NOW;
  next.disabled = !can;
  const prev = q('[data-step="-1"]'), had = document.activeElement === prev;
  prev.disabled = r.start <= FIRST;   // nothing before the sample's first day
  if (had && prev.disabled) next.focus({ preventScroll: true });   // the keyboard was on it: on to Later, so the focus isn't dropped
  // the projects card: one column each, as tall as its share of the biggest; under them a row each, ticked or not
  const per = all.filter(x => !hidden.has(x.p.key)), biggest = per.length ? per[0].min : 1;
  q('[data-ptotal]').innerHTML = hidden.size ? '<button type="button" class="cd-link" data-act="show-all">Show all</button>' : hm(total);
  const card = q('.cd-projects');
  card._per = per; card._total = total; card._lit = null; card.classList.remove('is-hov');
  host.querySelectorAll('[data-chart]').forEach(b => { const on = b.dataset.chart === chart; b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', on); });
  q('[data-pbars]').hidden = chart === 'donut';
  q('[data-pdonut]').hidden = chart !== 'donut';
  q('[data-pbars]').innerHTML = chart === 'donut' ? '' : per.map((x, i) => {
    const h = Math.max(3, 166 * x.min / biggest), share = `<span class="cd-share"><b>${Math.round(x.min / total * 100) || '<1'}</b>%</span>`;
    return `<div class="cd-pcol p-${x.p.key}" data-pkey="${x.p.key}" style="--i:${i}">${h >= 46 ? '' : share}<div class="cd-pbar" style="--h:${h}">${h >= 46 ? share : ''}</div></div>`;
  }).join('');
  q('[data-pdonut]').innerHTML = chart === 'donut' && per.length ? donutHTML(per, total) : '';
  q('[data-prows]').innerHTML = all.map(x => { const off = hidden.has(x.p.key); return `<button type="button" class="cd-prow p-${x.p.key}${off ? ' is-off' : ''}" data-tick="${x.p.key}"${off ? '' : ` data-pkey="${x.p.key}"`} aria-pressed="${!off}"><span class="cd-tick">${ICON.check}</span><span class="cd-prow-n">${x.p.name}</span><small>${off ? 'off' : Math.round(x.min / total * 100) + '%'}</small><b>${hm(x.min)}</b></button>`; }).join('');
  return list;
}

/* ---------- pieces shared by the demo's Insights pane and the showcase further down the page ---------- */

// The column under the pointer splits into its projects and glows, the others step back, and the lines under the chart
// rise in one by one (RangeChart hover)
function paintHover(plot, detail, shown, i) {
  plot.querySelectorAll('.cd-col.is-hov').forEach(c => c.classList.remove('is-hov'));
  const b = shown[i];
  plot.classList.toggle('is-hov', !!b);
  if (!b) { detail.innerHTML = ''; return; }
  const col = plot.querySelector(`.cd-col[data-i="${i}"]`);
  if (col) col.classList.add('is-hov');
  if (!b.total) { detail.innerHTML = `<span>${b.name} · nothing tracked</span>`; return; }
  const top = PROJECTS.filter(p => b.parts[p.key]).sort((x, y) => b.parts[y.key] - b.parts[x.key]).slice(0, 3);
  detail.innerHTML = `<span>${b.name} · ${hm(b.total)}</span><span class="cd-soft">${top.map((p, n) => `<span style="--n:${n + 1}"><i class="cd-dot p-${p.key}"></i><em>${p.name}</em>${hm(b.parts[p.key])}</span>`).join('')}</span>`;
}

// The projects as a donut (ProjectDonut): 156 across, a ring of 22, biggest first from twelve o'clock, 2 between
// neighbours. It sweeps in once; the middle says the total, or the project under the pointer
let donuts = 0;
function donutHTML(per, total) {
  const R = 67, C = 2 * Math.PI * R, gap = per.length > 1 ? 2 : 0, id = 'cd-donut-' + (++donuts);
  let at = 0;
  const segs = per.map(x => { const len = x.min / total * C, seg = `<circle class="cd-donut-s p-${x.p.key}" data-pkey="${x.p.key}" cx="78" cy="78" r="${R}" stroke-dasharray="${Math.max(len - gap, 0.6).toFixed(2)} ${C.toFixed(2)}" stroke-dashoffset="${(-(at + gap / 2)).toFixed(2)}"/>`; at += len; return seg; }).join('');
  return `<div class="cd-donut"><svg viewBox="0 0 156 156" aria-hidden="true"><mask id="${id}"><circle class="cd-donut-m" cx="78" cy="78" r="${R}" stroke-dasharray="${C.toFixed(2)}" style="--c0:${C.toFixed(2)}" transform="rotate(-90 78 78)"/></mask><g mask="url(#${id})" transform="rotate(-90 78 78)">${segs}</g></svg><div class="cd-donut-c"><b>${hm(total)}</b><small>Logged</small></div></div>`;
}
// The chart and the list light each other: what the pointer is on stays, the rest steps back (ProjectsCard)
function bindProjects(root) {
  const card = root.querySelector('.cd-projects');
  if (!card) return;
  function set(key) {
    if (key === card._lit) return;
    card._lit = key;
    card.classList.toggle('is-hov', !!key);
    card.querySelectorAll('[data-pkey]').forEach(el => el.classList.toggle('is-lit', el.dataset.pkey === key));
    const c = card.querySelector('.cd-donut-c'), x = key && (card._per || []).find(v => v.p.key === key);
    if (c) c.innerHTML = x ? `<b>${hm(x.min)}</b><small class="is-name">${x.p.name}</small><small>${Math.round(x.min / card._total * 100)}%</small>` : `<b>${hm(card._total)}</b><small>Logged</small>`;
  }
  card.addEventListener('pointerover', e => { const el = e.target.closest('[data-pkey]'); set(el ? el.dataset.pkey : null); });
  card.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') set(null); });   // a tapped slice stays lit
}

// "When you work" (Insights.HeatGrid): each hour of the week on the night card, the busiest the brightest. Minutes
// worked in that hour on an average Monday ... Sunday, 8:00 to 20:00 (made up: full mornings, a dip at lunch)
const HEAT_FROM = 8, WEEKDAYS = ['Mondays', 'Tuesdays', 'Wednesdays', 'Thursdays', 'Fridays', 'Saturdays', 'Sundays'];
const HEAT = (() => {
  const plain = [6, 52, 56, 48, 22, 40, 46, 44, 38, 26, 12, 4], day = [0.92, 1.08, 1, 0.96, 0.82];
  let rows = day.map((m, d) => plain.map((v, h) => v * m * (1 + (((d * 7 + h * 3) % 5) - 2) * 0.05)));
  // each row adds up to what that weekday holds on average in the sample days, so "avg day" agrees with the chart
  const avg = d => { let t = 0, n = 0; for (let back = 1; back < HISTORY; back++) { const x = addDays(TODAY0, -back); if ((x.getDay() + 6) % 7 === d) { n++; t += sum(dayParts(x)); } } return t / n; };
  rows = rows.map((row, d) => { const k = avg(d) / sum(row); return row.map(v => Math.min(56, Math.round(v * k))); });
  rows[1][1] = 57; rows[1][2] = 60; rows[1][3] = 55;   // Tuesdays 9 to 11 are the busiest (the Rhythm check says so too)
  rows.push([0, 0, 14, 22, 12, 0, 0, 0, 0, 0, 0, 0], new Array(12).fill(0));
  return rows;
})();
const HEAT_RAMP = [[0x5A, 0x18, 0x38], [0xB0, 0x24, 0x7A], [0xD2, 0x3A, 0xAE], [0xE0, 0x60, 0x3A], [0xF2, 0xB8, 0x4B], [0xFF, 0xE0, 0x8A]];
function heatColor(t) { t = Math.min(Math.max(t, 0), 1) * 5; const i = Math.min(Math.floor(t), 4), f = t - i, a = HEAT_RAMP[i], b = HEAT_RAMP[i + 1]; return `rgb(${a.map((v, k) => Math.round(v + (b[k] - v) * f)).join(',')})`; }
function heatHTML() {
  const peak = Math.max(...HEAT.flat());
  const rows = glow => HEAT.map((row, d) => `<div class="cd-heat-row"><span class="cd-heat-d">${glow ? '' : 'MTWTFSS'[d]}</span>${row.map((v, h) => `<i class="cd-heat-c" data-${glow ? 'glow' : 'heat'}="${d},${h}" style="--i:${h};background:${v ? heatColor(Math.sqrt(v / peak)) : 'var(--h-empty)'}"></i>`).join('')}<span class="cd-heat-a">${glow ? '' : hm(sum(row)) === '0m' ? '' : hm(sum(row))}</span></div>`).join('');
  const hours = HEAT[0].map((v, h) => `<span>${(HEAT_FROM + h) % 3 === 0 ? HEAT_FROM + h : ''}</span>`).join('');
  return `<div class="cd-heat" data-heat-card><div class="cd-heat-h"><span>When you work</span><small>${trackedDays()} days tracked</small></div>
  <div class="cd-heat-g"><div class="cd-heat-l is-glow" aria-hidden="true">${rows(true)}</div><div class="cd-heat-l">${rows(false)}</div></div>
  <div class="cd-heat-hours"><span class="cd-heat-d"></span>${hours}<span class="cd-heat-a">avg day</span></div>
  <div class="cd-heat-legend"><span>less</span>${HEAT_RAMP.map((c, i) => `<i style="background:${heatColor(i / 5)}"></i>`).join('')}<span>more</span><em>avg day = what you track on an average Monday, Tuesday…</em></div>
  <div class="cd-heat-cap" data-heat-cap>Busiest hour: Tuesdays 10:00 to 11:00</div></div>`;
}
// One hour under the pointer: it comes forward, the rest steps back, and the line below says what an average one holds
function bindHeat(root) {
  const heat = root.querySelector('[data-heat-card]');
  if (!heat) return;
  const cap = heat.querySelector('[data-heat-cap]'), rest = cap.textContent, rows = heat.querySelectorAll('.cd-heat-l:not(.is-glow) .cd-heat-row');
  let at = '';
  function set(key) {
    if (key === at) return;
    at = key;
    heat.querySelectorAll('.is-hov').forEach(el => el.classList.remove('is-hov'));
    heat.classList.toggle('is-hov', !!key);
    if (!key) { cap.textContent = rest; return; }
    const [d, h] = key.split(',').map(Number);
    heat.querySelectorAll(`[data-heat="${key}"],[data-glow="${key}"]`).forEach(el => el.classList.add('is-hov'));
    rows[d].classList.add('is-hov');
    cap.textContent = `${WEEKDAYS[d]} ${HEAT_FROM + h}:00 to ${HEAT_FROM + h + 1}:00 · ${hm(HEAT[d][h])} on average`;
  }
  const over = e => { const c = e.target.closest('[data-heat]'); set(c ? c.dataset.heat : ''); };
  heat.addEventListener('pointermove', over);
  heat.addEventListener('pointerdown', over);
  heat.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') set(''); });
}

// One piece of advice in the Rhythm check: what the numbers show, what to do about it, the ritual it belongs to
const adviceHTML = items => '<div class="cd-rhythm-h"><span class="cd-cap">Rhythm check</span><small>last 30 days</small></div>' + items.map(([title, body, ritual, rhythms]) => `<div class="cd-advice"><b>${title}</b><p>${body}</p><div><span class="cd-ritual">${ritual}</span>${rhythms ? `<a class="cd-ghost is-calm" href="/rhythms">Set it up in Rhythms${ICON.out}</a>` : ''}</div></div>`).join('');
const ADVICE = {
  doing: n => [`${n} to-dos in Doing at once.`, 'Doing means now, and you can only be in one place. Keep it to two and move the rest back to To do, the most important on top.', 'Prioritization'],
  peak: ['Your busiest hours: Tuesdays, 9:00 to 11:00.', "Make that a protected window. Block it in your calendar and let Rhythms keep the distractions out while you're in it.", 'Protected time windows', true],
  lanes: n => [`You switch project ${n} times on an average day.`, 'Each switch costs you the context you just built. Give each project its own block, or its own days, and stay in it long enough to get going.', 'Batch your lanes'],
  one: (title, kind) => [`“${esc(title)}” is ${kind} and hasn't had a minute this week.`, 'Where your hours go shows what really matters, whatever the list says. Give it the first block of tomorrow, before anything else.', 'Prioritization'],
};

// A redrawn part gives the keyboard its place back (for someone working the buttons with the keyboard)
const FOCUS_KEYS = ['act', 'chip', 'tick', 'done', 'start', 'move', 'stageOf', 'prioOf', 'again', 'tab', 'step', 'sort'];
function keepFocus(host, paint) {
  const a = document.activeElement, k = a && host.contains(a) && FOCUS_KEYS.find(x => x in a.dataset);
  const sel = k && `[data-${k.replace(/[A-Z]/g, c => '-' + c.toLowerCase())}="${a.dataset[k]}"]`;
  paint();
  if (sel && !host.contains(document.activeElement)) { const n = host.querySelector(sel); if (n) n.focus({ preventScroll: true }); }
}

// Runs a part only while it's on screen, and lets it grow in the first time it is
function watch(root, seen, opts = { threshold: 0.2 }) {
  let first = true;
  new IntersectionObserver(([e]) => {
    root.classList.toggle('is-off', !e.isIntersecting);
    if (e.isIntersecting && first) { first = false; root.classList.add('is-in'); if (seen) seen(); }
  }, opts).observe(root);
}
const growIn = el => { el.classList.remove('is-grown'); if (reduce) { el.classList.add('is-grown'); return; } requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('is-grown'))); };

/* ---------- the page's sections: come in once when they are on screen ([data-cad-reveal]) ----------
   Webflow markup only needs the attribute (round 6, shared by every section; rules in brief/design-language.md):
     data-cad-reveal             the element fades up 10px, once, when its top is 12% up the screen
     data-cad-reveal="children"  its direct children do that one after another, 80ms apart (at most 8 steps)
     data-cad-reveal-delay="0.2" seconds to wait first (to follow the heading's own line reveal)
   Each element also gets a "cad:in" event the moment it is in view (with reduced motion too), so a section's own
   script can start a one-time scene there: el.addEventListener('cad:in', play, { once: true }).
   Nothing is hidden without this script, with reduced motion or without IntersectionObserver: the page is then
   simply all there. After its 0.7s the reveal lets go of the element (is-cad-done), so the element's own
   transform and transition are its own again: put the attribute on a wrapper, not on something you move yourself.
   Not for the hero (it would flash) or inside the FAQ's accordion (closed items are never "in view"). */
EXTRA_CSS.push(`html.cad-reveal [data-cad-reveal]:not([data-cad-reveal="children"]):not(.is-cad-in),html.cad-reveal [data-cad-reveal="children"]:not(.is-cad-in)>*{opacity:0;transform:translateY(10px)}
html.cad-reveal [data-cad-reveal]:not([data-cad-reveal="children"]).is-cad-in:not(.is-cad-done),html.cad-reveal [data-cad-reveal="children"].is-cad-in:not(.is-cad-done)>*{transition:opacity .7s cubic-bezier(.16,1,.3,1) var(--cad-in-delay,0s),transform .7s cubic-bezier(.16,1,.3,1) var(--cad-in-delay,0s)}`);
function initReveal() {
  const els = [...document.querySelectorAll('[data-cad-reveal]')];
  if (!els.length || !('IntersectionObserver' in window)) return;
  const tell = el => el.dispatchEvent(new CustomEvent('cad:in'));
  if (reduce) {   // nothing hidden; the event still says when it is in view
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { io.unobserve(e.target); tell(e.target); } }), { threshold: 0, rootMargin: '0px 0px -12% 0px' });
    els.forEach(el => io.observe(el));
    return;
  }
  document.documentElement.classList.add('cad-reveal');
  const show = el => {
    if (el.classList.contains('is-cad-in')) return;
    const wait = parseFloat(el.dataset.cadRevealDelay) || 0;
    let last = wait;
    if (el.dataset.cadReveal === 'children') [...el.children].forEach((c, i) => { last = wait + Math.min(i, 8) * 0.08; c.style.setProperty('--cad-in-delay', last + 's'); });
    else el.style.setProperty('--cad-in-delay', wait + 's');
    el.classList.add('is-cad-in');
    tell(el);
    setTimeout(() => el.classList.add('is-cad-done'), (last + 0.75) * 1000);
  };
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { io.unobserve(e.target); show(e.target); } }), { threshold: 0, rootMargin: '0px 0px -12% 0px' });   // its top 12% up the screen (a ratio would never come for something taller than the screen)
  els.forEach(el => io.observe(el));
  addEventListener('beforeprint', () => els.forEach(show));
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initReveal); else initReveal();

/* ---------- the showcase: Insights as a board (the payoff section) ---------- */

// The All projects page as a table (ProjectsManager): every project with its all-time hours, when it was last
// tracked and its switch. The hours come from the same made-up days as the charts
const trackedDays = () => { let n = 0; for (let back = 0; back < HISTORY; back++) if (sum(dayParts(addDays(TODAY0, -back)))) n++; return n; };
function projectTable() {
  const total = {}, last = {};
  for (let back = 0; back < HISTORY; back++) { const parts = dayParts(addDays(TODAY0, -back)); for (const k in parts) { total[k] = (total[k] || 0) + parts[k]; if (!(k in last)) last[k] = back; } }
  return [...PROJECTS.map(p => ({ p, min: total[p.key] || 0, last: last[p.key], on: true })), { p: { key: 'old', name: 'Workshop series', tag: 'WS' }, min: 0, last: null, on: false }];   // never tracked: no chart holds it, so it has no hours here either
}
const lastSeen = back => back == null ? '–' : back === 0 ? 'today' : back === 1 ? 'yesterday' : back < 7 ? back + ' days ago' : (d => `${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)} ${String(d.getFullYear()).slice(2)}`)(addDays(TODAY0, -back));
function tableHTML(rows, sort) {
  const sorted = [...rows].sort(sort === 'name' ? (a, b) => a.p.name.localeCompare(b.p.name) : sort === 'last' ? (a, b) => (a.last ?? 1e9) - (b.last ?? 1e9) : (a, b) => b.min - a.min);
  const head = (k, label, cls) => `<button type="button" class="${cls}${sort === k ? ' is-on' : ''}" data-sort="${k}">${label}${sort === k ? (k === 'name' ? ICON.sortUp : ICON.sortDown) : ''}</button>`;
  return `<div class="cd-card cd-table"><div class="cd-tr is-head">${head('name', 'Project', 'cd-td-n')}${head('total', 'All time', 'cd-td-t')}${head('last', 'Last', 'cd-td-l')}<span class="cd-td-s">Active</span></div>${sorted.map(x => `<div class="cd-tr p-${x.p.key}${x.on ? '' : ' is-off'}"><span class="cd-td-n">${dia(12)}<span>${x.p.name}</span></span><span class="cd-td-t">${x.min ? hm(x.min) : '–'}</span><span class="cd-td-l">${lastSeen(x.last)}</span><span class="cd-td-s"><button type="button" class="cd-toggle" data-switch-of="${x.p.key}" aria-pressed="${x.on}" aria-label="${x.p.name} active"><i></i></button></span></div>`).join('')}<div class="cd-table-foot">${rows.length} projects · ${hm(rows.reduce((a, x) => a + x.min, 0))} all time</div></div>`;
}

// Round 6: the board's own helpers. The day a range shows lit before anyone points: its busiest (-1 when it holds nothing)
const busiest = list => list.reduce((b, x, i) => x.total > (b < 0 ? 0 : list[b].total) ? i : b, -1);
// The busiest two hours in the heat card, found as the app's Rhythm check finds them (InsightsSummary.advice, "peak"):
// the busiest hour and its busier neighbour. Tuesdays 9:00 to 11:00 in the sample, as the advice says
const PEAK = (() => {
  let d = 0, h = 0;
  HEAT.forEach((row, i) => row.forEach((v, j) => { if (v > HEAT[d][h]) { d = i; h = j; } }));
  const n = h < HEAT[d].length - 1 && (h === 0 || HEAT[d][h + 1] >= HEAT[d][h - 1]) ? h + 1 : h - 1;
  return { d, a: Math.min(h, n), b: Math.max(h, n) };
})();
// The line under the heat card names those same two hours (the card's own hover line for them), so the card and the
// advice beside it give one answer before anyone points
const peakCap = () => `${WEEKDAYS[PEAK.d]} ${HEAT_FROM + PEAK.a}:00 to ${HEAT_FROM + PEAK.b + 1}:00 · ${hm(HEAT[PEAK.d][PEAK.a] + HEAT[PEAK.d][PEAK.b])} on average`;
// The advice names those hours: the pointer on it lights them in the heat card, with the card's own hover. Only with a
// mouse: on a touch screen the card can be off screen, and nothing would take the lit hours back
function bindPeak(root) {
  const heat = root.querySelector('[data-heat-card]'), advice = root.querySelector('.cd-fig.is-rhythm .cd-advice');
  if (!heat || !advice || !matchMedia('(hover: hover)').matches) return;
  const cap = heat.querySelector('[data-heat-cap]'), rest = cap.textContent, { d, a, b } = PEAK;
  const set = on => {
    heat.dispatchEvent(new PointerEvent('pointerleave', { pointerType: 'mouse' }));   // clears the card's own hover state first, so a tap on a cell after this still lands
    heat.querySelectorAll('.is-hov').forEach(el => el.classList.remove('is-hov'));
    heat.classList.toggle('is-hov', on);
    if (!on) { cap.textContent = rest; return; }
    [a, b].forEach(h => heat.querySelectorAll(`[data-heat="${d},${h}"],[data-glow="${d},${h}"]`).forEach(el => el.classList.add('is-hov')));
    heat.querySelectorAll('.cd-heat-l:not(.is-glow) .cd-heat-row')[d].classList.add('is-hov');
    cap.textContent = peakCap();
  };
  advice.addEventListener('pointerenter', () => set(true));
  advice.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') set(false); });
}

function buildShow(host) {
  const fig = (cls, line, body) => `<figure class="cd-fig ${cls}"><figcaption><span class="cd-fig-line">${line}</span></figcaption>${body}</figure>`;
  host.innerHTML = `<div class="cd-stage"><div class="cd cd-show${reduce ? ' is-still' : ''}" role="group" aria-label="Cadence's Insights, shown working">
  <div class="cd-board">
    <figure class="cd-fig is-chart"><div class="cd-show-bar"><button type="button" class="cd-sq" data-step="-1" aria-label="Earlier">${ICON.left}</button><span class="cd-range-t" data-range></span><button type="button" class="cd-sq" data-step="1" aria-label="Later">${ICON.right}</button><button type="button" class="cd-link" data-act="today" hidden>Today</button><i class="cd-grow"></i><div class="cd-seg" data-seg><i class="cd-seg-pill"></i>${['Week', 'Month', 'Year'].map(t => `<button type="button" data-tab="${t.toLowerCase()}">${t}</button>`).join('')}</div></div>
      <div class="cd-tiles"><div class="cd-card cd-tile"><small data-logged-l>Logged</small><span data-logged></span></div><div class="cd-card cd-tile"><small>Daily average</small><span data-average></span></div></div>
      <div class="cd-card cd-chart"><div class="cd-cap" data-unit></div><div class="cd-plotrow"><div class="cd-axis" data-axis></div><div class="cd-plot" data-plot></div></div><div class="cd-xl" data-xl></div><div class="cd-detail" data-detail></div></div>
      <figcaption><span class="cad_base-label" data-ink><span class="cad_base-dia"></span><span>${matchMedia('(hover: none)').matches ? 'Tap' : 'Hover'} any day</span></span></figcaption></figure>
    <div class="cd-band">
    ${fig('is-projects', 'Untick a project and it leaves the totals.', `<div class="cd-card cd-projects"><div class="cd-cap cd-phead"><span>Projects</span><span class="cd-pswitch"><button type="button" data-chart="donut" aria-label="As a donut">${ICON.donut}</button><button type="button" data-chart="bars" aria-label="As bars">${ICON.bars}</button></span><i class="cd-grow"></i><span data-ptotal></span></div><div class="cd-pbars" data-pbars></div><div class="cd-pdonut" data-pdonut hidden></div><div class="cd-prows" data-prows></div></div>`)}
    ${fig('is-table', 'Off parks it: out of your project list until you switch it back.', `<div data-table></div>`)}
    </div>
    <div class="cd-band is-heatband">
    ${fig('is-heat', 'Each hour of your week. The busier, the brighter.', heatHTML())}
    ${fig('is-rhythm', 'After 5 tracked days the Rhythm check reads your hours and <i>to-dos</i> and gives up to 5 pieces of advice. Here is one.', `<div class="cd-card cd-rhythm">${adviceHTML([ADVICE.peak]).replace(/<a class="cd-ghost is-calm" href="[^"]*">([\s\S]*?)<\/a>/, '<span class="cd-ghost is-calm">$1</span>')}</div>`)}
    </div>
  </div>
</div></div>`;
  const root = host.querySelector('.cd'), q = s => root.querySelector(s), plot = q('[data-plot]'), detail = q('[data-detail]');
  const st = { tab: 'month', range: firstRange('month'), hidden: new Set(), chart: 'donut', shown: [], hovered: -1, rows: projectTable(), sort: 'total' };
  const TABS = ['week', 'month', 'year'];
  function redraw(regrow) {
    keepFocus(root, () => { st.shown = drawRange(root, st.range, {}, st.hidden, st.chart); });
    st.hovered = regrow === true || st.hovered < 0 ? busiest(st.shown) : st.hovered; paintHover(plot, detail, st.shown, st.hovered);   // a new range lights its busiest day; a tick or the donut keeps the day you were on
    q('[data-seg]').style.setProperty('--at', TABS.indexOf(st.tab));
    q('[data-seg]').querySelectorAll('button').forEach(b => { const on = b.dataset.tab === st.tab; b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', on); });
    if (regrow) root.querySelectorAll(regrow === 'chart' ? '.cd-fig.is-projects.is-grown' : '.cd-fig.is-chart.is-grown,.cd-fig.is-projects.is-grown').forEach(f => growIn(f));   // only what changed, and only once it has been seen
  }
  const table = () => keepFocus(root, () => { q('[data-table]').innerHTML = tableHTML(st.rows, st.sort); });
  const hover = i => { if (i !== st.hovered) { st.hovered = i; paintHover(plot, detail, st.shown, i); } };
  plot.addEventListener('pointermove', e => { const c = e.target.closest('.cd-col'); if (c) hover(+c.dataset.i); });
  plot.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') hover(busiest(st.shown)); });   // the pointer leaves: back to the busiest day, the resting frame
  plot.addEventListener('pointerdown', e => { const c = e.target.closest('.cd-col'); if (c) hover(+c.dataset.i); });
  root.addEventListener('click', e => {
    const t = e.target.closest('[data-tab],[data-step],[data-act],[data-chart],[data-tick],[data-sort],[data-switch-of]');
    if (!t || t.disabled) return;
    const d = t.dataset;
    if (d.tab) { if (d.tab !== st.tab) { const home = holdsNow(st.range) || +st.range.start === +firstRange(st.tab).start; st.tab = d.tab; st.range = home ? firstRange(d.tab) : rangeOf(d.tab, st.range.start); redraw(true); } }
    else if (d.step) { st.range = stepRange(st.range, +d.step); redraw(true); }
    else if (d.act === 'today') { st.range = rangeOf(st.tab, TODAY0); redraw(true); }
    else if (d.act === 'show-all') { st.hidden.clear(); redraw(false); }
    else if (d.chart) { if (d.chart !== st.chart) { st.chart = d.chart; redraw('chart'); } }
    else if (d.tick) {
      const h = st.hidden, others = PROJECTS.map(x => x.key).filter(k => k !== d.tick);
      if (e.altKey) { const only = !h.has(d.tick) && others.every(k => h.has(k)); h.clear(); if (!only) others.forEach(k => h.add(k)); }
      else if (h.has(d.tick)) h.delete(d.tick); else h.add(d.tick);
      redraw(false);
    }
    else if (d.sort) { st.sort = d.sort; table(); }
    else if (d.switchOf) { const row = st.rows.find(x => x.p.key === d.switchOf); row.on = !row.on; t.setAttribute('aria-pressed', row.on); t.closest('.cd-tr').classList.toggle('is-off', !row.on); }   // in place, so the switch can slide
    if (e.detail && root.contains(document.activeElement)) document.activeElement.blur();
  });
  q('[data-heat-cap]').textContent = peakCap();   // before bindHeat, which keeps it as the resting line
  bindProjects(root); bindHeat(root); bindPeak(root);
  redraw(false); table();
  // each figure grows in when it is on screen itself (the board is taller than the screen, and never pauses: nothing in it loops)
  root.querySelectorAll('.cd-fig').forEach(f => { if (reduce) { f.classList.add('is-grown'); return; } const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); growIn(f); } }, { threshold: 0.4 }); io.observe(f); });
}

/* ---------- the small pieces: a slice of each pane for How It Works, and two loops for the problem section ---------- */

const T0 = Date.now();
const VIGNETTE = {
  // 1. the timer: the clock, its keys, the field
  'step-timer': () => `<div class="cd-vcard"><div class="cd-thead"><div class="cd-row1"><div class="cd-clock" data-vclock>1:02:41</div><span class="cd-sq cd-cog">${ICON.cog}</span></div><div class="cd-hints"><span class="cd-hint">${key('space')}stop</span><span class="cd-hint">${key('tab')}to do</span></div><div class="cd-row3"><div class="cd-field p-dfs"><span class="cd-proj">${dia(12)}<span class="cd-proj-name">${P.dfs.name}</span>${ICON.down}</span><i class="cd-vr"></i><span class="cd-task"><span class="cd-task-chip">${stageIcon('doing')}<span>${TASK}</span></span></span></div><span class="cd-go p-dfs">${ICON.stop}</span></div></div></div>`,
  // 2. To do: what you're on, with the keys that start and finish it
  'step-todo': () => `<div class="cd-vcard is-pad"><div class="cd-head"><span class="cd-title">To do</span><i class="cd-grow"></i><span class="cd-hint">${key('enter')}start</span><span class="cd-hint">${key('space')}done</span></div><div class="cd-sec"><div class="cd-sec-h">${stageIcon('doing')}<span>Doing</span><span class="cd-soft">3</span></div><div class="cd-card">${TODOS.filter(t => t.p === 'dfs' && t.stage === 'doing').map((t, i) => `<div class="cd-todo${i === 1 ? ' is-lit' : ''}"><span class="cd-lead">${stageIcon('doing')}</span><span class="cd-todo-t">${t.title}</span>${priorityIcon(t.prio)}</div>`).join('')}</div></div></div>`,
  // 3. Insights: the month in two numbers and a donut
  'step-insights': () => { const r = firstRange('month'), list = buckets(r), per = PROJECTS.map(p => ({ p, min: list.reduce((a, b) => a + (b.parts[p.key] || 0), 0) })).filter(x => x.min).sort((a, b) => b.min - a.min), total = per.reduce((a, x) => a + x.min, 0); return `<div class="cd-vcard is-pad is-ins"><div class="cd-head"><span class="cd-title">Insights</span><i class="cd-grow"></i><span class="cd-range-t">${rangeTitle(r)}</span></div><div class="cd-vrow">${donutHTML(per, total)}<div class="cd-vlist">${per.slice(0, 4).map(x => `<div class="p-${x.p.key}"><i class="cd-dot"></i><span>${x.p.name}</span><b>${Math.round(x.min / total * 100)}%</b></div>`).join('')}</div></div></div>`; },
  // the problem, part one: one key, and it is there over whatever you were in
  fn: () => `<div class="cd-scene is-fn"><div class="cd-doc" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></div><div class="cd-mini"><div class="cd-clock">1:02:41</div><div class="cd-field p-dfs"><span class="cd-proj">${dia(12)}<span class="cd-proj-name">${P.dfs.name}</span></span></div></div><div class="cd-scene-key">${key('fn')}</div></div>`,
  // the problem, part two: the to-do is the task. Return on it, and the clock is on it
  merge: () => `<div class="cd-scene is-merge"><div class="cd-card"><div class="cd-todo"><span class="cd-lead">${stageIcon('next')}</span><span class="cd-todo-t">Plan the beta</span><span class="cd-scene-key">${key('enter')}</span></div></div><div class="cd-merge-arrow" aria-hidden="true">${ICON.arrowDown}</div><div class="cd-merge-clock"><div class="cd-clock"><span>0:00:00</span><span>0:00:01</span></div><div class="cd-field p-dfs"><span class="cd-proj">${dia(12)}<span class="cd-proj-name">${P.dfs.name}</span></span><i class="cd-vr"></i><span class="cd-task"><span class="cd-task-chip">${stageIcon('doing')}<span>Plan the beta</span></span><span class="cd-task-none">task</span></span></div></div></div>`,
};

/* ---------- the problem section (round 6): two scenes on one tray that take turns ----------
   Markup: a wrapper with data-cad-scenes holds both hosts (data-cadence-show="fn" / "merge") and, under each, the
   site's keycap that causes its change: [data-cad-press="fn"] and [data-cad-press="return"].
   Both scenes are the same small Mac screen (900 x 560 points: menu bar, a document from another app), so they read
   as one screen at two moments. The panel is the app's own, at the top left under the menu bar (PanelWindow.placement),
   about 64% of the screen's height as in the app. Its panes are drawn at the demo's size, so the screen is smaller
   than a real one around them (a real timer is about a third of the screen wide): the type stays readable.
   fn: fn presses, and the timer (with its handle) drops in, 12 points down and fading in as the app does, on the
   site's curve instead of the app's small bounce. Its clock stands still: the merge clock is the one that moves.
   merge: the same panel, now with To do open beside the timer (one surface: the panel grows wider, never taller).
   A to-do is lit in Client work's Doing. Return presses (the keycap under it and the ⏎ in the hint row, as the demo
   presses its hints), and as the app does (TodoPane.start): the field takes the to-do and its project, the button
   turns to stop, the clock runs from 0:00:00, the hint says "stop the clock", the menu bar shows the running time.
   The two take turns: fn first, then merge, one moving thing at a time. Each plays once when it is on screen, then
   rests on its end frame; once the tray is off screen both are set back, out of sight, and play again next time.
   The templates draw the end frames, so without this script, the tray or motion (reduced motion) the end frames show. */
const PS_TODO = TODOS.find(t => t.title === 'Homepage wireframes');   // Client work, Doing (the demo's own data)
const psStatic = h => h.replace(/<button\b/g, '<span').replace(/<\/button>/g, '</span>');   // a picture: nothing in it takes a click
const psField = on => on
  ? `<span class="cd-proj">${dia(12)}<span class="cd-proj-name">${P.cw.name}</span>${ICON.down}</span><i class="cd-vr"></i><span class="cd-task"><span class="cd-task-chip">${stageIcon('doing')}<span>${PS_TODO.title}</span></span></span>`
  : `<span class="cd-proj">${key('fn')}<span class="cd-proj-name is-soft">project</span>${ICON.down}</span><i class="cd-vr"></i><span class="cd-task is-empty"><span>task</span></span>`;
// the menu bar item (MenuDot): an outlined diamond while idle; running, the project's diamond and hours:minutes
const psItem = time => `<span class="cd-ps-item${time ? ` p-${time === '1:02' ? 'dfs' : 'cw'}` : ' is-idle'}" data-ps-item><i></i><span>${time || ''}</span></span>`;
// the screen: menu bar, a document window from another app, and the panel on top
const psScreen = (item, panel) => `<div class="cd-ps-screen"><div class="cd-ps-mbar"><i></i><i></i><i></i><i></i><i></i><span></span>${item}<i></i><i></i><i></i></div><div class="cd-ps-doc"><div class="cd-ps-doc-bar"><i></i><i></i><i></i></div><div class="cd-ps-doc-text"><b></b>${'<i></i>'.repeat(16)}</div></div><div class="cd-ps-panel">${panel}</div></div>`;
// the timer pane: head, then today's list (the demo's own rows; a running clock counts into today's total)
const psTimer = (head, extra) => `<div class="cd-ps-pane cd-timer"><div class="cd-thead">${head}</div><div class="cd-hr"></div><div class="cd-list">${psStatic(listHTML(listDays().slice(0, 2))).replace(/<span data-today-total>[^<]*/, () => `<span>${hm(TODAY.dfs + TODAY.cw + TODAY.adm + extra)}`)}</div></div>`;
const psHandle = open => `<span class="cd-ps-handle${open ? ' is-open' : ''}">${open ? ICON.left : ICON.right}</span>`;
Object.assign(VIGNETTE, {
  // the problem, part one: one key, and Cadence is over whatever you were in
  fn: () => `<div class="cd-ps is-fn is-open">${psScreen(psItem('1:02'), psTimer(`<div class="cd-row1"><div class="cd-clock">1:02:41</div><span class="cd-sq cd-cog">${ICON.cog}</span></div><div class="cd-hints"><span class="cd-hint">${key('space')}stop</span><span class="cd-hint">${key('tab')}to do</span></div><div class="cd-row3"><div class="cd-field p-dfs"><span class="cd-proj">${dia(12)}<span class="cd-proj-name">${P.dfs.name}</span>${ICON.down}</span><i class="cd-vr"></i><span class="cd-task"><span class="cd-task-chip">${stageIcon('doing')}<span>${TASK}</span></span></span></div><span class="cd-go p-dfs">${ICON.stop}</span></div>`, 62) + psHandle(false))}</div>`,
  // the problem, part two: the to-do is the task. Return on it, and the clock runs on it
  merge: () => `<div class="cd-ps is-merge is-on">${psScreen(psItem('0:00'), psTimer(`<div class="cd-row1"><div class="cd-clock" data-ps-clock>0:00:01</div><span class="cd-sq cd-cog">${ICON.cog}</span></div><div class="cd-hints"><span class="cd-hint">${key('enter')}<span data-ps-hint>stop the clock</span></span><span class="cd-hint">${key('space')}done</span><span class="cd-hint">${key('esc')}let go</span></div><div class="cd-row3"><div class="cd-field p-cw" data-ps-field>${psField(true)}</div><span class="cd-go p-cw" data-ps-go>${ICON.stop}</span></div>`, 0)
    + psHandle(true) + `<div class="cd-ps-pane cd-todos"><div class="cd-head"><span class="cd-title">To do</span><i class="cd-grow"></i><span class="cd-ghost">+ New ${key('c')}</span><span class="cd-sq">${ICON.x}</span></div><div class="cd-chips">${psStatic(chipsHTML('cw'))}</div><div class="cd-secs">${psStatic(todosHTML({ todos: TODOS, project: 'cw', lit: PS_TODO.id, clock: { todo: -1 }, editing: null, adding: false, nextUp: null })).replace('class="cd-todo is-lit"', 'class="cd-todo is-lit is-current" data-ps-row')}</div></div>` + psHandle(false))}</div>`,
});
EXTRA_CSS.push(u(`.cd-ps{--u:calc(100cqw/900);position:relative;width:900u;height:560u;margin:0;font-size:12u}
.cd-ps-screen{position:absolute;inset:0;border-radius:10u;background:color-mix(in srgb,var(--line) 50%,var(--sand));overflow:hidden;overflow:clip}
html.dfs-night .cd-ps-screen{background:var(--brand-colors--light-bage,#0b1630)}
.cd-ps-mbar{position:absolute;left:0;right:0;top:0;display:flex;align-items:center;gap:13u;height:18u;padding:0 14u;background:color-mix(in srgb,var(--card) 62%,transparent)}
.cd-ps-mbar>i{flex:none;width:28u;height:5u;border-radius:3u;background:color-mix(in srgb,var(--soft) 38%,transparent)}
.cd-ps-mbar>i:first-child{width:9u;background:color-mix(in srgb,var(--ink) 55%,transparent)}
.cd-ps-mbar>i:nth-child(2){width:38u;background:color-mix(in srgb,var(--ink) 45%,transparent)}
.cd-ps-mbar>i:nth-child(4){width:20u}
.cd-ps-mbar>span:not(.cd-ps-item){flex:1 1 0}
.cd-ps-item~i{width:10u}
.cd-ps-mbar>i:last-child{width:44u}
.cd-ps-item{display:flex;align-items:center;gap:4u;height:14u;font:500 9.5u/1 -apple-system,BlinkMacSystemFont,"SF Pro Text","Helvetica Neue",Arial,sans-serif;color:var(--ink);font-variant-numeric:tabular-nums}
.cd-ps-item i{flex:none;width:6.5u;height:6.5u;border-radius:1.4u;transform:rotate(45deg);background:var(--c)}
.cd-ps-item.is-idle i{background:none;box-shadow:inset 0 0 0 1.1u var(--ink)}
.cd-ps-doc{position:absolute;left:300u;right:30u;top:40u;bottom:-14u;border-radius:7u;background:var(--card);box-shadow:0 0 0 1px var(--line),0 18u 34u -24u var(--shade)}
.cd-ps-doc-bar{display:flex;align-items:center;gap:6u;height:26u;padding:0 12u;border-bottom:1px solid var(--line)}
.cd-ps-doc-bar i{width:8u;height:8u;border-radius:50%;background:var(--line)}
.cd-ps-doc-text{display:flex;flex-direction:column;gap:12u;padding:34u 48u 0 168u}
.cd-ps-doc-text b{display:block;width:62%;height:12u;margin-bottom:10u;border-radius:3u;background:color-mix(in srgb,var(--ink) 30%,transparent)}
.cd-ps-doc-text i{height:6u;border-radius:3u;background:color-mix(in srgb,var(--soft) 24%,transparent)}
.cd-ps-doc-text i:nth-child(3n){width:93%}.cd-ps-doc-text i:nth-child(4n){width:97%}.cd-ps-doc-text i:nth-child(6){width:58%;margin-bottom:12u}.cd-ps-doc-text i:nth-child(12){width:46%;margin-bottom:12u}
.cd-ps-panel{position:absolute;left:8u;top:26u;height:360u;display:flex;border-radius:10u;background:var(--sand);overflow:hidden;overflow:clip;box-shadow:0 0 0 1px var(--line),0 24u 44u -22u var(--shade)}
.cd-ps.is-fn .cd-ps-panel{opacity:0;transform:translateY(-12u);transition:transform .45s var(--cad-ease-move,cubic-bezier(.625,.05,0,1)),opacity .22s linear}
.cd-ps.is-fn.is-open .cd-ps-panel{opacity:1;transform:none}
.cd-ps-pane{flex:none;width:392u;height:100%;overflow:hidden;overflow:clip;visibility:visible}
.cd-ps .cd-todos,.cd-ps .cd-timer{visibility:visible}
.cd-ps-handle{flex:none;display:grid;place-items:center;width:32u;height:100%;background:color-mix(in srgb,var(--card) 50%,transparent);border-left:1px solid var(--line);color:var(--soft)}
.cd-ps-handle.is-open{border-right:1px solid var(--line)}
.cd-ps .cd-again{display:none}
.cd-ps .cd-do>span{display:grid;place-items:center;width:22u;height:22u;border-radius:4u;background:color-mix(in srgb,var(--calm) 12%,transparent);color:var(--calm)}
.cd-ps .cd-do>span.is-play{background:var(--calm);color:#fff}
.cd-ps .cd-todo:not(.is-lit):not(.is-current) .cd-do{opacity:0}
.cd-ps .cd-todo{cursor:default}
.cd-ps .cd-todo.is-current .is-play{display:none}
.cd-ps .cd-todo.is-current::after{animation:none}
.cd-ps .cd-field,.cd-ps .cd-go{transition:none}
.cd-ps.is-quiet *{transition:none!important}`));
function initProblemScenes() {
  document.querySelectorAll('[data-cad-scenes]').forEach(tray => {
    const fn = tray.querySelector('.cd-ps.is-fn'), mg = tray.querySelector('.cd-ps.is-merge');
    if (!fn || !mg || reduce || !('IntersectionObserver' in window)) return;   // the end frames stay
    const q = s => mg.querySelector(s), root = mg.closest('.cd'), clock = q('[data-ps-clock]'), row = q('[data-ps-row]');
    let item = q('[data-ps-item]');
    const keyOf = name => tray.querySelector(`[data-cad-press="${name}"]`);
    // a key goes down for 150ms; the change it causes comes when it is back up
    const press = (keys, then) => { keys.forEach(k => k && (k.classList.contains('cd-key') ? k.classList.add('is-down') : k.setAttribute('data-down', ''))); setTimeout(() => { keys.forEach(k => k && (k.classList.remove('is-down'), k.removeAttribute('data-down'))); then(); }, 150); };
    let since = 0, ticking = 0, aDone = 0, bDone = false, aT = 0, bT = 0, seeA = false, seeB = false;
    const tick = () => { clearInterval(ticking); ticking = 0; if (since && seeB && !document.hidden) { const paint = () => { clock.textContent = clockText(Math.floor((Date.now() - since) / 1000)); }; paint(); ticking = setInterval(paint, 1000); } };
    const merge = on => {
      mg.classList.toggle('is-on', on); root.classList.toggle('is-idle', !on); row.classList.toggle('is-current', on);
      q('[data-ps-field]').className = 'cd-field' + (on ? ' p-cw' : ' is-none'); q('[data-ps-field]').innerHTML = psField(on);
      q('[data-ps-go]').className = 'cd-go' + (on ? ' p-cw' : ' is-calm'); q('[data-ps-go]').innerHTML = on ? ICON.stop : ICON.play;
      q('[data-ps-hint]').textContent = on ? 'stop the clock' : 'start the clock';
      item.outerHTML = psItem(on ? '0:00' : ''); item = q('[data-ps-item]');
      since = on ? Date.now() : 0; clock.textContent = clockText(0); tick();
    };
    // back to the first frames, without a transition (only ever out of sight)
    const reset = () => { clearTimeout(aT); clearTimeout(bT); aT = bT = 0; aDone = 0; bDone = false; [fn, mg].forEach(s => s.classList.add('is-quiet')); fn.classList.remove('is-open'); merge(false); requestAnimationFrame(() => requestAnimationFrame(() => [fn, mg].forEach(s => s.classList.remove('is-quiet')))); };
    const playA = () => { aT = 0; press([keyOf('fn')], () => { fn.classList.add('is-open'); aDone = Date.now(); next(); }); };
    const playB = () => { bT = 0; bDone = true; press([keyOf('return'), q('.cd-hint .cd-key')], () => merge(true)); };
    // fn first; merge once fn has had its moment (or straight away when fn isn't on screen to go first)
    function next() {
      if (!seeA && aT) { clearTimeout(aT); aT = 0; }
      if (!seeB && bT) { clearTimeout(bT); bT = 0; }
      if (document.hidden) return;
      if (seeA && !aDone && !aT) aT = setTimeout(playA, 600);   // after the tray has faded in
      if (seeB && !bDone && !bT && (aDone || !seeA)) bT = setTimeout(playB, aDone ? Math.max(300, aDone + 1000 - Date.now()) : 400);   // close behind fn, so a normal scroll sees both
    }
    reset();
    // a scene plays only once it is mostly on screen AND its key (the visible cause, under it) is too: on a laptop the
    // keys sit under the fold while the scenes are already in view
    let inA = false, inB = false, keyA = false, keyB = false;
    const see = () => { seeA = inA && keyA; seeB = inB && keyB; next(); tick(); };
    const io = new IntersectionObserver(es => { es.forEach(e => { const on = e.isIntersecting && e.intersectionRatio >= 0.55; if (e.target === fn) inA = on; else inB = on; }); see(); }, { threshold: [0, 0.6] });   // in at 60%, out only once it is gone
    io.observe(fn); io.observe(mg);
    const kio = new IntersectionObserver(es => { es.forEach(e => { if (e.target === keyOf('fn')) keyA = e.isIntersecting; else keyB = e.isIntersecting; }); see(); }, { rootMargin: '-64px 0px -10% 0px' });   // not under the page's fixed bar (4rem) either
    [keyOf('fn'), keyOf('return')].forEach(k => { if (k) kio.observe(k); });
    if (!keyOf('fn')) keyA = true;
    if (!keyOf('return')) keyB = true;
    new IntersectionObserver(([e]) => { if (!e.isIntersecting && (aDone || bDone)) reset(); }).observe(tray);
    document.addEventListener('visibilitychange', () => { next(); tick(); });
  });
}
// after start() has drawn the hosts (it runs as this module finishes, or on DOMContentLoaded)
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(initProblemScenes)); else setTimeout(initProblemScenes);

/* ---------- "Why Cadence" (round 7): the menu bar, and Rhythms ([data-cadence-show="menubar" | "rhythms"]) ----------
   menubar: the top right of the screen, close up, as the Mac draws it: Cadence's item (MenuDot: the diamond in the
   project's colour, the time in hours and minutes, so it never ticks at you), then the Mac's own items and clock. Once
   on screen the minute turns over, once: 1:02 becomes 1:03.
   rhythms: the whole screen, with Rhythms' star in the menu bar. Space presses (the keycap under it, data-cad-press),
   the clock starts on Client work, and Rhythms' note comes up as the app shows it (Toast.swift: centred, a fifth up from
   the bottom, 12 points up as it fades in; the DFS star, the rhythm's name in blue, the message in capitals, a blue line
   that runs down in 10 seconds and fills again while the pointer rests on it). The words are the app's own
   (Pro.sayWhatChanged + CadenceLink.whileText). Plays once on screen, set back out of sight. Reduced motion: end frames. */
const STAR = '<svg viewBox="0 0 40 40" aria-hidden="true"><path fill="currentColor" d="M26.4076 6.40832H33.5932V13.5939L40 20.0007L33.5932 26.4061V33.5932H26.4076L19.9993 40L13.5924 33.5932H6.40832V26.4061L6.40684 26.4076L0 20.0007L6.40684 13.5924L6.40832 13.5939L6.40832 6.40832L13.5924 6.40832L19.9993 0L26.4076 6.40832ZM19.9993 12.8152L15.4699 8.28583V15.4699H8.28436L12.8152 20.0007L8.28288 24.5315H15.4699V31.7142L19.9993 27.1848L24.5315 31.7171V24.5315H31.7156L27.1848 20.0007L31.7142 15.4699H24.5315V8.28288L19.9993 12.8152Z"/></svg>';
// the Mac's own items on the right of the menu bar: Wi-Fi, battery, Control Centre, then the date and time
const MAC_ITEMS = '<span class="cd-mb-sys" aria-hidden="true"><svg viewBox="0 0 18 14"><path d="M9 12.6l2.2-2.6a3.2 3.2 0 0 0-4.4 0z" fill="currentColor"/><path d="M4.4 7.6a6.6 6.6 0 0 1 9.2 0M1.8 4.8a10.3 10.3 0 0 1 14.4 0" stroke="currentColor" stroke-width="1.6" fill="none" stroke-linecap="round"/></svg>'
  + '<svg viewBox="0 0 26 13"><rect x=".8" y=".8" width="21.4" height="11.4" rx="3.2" stroke="currentColor" stroke-width="1.1" fill="none" opacity=".55"/><rect x="2.6" y="2.6" width="14" height="7.8" rx="1.6" fill="currentColor"/><path d="M23.6 4.6v3.8" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" opacity=".55"/></svg>'
  + '<svg viewBox="0 0 16 14"><rect x=".9" y="1.2" width="14.2" height="4.6" rx="2.3" stroke="currentColor" stroke-width="1.2" fill="none"/><circle cx="12.4" cy="3.5" r="1.3" fill="currentColor"/><rect x=".9" y="8.2" width="14.2" height="4.6" rx="2.3" stroke="currentColor" stroke-width="1.2" fill="none"/><circle cx="3.6" cy="10.5" r="1.3" fill="currentColor"/></svg></span>';
const mbItem = (p, time) => `<span class="cd-mb-item${p ? ` p-${p}` : ' is-idle'}" data-mb-item><i></i>${time ? `<span class="cd-mb-time" data-mb-time>${time}</span>` : ''}</span>`;
const rhToast = (msg, tag = 'Focus') => `<div class="cd-rh-toast${msg.length > 56 ? ' is-wide' : ''}" data-rh-toast aria-hidden="true"><span class="cd-rh-star">${STAR}</span><span class="cd-rh-words"><span class="cd-rh-tag">${tag}</span><span class="cd-rh-msg">${msg}</span></span><span class="cd-rh-x">${ICON.x}</span><i class="cd-rh-line" data-rh-line></i></div>`;
// The app's own words (Pro.sayWhatChanged, Pulls.count / Pulls.what): on start, and on stop with the session summed up
const RH_START = `YouTube and X closed while you're on ${P.cw.name}.`, RH_STOP = 'Open again: the clock stopped. 3 pulls in 1h 12m: YouTube ×2, X.';
Object.assign(VIGNETTE, {
  menubar: () => `<div class="cd-ps cd-mb is-ticked"><div class="cd-ps-screen"><div class="cd-mb-bar"><span class="cd-mb-apple"></span><b></b><i></i><i></i><i></i><i></i><span class="cd-mb-gap"></span>${mbItem('dfs', '<span class="cd-mb-roll"><span>1:02</span><span>1:03</span></span>')}${MAC_ITEMS}<span class="cd-mb-date">Fri 12 Dec&nbsp;&nbsp;14:32</span></div><div class="cd-mb-win"><div class="cd-ps-doc-bar"><i></i><i></i><i></i></div><div class="cd-ps-doc-text"><b></b>${'<i></i>'.repeat(5)}</div></div></div></div>`,
  rhythms: () => `<div class="cd-ps cd-rh is-on"><div class="cd-ps-screen"><div class="cd-ps-mbar"><i></i><i></i><i></i><i></i><i></i><span></span><span class="cd-rh-mstar">${STAR}</span>${psItem('0:00')}<i></i><i></i><i></i></div><div class="cd-ps-doc"><div class="cd-ps-doc-bar"><i></i><i></i><i></i></div><div class="cd-ps-doc-text"><b></b>${'<i></i>'.repeat(16)}</div></div>${rhToast(RH_START)}</div></div>`,
  'rhythms-stop': () => `<div class="cd-ps cd-rh is-on" data-rh-stop><div class="cd-ps-screen"><div class="cd-ps-mbar"><i></i><i></i><i></i><i></i><i></i><span></span><span class="cd-rh-mstar">${STAR}</span>${psItem('')}<i></i><i></i><i></i></div><div class="cd-ps-doc"><div class="cd-ps-doc-bar"><i></i><i></i><i></i></div><div class="cd-ps-doc-text"><b></b>${'<i></i>'.repeat(16)}</div></div>${rhToast(RH_STOP)}</div></div>`,
});
EXTRA_CSS.push(u(`.cd-mb .cd-ps-screen{background:color-mix(in srgb,var(--line) 50%,var(--sand))}
.cd-mb-bar{position:absolute;left:0;right:0;top:0;display:flex;align-items:center;gap:22u;height:60u;padding:0 30u;background:color-mix(in srgb,var(--card) 70%,transparent);color:var(--ink);font:500 20u/1 -apple-system,BlinkMacSystemFont,"SF Pro Text","Helvetica Neue",Arial,sans-serif;white-space:nowrap}
.cd-mb-apple{flex:none;width:19u;height:22u;border-radius:10u 10u 8u 8u;background:color-mix(in srgb,var(--ink) 70%,transparent)}
.cd-mb-bar>b{flex:none;width:64u;height:11u;border-radius:6u;background:color-mix(in srgb,var(--ink) 55%,transparent)}
.cd-mb-bar>i{flex:none;width:46u;height:9u;border-radius:5u;background:color-mix(in srgb,var(--soft) 38%,transparent)}
.cd-mb-gap{flex:1 1 0}
.cd-mb-item{display:flex;align-items:center;gap:9u;font-variant-numeric:tabular-nums}
.cd-mb-item i{flex:none;width:15u;height:15u;border-radius:3.2u;transform:rotate(45deg);background:var(--c)}
.cd-mb-item.is-idle i{background:none;box-shadow:inset 0 0 0 2.6u var(--ink)}
.cd-mb-time{display:block;height:1em;overflow:hidden;line-height:1}
.cd-mb-roll{display:flex;flex-direction:column;transition:transform .7s cubic-bezier(.22,1,.36,1)}
.cd-mb-roll span{display:block;height:1em;line-height:1}
.cd-mb.is-ticked .cd-mb-roll{transform:translateY(-1em)}
.cd-mb-sys{display:flex;align-items:center;gap:22u;opacity:.85}
.cd-mb-sys svg{display:block;width:auto;height:20u}
.cd-mb-date{letter-spacing:.01em}
.cd-mb-win{position:absolute;left:250u;right:-20u;top:124u;bottom:-30u;border-radius:12u;background:var(--card);box-shadow:0 0 0 1px var(--line),0 24u 44u -28u var(--shade)}
.cd-mb-win .cd-ps-doc-bar{height:40u;padding:0 18u;gap:9u}
.cd-mb-win .cd-ps-doc-bar i{width:12u;height:12u}
.cd-mb-win .cd-ps-doc-text{gap:18u;padding:50u 70u 0 120u}
.cd-mb-win .cd-ps-doc-text b{height:18u}
.cd-mb-win .cd-ps-doc-text i{height:9u}
.cd-rh-mstar{display:flex;width:11u;height:11u;color:var(--ink)}
.cd-rh-mstar svg{width:100%;height:100%}
.cd-rh-toast{--z:1.45;position:absolute;left:50%;bottom:20%;display:flex;align-items:center;gap:calc(14u*var(--z));padding:calc(16u*var(--z)) calc(10u*var(--z)) calc(16u*var(--z)) calc(18u*var(--z));border-radius:calc(8u*var(--z));background:#fbf7ef;color:#3d3a36;box-shadow:0 0 0 1px #dfd5ca,0 22u 40u -24u rgba(61,58,54,.45);transform:translateX(-50%);white-space:nowrap;overflow:hidden;overflow:clip;font-family:var(--_typography---font-styles--mono,"Space Mono",monospace);text-transform:uppercase;transition:opacity .45s,transform .45s cubic-bezier(.22,1,.36,1)}
.cd-rh-star{display:flex;width:calc(20u*var(--z));height:calc(20u*var(--z))}
.cd-rh-star svg{width:100%;height:100%}
.cd-rh-words{display:flex;flex-direction:column;gap:calc(4u*var(--z));padding-right:calc(6u*var(--z))}
.cd-rh-tag{font-size:calc(10u*var(--z));line-height:1.2;letter-spacing:calc(1u*var(--z));color:#1a97d7}
.cd-rh-msg{font-size:calc(13u*var(--z));line-height:1.3;letter-spacing:calc(.4u*var(--z))}
.cd-rh-toast.is-wide{width:calc(460u*var(--z));white-space:normal}
.cd-rh-toast.is-wide .cd-rh-words{flex:1 1 auto;min-width:0}
.cd-rh-x{display:flex;align-items:center;justify-content:center;width:calc(28u*var(--z));height:calc(28u*var(--z));color:rgba(61,58,54,.55)}
.cd-rh-x svg{width:calc(11u*var(--z));height:calc(11u*var(--z))}
.cd-rh-line{position:absolute;left:0;bottom:0;width:100%;height:calc(2u*var(--z));background:#1a97d7;transform-origin:0 50%}
.cd-rh.is-running .cd-rh-line{transform:scaleX(0);transition:transform 10s linear}
.cd-rh.is-running.is-held .cd-rh-line{transform:none;transition:transform .4s cubic-bezier(.22,1,.36,1)}
.cd-rh:not(.is-on) .cd-rh-toast{opacity:0;transform:translate(-50%,calc(12u*var(--z)))}
.cd-mb.is-quiet *,.cd-rh.is-quiet *{transition:none!important}`));
function initTogetherScenes() {
  const mb = document.querySelector('[data-cadence-show="menubar"] .cd-mb');
  if (reduce || !('IntersectionObserver' in window)) return;   // the end frames stay
  const quiet = (el, fn) => { el.classList.add('is-quiet'); fn(); requestAnimationFrame(() => requestAnimationFrame(() => el.classList.remove('is-quiet'))); };
  // seen = mostly on screen; gone = fully off it (then it is set back, out of sight, to play again next time)
  const watch = (el, play, reset) => {
    let t = 0, done = false;
    new IntersectionObserver(([e]) => {
      if (e.isIntersecting && e.intersectionRatio >= 0.55 && !done && !t) t = setTimeout(() => { t = 0; done = true; play(); }, 700);
      else if (!e.isIntersecting) { clearTimeout(t); t = 0; if (done) { done = false; reset(); } }
      else if (e.intersectionRatio < 0.55 && t) { clearTimeout(t); t = 0; }
    }, { threshold: [0, 0.6] }).observe(el);
    reset();
  };
  if (mb) watch(mb, () => mb.classList.add('is-ticked'), () => quiet(mb, () => mb.classList.remove('is-ticked')));
  // start: the clock is off, space starts it on Client work, then Rhythms' note comes up.
  // stop (data-rh-stop): the clock runs at 1:12, space stops it, then the note says what opened and what pulled.
  document.querySelectorAll('.cd-rh').forEach(rh => {
    const stop = rh.hasAttribute('data-rh-stop');
    const key = rh.closest('.cad_problem-half')?.querySelector('[data-cad-press]');
    let item = rh.querySelector('[data-ps-item]'), t = 0;
    const set = on => { const n = document.createElement('span'); n.innerHTML = psItem(on ? (stop ? '1:12' : '0:00') : ''); item.replaceWith(n.firstChild); item = rh.querySelector('[data-ps-item]'); };
    watch(rh, () => {
      if (key) key.setAttribute('data-down', '');
      setTimeout(() => {
        if (key) key.removeAttribute('data-down');
        set(!stop);
        t = setTimeout(() => { rh.classList.add('is-on'); requestAnimationFrame(() => requestAnimationFrame(() => rh.classList.add('is-running'))); }, 450);   // the clock first, then Rhythms answers
      }, 150);
    }, () => quiet(rh, () => { clearTimeout(t); rh.classList.remove('is-on', 'is-running', 'is-held'); set(stop); }));
    // the pointer on the note holds it, and its line fills up again (ToastView.hold)
    const toast = rh.querySelector('[data-rh-toast]');
    toast.addEventListener('pointerenter', () => rh.classList.add('is-held'));
    toast.addEventListener('pointerleave', () => rh.classList.remove('is-held'));
  });
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(initTogetherScenes)); else setTimeout(initTogetherScenes);

/* ---------- Works With Rhythms (round 9): the Rhythms window, making a Cadence rhythm ----------
   [data-cadence-rhythms]: the Rhythms app as the site draws it on /rhythms (the same rhythms-app_* classes from the
   Designer and styles.css, so it looks exactly like that window, day and night), but drawn and run here: main.js's own
   window code isn't used (no data-rhythms-app). It shows what only Cadence adds: a third kind, Cadence ("Closed while
   your Cadence clock runs"), its projects as chips in their Cadence colours, the rhythms it switches on, and the
   Digital Feng Shui way. Once in view it plays: the pointer picks Cadence, the name is typed, Client work and two
   rhythms are picked, Add rhythm. Then the clock starts (the Cadence item above the window): the new card's diamond
   lights, Rhythms' blue becomes Client work's green (Colourways) and Rhythms' note says what switched on. Words are
   the app's own (RhythmEditor, Cadence.swift, Pro.swift). Everything can be clicked too: the kinds, the chips, Add.
   The first click of yours stops the play. Off screen it starts over. Reduced motion: the end, still.
   Phone: only the editor half shows (the window slides left), at a size you can read. */
const RA = {"kbd": "<svg aria-hidden=\"true\" stroke-linejoin=\"round\" stroke-linecap=\"round\" stroke-width=\"1.6\" stroke=\"currentColor\" fill=\"none\" height=\"16\" width=\"16\" viewBox=\"0 0 24 24\" xmlns=\"http://www.w3.org/2000/svg\"><rect rx=\"2\" height=\"12\" width=\"18\" y=\"6\" x=\"3\"></rect><path d=\"M7 10h.01M10.5 10h.01M14 10h.01M17 10h.01M8 14h8\"></path></svg>", "sealed": "<svg aria-hidden=\"true\" stroke-linejoin=\"round\" stroke-linecap=\"round\" stroke-width=\"1.6\" stroke=\"currentColor\" fill=\"none\" height=\"16\" width=\"16\" viewBox=\"0 0 24 24\" xmlns=\"http://www.w3.org/2000/svg\"><rect fill=\"currentColor\" rx=\"2\" height=\"10\" width=\"14\" y=\"11\" x=\"5\"></rect><path d=\"M8 11V8a4 4 0 0 1 8 0v3\"></path></svg>", "open": "<svg aria-hidden=\"true\" stroke-linejoin=\"round\" stroke-linecap=\"round\" stroke-width=\"1.6\" stroke=\"currentColor\" fill=\"none\" height=\"16\" width=\"16\" viewBox=\"0 0 24 24\" xmlns=\"http://www.w3.org/2000/svg\"><rect rx=\"2\" height=\"10\" width=\"14\" y=\"11\" x=\"5\"></rect><path d=\"M8 11V8a4 4 0 0 1 7.6-1.7\"></path></svg>", "info": "<svg aria-hidden=\"true\" stroke-linejoin=\"round\" stroke-linecap=\"round\" stroke-width=\"1.6\" stroke=\"currentColor\" fill=\"none\" height=\"11\" width=\"11\" viewBox=\"0 0 24 24\" xmlns=\"http://www.w3.org/2000/svg\"><circle r=\"9\" cy=\"12\" cx=\"12\"></circle><path d=\"M12 11v5M12 8h.01\"></path></svg>", "x": "<svg viewBox=\"0 0 24 24\" width=\"11\" height=\"11\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M6 6l12 12M18 6 6 18\"></path></svg>", "gear": "<svg viewBox=\"0 0 24 24\" width=\"14\" height=\"14\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M10.57 1.14A10.95 10.95 0 0 1 13.43 1.14L14.62 4.18A8.25 8.25 0 0 1 15.68 4.62L18.67 3.31A10.95 10.95 0 0 1 20.69 5.33L19.38 8.32A8.25 8.25 0 0 1 19.82 9.38L22.86 10.57A10.95 10.95 0 0 1 22.86 13.43L19.82 14.62A8.25 8.25 0 0 1 19.38 15.68L20.69 18.67A10.95 10.95 0 0 1 18.67 20.69L15.68 19.38A8.25 8.25 0 0 1 14.62 19.82L13.43 22.86A10.95 10.95 0 0 1 10.57 22.86L9.38 19.82A8.25 8.25 0 0 1 8.32 19.38L5.33 20.69A10.95 10.95 0 0 1 3.31 18.67L4.62 15.68A8.25 8.25 0 0 1 4.18 14.62L1.14 13.43A10.95 10.95 0 0 1 1.14 10.57L4.18 9.38A8.25 8.25 0 0 1 4.62 8.32L3.31 5.33A10.95 10.95 0 0 1 5.33 3.31L8.32 4.62A8.25 8.25 0 0 1 9.38 4.18Z\"></path><circle cx=\"12\" cy=\"12\" r=\"3.4\"></circle></svg>", "plus": "<svg aria-hidden=\"true\" stroke-linejoin=\"round\" stroke-linecap=\"round\" stroke-width=\"1.8\" stroke=\"currentColor\" fill=\"none\" height=\"12\" width=\"12\" viewBox=\"0 0 24 24\" xmlns=\"http://www.w3.org/2000/svg\"><path d=\"M12 5v14M5 12h14\"></path></svg>", "cal": "<svg viewBox=\"0 0 24 24\" width=\"13\" height=\"13\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><rect x=\"3.5\" y=\"5\" width=\"17\" height=\"15\" rx=\"2.5\"></rect><path d=\"M3.5 9.5h17M8 3v4M16 3v4\"></path><path d=\"M8 13h.01M12 13h.01M16 13h.01M8 16.5h.01M12 16.5h.01M16 16.5h.01\" stroke-width=\"2.2\"></path></svg>", "glass": "<svg viewBox=\"0 0 24 24\" width=\"13\" height=\"13\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M6.5 3h11M6.5 21h11M7.5 3v2.5a4.5 4.5 0 0 0 2 3.7L12 11l2.5-1.8a4.5 4.5 0 0 0 2-3.7V3M7.5 21v-2.5a4.5 4.5 0 0 1 2-3.7L12 13l2.5 1.8a4.5 4.5 0 0 1 2 3.7V21\"></path><path d=\"M9.5 18.5h5\" stroke-width=\"2\"></path></svg>", "tipstar": "<svg aria-hidden=\"true\" fill=\"currentColor\" height=\"26\" width=\"26\" viewBox=\"0 0 40 40\" xmlns=\"http://www.w3.org/2000/svg\"><path d=\"M26.4076 6.40832H33.5932V13.5939L40 20.0007L33.5932 26.4061V33.5932H26.4076L19.9993 40L13.5924 33.5932H6.40832V26.4061L6.40684 26.4076L0 20.0007L6.40684 13.5924L6.40832 13.5939L6.40832 6.40832L13.5924 6.40832L19.9993 0L26.4076 6.40832ZM19.9993 12.8152L15.4699 8.28583V15.4699H8.28436L12.8152 20.0007L8.28288 24.5315H15.4699V31.7142L19.9993 27.1848L24.5315 31.7171V24.5315H31.7156L27.1848 20.0007L31.7142 15.4699H24.5315V8.28288L19.9993 12.8152Z\"></path></svg>"};
RA.diamond = '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true"><path d="M12 3.2 20.8 12 12 20.8 3.2 12Z"/></svg>';
RA.diamondOn = '<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path fill="currentColor" d="M12 3.2 20.8 12 12 20.8 3.2 12Z"/></svg>';
RA.pointer = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M5 3l13.5 9.2-6.3 1.1 3.7 6.6-2.6 1.4-3.7-6.6L5 19.5z" fill="#fff" stroke="#3d3a36" stroke-width="1.4" stroke-linejoin="round"/></svg>';
const RA_PROJECTS = [['dfs', 'Digital Feng Shui', 'sky'], ['cw', 'Client work', 'mint'], ['adm', 'Admin', 'marigold'], ['lea', 'Learning', 'violet']];
const RA_RHYTHMS = [['deep', 'Deep work', 'kbd', '<b>M</b><b>T</b><b>W</b><b>T</b><b>F</b>SS&nbsp;&nbsp;<i>09:00 – 12:30</i>'], ['eve', 'Evenings', 'sealed', '<b>M</b><b>T</b><b>W</b><b>T</b><b>F</b><b>S</b><b>S</b>&nbsp;&nbsp;<i>21:30 – 07:00</i>'], ['peace', 'Peace of mind', 'kbd', '<b>ALL DAY, EVERY DAY</b>']];
const raCard = (key, name, icon, meta, extra = '', stack = '') => `<div class="rhythms-app_card${extra}" data-ra-card="${key}"><div class="rhythms-app_card-icon">${RA[icon]}</div><div class="rhythms-app_card-body"><div class="rhythms-app_card-name">${name}</div><div class="rhythms-app_card-meta">${meta}</div></div>${stack ? `<div class="rhythms-app_card-stack">${stack}</div>` : ''}<div class="rhythms-app_toggle"><div class="rhythms-app_toggle-knob"></div></div></div>`;
const raKind = (k, icon, title, detail) => `<div class="rhythms-app_lock rhythms-app_kind" data-ra-kind="${k}" role="button"><div class="rhythms-app_lock-icon">${RA[icon]}</div><div><div class="rhythms-app_kind-title">${title}</div><div class="rhythms-app_kind-detail">${detail}</div></div></div>`;
const raChip = (attr, key, inner) => `<div class="rhythms-app_group cd-ra-chip" ${attr}="${key}" role="button">${inner}</div>`;
const raIcon = (f, alt) => `<img class="cd-ra-icon" src="${HERE}dock/${f}.webp" alt="${alt}" width="96" height="96" loading="lazy" decoding="async">`;
const RA_HTML = () => `<div class="cd-ra-pair">${raIcon('cadence', 'Cadence')}<span class="cd-ra-plus" aria-hidden="true"></span>${raIcon('rhythms', 'Rhythms')}</div>
<div class="cd-ra-stage"><div class="cd-ra-clock" aria-hidden="true"><span class="cd-ra-clock-dia"></span><span data-ra-time>0:00</span></div>
<div class="rhythms-window cd-ra-window"><div class="rhythms-app_frame cd-ra-frame"><div class="rhythms-app cd-ra-app" aria-hidden="true">
<div class="rhythms-app_titlebar"><div class="rhythms-app_dot"></div><div class="rhythms-app_dot is-yellow"></div><div class="rhythms-app_dot is-green"></div></div>
<div class="rhythms-app_body">
 <div class="rhythms-app_list"><div class="rhythms-app_peaks"><i></i><i></i><i></i></div>
  <div class="rhythms-app_head is-lockup"><div class="rhythms-app_lockup"><span class="rhythms-app_lockup-star">${STAR}</span><div class="rhythms-app_title">Rhythms</div></div>
   <div class="rhythms-app_tools"><div class="rhythms-app_icon-btn">${RA.gear}</div><div class="rhythms-app_new">${RA.plus}<span>NEW RHYTHM</span></div></div></div>
  <div class="rhythms-app_rule"></div>
  <div class="rhythms-app_cards"><div class="rhythms-app_kind-label">SET HOURS</div>${RA_RHYTHMS.map(r => raCard(...r)).join('')}
   <div class="cd-ra-new"><div class="rhythms-app_kind-label is-limit">CADENCE</div>${raCard('cadence', 'Client focus', 'diamond', `<b>WHILE YOU'RE ON CLIENT WORK</b>`, ' cd-ra-card', 'DEEP WORK · PEACE OF MIND')}</div></div>
 </div>
 <div class="rhythms-app_edit"><div class="rhythms-app_icon-btn rhythms-app_close">${RA.x}</div>
  <div class="rhythms-app_edit-scroll">
   <div class="rhythms-app_edit-name" data-ra-name data-placeholder="Give it a name"></div><div class="rhythms-app_edit-status">NEW RHYTHM</div>
   <div class="rhythms-app_label">KIND</div><div class="rhythms-app_kinds cd-ra-kinds">${raKind('hours', 'cal', 'Set hours', 'Closed at the times you choose')}${raKind('limit', 'glass', 'Hourglass', 'Max time a day, then closed')}${raKind('cadence', 'diamond', 'Cadence', 'Closed while your Cadence clock runs')}</div>
   <div class="cd-ra-pane" data-ra-pane="hours"><div class="rhythms-app_label">WHEN${RA.info}</div><div class="rhythms-app_box rhythms-app_allday"><div>All day, every day</div><div class="rhythms-app_toggle is-off"><div class="rhythms-app_toggle-knob"></div></div></div>
    <div class="rhythms-app_box">${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d, i) => `<div class="rhythms-app_chart-row"><div class="rhythms-app_chart-day">${d}</div><div class="rhythms-app_chart-track">${i < 5 ? '<div class="rhythms-app_chart-seg" style="left:37.5%;width:33.33%"></div>' : ''}</div></div>`).join('')}</div></div>
   <div class="cd-ra-pane" data-ra-pane="limit"><div class="rhythms-app_label">HOURGLASS${RA.info}</div><div class="rhythms-app_box cd-ra-glass"><b>1h</b><span>A DAY, EVERY DAY</span></div><p class="cd-ra-note">Once today's hour is used, it closes until 04:00.</p></div>
   <div class="cd-ra-pane" data-ra-pane="cadence"><div class="rhythms-app_label">WHEN${RA.info}</div><div class="rhythms-app_groups">${raChip('data-ra-any', 'any', 'Any project')}${RA_PROJECTS.map(([k, n, c]) => raChip('data-ra-project', k, `<span class="cd-ra-dia" style="--c:var(--ra-${c})"></span>${n}`)).join('')}</div><p class="cd-ra-note" data-ra-when></p>
    <div class="rhythms-app_label">WHAT SWITCHES ON${RA.info}</div><div class="rhythms-app_groups">${RA_RHYTHMS.map(([k, n]) => raChip('data-ra-rhythm', k, `${RA.cal}${n}`)).join('')}</div><p class="cd-ra-note" data-ra-what></p>
    <div class="rhythms-app_tip"><div class="rhythms-app_tip-star">${RA.tipstar}</div><div class="rhythms-app_tip-body"><div>Starting the clock is the ritual. You step into deep work on purpose, and the door closes behind you.</div><div class="rhythms-app_tip-label">THE DIGITAL FENG SHUI WAY</div></div></div></div>
  </div>
  <div class="rhythms-app_foot"><div class="rhythms-app_saved">SAVED</div><div class="rhythms-app_save" data-ra-add role="button">ADD RHYTHM</div></div>
 </div>
</div></div>
<div class="cd-ra-toastbox">${rhToast(`Deep work and Peace of mind switched on while you're on ${P.cw.name}.`, 'Client focus')}</div>
<span class="cd-ra-pointer" aria-hidden="true">${RA.pointer}</span>
</div></div></div>`;
EXTRA_CSS.push(u(`
[data-cadence-rhythms]{max-width:1000px;margin:3rem auto 0;--ra-sky:#2a9fd6;--ra-mint:#1c9e83;--ra-marigold:#e5a532;--ra-violet:#7b52de}
html.dfs-night [data-cadence-rhythms]{--ra-sky:#2c9dd4;--ra-mint:#22a288;--ra-marigold:#be891f;--ra-violet:#9270ee}
.cd-ra-pair{display:flex;align-items:center;justify-content:center;gap:18px;margin-bottom:10px}
.cd-ra-icon{width:72px;height:72px;display:block}
.cd-ra-plus{position:relative;width:14px;height:14px}
.cd-ra-plus::before,.cd-ra-plus::after{content:"";position:absolute;left:50%;top:50%;width:14px;height:1.5px;background:var(--brand-colors--light-gray);transform:translate(-50%,-50%)}
.cd-ra-plus::after{transform:translate(-50%,-50%) rotate(90deg)}
.cd-ra-stage{position:relative;padding-top:46px}
.cd-ra-frame{--s:1;aspect-ratio:928/700}
.cd-ra-app{height:700px}
.cd-ra-app{transform:scale(var(--s))}
.cd-ra-app .rhythms-app_edit-scroll{overflow:hidden}
.cd-ra-kinds{grid-template-columns:1fr 1fr 1fr}
.cd-ra-kinds .rhythms-app_kind[data-ra-kind="cadence"]{position:relative}
.cd-ra-pane{display:none}
.cd-ra-app[data-kind="hours"] [data-ra-pane="hours"],.cd-ra-app[data-kind="limit"] [data-ra-pane="limit"],.cd-ra-app[data-kind="cadence"] [data-ra-pane="cadence"]{display:block;animation:cd-ra-in .35s cubic-bezier(.22,1,.36,1)}
@keyframes cd-ra-in{from{opacity:0;transform:translateY(6px)}}
.cd-ra-note{margin:9px 0 0;font-size:9.5px;line-height:1.5;color:var(--brand-colors--light-gray)}
.cd-ra-glass{display:flex;align-items:baseline;gap:10px;font-size:9px;letter-spacing:.14em;color:var(--brand-colors--light-gray)}
.cd-ra-glass b{font-weight:400;font-size:22px;letter-spacing:0;color:var(--brand-colors--dark_gray)}
.cd-ra-chip{background-color:var(--brand-colors--light-bage);color:var(--brand-colors--dark_gray)}
.cd-ra-chip svg{width:11px;height:11px;flex:none}
.cd-ra-chip.is-on{background-color:var(--brand-colors--blue);border-color:var(--brand-colors--blue);color:#fff}
.cd-ra-chip.is-on:hover{background-color:var(--brand-colors--blue);filter:brightness(1.05)}
.cd-ra-dia{flex:none;width:7px;height:7px;margin:0 1px;background:var(--c);transform:rotate(45deg)}
.cd-ra-chip.is-on .cd-ra-dia{box-shadow:0 0 0 1px rgba(255,255,255,.8)}
.cd-ra-app .rhythms-app_kind,.cd-ra-chip,.cd-ra-app [data-ra-add]{cursor:pointer}
.cd-ra-app .rhythms-app_save.is-disabled{opacity:.4}
.cd-ra-app .rhythms-app_saved.is-shown{opacity:1}
.cd-ra-new{display:none;flex-direction:column;row-gap:9px}
.cd-ra-app.is-added .cd-ra-new{display:flex;animation:cd-ra-in .45s cubic-bezier(.22,1,.36,1)}
.cd-ra-card .rhythms-app_card-icon{background-color:var(--brand-colors--light-bage);color:var(--brand-colors--light-gray);box-shadow:inset 0 0 0 1px var(--brand-colors--dark-bage);transition:background-color .5s,color .5s,box-shadow .5s}
.cd-ra-app.is-session .cd-ra-card .rhythms-app_card-icon{background-color:var(--brand-colors--blue);color:#fff;box-shadow:none}
.cd-ra-card .rhythms-app_card-stack{display:block}
/* Colourways: while the clock runs on Client work, Rhythms' blue is Client work's green */
.cd-ra-app.is-session{--brand-colors--blue:var(--ra-mint);--brand-colors--light-bleu:color-mix(in srgb,var(--ra-mint) 14%,var(--brand-colors--light-bage))}
.cd-ra-app :is(.rhythms-app_label,.rhythms-app_kind-label,.rhythms-app_toggle,.rhythms-app_lock,.rhythms-app_lock-icon,.rhythms-app_tip,.cd-ra-chip,.rhythms-app_tip-body){transition:background-color .8s,border-color .8s,color .8s,box-shadow .8s}
/* the Cadence item over the window: Cadence's menu bar diamond and its clock */
.cd-ra-clock{position:absolute;top:0;right:24px;display:flex;align-items:center;gap:8px;height:30px;padding:0 12px;border-radius:6px;background:var(--brand-colors--light-bage);box-shadow:0 0 0 1px var(--brand-colors--dark-bage);font-family:var(--_typography---font-styles--mono);font-size:12px;letter-spacing:.04em;color:var(--brand-colors--dark_gray);opacity:0;transform:translateY(6px);transition:opacity .4s,transform .4s cubic-bezier(.22,1,.36,1)}
.cd-ra-clock::after{content:"";position:absolute;left:50%;top:100%;width:1px;height:16px;background:var(--brand-colors--dark-bage)}
.cd-ra-clock-dia{width:8px;height:8px;background:var(--ra-mint);transform:rotate(45deg)}
[data-cadence-rhythms].is-clock .cd-ra-clock{opacity:1;transform:none}
/* Rhythms' note (Toast.swift), at the app's size */
.cd-ra-window{overflow:hidden}
.cd-ra-toastbox{--u:calc(var(--s)*.8px);position:absolute;inset:0;pointer-events:none;font-family:"Space Mono",ui-monospace,Menlo,monospace;text-transform:uppercase}
.cd-ra-toastbox .cd-rh-toast{--z:1;bottom:7%;pointer-events:auto;transition:opacity .45s,transform .45s cubic-bezier(.22,1,.36,1)}
[data-cadence-rhythms]:not(.is-toast) .cd-rh-toast{opacity:0;transform:translate(-50%,calc(12u*var(--z)))}
[data-cadence-rhythms].is-running .cd-rh-line{transform:scaleX(0);transition:transform 10s linear}
[data-cadence-rhythms].is-running.is-held .cd-rh-line{transform:none;transition:transform .4s cubic-bezier(.22,1,.36,1)}
.cd-ra-pointer{position:absolute;left:0;top:0;z-index:3;display:flex;pointer-events:none;opacity:0;transition:transform .7s cubic-bezier(.45,0,.2,1),opacity .3s;filter:drop-shadow(0 2px 3px rgba(0,0,0,.2))}
.cd-ra-pointer.is-shown{opacity:1}
.cd-ra-pointer.is-down svg{transform:scale(.86)}
.cd-ra-pointer svg{transition:transform .12s}
[data-cadence-rhythms].is-quiet *{transition:none!important;animation:none!important}
/* phone: the editor half only, the window slid left */
@media (max-width:599px){
 .cd-ra-icon{width:56px;height:56px}
 .cd-ra-frame{aspect-ratio:408/700}
 .cd-ra-app{transform:scale(var(--s)) translateX(-520px)}
 .cd-ra-clock{right:12px}
}`));
function initRhythmsApp() {
  const host = document.querySelector('[data-cadence-rhythms]');
  if (!host) return;
  host.innerHTML = RA_HTML();
  const $ = s => host.querySelector(s), $$ = s => [...host.querySelectorAll(s)];
  const app = $('.cd-ra-app'), frame = $('.cd-ra-frame'), name = $('[data-ra-name]'), add = $('[data-ra-add]'), saved = $('.rhythms-app_saved'), ptr = $('.cd-ra-pointer'), time = $('[data-ra-time]');
  const phone = () => matchMedia('(max-width:599px)').matches;
  const fit = () => frame.style.setProperty('--s', frame.clientWidth / (phone() ? 408 : 928));
  fit(); if ('ResizeObserver' in window) new ResizeObserver(fit).observe(frame);
  const st = { kind: 'hours', projects: new Set(), rhythms: new Set(), added: false };
  function paint() {
    app.dataset.kind = st.kind;
    $$('[data-ra-kind]').forEach(t => t.classList.toggle('is-on', t.dataset.raKind === st.kind));
    $$('[data-ra-project]').forEach(c => c.classList.toggle('is-on', st.projects.has(c.dataset.raProject)));
    $('[data-ra-any]').classList.toggle('is-on', !st.projects.size);
    $$('[data-ra-rhythm]').forEach(c => c.classList.toggle('is-on', st.rhythms.has(c.dataset.raRhythm)));
    const names = RA_PROJECTS.filter(p => st.projects.has(p[0])).map(p => p[1]);   // CadenceLink.describe
    $('[data-ra-when]').textContent = (!names.length ? 'While the clock runs' : `While you're on ${names.length > 2 ? names.slice(0, 2).join(', ') + ' +' + (names.length - 2) : names.join(' or ')}`) + '.';
    const n = st.rhythms.size;   // CadenceRhythmPicker
    $('[data-ra-what]').textContent = n === 0 ? 'Pick the rhythms you want on while you work.' : n === 1 ? 'This rhythm switches on while the clock runs.' : `These ${n} rhythms switch on while the clock runs.`;
    add.classList.toggle('is-disabled', !name.textContent);
    app.classList.toggle('is-added', st.added);
  }
  let timers = [], playing = false, tick = 0, gone = 0;
  const away = () => { if (host.classList.contains('is-held')) gone = setTimeout(away, 2000); else host.classList.remove('is-toast', 'is-running'); };
  const later = (ms, fn) => timers.push(setTimeout(fn, ms));
  const stop = () => { timers.forEach(clearTimeout); timers = []; playing = false; ptr.classList.remove('is-shown'); };
  function reset() {
    stop(); clearInterval(tick); clearTimeout(gone);
    host.classList.add('is-quiet');
    Object.assign(st, { kind: 'hours', projects: new Set(), rhythms: new Set(), added: false });
    name.textContent = ''; saved.classList.remove('is-shown');
    app.classList.remove('is-session'); host.classList.remove('is-clock', 'is-toast', 'is-running', 'is-held'); time.textContent = '0:00';
    paint();
    requestAnimationFrame(() => requestAnimationFrame(() => host.classList.remove('is-quiet')));
  }
  function end() {   // the finished picture: reduced motion, or after the play
    Object.assign(st, { kind: 'cadence', projects: new Set(['cw']), rhythms: new Set(['deep', 'peace']), added: true });
    name.textContent = 'Client focus'; paint(); session();
  }
  function session() {   // Cadence's clock starts on Client work: the diamond lights, the blue turns green, Rhythms says so
    host.classList.add('is-clock'); app.classList.add('is-session');
    host.classList.add('is-toast'); requestAnimationFrame(() => requestAnimationFrame(() => host.classList.add('is-running')));
    clearTimeout(gone); if (!reduce) gone = setTimeout(away, 10400);   // the note's line runs out, as in the app (Toast.swift)
    let m = 0; clearInterval(tick); if (!reduce) tick = setInterval(() => { time.textContent = `0:0${Math.min(9, ++m)}`; if (m >= 9) clearInterval(tick); }, 2400);
  }
  // the pointer, over an element of the app, in the frame's own coordinates
  function point(el, ms, click) {
    const h = frame.getBoundingClientRect(), r = el.getBoundingClientRect();
    if (!r.width) return;
    ptr.style.transform = `translate(${r.left - h.left + r.width * .55}px,${r.top - h.top + r.height * .55}px)`;
    ptr.classList.add('is-shown');
    if (click) later(ms, () => { ptr.classList.add('is-down'); setTimeout(() => { ptr.classList.remove('is-down'); click(); }, 140); });
  }
  function play() {
    stop(); playing = true;
    const cad = $('[data-ra-kind="cadence"]');
    const h = frame.getBoundingClientRect(), r = cad.getBoundingClientRect();
    ptr.style.transition = 'none'; ptr.style.transform = `translate(${r.left - h.left + r.width * .5}px,${r.bottom - h.top + 120}px)`;
    requestAnimationFrame(() => { ptr.style.transition = ''; point(cad, 800, () => { st.kind = 'cadence'; paint(); }); });
    const word = 'Client focus';
    later(1500, () => { ptr.classList.remove('is-shown'); [...word].forEach((c, i) => later(i * 70, () => { name.textContent = word.slice(0, i + 1); paint(); })); });
    later(2700, () => point($('[data-ra-project="cw"]'), 750, () => { st.projects.add('cw'); paint(); }));
    later(3700, () => point($('[data-ra-rhythm="deep"]'), 750, () => { st.rhythms.add('deep'); paint(); }));
    later(4700, () => point($('[data-ra-rhythm="peace"]'), 750, () => { st.rhythms.add('peace'); paint(); }));
    later(5800, () => point(add, 800, () => { st.added = true; paint(); saved.classList.add('is-shown'); }));
    later(7300, () => { ptr.classList.remove('is-shown'); playing = false; session(); });
  }
  // yours to click: the first click stops the play where it is
  const mine = fn => e => { if (playing) stop(); fn(e); paint(); };
  $$('[data-ra-kind]').forEach(t => t.addEventListener('click', mine(() => { st.kind = t.dataset.raKind; })));
  $$('[data-ra-project]').forEach(c => c.addEventListener('click', mine(() => { const k = c.dataset.raProject; st.projects.has(k) ? st.projects.delete(k) : st.projects.add(k); })));
  $('[data-ra-any]').addEventListener('click', mine(() => st.projects.clear()));
  $$('[data-ra-rhythm]').forEach(c => c.addEventListener('click', mine(() => { const k = c.dataset.raRhythm; st.rhythms.has(k) ? st.rhythms.delete(k) : st.rhythms.add(k); })));
  add.addEventListener('click', mine(() => {
    if (!name.textContent) name.textContent = 'Client focus';
    if (st.kind !== 'cadence') { st.kind = 'cadence'; return; }   // here, adding is about the Cadence kind
    if (!st.projects.size) st.projects.add('cw');
    if (!st.rhythms.size) { st.rhythms.add('deep'); st.rhythms.add('peace'); }
    st.added = true; saved.classList.add('is-shown'); setTimeout(session, 600);
  }));
  const toast = $('[data-rh-toast]');
  toast.addEventListener('pointerenter', () => host.classList.add('is-held'));
  toast.addEventListener('pointerleave', () => host.classList.remove('is-held'));
  reset();
  if (reduce || !('IntersectionObserver' in window)) { end(); return; }
  let t = 0, done = false;
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting && e.intersectionRatio >= 0.5 && !done && !t) t = setTimeout(() => { t = 0; done = true; play(); }, 600);
    else if (!e.isIntersecting) { clearTimeout(t); t = 0; if (done) { done = false; reset(); } }
    else if (e.intersectionRatio < 0.5 && t) { clearTimeout(t); t = 0; }
  }, { threshold: [0, 0.5] }).observe(frame);
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(initRhythmsApp)); else setTimeout(initRhythmsApp);

/* ---------- How It Works (round 6): one window, Cadence's panel one pane wide ----------
   [data-cadence-show="how"]: the three panes as the app draws them (the demo's own pane code and sample, so the to-do
   on the clock in the timer is the one framed in To do), side by side behind one pane-wide window. The section's steps
   ([data-cad-step="0|1|2"], links) drive it, as on /rhythms: 5.5s a step while its blue line fills, then the tab key
   under the window ([data-cad-key="tab"]; it can be clicked, and the tab key works while the window shows) presses and the next pane slides in from the right (from Insights, tab
   closes the panes as in the app: the timer comes back from the left). A click on a step slides there, no key.
   Insights' columns grow in each time it opens, as in the app. Pauses off screen and in a hidden tab; reduced motion:
   the timer, still, no autoplay, a click switches at once. */
function howPanes() {
  const el = document.createElement('div'), q = s => el.querySelector(s);
  el.innerHTML = timerPane() + todoPane() + insightsPane();
  [...el.children].forEach((p, i) => p.setAttribute('data-how', i));
  q('[data-clock]').setAttribute('data-vclock', '');   // buildVignette keeps it ticking
  q('[data-hints]').innerHTML = [['space', 'stop'], ['tab', 'to do']].map(([k, t]) => `<span class="cd-hint">${key(k)}${t}</span>`).join('');
  q('[data-field]').classList.add('p-dfs');
  q('[data-proj]').innerHTML = `${dia(12)}<span class="cd-proj-name">${P.dfs.name}</span>${ICON.down}`;
  q('[data-task]').innerHTML = `<span class="cd-task-chip">${stageIcon('doing')}<span>${TASK}</span></span>`;
  q('[data-go]').classList.add('p-dfs');
  const days = listDays();
  q('[data-list]').innerHTML = listHTML(days);
  const total = q('[data-today-total]');
  if (total) total.textContent = hm(days[0].rows.reduce((a, r) => a + r.min, 0) + 62);   // today counts the running hour, as the clock shows it
  q('[data-chips]').innerHTML = chipsHTML('dfs');
  q('[data-secs]').innerHTML = todosHTML({ todos: TODOS, project: 'dfs', clock: { todo: 0 }, lit: null, editing: null, adding: false, nextUp: null });
  q('[data-seg]').style.setProperty('--at', 2);
  q('[data-tab="month"]').classList.add('is-on');
  drawRange(q('[data-ins]'), firstRange('month'), {}, new Set());
  const body = q('[data-body]'), keep = body.querySelector('.cd-chart');
  while (keep && keep.nextElementSibling) keep.nextElementSibling.remove();   // under the window's edge (the projects card would show as a sliver): not drawn
  return el.innerHTML;
}
Object.assign(VIGNETTE, {
  how: () => `<div class="cd-how">${howPanes()}</div>`,
});
EXTRA_CSS.push(u(`.cd-how{--u:min(1.1px,calc(100cqw/392));position:relative;width:392u;height:500u;margin:0 auto;font-size:12u;border-radius:12px;background:var(--sand);box-shadow:var(--cad-shadow-window,0 0 0 1px var(--line),0 44u 80u -44u var(--shade));overflow:hidden;overflow:clip}
.cd-how>.cd-pane{position:absolute;top:0;left:0;width:392u;height:100%;visibility:visible;transform:translateX(calc(var(--p,1)*100%));transition:transform .6s var(--cad-ease-move,cubic-bezier(.625,.05,0,1))}
.cd-how .cd-bar{transition:transform .7s cubic-bezier(.16,1,.3,1) calc(var(--i)*25ms)}
/* the window's bottom edge cuts the list mid-row: it fades into the pane, so it reads as a list that scrolls on */
.cd-how::after{content:"";position:absolute;left:0;right:0;bottom:0;z-index:2;height:28u;background:linear-gradient(color-mix(in srgb,var(--sand) 0%,transparent),var(--sand));pointer-events:none}
.cd-how .cd-ins:not(.is-grown) .cd-bar{transform:scaleY(0)}
.cd-how .cd-ins:not(.is-grown) .cd-val{opacity:0;transition:none}
/* a picture of the panel at rest: what comes with the pointer stays away, also on a touch screen */
.cd-how .cd-again,.cd-how .cd-todo:not(.is-current) .cd-do{opacity:0}`));
function initHow() {
  const host = document.querySelector('[data-cadence-show="how"]'), win = host && host.querySelector('.cd-how');
  const steps = win ? [...(host.closest('[data-cad]') || document).querySelectorAll('[data-cad-step]')] : [];
  if (!steps.length) return;
  const panes = [...win.querySelectorAll('[data-how]')], ins = panes[2], tab = document.querySelector('[data-cad-key="tab"]'), TIME = 5500;
  let at = -1, seen = false, timer = 0, shownAt = 0, queued = 0;
  host.querySelector('.cd').inert = true;   // a picture: its buttons stay out of the tab order
  steps[0].parentElement.setAttribute('data-cad-steps-live', '');   // the page CSS dims the steps not on show only once this runs
  const fill = s => s.querySelector('.rhythms-step_fill');
  function run() {   // the step on show fills its line, then tab
    clearTimeout(timer);
    steps.forEach(s => { const f = fill(s); if (f) { f.style.transition = 'none'; f.style.transform = 'scaleX(0)'; } });
    if (!seen || document.hidden || reduce) return;
    const f = fill(steps[at]);
    if (f) { void f.offsetWidth; f.style.transition = `transform ${TIME}ms linear`; f.style.transform = 'scaleX(1)'; }
    timer = setTimeout(() => {
      if (tab) { tab.setAttribute('data-down', ''); setTimeout(() => tab.removeAttribute('data-down'), 150); }
      timer = setTimeout(() => show((at + 1) % panes.length), 150);
    }, TIME);
  }
  function show(i) {
    const from = at;
    at = i; shownAt = Date.now();
    panes.forEach((p, k) => {
      const was = Math.sign(k - from), now = Math.sign(k - i);
      p.style.transition = from < 0 || (was && now && was !== now) ? 'none' : '';   // the first paint, or a pane going from one side to the other behind the window: no slide
      p.style.setProperty('--p', now);
    });
    if (i === 2 && from !== 2) setTimeout(() => { if (at === 2) growIn(ins); }, from < 0 || reduce ? 0 : 600);   // once it has landed: one motion at a time
    else if (from === 2 && i !== 2) setTimeout(() => { if (at !== 2) ins.classList.remove('is-grown'); }, 700);   // once it has slid away
    steps.forEach((s, k) => { if (k === i) s.setAttribute('aria-current', 'step'); else s.removeAttribute('aria-current'); });
    run();
  }
  function go(k) {   // a click mid-slide waits for the slide to land (a pane still in view never jumps to the other side)
    clearTimeout(queued);
    const wait = reduce ? 0 : shownAt + 600 - Date.now();
    if (wait > 0) queued = setTimeout(() => go(k), wait); else show(k);
  }
  function bring() {   // stacked, the steps sit under the window: a tap that picks a pane brings the window into view
    const nav = document.querySelector('.navbar_component'), top = nav ? Math.max(0, nav.getBoundingClientRect().bottom) : 0;   // the fixed bar covers the screen's top
    const r = win.getBoundingClientRect(), vis = (Math.min(r.bottom, innerHeight) - Math.max(r.top, top)) / r.height;
    if (vis >= 0.8) return;
    const y = scrollY + r.top - top - 12, L = window.lenis;   // its top (the pane's head) just under the bar
    if (L && typeof L.scrollTo === 'function') L.scrollTo(y, { immediate: reduce }); else scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
  }
  steps.forEach((s, k) => s.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); go(k); bring(); }));   // not on to Webflow's anchor scroll
  // the tab key under the window works too (Rim, 16 Dec: "I was pressing tab"): click it, or press tab while the
  // window is on screen and nothing on the page has focus (tabbing through links keeps working once one has it)
  const next = () => { if (tab) { tab.setAttribute('data-down', ''); setTimeout(() => tab.removeAttribute('data-down'), 150); } go((at + 1) % panes.length); };
  if (tab) { tab.setAttribute('role', 'button'); tab.setAttribute('aria-label', 'Next pane'); tab.style.cursor = 'pointer'; tab.addEventListener('click', next); }
  document.addEventListener('keydown', e => {
    if (e.key !== 'Tab' || e.shiftKey || e.metaKey || e.ctrlKey || e.altKey || e.defaultPrevented || !seen) return;
    const a = document.activeElement;
    if (a && a !== document.body && a !== document.documentElement) return;
    e.preventDefault(); next();
  });
  show(0);
  new IntersectionObserver(([e]) => { if (seen !== e.isIntersecting) { seen = e.isIntersecting; run(); } }, { threshold: 0.35 }).observe(win);
  document.addEventListener('visibilitychange', run);
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(initHow)); else setTimeout(initHow);   // after start() has drawn the window
function buildVignette(host) {
  const make = VIGNETTE[host.dataset.cadenceShow];
  if (!make) return;
  host.innerHTML = `<div class="cd-stage"><div class="cd cd-vig${reduce ? ' is-still' : ''}" aria-hidden="true">${make()}</div></div>`;
  const root = host.querySelector('.cd'), clock = root.querySelector('[data-vclock]');
  let ticking = 0;
  watch(root, () => growIn(root));
  if (clock) {   // its clock runs like the one above, and only while you can see it (on screen, in a tab that shows)
    let near = false;
    const paint = () => { clock.textContent = clockText(3761 + Math.floor((Date.now() - T0) / 1000)); };
    const run = () => { clearInterval(ticking); ticking = 0; if (near && !document.hidden) { paint(); ticking = setInterval(paint, 1000); } };
    new IntersectionObserver(([e]) => { near = e.isIntersecting; run(); }).observe(root);
    document.addEventListener('visibilitychange', run);
  }
}

/* ---------- the demo ---------- */

function build(host) {
  host.innerHTML = `<div class="cd-stage"><div class="cd${reduce ? ' is-still' : ''}" data-level="0" role="group" aria-label="Cadence, shown working: the timer, To do and Insights">
  <div class="cd-strip"><i></i><span class="cd-strip-keys"><span>${key('fn', 'fn')}open</span><span>${key('tab', 'tab')}next pane</span><span>${key('space', 'space')}stop and start</span><span>${key('c', 'new')}new to-do</span></span><span class="cd-strip-touch">Tap any key or to-do to try it</span><i></i></div>
  <button type="button" class="cd-closed" data-act="fn"><span>Closed. On your Mac, ${key('fn')} opens it over any app.<br>Here, <span class="cd-closed-click">click</span><span class="cd-closed-tap">tap</span> to open it.</span></button>
  <div class="cd-switch" data-switch><i class="cd-seg-pill"></i><button type="button" data-level="0">Timer</button><button type="button" data-level="1">To do</button><button type="button" data-level="2">Insights</button></div>
  <div class="cd-pw"><div class="cd-panel"><div class="cd-track">
    ${timerPane()}
    <button type="button" class="cd-handle" data-act="handle-1" aria-label="Open To do">${ICON.right}${ICON.left}</button>
    <div class="cd-out"><div class="cd-out-in">
      ${todoPane()}
      <button type="button" class="cd-handle is-second" data-act="handle-2" aria-label="Open Insights">${ICON.right}${ICON.left}</button>
      <div class="cd-inw">${insightsPane()}</div>
    </div></div>
  </div><div class="cd-pop" data-pop role="status"></div></div><button type="button" class="cd-nextpane" data-act="tab">${key('tab')}<span data-next-pane></span></button></div>
</div></div>`;

  const root = host.querySelector('.cd'), stage = host.querySelector('.cd-stage'), q = s => root.querySelector(s);
  const ins = q('[data-ins]'), clockEl = q('[data-clock]'), hints = q('[data-hints]'), go = q('[data-go]'), menu = q('[data-menu]'), popEl = q('[data-pop]'), tasksEl = q('[data-tasks]'), dropEl = q('[data-drop]'), secsEl = q('[data-secs]');
  const wide = () => stage.clientWidth >= 1000;
  const state = {
    level: 0, clock: { running: true, base: 3761, since: Date.now(), p: 'dfs', task: TASK, todo: 0 },
    todos: TODOS.map(t => ({ ...t })), nextId: TODOS.length, project: 'dfs', lit: null, adding: false, picker: false, pickLit: 0, tasks: false, taskLit: -1, drop: null, undo: null, nextUp: null, closed: false, editing: null, hidden: new Set(), worked: new Set([0]), live: false,
    tab: 'month', range: firstRange('month'), chart: 'bars', extra: {}, auto: [], played: false, visible: false, keys: false,
  };
  const clock = state.clock, todo = id => state.todos.find(t => t.id === id);
  const days = listDays();
  // Today, as the app keeps it (Store): each stop saves an entry with its own start and end, and the list is built
  // from the finished ones only; what runs shows in the clock, the field and the day's total, never as a row.
  // The sample rows are the day's history and keep their own office hours (dayRows), whatever the visitor's clock says
  const history = days[0].rows, made = [];   // made: newest first, { key, text, sec, from, to }
  const minuteOf = ms => { const d = new Date(ms); return d.getHours() * 60 + d.getMinutes(); };
  // One row per project a day, the one with the newest entry on top (Store.rebuild). A project's only entry shows its
  // task and times (EntryRow); more of them show their count, first start to last stop and the sum (GroupRow)
  function todayRows() {
    const rows = [];
    for (const e of made) {
      const h = history.find(r => r.key === e.key);
      let row = rows.find(r => r.key === e.key);
      if (!row) rows.push(row = { key: e.key, text: e.text, sec: 0, count: h ? h.count : 0, to: h ? Math.max(h.to, e.to) : e.to });
      row.from = h ? Math.min(h.from, e.from) : e.from; row.sec += e.sec; row.min = (h ? h.min : 0) + row.sec / 60; row.count += 1;   // seconds, divided once: whole minutes stay whole
    }
    return [...rows, ...history.filter(h => !rows.some(r => r.key === h.key))];
  }

  /* the panes */
  let jumpT = 0;
  function setLevel(n) {
    const was = state.level;
    state.level = n;
    root.dataset.level = n;
    root.style.setProperty('--lvl', n);
    // one pane at a time, two panes in one move (Insights > Timer, or the switch's Timer > Insights): To do stays
    // visible while the track slides past it, so the panel never slides through an empty pane
    if (Math.abs(n - was) === 2 && !wide()) { root.classList.add('is-jump'); clearTimeout(jumpT); jumpT = setTimeout(() => root.classList.remove('is-jump'), 600); }
    q('[data-act="handle-1"]').setAttribute('aria-label', n ? 'Close To do' : 'Open To do');
    q('[data-act="handle-2"]').setAttribute('aria-label', n > 1 ? 'Close Insights' : 'Open Insights');
    root.querySelectorAll('[data-switch] button').forEach(b => { const on = +b.dataset.level === n; b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', on); });
    if (state.drop) { state.drop = null; paintDrop(); }
    if (n === 0) { commitForm(); if (state.lit != null || state.nextUp) { state.lit = null; state.nextUp = null; paintTodos(); } }   // To do closes: nothing stays lit
    else if (was === 0) { const p = clock.p || null; if (p !== state.project) { state.project = p; paintTodos(); } }                // and it opens on the timer's project
    if (!wide() && n !== 1 && state.lit != null) { state.lit = null; paintTodos(); }   // one pane at a time: a row you can't see isn't lit
    paintHints();
    if (n === 2 && was !== 2) grow();
  }
  // The columns grow up from the baseline each time Insights opens or its range changes
  function grow() {
    ins.classList.remove('is-grown');
    if (reduce) { ins.classList.add('is-grown'); return; }
    requestAnimationFrame(() => requestAnimationFrame(() => ins.classList.add('is-grown')));
  }

  /* the keys under the clock: what they do right now (TimerView.timerHints) */
  const tabLabel = () => state.level === 0 ? 'to do' : state.level === 1 ? 'insights' : 'close';
  // the tag under the panel names the pane Tab brings next (Rim, 1 Dec: "if you open To do, it reveals Insights below it")
  const paintNext = () => { const el = q('[data-next-pane]'); if (el) el.textContent = tabLabel(); };
  function hintList() {
    const lit = state.level >= 1 && state.lit != null ? todo(state.lit) : null;
    if (state.tasks) return [...(taskOptions().length ? [[['1', '2', '3'], '', 'pick a to-do']] : []), ['space', 'space', clock.running ? 'stop' : 'start, no task'], ['esc', 'esc', clock.running ? 'close list' : 'close']];   // the app says "close list"; idle, that line is too long for this pane
    if (lit) return [['enter', 'enter', clock.todo === lit.id && clock.running ? 'stop the clock' : clock.running ? 'switch to it' : 'start the clock'], ['space', 'space', 'done'], ['esc', 'esc', 'let go']];
    if (clock.running) return [['space', 'space', 'stop'], ['tab', 'tab', tabLabel()]];
    if (clock.task) return [['space', 'space', 'start'], ['del', 'clear-task', 'change'], ['tab', 'tab', tabLabel()]];
    return [['fn', 'picker', 'project'], ['tab', 'tab', tabLabel()], ['⇧', '', 'add time']];
  }
  function paintHints() { paintNext(); keepFocus(hints, () => { hints.innerHTML = hintList().map(h => `<span class="cd-hint">${Array.isArray(h[0]) ? `<span class="cd-keys">${h[0].map(k => key(k)).join('')}</span>` : key(h[0], h[1])}${h[2]}</span>`).join(''); }); }
  function press(act) {
    if (reduce) return;
    root.querySelectorAll(`.cd-key[data-act="${act}"]`).forEach(k => {
      k.classList.add('is-down');
      setTimeout(() => k.classList.remove('is-down'), 160);
    });
  }
  // A message after a switch, at the top for a few seconds (TimerView.messagePop)
  let popTimer = 0;
  function pop(text, tail = '') {   // the tail is kept whole when the line is too long
    popEl.innerHTML = `<span><em>${esc(text)}</em>${tail ? `<b>${esc(tail)}</b>` : ''}</span>`;
    popEl.classList.add('is-on');
    clearTimeout(popTimer);
    popTimer = setTimeout(() => popEl.classList.remove('is-on'), 3500);
  }

  /* the clock */
  const seconds = () => clock.running ? clock.base + Math.floor((Date.now() - clock.since) / 1000) : 0;
  let shownClock = '';
  function paintClock() { const t = clockText(seconds()); if (t !== shownClock) { shownClock = t; clockEl.textContent = t; paintToday(); } }
  // Today's total counts what's running (DayTotal)
  function paintToday() { const el = q('[data-today-total]'), t = hm(Math.round((days[0].rows.reduce((a, r) => a + r.min, 0) + (clock.running ? seconds() / 60 : 0)) * 60) / 60); if (el && el.textContent !== t) el.textContent = t; }
  let ticking = 0;
  function tick(on) {
    clearInterval(ticking); ticking = 0;
    if (on && clock.running) { paintClock(); ticking = setInterval(paintClock, 1000); }
  }
  // The field: the project (or the key that picks one), then the task: a picked to-do on a light wash, or nothing
  function paintField() {
    const p = clock.p, t = clock.todo != null ? todo(clock.todo) : null;
    q('[data-field]').className = 'cd-field' + (p ? ' p-' + p : ' is-none');
    q('[data-proj]').innerHTML = p ? `${dia(12)}<span class="cd-proj-name" data-proj-name>${P[p].name}</span>${ICON.down}` : `${key('fn')}<span class="cd-proj-name is-soft" data-proj-name>project</span>${ICON.down}`;
    const task = q('[data-task]');
    task.classList.toggle('is-empty', !clock.task);
    task.innerHTML = clock.task ? `<span class="cd-task-chip">${stageIcon(t ? t.stage : 'next')}<span>${esc(clock.task)}</span></span>`
      : `<span>${clock.running ? 'no task' : 'task'}</span>${!clock.running && p ? `<span class="cd-hint">${key('space')}start</span>` : ''}`;
    go.className = 'cd-go' + (p ? ' p-' + p : ' is-calm');
    go.innerHTML = clock.running ? ICON.stop : ICON.play;
    go.setAttribute('aria-label', clock.running ? 'Stop the clock' : 'Start the clock');
    root.classList.toggle('is-idle', !clock.running);
    q('[data-proj]').setAttribute('aria-label', p ? 'Project: ' + P[p].name : 'Pick a project');
    task.setAttribute('aria-label', clock.task ? 'Task: ' + clock.task : 'Pick a task');
  }
  function paintList() { const l = q('[data-list]'); keepFocus(l, () => { l.innerHTML = listHTML(days); }); paintToday(); }
  // What ran is saved: it lands in today's list and in Insights. Under 10 seconds it was a mis-start and isn't kept
  // (Store.shortest); under a minute it is, and reads 0m until the project's seconds add up (Format.hours)
  function save() {
    if (!clock.running) return null;
    const sec = seconds(), was = { p: clock.p, sec };
    if (sec >= 10) {
      const at = Date.now();
      made.unshift({ key: clock.p, text: clock.task || '', sec, from: minuteOf(at - sec * 1000), to: minuteOf(at) });
      days[0].rows = todayRows();
      state.extra[clock.p] = made.reduce((a, e) => a + (e.key === clock.p ? e.sec : 0), 0) / 60 + 1e-6;   // with its seconds, as the list counts them (the sliver keeps a whole minute whole when Insights adds the projects up)
      paintList(); redraw(false);
    }
    return was;
  }
  function begin(p, task, id) { Object.assign(clock, { running: true, base: 0, since: Date.now(), p, task, todo: id }); }
  function afterClock() { paintField(); paintHints(); paintClock(); tick(state.visible); paintList(); paintTodos(); paintTasks(); }
  // Space or the square button. Running: stops and saves, and the field empties (project first, every time).
  // Nothing running: starts, or opens the project list when none is picked (TimerView.startOrStop)
  function toggleClock() {
    if (clock.running) { save(); Object.assign(clock, { running: false, p: null, task: null, todo: null }); }
    else if (!clock.p) { setPicker(true); return; }
    else { const t = clock.todo != null ? todo(clock.todo) : null; if (t && t.stage !== 'done') t.stage = 'doing'; state.nextUp = null; begin(clock.p, clock.task, clock.todo); }   // a picked to-do moves to Doing
    afterClock();
  }
  // Something else gets the clock: what ran is saved first. A to-do says "Started"; the play on a day's row says
  // what was saved (TimerView.again)
  function switchTo(p, task, id, started) {
    const was = save();
    begin(p, task, id);
    pop(started ? `Started · ${task}` : was && was.sec >= 10 ? `Saved ${P[was.p].name} · ${was.sec < 60 ? was.sec + 's' : hm(was.sec / 60)} · now ${P[p].name}` : `Now ${P[p].name}`);
    afterClock();
  }
  // The play on a day's row starts that row's newest entry again, with its task (Store.again); the sample rows have none
  function again(p, today) {
    const e = today && made.find(x => x.key === p), task = e && e.text || null, t = task && state.todos.find(x => x.p === p && x.title === task && x.stage !== 'done' && !x.done);
    switchTo(p, task, t ? t.id : null, false);
  }

  /* the project list under the field (ProjectPicker): 1 to 4 pick */
  function paintMenu() {
    menu.classList.toggle('is-on', state.picker);
    q('[data-proj]').setAttribute('aria-expanded', state.picker);
    if (state.picker) menu.innerHTML = `<div class="cd-menu-find">Find a project, or press 1–9</div>` + PROJECTS.map((p, i) => `<button type="button" class="cd-pick p-${p.key}${i === state.pickLit ? ' is-lit' : ''}" data-pick="${p.key}"><span class="cd-num">${i + 1}</span><span>${p.name}</span>${p.key === clock.p ? ICON.check : ''}</button>`).join('');
  }
  function setPicker(on) { state.picker = on; if (on && state.tasks) { state.tasks = false; paintTasks(); paintHints(); } if (on) state.pickLit = Math.max(0, PROJECTS.findIndex(p => p.key === clock.p)); paintMenu(); }
  function pick(p) {
    state.picker = false; paintMenu();
    if (p !== clock.p) Object.assign(clock, { p, task: null, todo: null });   // a running entry changes project, as in the app
    afterClock();
    if (!clock.task && taskOptions().length) setTasks(true);   // right after a project: its to-dos
  }

  /* the project's to-dos under the task slot (TaskList): Doing first, then To do; 1 to 9 pick, the last row is no task */
  function taskOptions() { return !clock.p ? [] : ['doing', 'next'].flatMap(stage => state.todos.filter(t => t.p === clock.p && t.stage === stage && !t.done).sort(byPriority)).slice(0, 6); }
  function paintTasks() {
    if (!clock.p) state.tasks = false;   // no project, no list
    tasksEl.className = 'cd-tasks' + (clock.p ? ' p-' + clock.p : '') + (state.tasks ? ' is-on' : '');
    q('[data-task]').setAttribute('aria-expanded', state.tasks);
    if (!state.tasks) return;
    const opts = taskOptions();
    tasksEl.innerHTML = `<div class="cd-tasks-h"><i></i><span>${P[clock.p].name} · to-dos, most urgent first</span></div><div class="cd-tasks-rows">`
      + (opts.length ? '' : '<div class="cd-tasks-empty">No to-dos for this project yet. Tab opens To do, C adds one.</div>')
      + opts.map((t, i) => `<button type="button" class="cd-trow${i === state.taskLit ? ' is-lit' : ''}" data-taskpick="${t.id}"><span class="cd-num is-out">${i + 1}</span><span>${esc(t.title)}</span>${clock.todo === t.id ? ICON.check : ''}</button>`).join('')
      + (clock.task ? `<button type="button" class="cd-trow is-none" data-taskpick="none"><span>No task</span>${key('del')}</button>` : '') + '</div>';
  }
  function setTasks(on) { state.tasks = on; state.taskLit = -1; if (on) { state.picker = false; paintMenu(); } paintTasks(); paintHints(); }
  function pickTask(id) {
    state.tasks = false; paintTasks();
    if (id === 'none') Object.assign(clock, { task: null, todo: null });
    else { const t = todo(+id); if (!t) return; Object.assign(clock, { task: t.title, todo: t.id }); state.worked.add(t.id); if (clock.running) t.stage = 'doing'; }
    afterClock();
  }

  // delete on a picked to-do: it lets go, and the list opens for another (TimerView.clearTask)
  function clearTask() { Object.assign(clock, { task: null, todo: null }); afterClock(); setTasks(true); }

  /* a to-do's stage and priority drop-downs (TodoDropdown): click, the arrows and return, or the number */
  function dropRows(d) {
    const t = todo(d.id);
    if (!t) return [];
    return d.kind === 'stage'
      ? STAGE_MENU.map((st, i) => ({ value: st, key: i + 1, current: t.stage === st, icon: stageIcon(st), title: STAGE_NAME[st] }))
      : PRIO_MENU.map((pr, i) => ({ value: pr, key: i, current: t.prio === pr, icon: pr ? priorityIcon(pr) : '–', title: PRIO_NAME[pr] }));
  }
  function paintDrop() {
    const d = state.drop;
    dropEl.classList.toggle('is-on', !!d);
    if (!d) { dropEl.innerHTML = ''; return; }
    dropEl.className = 'cd-drop is-on is-' + d.kind;
    dropEl.innerHTML = `<div class="cd-drop-h">${d.kind === 'stage' ? 'Stage' : 'Priority'}</div>` + dropRows(d).map((r, i) => `<button type="button" class="cd-drow${i === d.lit ? ' is-lit' : ''}" data-droppick="${i}"><span>${r.icon}</span><b>${r.title}</b>${r.current ? ICON.check : ''}<small>${r.key}</small></button>`).join('');
    // under its row, or above it near the bottom of the pane (the app flips it the same way)
    const row = q(`[data-todo="${d.id}"]`), pane = dropEl.parentElement.getBoundingClientRect();
    if (!row) { state.drop = null; paintDrop(); return; }
    const r = row.getBoundingClientRect(), h = dropEl.offsetHeight, w = dropEl.offsetWidth;
    const below = r.bottom - pane.top + 4, top = below + h > pane.height - 8 ? Math.max(8, r.top - pane.top - h - 4) : below;
    dropEl.style.top = top + 'px';
    dropEl.style.left = (d.kind === 'stage' ? r.left - pane.left + 6 : r.right - pane.left - w - 6) + 'px';
  }
  function setDrop(id, kind) {
    if (id == null || (state.drop && state.drop.id === id && state.drop.kind === kind)) state.drop = null;
    else { const t = todo(id); if (!t || t.done) return; state.lit = id; state.drop = { id, kind, lit: kind === 'stage' ? STAGE_MENU.indexOf('done') : PRIO_MENU.indexOf(t.prio) }; paintTodos(); paintHints(); }
    paintDrop();
  }
  function pickDrop(i) {
    const d = state.drop, row = d && dropRows(d)[i], t = d && todo(d.id);
    state.drop = null; paintDrop();
    if (!row || !t) return;
    if (d.kind === 'stage') {
      if (row.value === 'done') { doneTodo(t.id); return; }
      const was = t.stage; if (was === row.value) return;
      t.stage = row.value; remember(t.title, () => { t.stage = was; });
    } else {
      const was = t.prio; if (was === row.value) return;
      t.prio = row.value; remember(t.title, () => { t.prio = was; });
    }
    paintTodos(); paintTasks();
  }
  // cmd Z takes back the last change to a to-do (Store.lastUndo: "Back: ...")
  function remember(label, back, word) { state.undo = { label, back, word: word || 'Back' }; }
  function undo() {
    const u = state.undo;
    if (!u) return false;
    state.undo = null; u.back();
    paintTodos(); paintTasks(); paintHints();
    pop(`${u.word} · ${u.label}`);
    return true;
  }

  /* To do */
  function paintTodos() {
    // Next up follows what's really next (a to-do started, moved or deleted meanwhile)
    if (state.nextUp) { const n = ['doing', 'next'].flatMap(st => state.todos.filter(x => x.p === state.nextUp.p && x.stage === st && !x.done && x.id !== clock.todo).sort(byPriority))[0]; state.nextUp.next = n ? n.id : null; }
    const input = q('[data-new]'), was = input && input.closest('[data-form]').dataset.form, typed = input ? input.value : '', had = input && document.activeElement === input;
    keepFocus(q('.cd-todos'), () => { q('[data-chips]').innerHTML = chipsHTML(state.project); secsEl.innerHTML = todosHTML(state); });
    const now = q('[data-new]');
    if (now && now.closest('[data-form]').dataset.form === was) { now.value = typed; if (had) now.focus({ preventScroll: true }); }
    paintRhythm();
  }
  // Keeps a row in sight inside its own list, without moving the page
  function reveal(el) {
    if (!el) return;
    const c = secsEl.getBoundingClientRect(), r = el.getBoundingClientRect();
    if (r.top < c.top + 8) secsEl.scrollTop -= c.top + 8 - r.top; else if (r.bottom > c.bottom - 24) secsEl.scrollTop += r.bottom - c.bottom + 24;
  }
  const listed = () => STAGES.flatMap(([stage]) => state.todos.filter(t => t.stage === stage && !t.done && (!state.project || t.p === state.project)).sort(byPriority));
  function light(id) { state.lit = id; if (state.drop) { state.drop = null; paintDrop(); } paintTodos(); paintHints(); if (id != null) reveal(q(`[data-todo="${id}"]`)); }
  function moveLit(by) {
    const all = listed();
    if (!all.length) return;
    const i = all.findIndex(t => t.id === state.lit);
    light(all[i < 0 ? (by > 0 ? 0 : all.length - 1) : Math.min(Math.max(i + by, 0), all.length - 1)].id);
  }
  // return or play: the clock goes on it (and it moves to Doing); on the one it's already on, it stops
  function startTodo(id) {
    const t = todo(id);
    if (!t || t.done || t.stage === 'done') return;
    state.nextUp = null;   // a lit one stays lit
    if (clock.todo === id) { toggleClock(); return; }
    t.stage = 'doing'; state.worked.add(id);
    switchTo(t.p, t.title, id, true);
  }
  // space or the tick: done. It shows in place for a beat (diamond full, title struck through), then moves to Done.
  // On the one the clock is on: its time is saved, the clock goes on with the project, and Next up offers the
  // most urgent one left (TodoPane.apply)
  function doneTodo(id, byKey) {
    const t = todo(id);
    if (!t || t.done || t.stage === 'done') return;
    const was = t.stage, order = listed(), below = order[order.findIndex(x => x.id === id) + 1];
    t.done = true;
    if (state.drop) { state.drop = null; paintDrop(); }
    paintTodos(); paintHints();
    setTimeout(() => {
      if (!state.todos.includes(t)) { t.done = false; return; }   // deleted during the beat: its own undo stays
      const wasCurrent = clock.todo === id;                       // read now: the clock may have moved on meanwhile
      t.done = false; t.stage = 'done';
      remember(t.title, () => { t.stage = was; if (state.nextUp && state.nextUp.done === t.title) state.nextUp = null; });
      if (wasCurrent) {
        if (clock.running) { save(); begin(clock.p, null, null); } else Object.assign(clock, { task: null, todo: null });
        const next = ['doing', 'next'].flatMap(stage => state.todos.filter(x => x.p === t.p && x.stage === stage).sort(byPriority))[0];
        state.lit = null;
        state.nextUp = { done: t.title, p: t.p, next: next ? next.id : null };
        if (next) pop(`Done · ${t.title} · next: ${next.title}`, '⏎'); else pop(`Done · ${t.title}`);
        afterClock();
      } else {
        if (state.lit === id) state.lit = byKey && below ? below.id : null;
        pop(`Done · ${t.title}`);
        paintTodos(); paintTasks(); paintHints();
      }
    }, reduce ? 0 : 450);
  }
  // delete on the lit one (or the bin in its card): it goes, and cmd Z brings it back
  function removeTodo(id) {
    const t = todo(id);
    if (!t) return;
    if (state.editing === id) state.editing = null;
    const at = state.todos.indexOf(t), onClock = clock.todo === id, order = listed(), i = order.findIndex(x => x.id === id), below = i < 0 ? null : order[i + 1];
    state.todos.splice(at, 1);
    if (state.lit === id) state.lit = below ? below.id : null;   // the outline moves on to the next row
    if (onClock) clock.todo = null;
    remember(t.title, () => { state.todos.splice(Math.min(at, state.todos.length), 0, t); if (onClock && clock.task === t.title) clock.todo = id; });
    paintTodos(); paintTasks(); paintHints();
    pop(`Deleted · ${t.title}`, '· ⌘Z brings it back');
  }
  // The card: C or + New for a new one, a click on a row for that one. Return, Save, esc, a click elsewhere and the
  // pane closing all keep what's in it (no Cancel, as in the app)
  function commitForm() {
    const input = q('[data-new]'), title = input ? input.value.trim() : '';
    if (state.adding) {
      state.adding = false;
      if (title) {
        const t = { id: state.nextId++, p: state.project || 'dfs', stage: 'next', title, prio: 0 };
        state.todos.push(t);
        remember(t.title, () => { state.todos = state.todos.filter(x => x !== t); if (state.lit === t.id) state.lit = null; if (state.drop && state.drop.id === t.id) { state.drop = null; paintDrop(); } if (clock.todo === t.id) clock.todo = null; }, 'Taken back');
        pop(`Added to To do · ${P[t.p].tag}`);
      }
    } else if (state.editing != null) {
      const t = todo(state.editing), old = t && t.title;
      state.editing = null;
      if (t && title && title !== old) {
        t.title = title;
        if (clock.todo === t.id) clock.task = title;
        remember(old, () => { t.title = old; if (clock.todo === t.id) clock.task = old; paintField(); });
        paintField();
      }
    } else return false;
    paintTodos(); paintTasks(); paintHints();
    return true;
  }
  function openForm(id) {
    commitForm();
    if (state.picker) setPicker(false);   // one popover at a time: the card replaces the project list or the task list
    if (state.tasks) setTasks(false);
    if (state.level < 1) setLevel(1);
    if (state.drop) { state.drop = null; paintDrop(); }
    state.lit = null;
    if (id == null) state.adding = true; else state.editing = id;
    secsEl.scrollTop = 0;   // the card sits at the top, above the list
    paintTodos(); paintHints();
    const i = q('[data-new]');
    if (i) { i.focus({ preventScroll: true }); i.setSelectionRange(i.value.length, i.value.length); reveal(i.closest('[data-form]')); }
  }

  /* what the Rhythm check says, from the same numbers the app uses (Insights.advice): an urgent to-do without a
     minute, too much in Doing at once, and the busiest hours as a window to protect */
  function paintRhythm() {
    const host = q('[data-rhythm]');
    if (!host) return;
    const open = state.todos.filter(t => t.stage !== 'done' && !t.done), items = [];
    const cand = open.filter(t => (t.stage === 'doing' || t.stage === 'next') && t.prio >= 3 && !state.worked.has(t.id)).sort(byPriority), first = cand[0];
    if (first) {
      const kind = first.prio === 4 ? 'urgent' : 'high-priority', same = cand.filter(t => t.prio === first.prio);
      items.push(same.length === 1 ? ADVICE.one(first.title, kind)
        : [`${same.length} ${kind} to-dos haven't had a minute this week.`, `${same.slice(0, 3).map(t => esc(t.title)).join(', ')}. Where your hours go shows what really matters, whatever the list says. Give the first one tomorrow's first block, before anything else.`, 'Prioritization']);
    }
    const doing = open.filter(t => t.stage === 'doing').length;
    if (doing >= 4) items.push(ADVICE.doing(doing));
    if (recent().switches >= 3.5) items.push(ADVICE.lanes(Math.round(recent().switches)));
    items.push(ADVICE.peak);
    host.innerHTML = adviceHTML(items);
  }

  /* Insights */
  let shown = [], hovered = -1;
  function redraw(regrow = true) {
    keepFocus(ins, () => { shown = drawRange(ins, state.range, state.extra, state.hidden, state.chart); });
    { const h = hovered; hovered = -1; hover(h); }   // the column under a resting pointer lights again, with the new numbers
    const i = ['days', 'week', 'month', 'year'].indexOf(state.tab);
    q('[data-seg]').style.setProperty('--at', i);
    q('[data-seg]').querySelectorAll('button').forEach(b => { const on = b.dataset.tab === state.tab; b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', on); });
    if (regrow) grow();
  }
  const plot = q('[data-plot]'), detail = q('[data-detail]');
  function hover(i) { if (i !== hovered) { hovered = i; paintHover(plot, detail, shown, i); } }
  plot.addEventListener('pointermove', e => { const c = e.target.closest('.cd-col'); hover(c ? +c.dataset.i : -1); });
  plot.addEventListener('pointerdown', e => { const c = e.target.closest('.cd-col'); if (c) hover(+c.dataset.i); });   // a tap shows the column's split and keeps it
  plot.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') hover(-1); });

  /* closed (esc on the timer alone) and open again (fn): the panel leaves upwards and drops back in, as on the Mac */
  function setClosed(on) {
    state.closed = on;
    if (on) { setPicker(false); if (state.tasks) setTasks(false); }
    root.classList.toggle('is-closed', on);
    root.classList.toggle('is-in', !on);
    q('.cd-panel').toggleAttribute('inert', on);
  }

  /* what a key or a click does */
  function stopAuto() { state.auto.forEach(clearTimeout); state.auto = []; }
  document.addEventListener('cadence:dock', () => { stopAuto(); setClosed(!state.closed); });   // the Dock's Cadence icon (buildDock)
  // false = nothing to do here (a key is then left to the page)
  function act(name) {
    if (state.closed && name !== 'fn') { setClosed(false); return true; }   // any of its keys wakes it
    if (name === 'tab') setLevel(state.level === 2 ? 0 : state.level + 1);
    else if (name === 'tab-back') { if (!state.level) return false; setLevel(state.level - 1); }
    else if (name === 'space') { if (state.tasks) { if (clock.running) setTasks(false); toggleClock(); } else if (state.drop) pickDrop(state.drop.lit); else if (state.level >= 1 && state.lit != null) doneTodo(state.lit, true); else toggleClock(); }
    else if (name === 'go') toggleClock();
    else if (name === 'enter') { if (state.drop) pickDrop(state.drop.lit); else if (state.tasks) { const o = taskOptions()[state.taskLit]; if (o) pickTask(o.id); else { setTasks(false); toggleClock(); } } else if (state.picker) pick(PROJECTS[state.pickLit].key); else if (state.level >= 1 && state.lit != null) startTodo(state.lit); else if (state.level >= 1 && state.nextUp && state.nextUp.next != null && todo(state.nextUp.next)) startTodo(state.nextUp.next); else toggleClock(); }
    else if (name === 'esc') {   // steps back from the right, as the app does (PanelWindow.onCancel)
      if (state.drop) setDrop(null);
      else if (state.tasks) setTasks(false);
      else if (state.picker) setPicker(false);
      else if (commitForm()) { /* the open card is kept and closed */ }
      else if (state.level === 2) setLevel(1);
      else if (state.level === 1 && state.nextUp) { state.nextUp = null; paintTodos(); }
      else if (state.level === 1 && state.lit != null) light(null);
      else if (state.level) setLevel(0);
      else setClosed(true);   // esc on the timer alone closes Cadence; fn brings it back
    }
    else if (name === 'fn') { if (state.closed) setClosed(false); else if (state.picker) pick(PROJECTS[state.pickLit].key); else setPicker(true); }   // fn opens Cadence; fn again, the projects; fn again picks the lit one
    else if (name === 'next-close') { state.nextUp = null; paintTodos(); }
    else if (name === 'picker') setPicker(!state.picker);
    else if (name === 'tasks') { if (clock.p) setTasks(!state.tasks); else setPicker(true); }   // no project yet: that comes first
    else if (name === 'clear-task') clearTask();
    else if (name === 'undo') return undo();
    else if (name === 'new') openForm(null);
    else if (name === 'today') { state.range = rangeOf(state.tab, TODAY0); redraw(); }
    else if (name === 'show-all') { state.hidden.clear(); redraw(false); }
    else if (name === 'handle-1' || name === 'close-todo') setLevel(state.level ? 0 : 1);
    else if (name === 'handle-2') setLevel(state.level === 2 ? 1 : 2);
    else if (name === 'close-ins') setLevel(1);
    else return false;
    return true;
  }
  root.addEventListener('click', e => {
    const hit = s => e.target.closest(s);
    if (state.picker && !hit('[data-menu]') && !hit('[data-act="picker"],[data-act="fn"]')) setPicker(false);
    if (state.tasks && !hit('[data-tasks]') && !hit('[data-act="tasks"]')) setTasks(false);
    if (state.drop && !hit('[data-drop]') && !hit('[data-stage-of],[data-prio-of]')) setDrop(null);
    setLive(true);
    if (!hit('[data-plot]')) hover(-1);   // a tap elsewhere clears the chart's split
    if (hit('[data-bin]')) { stopAuto(); removeTodo(+hit('[data-bin]').dataset.bin); return; }
    if (hit('[data-form]')) return;
    if (hit('a[href]')) return;
    const t = hit('[data-chart],[data-pick],[data-taskpick],[data-droppick],[data-stage-of],[data-prio-of],[data-move],[data-done],[data-start],[data-again],[data-chip],[data-tick],[data-act],[data-tab],[data-step],[data-switch] button,[data-todo]');
    if ((state.adding || state.editing != null) && !(t && t.dataset.act === 'new')) { commitForm(); if (t && secsEl.contains(t)) return; }   // a click elsewhere keeps the card (a click in the list only does that)
    if (!t || t.disabled) return;
    stopAuto();
    const d = t.dataset;
    if (d.pick) pick(d.pick);
    else if (d.chart) { if (d.chart !== state.chart) { state.chart = d.chart; redraw(); } }   // bars or a donut
    else if (d.tick) {   // a project's tick in Insights: out of the chart and the totals, or back; with alt, only this one
      const h = state.hidden, others = PROJECTS.map(x => x.key).filter(k => k !== d.tick);
      if (e.altKey) { const only = !h.has(d.tick) && others.every(k => h.has(k)); h.clear(); if (!only) others.forEach(k => h.add(k)); }
      else if (h.has(d.tick)) h.delete(d.tick); else h.add(d.tick);
      redraw(false);
    }
    else if (d.taskpick) pickTask(d.taskpick);
    else if (d.droppick) pickDrop(+d.droppick);
    else if (d.stageOf) setDrop(+d.stageOf, 'stage');
    else if (d.prioOf) setDrop(+d.prioOf, 'prio');
    else if (d.move) { const m = todo(+d.move); if (m && !m.done && m.stage !== d.to) { const was = m.stage; m.stage = d.to; remember(m.title, () => { m.stage = was; }); paintTodos(); paintTasks(); paintField(); } }
    else if (d.done) doneTodo(+d.done);
    else if (d.start) startTodo(+d.start);
    else if (d.again) again(d.again, !!hit('.cd-day:first-child'));
    else if (d.chip !== undefined) { state.project = d.chip || null; state.lit = null; paintTodos(); paintHints(); }
    else if (d.act) { act(d.act); if (t.classList.contains('cd-key')) press(d.act); }
    else if (d.tab) { if (d.tab !== 'days' && d.tab !== state.tab) { const home = holdsNow(state.range) || +state.range.start === +firstRange(state.tab).start; state.tab = d.tab; state.range = home ? firstRange(d.tab) : rangeOf(d.tab, state.range.start); redraw(); } }   // it stays around what you were looking at
    else if (d.step) { state.range = stepRange(state.range, +d.step); redraw(); }
    else if (d.todo !== undefined) openForm(+d.todo);   // a click opens the to-do; the arrows light it
    else { if (state.closed) setClosed(false); setLevel(+d.level); }
    // a clicked button doesn't keep the keyboard: the next space is the clock's again
    if (e.detail && document.activeElement && root.contains(document.activeElement) && !document.activeElement.matches('input')) document.activeElement.blur();
  });
  // the card's field: return and esc both keep it
  root.addEventListener('submit', e => { e.preventDefault(); commitForm(); });
  root.addEventListener('keydown', e => { if (e.isComposing || e.keyCode === 229) return; if (e.key === 'Escape' && e.target.matches('.cd-form input')) { e.stopPropagation(); commitForm(); } });
  // a click anywhere else on the page: the demo lets go of the wheel
  document.addEventListener('pointerdown', e => { pointer = true; if (state.live && !root.contains(e.target)) setLive(false); });
  // has a mouse or a finger been used on this page at all? Someone who only uses the keyboard keeps every key
  let pointer = false;
  document.addEventListener('pointermove', () => { pointer = true; }, { once: true, passive: true });
  // While you're working in it, its lists scroll like the app's; before that the wheel is the page's
  function setLive(on) {
    if (state.live === on) return;
    state.live = on;
    root.classList.toggle('is-live', on);
    if (!on) scrollers.forEach(el => el.removeAttribute('data-lenis-prevent'));
  }
  // A list only holds the wheel while it can still move that way; decided once per gesture, so a flick that reaches
  // the end doesn't carry on into the page, and a list at its end gives the wheel back to the page's smooth scroll
  const scrollers = [q('[data-list]'), secsEl, q('[data-body]')];
  let wheelAt = 0, wheelMine = false;
  scrollers.forEach(el => el.addEventListener('wheel', e => {
    if (!state.live) return;
    if (e.timeStamp - wheelAt > 180) wheelMine = e.deltaY > 0 ? el.scrollTop + el.clientHeight < el.scrollHeight - 1 : el.scrollTop > 0;
    wheelAt = e.timeStamp;
    el.toggleAttribute('data-lenis-prevent', wheelMine);
  }, { passive: true, capture: true }));

  /* Your own keys. Tab, space and c (the ones in the strip) are the demo's while its panel is at least half on screen,
     nothing on the page has the focus, and a mouse or finger has been used on the page at all (someone who only uses
     the keyboard keeps every key: Tab moves through the page, the demo's own buttons included). The rest (return, esc,
     the arrows, digits, s, p, delete, cmd Z) only once you've clicked in it or pressed one of its keys. A held key
     acts once; a held arrow walks on. */
  let held = '', stale = null;
  // How the focused element got its focus: by a click or by the keyboard. (:focus-visible can't tell us here: Chrome
  // turns it on for a clicked button the moment a key goes down.)
  let lastInput = 'key', focusBy = 'key', downOn = null;
  document.addEventListener('pointerdown', e => { lastInput = 'pointer'; downOn = e.composedPath()[0]; const a = document.activeElement; if (a && a !== document.body && e.composedPath().includes(a)) focusBy = 'pointer'; }, true);
  document.addEventListener('keydown', () => { lastInput = 'key'; }, true);
  document.addEventListener('focusin', e => { const f = e.composedPath()[0]; focusBy = lastInput === 'pointer' && f instanceof Node && downOn instanceof Node && f.contains(downOn) ? 'pointer' : 'key'; }, true);
  document.addEventListener('keydown', e => {
    if (e.isComposing || e.keyCode === 229) return;
    if (e.repeat && !e.key.startsWith('Arrow')) { if (e.key === held) e.preventDefault(); return; }
    const before = e.defaultPrevented;
    stale = null;
    onKey(e);
    held = !before && e.defaultPrevented ? e.key : '';
    if (held && stale) stale.blur();   // the key was the demo's: the clicked button lets go, so the next one is too
  });
  function onKey(e) {
    if (!state.keys || !pointer || e.altKey || e.defaultPrevented) return;
    if (document.querySelector('.cad_nav-burger[aria-expanded="true"]')) return;   // the page menu is open: its keys
    const t = e.composedPath()[0], el = t instanceof Element ? t : null;   // the real target, also inside a shadow root (the cookie banner)
    if (el && el.closest('input,textarea,select,[contenteditable]')) return;
    const a = document.activeElement, inDemo = !!a && root.contains(a);
    if (a && a !== document.body && a !== document.documentElement && !inDemo) {
      // Something on the page has the focus. Reached with the keyboard (it shows its focus ring): its keys. Left there by
      // a click (the night button, a link in the bar): that click is over, and the keys are the demo's again
      if (focusBy !== 'pointer' || (el && el.closest('dialog,[role="dialog"],[aria-modal="true"]'))) return;
      stale = a;
    }
    const k = e.key, live = state.live;
    if (e.metaKey || e.ctrlKey) { if (live && (k === 'z' || k === 'Z') && !e.shiftKey && act('undo')) { e.preventDefault(); stopAuto(); } return; }
    if (e.shiftKey && (k === ' ' || k.startsWith('Arrow'))) return;   // page up and selecting stay the browser's
    const onButton = stale ? null : el && el.closest('button,a,summary,[role="button"]');
    if (state.closed && !['Tab', ' ', 'Enter', 'Escape', 'Fn', 'c', 'C'].includes(k)) return;
    let name = '';
    if (k === 'Tab') {
      if (inDemo) return;   // from one of its own buttons Tab moves the focus, as everywhere
      if (state.picker && !e.shiftKey) { e.preventDefault(); stopAuto(); pick(PROJECTS[state.pickLit].key); return; }   // tab picks the lit project
      name = e.shiftKey ? 'tab-back' : 'tab';
      if (name === 'tab-back' && !state.level && !state.closed) { e.preventDefault(); stopAuto(); return; }   // nothing to step back to, but the key stays the demo's (else the browser walks the focus back from the page's end)
    }
    else if (k === ' ' || k === 'Enter') {
      if (onButton && !(state.drop && onButton.matches('[data-stage-of],[data-prio-of]'))) return;   // a focused button gets its own click
      if (k === 'Enter' && !live) return;
      name = k === ' ' ? 'space' : 'enter';
    }
    else if (k === 'c' || k === 'C') name = 'new';
    else if (k === 'Fn') name = 'fn';   // few browsers pass it on; the Mac's own fn (and a real Cadence) can't be held back by a page
    else if (!live) return;             // from here on: only once you're working in it
    else if (k === 'Escape') name = 'esc';
    else if (state.drop && /^[0-9]$/.test(k)) { const i = dropRows(state.drop).findIndex(r => String(r.key) === k); if (i < 0) return; e.preventDefault(); stopAuto(); pickDrop(i); return; }
    else if (state.tasks && /^[1-9]$/.test(k) && taskOptions()[k - 1]) { e.preventDefault(); stopAuto(); pickTask(taskOptions()[k - 1].id); return; }
    else if (state.picker && /^[1-9]$/.test(k) && PROJECTS[k - 1]) { e.preventDefault(); stopAuto(); pick(PROJECTS[k - 1].key); return; }
    else if (k === 'Backspace' && state.tasks && clock.task) { e.preventDefault(); stopAuto(); pickTask('none'); return; }
    else if (state.level >= 1 && state.lit != null && !state.drop && /^[spSP]$/.test(k)) { e.preventDefault(); stopAuto(); setDrop(state.lit, /s/i.test(k) ? 'stage' : 'prio'); return; }
    else if (state.level >= 1 && state.lit != null && !state.drop && (k === 'Backspace' || k === 'Delete')) { e.preventDefault(); stopAuto(); removeTodo(state.lit); return; }
    else if ((k === 'Backspace' || k === 'Delete') && !clock.running && clock.task && !state.tasks && !state.picker && !state.drop) { e.preventDefault(); stopAuto(); clearTask(); return; }   // the "change" under the clock
    else if (state.level >= 1 && !state.drop && !state.tasks && !state.picker && (k === 'ArrowLeft' || k === 'ArrowRight' || /^[0-9]$/.test(k))) {
      // To do's project filter: 0 is All, 1 to 4 the projects, left and right step through them
      const keys = [null, ...PROJECTS.map(p => p.key)], at = keys.indexOf(state.project);
      const to = /^[0-9]$/.test(k) ? +k : Math.min(Math.max(at + (k === 'ArrowRight' ? 1 : -1), 0), keys.length - 1);
      if (to >= keys.length) return;
      e.preventDefault(); stopAuto();
      if (to !== at) { state.project = keys[to]; state.lit = null; paintTodos(); paintHints(); }
      return;
    }
    else if (k === 'ArrowDown' || k === 'ArrowUp') {
      const by = k === 'ArrowDown' ? 1 : -1;
      if (state.drop) { state.drop.lit = Math.min(Math.max(state.drop.lit + by, 0), dropRows(state.drop).length - 1); paintDrop(); }
      else if (state.tasks) { const n = taskOptions().length; if (n) { state.taskLit = state.taskLit < 0 ? (by > 0 ? 0 : n - 1) : Math.min(Math.max(state.taskLit + by, 0), n - 1); paintTasks(); } }
      else if (state.picker) { state.pickLit = Math.min(Math.max(state.pickLit + by, 0), PROJECTS.length - 1); paintMenu(); }
      else if (state.level >= 1 && (wide() || state.level === 1)) moveLit(by);
      else return;
      e.preventDefault(); stopAuto(); return;
    }
    else return;
    if (act(name) === false) return;
    e.preventDefault(); stopAuto(); setLive(true);
    press(name === 'tab-back' ? 'tab' : name);
  }

  /* once, when it comes into view: the panel drops in, then tab opens To do, tab opens Insights */
  function play() {
    if (state.played) return;
    state.played = true;
    root.classList.add('is-in');
    if (reduce) { setLevel(wide() ? 2 : 0); return; }
    const later = (ms, fn) => state.auto.push(setTimeout(fn, ms));
    const tab = () => { act('tab'); press('tab'); };
    later(1500, tab);
    later(3100, tab);
    if (!wide()) later(5600, tab);   // one pane at a time: tab's third press ("close") brings the timer back
  }

  bindProjects(ins); bindHeat(ins);
  secsEl.addEventListener('scroll', () => { if (state.drop) { state.drop = null; paintDrop(); } }, { passive: true });
  { const r = recent(); q('[data-recent]').innerHTML = `<div class="cd-card cd-tile"><small>Average day</small><span>${hm(r.average)}</span></div><div class="cd-card cd-tile"><small>Days off</small><span>${r.off} of 30</span></div><div class="cd-card cd-tile"><small>Switches a day</small><span>${r.switches.toFixed(1)}</span></div>`; }
  paintList(); paintField(); paintTodos(); paintMenu(); paintTasks();
  redraw(false);
  setLevel(0);
  paintClock();

  new IntersectionObserver(([e]) => {
    state.visible = e.isIntersecting;
    state.keys = e.intersectionRatio >= 0.5;
    if (!state.keys) setLive(false);
    // scrolled away while the opening tabs were still to come: they stop, and the panel takes their last pane at once,
    // so it never slides on its own beside the next section's scene
    if (e.intersectionRatio < 0.35 && state.played && state.auto.length) {
      stopAuto();
      const end = reduce || wide() ? 2 : 0;
      if (state.level !== end) { root.classList.add('is-still'); setLevel(end); requestAnimationFrame(() => requestAnimationFrame(() => { if (!reduce) root.classList.remove('is-still'); })); }
    }
    root.classList.toggle('is-off', !state.visible);
    tick(state.visible);
    if (e.intersectionRatio >= 0.35) play();
  }, { threshold: [0, 0.35, 0.5] }).observe(q('.cd-panel'));
}

/* ---------- the look ---------- */

// "12u" = 12 points of the app, scaled with the box

function injectCSS() {
  const s = document.createElement('style');
  s.textContent = `@font-face{font-family:"Space Mono";font-style:normal;font-weight:400;font-display:swap;src:url("${HERE}SpaceMono-Regular.woff2") format("woff2")}` + u(`
.cd-stage{container-type:inline-size;width:100%}
.cd{position:relative;--u:min(1px,calc((100cqw - 80px)/1240));--calm:#1a97d7;--sand:#f1ede3;--card:#fbf7ef;--ink:#3d3a36;--soft:#7d776f;--line:#dfd5ca;--bar:#5e5a55;--seg:#e6ddd2;--pill:#fbf7ef;
  --danger:#b5503f;--p-none:#c9c1b6;--h-night:#1e1418;--h-line:#3a2a30;--h-ink:#f3e6da;--h-soft:#a8938a;--h-empty:#2c2026;--p-vermilion:#e9502e;--p-mint:#1c9e83;--p-violet:#7b52de;--p-sky:#2a9fd6;--p-marigold:#e5a532;--shade:rgba(61,58,54,.4);
  display:flex;flex-direction:column;align-items:center;font-family:"Space Mono",ui-monospace,Menlo,monospace;font-size:12u;line-height:1.48;letter-spacing:0;font-weight:400;color:var(--ink);text-align:left;-webkit-font-smoothing:antialiased;-webkit-user-select:none;user-select:none;cursor:default}
html.dfs-night .cd{--calm:#1dabfa;--sand:#1e1c1a;--card:#292724;--ink:#fbf7ef;--soft:#b3aca2;--line:#3d3a36;--bar:#e6e0d6;--seg:#1a1816;--pill:#4a4640;
  --danger:#e08a7a;--p-none:#5a5650;--h-night:#140d10;--p-vermilion:#ec5a36;--p-mint:#22a288;--p-violet:#9270ee;--p-sky:#2c9dd4;--p-marigold:#be891f;--shade:rgba(0,0,0,.6)}
.cd *,.cd *::before,.cd *::after{box-sizing:border-box}
:where(.cd) button{all:unset;box-sizing:border-box;cursor:pointer}
.cd button:focus-visible{outline:2px solid var(--calm);outline-offset:1px}
.cd small{font-size:inherit}
.cd [hidden]{display:none!important}
.cd .p-dfs{--c:var(--p-sky);--on:#141b4d}.cd .p-cw{--c:var(--p-mint);--on:#073b30}.cd .p-adm{--c:var(--p-marigold);--on:#4a0b26}.cd .p-lea{--c:var(--p-violet);--on:#c6f5e6}.cd .p-old{--c:var(--p-none);--on:var(--ink)}
.cd-i{display:block;width:12u;height:12u;flex:none}
.cd-soft{color:var(--soft)}
.cd-grow{flex:1 1 0}

.cd-pw{position:relative;align-self:flex-start;margin-left:calc((100cqw - 1240u)/2)}
.cd-nextpane{position:absolute;top:calc(100% + 16u);right:0;display:inline-flex!important;align-items:center;gap:8px;font-family:var(--_typography---font-styles--mono);font-size:12px!important;line-height:1.5;letter-spacing:.06em;text-transform:uppercase;color:var(--brand-colors--light-gray)!important;white-space:nowrap;opacity:0;transition:opacity .3s .35s,color .2s}
.cd.is-in .cd-nextpane{opacity:1}
.cd[data-level="2"] .cd-nextpane,.cd.is-closed .cd-nextpane{opacity:0;pointer-events:none;transition-delay:0s}
@media (hover:hover){.cd-nextpane:hover{color:var(--brand-colors--dark_gray)!important}}
.cd-panel{position:relative;height:600u;border-radius:10u;background:var(--sand);overflow:hidden;overflow:clip;box-shadow:0 0 0 1px var(--line),0 44u 80u -44u var(--shade);opacity:0;transform:translateY(-16u) scale(.985);transition:opacity .25s,transform .55s cubic-bezier(.34,1.56,.64,1)}
.cd.is-in .cd-panel{opacity:1;transform:none}
.cd-track{display:flex;height:100%}
.cd.is-closed .cd-panel{pointer-events:none}
.cd-closed{position:absolute;left:50%;top:50%;z-index:0;display:block!important;visibility:hidden;max-width:min(calc(100% - 32px),440px);padding:10px 16px;border-radius:6px;font-family:var(--_typography---font-styles--mono);font-size:12px;line-height:1.9;color:var(--brand-colors--light-gray);white-space:normal;text-align:center;text-wrap:balance;transform:translate(-50%,-50%);opacity:0;pointer-events:none;transition:opacity .3s,visibility 0s .3s}
.cd.is-closed .cd-closed{opacity:1;pointer-events:auto;visibility:visible;transition-delay:.25s}
.cd-closed .cd-key .cd-i{width:10px;height:10px}
.cd-closed-tap{display:none}
.cd-pane{flex:none;width:392u;height:100%;overflow:hidden;overflow:clip;background:var(--sand)}
.cd-out,.cd-inw{display:flex;justify-content:flex-end;flex:none;overflow:hidden;overflow:clip;width:0;transition:width .5s cubic-bezier(.3,1.18,.45,1)}
.cd-out-in{display:flex;flex:none}
.cd[data-level="1"] .cd-out{width:424u}.cd[data-level="2"] .cd-out{width:816u}.cd[data-level="2"] .cd-inw{width:392u}
.cd-handle{flex:none;width:32u;height:100%;display:grid!important;place-items:center;background:color-mix(in srgb,var(--card) 50%,transparent);border-left:1px solid var(--line)!important;color:var(--soft)!important;transition:background-color .25s,color .25s}
.cd-handle .cd-i:last-child{display:none}
.cd[data-level="1"] .cd-handle:not(.is-second),.cd[data-level="2"] .cd-handle{border-right:1px solid var(--line)!important}
.cd[data-level="1"] .cd-handle:not(.is-second) .cd-i,.cd[data-level="2"] .cd-handle .cd-i{display:none}
.cd[data-level="1"] .cd-handle:not(.is-second) .cd-i:last-child,.cd[data-level="2"] .cd-handle .cd-i:last-child{display:block}
.cd-switch{display:none}
.cd-strip{align-self:stretch;display:flex;align-items:center;gap:20px;margin:0 0 25px;transform:translateY(-50%);font-family:var(--_typography---font-styles--mono);font-size:12px;line-height:1.6;color:var(--brand-colors--light-gray)}
.cd-strip>i{flex:1 1 0;height:1px;background:var(--brand-colors--dark-bage)}
.cd-strip-keys{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:8px 18px}
.cd-strip-keys>span{display:inline-flex;align-items:center;gap:7px;white-space:nowrap}
.cd-strip-touch{display:none}
/* the keys around the panel are the page's, not the app's: the same cap as .cad_base-key everywhere else on the page
   (the site's mono, light sand, a 1px edge and a 2px base; pressed, the base folds in and the edge turns blue) */
.cd-strip .cd-key,.cd-nextpane .cd-key,.cd-closed .cd-key{vertical-align:middle;gap:4px;min-width:24px;height:22px;margin:0 0 2px;padding:0 7px!important;border-radius:4px;background:var(--brand-colors--light-bage)!important;box-shadow:inset 0 0 0 1px var(--brand-colors--dark-bage),0 2px 0 var(--brand-colors--dark-bage);font-family:var(--_typography---font-styles--mono);font-size:11px!important;letter-spacing:.02em;text-transform:none;color:var(--brand-colors--dark_gray)!important}
.cd-strip .cd-key .cd-i,.cd-closed .cd-key .cd-i{width:10px;height:10px}
.cd-strip .cd-key.is-down{transform:translateY(2px);box-shadow:inset 0 0 0 1px var(--brand-colors--blue),0 0 0 var(--brand-colors--dark-bage)}

.cd-card{background:var(--card);border-radius:4u;box-shadow:inset 0 0 0 1px var(--line)}
.cd-sq{flex:none;display:grid!important;place-items:center;width:30u;height:30u;border-radius:4u;background:var(--card)!important;box-shadow:inset 0 0 0 1px var(--line);color:var(--soft)!important}
.cd-sq .cd-i{width:11u;height:11u}
.cd-sq:disabled{opacity:.35;cursor:default}
.cd-key{display:inline-grid!important;grid-auto-flow:column;gap:3u;place-items:center;white-space:nowrap;min-width:18u;height:17u;padding:0 5u!important;margin-bottom:1.5u;border-radius:4u;background:var(--card)!important;box-shadow:inset 0 0 0 1px var(--line),0 1.5u 0 var(--line);font-size:10u!important;line-height:1;color:var(--ink)!important;transition:transform .1s,box-shadow .1s}
.cd-key .cd-i{width:9u;height:9u}
.cd-key.is-down{transform:translateY(1.5u);box-shadow:inset 0 0 0 1px var(--calm),0 0 0 var(--line)}
.cd-dia{position:relative;display:inline-grid;place-items:center;flex:none;width:calc(var(--u)*var(--s));height:calc(var(--u)*var(--s))}
.cd-dia::before{content:"";grid-area:1/1;width:70.7%;height:70.7%;border-radius:19%;background:var(--c);transform:rotate(45deg)}
.cd-dia b{grid-area:1/1;position:relative;font-weight:400;font-size:10u;line-height:1;color:var(--on)}
.cd-lead{flex:none;display:grid;place-items:center;width:22u;height:22u}
.cd-hr{height:1px;background:var(--line)}

.cd-thead{display:flex;flex-direction:column;gap:12u;padding:16u}
.cd-row1{display:flex;justify-content:space-between;align-items:flex-start}
.cd-clock{font-size:46u;line-height:68u;white-space:nowrap;font-variant-numeric:tabular-nums}
.cd.is-idle .cd-clock{color:var(--soft)}
.cd-cog{width:32u;height:32u;color:var(--ink)!important}
.cd-cog .cd-i{width:15u;height:15u;transition:transform .6s cubic-bezier(.625,.05,0,1)}
.cd-hints{display:flex;align-items:center;gap:12u;height:24u}
.cd-hint{display:flex;align-items:center;gap:5u;font-size:10u;color:var(--soft);white-space:nowrap}
.cd-timer{position:relative;display:flex;flex-direction:column}
.cd-row3{position:relative;display:flex;gap:8u}
.cd-field{flex:1 1 0;min-width:0;display:flex;align-items:center;height:38u;background:var(--card);border-radius:4u;box-shadow:inset 0 0 0 1px var(--line)}
.cd-proj{flex:none;display:flex;align-items:center;gap:7u;max-width:192u;height:100%;padding:0 10u;font-size:13u}
.cd-proj-name{min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.cd-proj .cd-i{width:8u;height:8u;color:var(--soft)}
.cd-vr{flex:none;width:1px;height:20u;background:var(--line)}
.cd-task{flex:1 1 0;min-width:0;height:100%;display:flex!important;align-items:center;justify-content:space-between;gap:8u;padding:0 10u;overflow:hidden;white-space:nowrap}
.cd-task-chip{flex:1 1 0;min-width:0;display:flex;align-items:center;gap:8u;height:28u;margin:0 -4u;padding:0 4u 0 8u;border-radius:4u;background:color-mix(in srgb,var(--calm) 10%,transparent);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--calm) 35%,transparent);font-size:13u}
.cd-task-chip .cd-stage-i{width:11u;height:11u}
.cd-task-chip span{min-width:0;overflow:hidden;text-overflow:ellipsis}
.cd-proj-name.is-soft{color:var(--soft)}
.cd-go.is-calm{--c:var(--calm);--on:#fff}
.cd-task.is-empty>span:first-child{color:color-mix(in srgb,var(--soft) 70%,transparent)}
.cd-go{flex:none;display:grid!important;place-items:center;width:38u;height:38u;border-radius:4u;background:var(--c)!important;color:var(--on)!important;transition:filter .12s}
.cd-go .cd-i{width:13u;height:13u}
.cd-menu{position:absolute;left:0;top:44u;z-index:3;display:flex;flex-direction:column;visibility:hidden;min-width:200u;padding:5u;border-radius:4u;background:var(--card);box-shadow:inset 0 0 0 1px var(--line),0 6u 14u rgba(0,0,0,.16);opacity:0;transform:translateY(-4u);pointer-events:none;transition:opacity .2s,transform .3s cubic-bezier(.33,1,.68,1),visibility 0s .3s}
.cd-menu.is-on{opacity:1;transform:none;pointer-events:auto;visibility:visible;transition-delay:0s}
.cd-menu-find{padding:4u 8u 7u;font-size:11u;color:var(--soft);white-space:nowrap}
.cd-pick{display:flex;align-items:center;gap:8u;height:28u;padding:0 8u;border-radius:3u;white-space:nowrap}
.cd-pick.is-lit{background:color-mix(in srgb,var(--calm) 12%,transparent)}
.cd-pick .cd-i{width:10u;height:10u;margin-left:auto;color:var(--calm)}
.cd-num{flex:none;display:grid;place-items:center;width:18u;height:18u;margin-bottom:1.5u;border-radius:4u;background:var(--c);color:var(--on);font-size:10u;line-height:1;box-shadow:0 1.5u 0 color-mix(in srgb,var(--c) 80%,#000)}
.cd-tasks{position:absolute;left:0;top:44u;z-index:3;visibility:hidden;width:280u;border-radius:4u;background:var(--card);box-shadow:inset 0 0 0 1px var(--line),0 6u 14u rgba(0,0,0,.18);opacity:0;transform:translateY(-4u);pointer-events:none;transition:opacity .2s,transform .3s cubic-bezier(.33,1,.68,1),visibility 0s .3s}
.cd-tasks.is-on{opacity:1;transform:none;pointer-events:auto;visibility:visible;transition-delay:0s}
.cd-tasks-h{display:flex;align-items:center;gap:6u;height:28u;padding:0 12u;border-bottom:1px solid var(--line);font-size:10u;color:var(--soft);white-space:nowrap;overflow:hidden}
.cd-tasks-h span{min-width:0;overflow:hidden;text-overflow:ellipsis}
.cd-tasks-h i{flex:none;width:8u;height:8u;border-radius:2u;background:var(--c)}
.cd-tasks-rows{display:flex;flex-direction:column;gap:2u;padding:6u}
.cd-tasks-empty{padding:8u 10u;font-size:11u;color:var(--soft)}
.cd-trow{display:flex;align-items:center;gap:8u;height:30u;padding:0 10u;border-radius:3u;white-space:nowrap}
.cd-trow>span:not(.cd-num){flex:1 1 0;min-width:0;overflow:hidden;text-overflow:ellipsis}
.cd-trow.is-none>span{color:var(--soft)}
.cd-trow.is-lit{background:color-mix(in srgb,var(--c) 16%,transparent)}
.cd-trow>.cd-i{width:9u;height:9u;color:var(--soft)}
.cd-num.is-out{background:var(--card);color:var(--soft);box-shadow:inset 0 0 0 1.5u var(--line),0 1.5u 0 var(--line)}
.cd-keys{display:inline-flex;gap:2u}
.cd-pop{position:absolute;left:16u;top:10u;width:360u;z-index:4;display:flex;justify-content:center;pointer-events:none;opacity:0;transform:translateY(-8u);transition:opacity .2s,transform .2s}
.cd-pop.is-on{opacity:1;transform:none}
.cd-pop em{min-width:0;overflow:hidden;text-overflow:ellipsis;font-style:normal}
.cd-pop b{flex:none;font-weight:400}
.cd-pop span{display:flex;gap:6u;max-width:100%;height:28u;padding:0 12u;border-radius:6u;background:var(--card);box-shadow:inset 0 0 0 1px var(--line),0 4u 10u rgba(0,0,0,.14);font-size:10u;line-height:28u;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.cd-again{flex:none;display:grid;place-items:center;width:25u;height:25u;margin:-5u 0;border-radius:4u;background:var(--c);color:var(--on);opacity:0;transform:scale(.7);transition:opacity .15s,transform .15s}
.cd-again .cd-i{width:10u;height:10u}
.cd-again:focus-visible{opacity:1;transform:none}
.cd-list{flex:1 1 0;min-height:0;display:flex;flex-direction:column;gap:18u;padding:16u;overflow:hidden}
.cd-list>*,.cd-secs>*,.cd-body>*{flex:none}
.cd.is-live .cd-list,.cd.is-live .cd-secs,.cd.is-live .cd-body{overflow-y:auto;scrollbar-width:none}
.cd-list::-webkit-scrollbar,.cd-secs::-webkit-scrollbar,.cd-body::-webkit-scrollbar{display:none}
.cd-day{display:flex;flex-direction:column;gap:6u}
.cd-day-h{display:flex;justify-content:space-between;padding:0 2u;font-size:10u;color:var(--soft)}
.cd-day-h span:first-child{text-transform:uppercase}
.cd-entry{display:flex;align-items:center;gap:10u;padding:9u 12u;transition:background-color .15s}
.cd-entry+.cd-entry{box-shadow:0 -1px 0 var(--line)}
.cd-todo+.cd-todo::before,.cd-form+.cd-todo::before{content:"";position:absolute;left:12u;right:0;top:0;height:1px;background:var(--line)}
.cd-entry-t{flex:1 1 0;min-width:0;display:flex;flex-direction:column;gap:2u;white-space:nowrap}
.cd-entry-t small{display:flex;gap:6u;font-size:10u;color:var(--soft)}
.cd-entry-t small span{min-width:0;overflow:hidden;text-overflow:ellipsis}
.cd-entry-d{flex:none;color:var(--soft)}

.cd-todos{position:relative;display:flex;flex-direction:column;gap:14u;padding:16u 16u 0}
.cd-drop{position:absolute;z-index:5;display:none;flex-direction:column;gap:1u;width:200u;padding:5u;border-radius:8u;background:var(--card);box-shadow:inset 0 0 0 1px var(--line),0 6u 14u rgba(0,0,0,.16)}
.cd-drop.is-on{display:flex}
.cd-drop.is-prio{width:220u}
.cd-drop-h{padding:5u 10u;font-size:9u;text-transform:uppercase;color:var(--soft)}
.cd-drow{display:flex;align-items:center;gap:10u;height:30u;padding:0 10u;border-radius:5u;white-space:nowrap}
.cd-drow.is-lit{background:color-mix(in srgb,var(--line) 70%,transparent)}
.cd-drow>span{flex:none;display:flex;align-items:center;width:16u;font-size:11u;color:var(--soft)}
.cd-drop.is-prio .cd-drow>span{width:26u}
.cd-drow>span .cd-stage-i{width:13u;height:13u}
.cd-drow>b{flex:1 1 0;font-weight:400}
.cd-drow>.cd-i{width:10u;height:10u}
.cd-drow>small{flex:none;width:10u;font-size:10u;text-align:right;color:var(--soft)}
.cd-prio-b{flex:none;display:grid;place-items:center;width:26u;height:22u}
.cd-head{display:flex;align-items:center;gap:8u;height:32u}
.cd-title{font-size:13u;text-transform:uppercase;color:var(--soft)}
.cd-ghost{display:flex;align-items:center;gap:7u;height:32u;padding:0 12u;border-radius:4u;background:color-mix(in srgb,var(--soft) 7%,transparent);font-size:11u;color:var(--soft)}
.cd-chips{display:flex;flex-wrap:wrap;gap:6u}
.cd-chip{display:flex;align-items:center;gap:7u;flex:none;height:26u;padding:0 6u;border-radius:4u;box-shadow:inset 0 0 0 1px var(--line);font-size:11u;color:var(--soft);white-space:nowrap}
.cd-chip.is-all{padding:0 10u}
.cd-chip.is-on{padding:0 10u;background:var(--card);color:var(--ink);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--soft) 40%,transparent)}
.cd-chip.is-plus{width:26u;justify-content:center;padding:0}
.cd-chip .cd-i{width:10u;height:10u}
.cd-tag{display:grid;place-items:center;height:17u;padding:0 5u;border-radius:3u;background:color-mix(in srgb,var(--c) 14%,transparent);color:color-mix(in srgb,var(--c) 90%,#000);font-size:9u;line-height:1;letter-spacing:.6u}
html.dfs-night .cd-tag{color:color-mix(in srgb,var(--c) 92%,#fff)}
.cd-secs{flex:1 1 0;min-height:0;display:flex;flex-direction:column;gap:16u;padding-bottom:16u;overflow:hidden}
.cd-sec{display:flex;flex-direction:column;gap:6u}
.cd-sec-h{display:flex;align-items:center;gap:8u;padding:0 2u;font-size:11u}
.cd-stage-i{width:14u;height:14u}
.cd-sec-h .cd-stage-i{width:13u;height:13u}
.cd-todo{position:relative;display:flex;align-items:center;gap:10u;min-height:38u;padding:0 12u;cursor:pointer;transition:background-color .12s,opacity .4s .15s}
.cd-todo-t{flex:1 1 0;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.cd-prio{flex:none;width:25u;height:7u}
.cd-do{flex:none;display:flex;justify-content:flex-end;gap:6u;min-width:50u;opacity:0;transition:opacity .12s}
.cd-do button{display:grid;place-items:center;width:22u;height:22u;border-radius:4u;background:color-mix(in srgb,var(--calm) 12%,transparent);color:var(--calm)}
.cd-do button.is-play{background:var(--calm);color:#fff}
.cd-do .cd-i{width:9u;height:9u}
.cd-todo.is-current .cd-do,.cd-todo.is-lit .cd-do,.cd-do:focus-within{opacity:1}
.cd-todo.is-lit{background:color-mix(in srgb,var(--calm) 6%,transparent)}
.cd-todo.is-lit:not(.is-current)::after{content:"";position:absolute;inset:0;border:1px solid color-mix(in srgb,var(--calm) 70%,transparent);pointer-events:none}
.cd-todo.is-done{opacity:.6}
.cd-todo.is-done .cd-todo-t{color:var(--soft);text-decoration:line-through}
.cd-todo.is-done .cd-do{visibility:hidden}
.cd-todo .cd-tag{flex:none}
.cd-form{position:relative;display:flex;flex-direction:column;gap:8u;margin:0;padding:12u;border-radius:6u;background:var(--card);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--calm) 50%,transparent)}
.cd-form input{all:unset;box-sizing:border-box;width:100%;font-size:14u;line-height:1.48;color:var(--ink);-webkit-user-select:text;user-select:text;cursor:text}
.cd-form input.cd-form-notes{font-size:11u}
.cd-form-top{display:flex;align-items:center;gap:8u}
.cd-form-top input{flex:1 1 0;min-width:0;width:auto}
.cd-form input::placeholder{color:color-mix(in srgb,var(--soft) 70%,transparent)}
.cd-form-row{display:flex;align-items:center;gap:6u;margin-top:2u}
.cd-form-chip{display:flex;align-items:center;gap:6u;height:32u;padding:0 10u;border-radius:4u;background:color-mix(in srgb,var(--soft) 6%,transparent);font-size:11u;color:var(--soft);white-space:nowrap}
.cd-form-chip .cd-stage-i{width:11u;height:11u}
.cd-form-chip .cd-prio{width:21u;height:6u}
.cd-bin{flex:none;display:grid;place-items:center;width:36u;height:32u;border-radius:4u;background:color-mix(in srgb,var(--danger) 6%,transparent);color:var(--danger)}
.cd-bin .cd-i{width:12u;height:12u}
.cd-solid{flex:none;display:flex;align-items:center;gap:6u;height:32u;padding:0 14u;border-radius:4u;background:var(--calm);color:#fff;font-size:11u;text-transform:uppercase;transition:opacity .15s}
.cd-solid .cd-key{min-width:16u;height:16u;margin:0;padding:0 3u!important;background:none!important;box-shadow:inset 0 0 0 1px rgba(255,255,255,.5);color:#fff!important}
.cd-form:not(.is-edit):has([data-new]:placeholder-shown) .cd-solid{opacity:.4}
.cd-empty{display:flex;flex-direction:column;align-items:flex-start;gap:12u;padding:16u;color:var(--soft)}
.cd-next{display:flex;flex-direction:column;gap:10u;padding:12u;border-radius:6u;background:color-mix(in srgb,var(--calm) 7%,transparent);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--calm) 50%,transparent)}
.cd-next-h{display:flex;align-items:center;gap:8u;font-size:11u;color:var(--soft)}
.cd-next-h .cd-stage-i{width:12u;height:12u}
.cd-next-h span{flex:1 1 0;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.cd-next-h button{flex:none;display:grid;place-items:center;width:20u;height:20u}
.cd-next-h button .cd-i{width:9u;height:9u}
.cd-next-l{font-size:9u;text-transform:uppercase;color:var(--calm)}
.cd-next-row{display:flex;align-items:center;gap:10u}
.cd-next-row>span{flex:1 1 0;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font-size:13u}
.cd-next-last{font-size:11u}
.cd-solid>.cd-i{width:9u;height:9u}
.cd-sec-h>.cd-i{width:8u;height:8u;color:var(--soft)}
.cd-todo.is-current{background:color-mix(in srgb,var(--calm) 9%,transparent);border-radius:4u}
.cd-todo.is-current::after{content:"";position:absolute;inset:1u;pointer-events:none;border-radius:4u;border:1.5u solid var(--calm);opacity:.95;animation:cd-breathe 3.6s ease-in-out infinite}
.cd.is-idle .cd-todo.is-current::after{animation:none;opacity:.5}
@keyframes cd-breathe{0%,100%{opacity:.95}50%{opacity:.5}}

.cd-ins{display:flex;flex-direction:column;padding:16u 16u 0}
.cd-ins .cd-head{height:32u}
.cd-seg,.cd-switch{position:relative;align-items:center;gap:2u;padding:3u;border-radius:6u;background:var(--seg);box-shadow:inset 0 0 0 1px var(--line)}
.cd-seg{display:flex}
.cd-seg button,.cd-switch button{position:relative;display:grid!important;place-items:center;width:54u;height:26u;font-size:11u!important;color:var(--soft)!important;transition:color .2s}
.cd-seg button.is-on,.cd-switch button.is-on{color:var(--ink)!important}
.cd-seg button[aria-disabled]{cursor:default}
.cd-seg-pill{position:absolute;left:3u;top:3u;width:54u;height:26u;border-radius:4u;background:var(--pill);box-shadow:0 1u 2u rgba(0,0,0,.12);transform:translateX(calc(var(--at,2)*56u));transition:transform .3s cubic-bezier(.3,1.18,.45,1)}
.cd-range{display:flex;align-items:center;gap:8u;margin:12u 0}
.cd-range-t{min-width:200u;text-align:center;white-space:nowrap}
.cd-body{flex:1 1 0;min-height:0;display:flex;flex-direction:column;gap:14u;padding:2u 0 16u;overflow:hidden}
.cd-tiles{display:flex;gap:10u}
.cd-tile{flex:1 1 0;display:flex;flex-direction:column;gap:6u;padding:14u}
.cd-tile small,.cd-cap{font-size:10u;text-transform:uppercase;color:var(--soft)}
.cd-phead [data-ptotal]{text-transform:none}
.cd-tile>span{font-size:24u;line-height:1.3;white-space:nowrap}
.cd-chart{display:flex;flex-direction:column;gap:10u;padding:14u}
.cd-plotrow{display:flex;height:150u}
.cd-axis{position:relative;flex:none;width:30u}
.cd-axis span{position:absolute;left:0;font-size:9u;line-height:1;color:var(--soft);transform:translateY(50%)}
.cd-plot{position:relative;flex:1 1 0;display:flex;align-items:stretch}
.cd-grid{position:absolute;left:0;right:0;height:1px;background:var(--line)}
.cd-col{position:relative;flex:1 1 0;min-width:0;display:flex;flex-direction:column;justify-content:flex-end;padding:0 calc(var(--u)*var(--inset));transition:opacity .15s}
.cd-bar{display:flex;flex-direction:column-reverse;border-radius:4u 4u 0 0;overflow:hidden;transform:scaleY(0);transform-origin:50% 100%;transition:transform .7s cubic-bezier(.3,1.14,.45,1) calc(var(--i)*25ms)}
.cd-plot.is-thin .cd-bar{border-radius:2u 2u 0 0}
.is-grown .cd-bar{transform:none}
.cd-bar{background:var(--bar)}
.cd-seg-p{flex:1 0 0}
.cd-col.is-hov .cd-bar{gap:1px;background:none}
.cd-col.is-hov .cd-seg-p{background:var(--c)}
.cd-plot.is-hov .cd-col:not(.is-hov){opacity:.4}
.cd-val{position:absolute;left:50%;margin-bottom:4u;font-size:9u;line-height:1;color:var(--soft);white-space:nowrap;transform:translateX(-50%);opacity:0;transition:opacity .4s .5s}
.is-grown .cd-val{opacity:1}
.cd-xl{display:flex;height:26u;margin-left:30u}
.cd-x{position:relative;flex:1 1 0;min-width:0}
.cd-x span{position:absolute;left:50%;top:0;transform:translateX(-50%);font-size:9u;line-height:1.35;color:var(--soft);white-space:nowrap;text-align:center}
.cd-x.is-now span{color:var(--ink)}
.cd-detail{display:flex;flex-direction:column;gap:4u;height:34u;font-size:10u;line-height:1.4;white-space:nowrap;overflow:hidden}
.cd-detail>span{display:flex;align-items:center;gap:12u;min-width:0}
.cd-detail>span+span{font-size:9u}
.cd-detail>span>span{display:flex;align-items:center;gap:5u;min-width:0;overflow:hidden}
.cd-detail em{min-width:0;overflow:hidden;text-overflow:ellipsis;font-style:normal}
[data-recent] .cd-tile{min-width:0;padding:14u 10u}
[data-recent] .cd-tile>span{font-size:18u}
.cd-pbar:empty{padding-top:0}
.cd-dot{flex:none;width:8u;height:8u;border-radius:2u;background:var(--c)}
.cd-projects{display:flex;flex-direction:column;gap:12u;padding:14u}
.cd-phead{display:flex;align-items:center;gap:10u}
.cd-pswitch{display:flex;gap:2u;padding:2u;border-radius:4u;background:color-mix(in srgb,var(--line) 50%,transparent)}
.cd-pswitch button{display:grid;place-items:center;width:24u;height:20u;border-radius:3u;transition:background-color .3s cubic-bezier(.33,1,.68,1),color .3s}
.cd-pswitch button.is-on{background:var(--sand);color:var(--ink)}
.cd-link{font-size:10u;text-transform:uppercase;color:var(--calm)}
.cd-prows{display:flex;flex-direction:column}
.cd-prow{display:flex;align-items:center;gap:10u;padding:6u 0;white-space:nowrap}
.cd-prow+.cd-prow{box-shadow:0 -1px 0 var(--line)}
.cd-tick{flex:none;display:grid;place-items:center;width:15u;height:15u;margin:0 3.5u;border-radius:3u;background:var(--c);color:#fff}
.cd-tick .cd-i{width:8u;height:8u}
.cd-prow.is-off .cd-tick{background:none;box-shadow:inset 0 0 0 1.5u var(--c)}
.cd-prow.is-off .cd-tick .cd-i{display:none}
.cd-prow-n{flex:1 1 0;min-width:0;overflow:hidden;text-overflow:ellipsis;text-align:left}
.cd-prow.is-off .cd-prow-n,.cd-prow.is-off b{color:var(--soft)}
.cd-prow small{flex:none;width:34u;font-size:10u;text-align:right;color:var(--soft)}
.cd-prow b{flex:none;width:70u;font-weight:400;text-align:right}
.cd-pfoot{display:flex}
.cd-rule{height:1px;margin:8u 0;background:var(--line)}
.cd-rhythm{display:flex;flex-direction:column;gap:14u;padding:14u}
.cd-rhythm-h{display:flex;justify-content:space-between;align-items:baseline}
.cd-rhythm-h small{font-size:9u;color:var(--soft)}
.cd-advice{display:flex;flex-direction:column;gap:6u}
.cd-advice+.cd-advice{padding-top:14u;border-top:1px solid var(--line)}
.cd-advice b{font-weight:400}
.cd-advice p{margin:0;font-family:inherit;font-size:11u;line-height:1.75;color:var(--soft)}
.cd-advice>div{display:flex;align-items:center;justify-content:space-between;gap:8u;margin-top:2u}
.cd-ritual{display:grid;place-items:center;height:22u;padding:0 8u;border-radius:4u;box-shadow:inset 0 0 0 1px var(--line);font-size:9u;text-transform:uppercase;color:var(--soft);white-space:nowrap}
.cd a.cd-ghost{flex:none;white-space:nowrap}
.cd a.cd-ghost.is-calm{background:color-mix(in srgb,var(--calm) 7%,transparent);color:var(--calm);text-decoration:none;cursor:pointer}
.cd a.cd-ghost .cd-i{width:8u;height:8u}
.cd-pswitch .cd-i{width:11u;height:11u}
.cd-pbars{display:flex;align-items:flex-end;gap:8u;height:200u;padding-top:6u}
.cd-pcol{flex:1 1 0;min-width:0;display:flex;flex-direction:column;align-items:stretch;gap:6u}
.cd-pbar{height:calc(var(--u)*var(--h));border-radius:4u 4u 0 0;background:var(--c);color:var(--on);text-align:center;padding-top:12u;transform:scaleY(0);transform-origin:50% 100%;transition:transform .7s cubic-bezier(.3,1.14,.45,1) calc(var(--i)*50ms)}
.is-grown .cd-pbar{transform:none}
.cd-share{display:block;font-size:10u;line-height:1.2;text-align:center}
.cd-share b{font-weight:400;font-size:22u}
.cd-pcol>.cd-share{color:var(--c)}

@media (hover:hover){
  .cd-handle:hover{background:color-mix(in srgb,var(--calm) 7%,var(--sand));color:var(--calm)!important}
  .cd-sq:not(:disabled):hover{color:var(--ink)!important}
  .cd-cog:hover .cd-i{transform:rotate(90deg)}
  .cd-key.is-live:hover{box-shadow:inset 0 0 0 1px var(--calm),0 1.5u 0 var(--line)}
  .cd-go:hover,.cd-solid:hover,.cd-again:hover{filter:brightness(.94)}
  .cd-entry:hover .cd-again{opacity:1;transform:none}
  .cd-todo:hover .cd-do{opacity:1}
  .cd-ghost:hover{background:color-mix(in srgb,var(--soft) 14%,transparent)}
  .cd a.cd-ghost.is-calm:hover{background:color-mix(in srgb,var(--calm) 14%,transparent)}
  .cd-prow:hover .cd-prow-n{color:var(--ink)}
  .cd-bin:hover{background:color-mix(in srgb,var(--danger) 13%,transparent)}
  .cd-chip:not(.is-on):not(.is-plus):hover{color:var(--ink)}
  .cd-pick:hover{background:color-mix(in srgb,var(--calm) 12%,transparent)}
  .cd-trow:hover{background:color-mix(in srgb,var(--c) 8%,transparent)}
  .cd-trow.is-none:hover{background:color-mix(in srgb,var(--ink) 5%,transparent)}
  .cd-drow:hover{background:color-mix(in srgb,var(--line) 70%,transparent)}
  .cd-task:hover{color:var(--ink)}
  .cd-proj:hover .cd-i{color:var(--ink)}
  .cd-entry:hover{background:color-mix(in srgb,var(--c) 8%,transparent)}
  .cd-todo:not(.is-current):hover{background:color-mix(in srgb,var(--calm) 6%,transparent)}
  .cd-seg button:not([aria-disabled]):hover{color:var(--ink)!important}
}

/* touch: no hover, so the row's buttons and the play on a day's row always show; bigger targets; no zoom on the field */
@media (hover:none),(pointer:coarse){
  .cd{touch-action:manipulation}
  .cd-strip-keys{display:none}.cd-strip-touch{display:inline}
  .cd-closed-click{display:none}.cd-closed-tap{display:inline}
  .cd-again{opacity:1;transform:none}.cd-do{opacity:1}.cd-pfoot{display:none}
  .cd-form input,.cd-form input.cd-form-notes{font-size:16px}
  .cd-todo .cd-lead,.cd-do button,.cd-prio-b,.cd-next-h button{position:relative}
  .cd-todo .cd-lead::after,.cd-do button::after,.cd-prio-b::after,.cd-next-h button::after{content:"";position:absolute;inset:-8u -3u}
}

/* three panes: what's closed is out of the tab order and out of find-in-page, so nothing can scroll it into the clip */
@container (min-width:1000px){
  .cd-todos,.cd-ins{visibility:hidden;transition:visibility 0s .5s}
  .cd:not([data-level="0"]) .cd-todos,.cd[data-level="2"] .cd-ins{visibility:visible;transition-delay:0s}
  .cd-handle.is-second{visibility:hidden;transition:background-color .25s,color .25s,visibility 0s .5s}
  .cd:not([data-level="0"]) .cd-handle.is-second{visibility:visible;transition-delay:0s}
}

/* narrower than three panes fit: one at a time, the next one from the right */
@container (max-width:999px){
  .cd{--u:min(1px,calc((100cqw - 24px)/392))}
  .cd-pw{align-self:center;margin-left:0}
  .cd-panel{width:392u}
  .cd-nextpane{display:none!important}
  .cd-track{width:max-content;transform:translateX(calc(var(--lvl,0)*-392u));transition:transform .6s cubic-bezier(.33,1,.68,1)}
  .cd-pane{visibility:hidden;transition:visibility 0s .6s}
  .cd[data-level="0"] .cd-timer,.cd[data-level="1"] .cd-todos,.cd[data-level="2"] .cd-ins{visibility:visible;transition-delay:0s}
  .cd-handle{display:none!important}
  .cd .cd-out,.cd .cd-inw{width:auto!important;overflow:visible;transition:none}
  .cd-switch{display:flex;margin-bottom:16u}
  .cd-strip{gap:12px;margin-bottom:14px}
  .cd-switch button{width:92u;height:30u}
  .cd-switch .cd-seg-pill{width:92u;height:30u;transform:translateX(calc(var(--lvl,0)*94u));transition:transform .6s cubic-bezier(.33,1,.68,1),opacity .3s}
  .cd.is-jump .cd-todos{visibility:visible;transition-delay:0s}
  /* the switch is page chrome, not the app: the site's own segmented switch (the /rhythms pricing one), in the
     night-flipping brand colours. While Cadence is closed no pane reads as open; a tap still opens it */
  .cd-switch{border-radius:6px;background:var(--brand-colors--bage);box-shadow:inset 0 0 0 1px var(--brand-colors--dark-bage)}
  .cd-switch .cd-seg-pill{border-radius:4px;background:var(--brand-colors--light-bage);box-shadow:0 0 0 1px var(--brand-colors--dark-bage)}
  .cd-switch button{font-family:var(--_typography---font-styles--mono);font-size:11px!important;letter-spacing:.12em;text-transform:uppercase;color:var(--brand-colors--light-gray)!important}
  .cd-switch button.is-on{color:var(--brand-colors--dark_gray)!important}
  .cd.is-closed .cd-switch .cd-seg-pill{opacity:0}
  .cd.is-closed .cd-switch button.is-on{color:var(--brand-colors--light-gray)!important}
}

/* the column under the pointer glows in its biggest project's colour; the lines under the chart rise in */
.cd-col.is-hov .cd-bar{filter:brightness(1.06) saturate(1.15) drop-shadow(0 2u 6u color-mix(in srgb,var(--c) 55%,transparent))}
.cd-col.is-hov{z-index:1}
.cd-detail>span:first-child,.cd-detail>span+span>span{animation:cd-rise .22s cubic-bezier(.33,1,.68,1) both;animation-delay:calc(var(--n,0)*35ms)}
@keyframes cd-rise{from{opacity:0;transform:translateY(4u)}}

/* projects: bars and donut light with their rows */
.cd-pcol,.cd-prow,.cd-donut-s{transition:opacity .15s ease-out,filter .15s ease-out,stroke-width .3s cubic-bezier(.33,1,.68,1)}
.cd-projects.is-hov .cd-pcol:not(.is-lit),.cd-projects.is-hov .cd-donut-s:not(.is-lit){opacity:.35}
.cd-projects.is-hov .cd-prow[data-pkey]:not(.is-lit){opacity:.4}
.cd-pcol.is-lit .cd-pbar{filter:brightness(1.06) saturate(1.15) drop-shadow(0 2u 10u color-mix(in srgb,var(--c) 55%,transparent))}
.cd-prow.is-lit{background:color-mix(in srgb,var(--c) 8%,transparent);border-radius:4u}
.cd-pcol>.cd-share{color:color-mix(in srgb,var(--c) 92%,#000)}
.cd-pdonut{display:flex;justify-content:center;padding:6u 0}
.cd-donut{position:relative;width:156u;height:156u}
.cd-donut svg{display:block;width:100%;height:100%;overflow:visible}
.cd-donut-s{fill:none;stroke:var(--c);stroke-width:22;cursor:default}
.cd-donut-s.is-lit{stroke-width:25;filter:brightness(1.06) saturate(1.15) drop-shadow(0 0 5px color-mix(in srgb,var(--c) 55%,transparent))}
.cd-donut-m{fill:none;stroke:#fff;stroke-width:34;stroke-dashoffset:var(--c0);transition:stroke-dashoffset .9s ease-out .1s}
.is-grown .cd-donut-m{stroke-dashoffset:0}
.cd-donut-c{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3u;pointer-events:none;text-align:center}
.cd-donut-c b{font-weight:400;font-size:16u;line-height:1.2}
.cd-donut-c small{font-size:9u;line-height:1.2;text-transform:uppercase;color:var(--soft)}
.cd-donut-c small.is-name{max-width:96u;text-transform:none;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}

/* "When you work": the night card, in day and night alike */
.cd-heat{display:flex;flex-direction:column;gap:14u;padding:14u;border-radius:4u;background:var(--h-night);box-shadow:inset 0 0 0 1px var(--h-line);color:var(--h-ink)}
.cd-heat-h{display:flex;justify-content:space-between;align-items:baseline;font-size:10u;text-transform:uppercase;color:var(--h-soft)}
.cd-heat-h small{font-size:9u;text-transform:none}
.cd-heat-g{position:relative}
.cd-heat-l{display:flex;flex-direction:column;gap:3u}
.cd-heat-l.is-glow{position:absolute;inset:0;filter:blur(9u);opacity:.75;pointer-events:none}
.cd-heat-row,.cd-heat-hours{display:flex;align-items:center;gap:3u}
.cd-heat-d{flex:none;width:14u;font-size:9u;line-height:1;color:var(--h-soft)}
.cd-heat-a{flex:none;width:50u;font-size:9u;line-height:1;text-align:right;white-space:nowrap;transition:color .15s ease-out}
.cd-heat-c{position:relative;flex:1 1 0;height:20u;border-radius:3u;opacity:0;transition:opacity .35s ease-out calc(var(--i)*12ms),transform .15s ease-out,filter .15s ease-out}
.is-grown .cd-heat-c{opacity:1}
.cd-heat.is-hov .cd-heat-c{transition-delay:0s;transition-duration:.15s}
.cd-heat.is-hov .cd-heat-c:not(.is-hov){opacity:.3}
.cd-heat-c.is-hov{z-index:1;transform:scale(1.18);filter:brightness(1.12)}
.cd-heat.is-hov .cd-heat-row:not(.is-hov) .cd-heat-a{color:var(--h-soft)}
.cd-heat-hours{margin-top:-6u;height:10u;font-size:8u;line-height:1;color:var(--h-soft)}
.cd-heat-hours>span:not(.cd-heat-d):not(.cd-heat-a){flex:1 1 0;min-width:0;white-space:nowrap}
.cd-heat-hours .cd-heat-a{font-size:8u;color:var(--h-soft)}
.cd-heat-legend{display:flex;flex-wrap:wrap;align-items:center;gap:6u;font-size:8u;line-height:1;color:var(--h-soft);white-space:nowrap}
.cd-heat-legend i{flex:none;width:10u;height:10u;border-radius:2u}
.cd-heat-legend em{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;text-align:right;font-style:normal}
.cd-heat-cap{font-size:10u;line-height:1.4;white-space:nowrap}

/* the showcase board */
.cd-show{--u:min(1.12px,calc(100cqw/920));align-items:stretch}
/* the board (round 6): one surface in the app's pane colour (the site's tray colour by day), three bands split by dashed lines */
.cd-board{display:flex;flex-direction:column;padding:32u 32u 36u;border-radius:18px;background:var(--sand)}
.cd-board>*+*{margin-top:32u;padding-top:32u;border-top:1px dashed var(--line)}
/* the two halves of a band share their rows (subgrid): captions on one line, card tops on one line, bottoms on one line */
.cd-band{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));grid-template-rows:auto 1fr;gap:14u 32u}
.cd-band>.cd-fig{display:grid;grid-row:span 2;grid-template-rows:subgrid}
.cd-fig{display:flex;flex-direction:column;gap:14u;min-width:0;margin:0}
.cd-fig figcaption{display:flex;flex-direction:column;align-items:flex-start;gap:6u;margin:0;text-align:left}
/* night: the board stays the app's own pane colour (its night sand), as it is by day, so the app's cards sit on their
   own pane and not as brown boxes on the site's navy (the demo panel and the How window do the same) */
.cd-fig-line i{font-style:normal;white-space:nowrap}
.cd-fig-line{font-family:var(--_typography---font-styles--mono,inherit);font-size:13px;line-height:1.55;color:color-mix(in srgb,var(--brand-colors--light-gray,var(--soft)) 80%,var(--brand-colors--dark_gray,var(--ink)));text-wrap:pretty}
/* the lead: the bar on top, the two numbers on the left with the invitation under them, the chart on the right */
.cd-fig.is-chart{display:grid;grid-template-columns:192u minmax(0,1fr);grid-template-rows:auto auto minmax(0,1fr);gap:16u 20u}
.cd-fig.is-chart .cd-show-bar{grid-column:1/-1}
.cd-fig.is-chart .cd-tiles{grid-column:1;grid-row:2;flex-direction:column;gap:10u}
.cd-fig.is-chart .cd-chart{grid-column:2;grid-row:2/4}
.cd-fig.is-chart figcaption{grid-column:1;grid-row:3;align-self:end;padding-bottom:30u}
.cd-fig.is-chart .cd-plotrow{height:190u}
/* both halves end on one line: the table card is as tall as the projects card, its count line on its bottom edge.
   The advice card is only as tall as its words, tag row right under the text (no empty card beside the heat card) */
.cd-fig.is-table [data-table]{display:flex;flex-direction:column}
.cd-fig.is-table .cd-table{flex:1 1 auto}
.cd-table .cd-table-foot{margin-top:auto;padding:12u 14u;box-shadow:0 -1px 0 var(--line)}
.cd-fig.is-rhythm .cd-advice>div{padding-top:6u;flex-wrap:wrap;row-gap:6u}   /* on a narrow phone the Rhythms line takes the next line instead of pushing the card past the page */
.cd-fig.is-rhythm .cd-rhythm{align-self:start}
.cd-show .cd-heat,.cd-show .cd-heat-legend{min-width:0}
.cd-show .cd-heat-legend{flex-wrap:nowrap;overflow:hidden}
/* the Rhythms button, as a picture: its words and arrow only, no fill (the page's buttons are the hero's and the form's) */
.cd-show .cd-advice .cd-ghost{height:auto;padding:0;background:none;color:var(--soft);white-space:nowrap}
.cd-show .cd-advice .cd-ghost .cd-i{width:8u;height:8u}
/* the last band: the heat card takes the narrower half, so the lit day in the lead chart stays the loudest colour */
.cd-band.is-heatband{grid-template-columns:minmax(0,5fr) minmax(0,7fr)}
.cd-show .cd-heat-c{height:15u}
.cd-show .cd-donut{width:128u;height:128u}
/* the app's smallest type, scaled with the board, never under 9px (phones, small laptops) */
.cd-show :is(.cd-heat-hours,.cd-heat-hours .cd-heat-a,.cd-heat-legend){font-size:max(8u,9px)}
.cd-show :is(.cd-heat-h small,.cd-heat-d,.cd-heat-a,.cd-rhythm-h small,.cd-donut-c small,.cd-ritual,.cd-axis span,.cd-val,.cd-x span,.cd-detail>span+span){font-size:max(9u,9px)}
.cd-show :is(.cd-heat-h,.cd-heat-cap,.cd-table-foot,.cd-tr.is-head,.cd-tr.is-head .cd-td-t,.cd-tr.is-head .cd-td-l,.cd-tile small,.cd-cap,.cd-prow small,.cd-detail,.cd-link,.cd-share){font-size:max(10u,9.5px)}
.cd-show :is(.cd-advice p,.cd-advice .cd-ghost,.cd-td-t,.cd-td-l){font-size:max(11u,10px)}
.cd-show .cd-seg button{font-size:max(11u,9.5px)!important}
.cd-show{font-size:max(12u,9.5px)}
.cd-show-bar{display:flex;align-items:center;gap:8u}
.cd-show-bar .cd-range-t{min-width:0;padding:0 6u}
.cd-show .cd-seg-pill{transform:translateX(calc(var(--at,1)*56u));transition-timing-function:cubic-bezier(.625,.05,0,1)}
.cd-show .cd-bar,.cd-show .cd-pbar{transition-timing-function:cubic-bezier(.16,1,.3,1)}
.cd-show .cd-prow{padding:7u 0}
.cd-show .cd-td-t{width:80u}
.cd-table{display:flex;flex-direction:column}
.cd-tr{display:flex;align-items:center;gap:10u;height:40u;padding:0 12u 0 14u;transition:background-color .15s}
.cd-tr+.cd-tr{box-shadow:0 -1px 0 var(--line)}
.cd-tr.is-head{height:32u;font-size:10u;text-transform:uppercase;color:var(--soft)}
.cd-tr.is-head button{display:flex;align-items:center;gap:4u}
.cd-tr.is-head button.is-on{color:var(--ink)}
.cd-tr.is-head .cd-i{width:8u;height:8u}
.cd-td-n{flex:1 1 0;min-width:0;display:flex;align-items:center;gap:10u;white-space:nowrap}
.cd-td-n span:last-child{overflow:hidden;text-overflow:ellipsis}
.cd-td-t{flex:none;width:92u;justify-content:flex-end;text-align:right;font-size:11u;color:var(--soft)}
.cd-td-l{flex:none;width:78u;justify-content:flex-end;text-align:right;font-size:11u;color:var(--soft)}
.cd-td-s{flex:none;width:44u;display:flex;justify-content:flex-end}
.cd-tr.is-head .cd-td-t,.cd-tr.is-head .cd-td-l{font-size:10u}
.cd-tr.is-off{--c:var(--p-none)}
.cd-tr.is-off .cd-td-n{color:var(--soft)}
.cd-toggle{display:block;width:30u;height:18u;padding:2u;border-radius:9u;background:var(--c);transition:background-color .45s cubic-bezier(.33,1,.68,1)}
.cd-toggle i{display:block;width:14u;height:14u;border-radius:50%;background:var(--card);box-shadow:0 0 1u rgba(0,0,0,.25);transform:translateX(12u);transition:transform .45s cubic-bezier(.33,1,.68,1)}
.cd-tr.is-off .cd-toggle{background:var(--line)}
.cd-tr.is-off .cd-toggle i{transform:none}
.cd-table-foot{font-size:10u;color:var(--soft)}

/* a slice of a pane (How It Works) and the two loops (the problem) */
.cd-vig{--u:min(1px,calc(100cqw/392));align-items:stretch}
.cd-vcard{height:196u;border-radius:10u;background:var(--sand);box-shadow:0 0 0 1px var(--line),0 30u 50u -36u var(--shade);overflow:hidden;overflow:clip}
.cd-vcard.is-pad{display:flex;flex-direction:column;gap:14u;padding:16u;-webkit-mask-image:linear-gradient(#000 78%,transparent);mask-image:linear-gradient(#000 78%,transparent)}
.cd-vcard.is-ins{-webkit-mask-image:none;mask-image:none}
.cd-vcard .cd-range-t{min-width:0;font-size:11u;color:var(--soft)}
.cd-vcard .cd-head .cd-hint{margin-left:6u}
.cd-vrow{display:flex;align-items:center;gap:22u}
.cd-vrow .cd-donut{flex:none;width:118u;height:118u}
.cd-vlist{flex:1 1 0;min-width:0;display:flex;flex-direction:column;gap:9u}
.cd-vlist>div{display:flex;align-items:center;gap:8u;white-space:nowrap}
.cd-vlist span{flex:1 1 0;min-width:0;overflow:hidden;text-overflow:ellipsis}
.cd-vlist b{font-weight:400;color:var(--soft)}
.cd-scene{position:relative;height:196u;border-radius:10u;background:color-mix(in srgb,var(--card) 60%,transparent);box-shadow:inset 0 0 0 1px var(--line);overflow:hidden;overflow:clip}
.cd-scene .cd-key{min-width:22u;height:21u;font-size:11u!important;padding:0 7u!important}
.cd-doc{position:absolute;inset:26u 40u auto;display:flex;flex-direction:column;gap:11u}
.cd-doc i{height:7u;border-radius:3u;background:color-mix(in srgb,var(--soft) 22%,transparent)}
.cd-doc i:nth-child(2){width:86%}.cd-doc i:nth-child(3){width:94%}.cd-doc i:nth-child(4){width:62%}.cd-doc i:nth-child(5){width:90%}.cd-doc i:nth-child(6){width:48%}
.cd-mini{position:absolute;left:50%;top:22u;width:252u;margin-left:-126u;display:flex;flex-direction:column;gap:8u;padding:12u 14u 14u;border-radius:8u;background:var(--sand);box-shadow:0 0 0 1px var(--line),0 22u 40u -22u var(--shade);animation:cd-fnpanel 6s cubic-bezier(.34,1.4,.64,1) infinite}
.cd-mini .cd-clock{font-size:30u;line-height:40u}
.cd-mini .cd-field{flex:none;height:30u}
.cd-mini .cd-proj{font-size:11u}
.cd-scene.is-fn .cd-scene-key{position:absolute;left:50%;bottom:16u;transform:translateX(-50%)}
.cd-scene.is-fn .cd-scene-key .cd-key{animation:cd-press 6s infinite}
@keyframes cd-fnpanel{0%,11%{opacity:0;transform:translateY(-14u) scale(.97)}17%,80%{opacity:1;transform:none}86%,100%{opacity:0;transform:translateY(-10u) scale(.98)}}
@keyframes cd-press{0%,8%,14%,100%{transform:none;box-shadow:inset 0 0 0 1px var(--line),0 1.5u 0 var(--line)}10%,12%{transform:translateY(1.5u);box-shadow:inset 0 0 0 1px var(--calm),0 0 0 var(--line)}}
.cd-scene.is-merge{display:flex;flex-direction:column;justify-content:center;gap:10u;padding:0 26u}
.cd-scene.is-merge .cd-todo{cursor:default}
.cd-scene.is-merge .cd-todo::after{content:"";position:absolute;inset:1u;border-radius:4u;border:1.5u solid var(--calm);pointer-events:none;opacity:0;animation:cd-on 7s infinite}
.cd-scene.is-merge .cd-scene-key .cd-key{animation:cd-press 7s infinite;animation-delay:.6s}
.cd-merge-arrow{display:grid;place-items:center;color:var(--soft)}
.cd-merge-arrow .cd-i{width:11u;height:11u}
.cd-merge-clock{display:flex;flex-direction:column;align-items:stretch;gap:6u}
.cd-merge-clock .cd-clock{position:relative;flex:none;width:122u;height:40u;font-size:30u;line-height:40u}
.cd-merge-clock .cd-clock span{position:absolute;left:0;top:0}
.cd-merge-clock .cd-field{flex:none}
.cd-merge-clock .cd-clock span:first-child{color:var(--soft);animation:cd-off 7s infinite}
.cd-merge-clock .cd-clock span:last-child,.cd-merge-clock .cd-task-chip{opacity:0;animation:cd-on 7s infinite}
.cd-merge-clock .cd-task{position:relative}
.cd-task-none{position:absolute;left:10u;color:color-mix(in srgb,var(--soft) 70%,transparent);animation:cd-off 7s infinite}
@keyframes cd-on{0%,19%{opacity:0}23%,88%{opacity:1}94%,100%{opacity:0}}
@keyframes cd-off{0%,19%{opacity:1}23%,88%{opacity:0}94%,100%{opacity:1}}

@media (hover:hover){
  .cd-pswitch button:not(.is-on):hover{color:var(--ink)}
  .cd-tr:not(.is-head):hover{background:color-mix(in srgb,var(--calm) 6%,transparent)}
  .cd-tr.is-head button:hover{color:var(--ink)}
  .cd-prow[data-pkey]:hover{background:color-mix(in srgb,var(--c) 8%,transparent);border-radius:4u}
}
@container (max-width:859px){
  .cd-show{--u:min(1px,calc(100cqw/392))}
  .cd-board{padding:20u 16u 24u;border-radius:14px}
  .cd-board>*+*{margin-top:28u;padding-top:28u}
  .cd-band,.cd-band.is-heatband{grid-template-columns:minmax(0,1fr);grid-template-rows:none;gap:32u}
  .cd-band>.cd-fig{display:flex;grid-row:auto}
  .cd-fig.is-chart{display:flex;gap:12u}
  .cd-fig.is-chart figcaption{align-self:stretch;padding:0}
  .cd-fig.is-chart .cd-chart{order:1}
  .cd-fig.is-chart .cd-tiles{flex-direction:row}
  .cd-fig.is-chart .cd-plotrow{height:170u}
}
@container (max-width:479px){
  .cd-td-l,.cd-tr.is-head button.cd-td-l{display:none}
  .cd-show-bar .cd-range-t{font-size:11u;padding:0}
  .cd-show .cd-seg button{width:46u}
  .cd-show .cd-seg-pill{width:46u;transform:translateX(calc(var(--at,1)*48u))}
  .cd-show .cd-detail{height:auto}
  .cd-show .cd-detail>span+span{flex-wrap:wrap;row-gap:4u}
  .cd-show .cd-detail em{overflow:visible}
}

.cd.is-off *,.cd.is-off *::before,.cd.is-off *::after{animation-play-state:paused!important}
.cd.is-still,.cd.is-still *,.cd.is-still *::before,.cd.is-still *::after{transition:none!important;animation:none!important}
.cd.is-still .cd-merge-clock .cd-clock span:last-child,.cd.is-still .cd-merge-clock .cd-task-chip,.cd.is-still .cd-scene.is-merge .cd-todo::after{opacity:1}
.cd.is-still .cd-merge-clock .cd-clock span:first-child,.cd.is-still .cd-task-none{opacity:0}
/* ---------- the Dock ([data-cadence-dock]): Osmo's widths (5 / 6 / 7 / 8 em) on a glass bar ---------- */
.cd-dock{container-type:inline-size;display:flex;justify-content:center;width:100%;--d-glass:rgba(214,203,190,.42);--d-edge:rgba(61,58,53,.16);--d-tile:#fbf7ee;--d-tile-line:#d6ccbf;--d-ink:#3d3a35;--d-tip:#3d3a35;--d-tip-ink:#fbf7ee;--d-red:#e9502e;font-family:"Space Mono",ui-monospace,Menlo,monospace}
html.dfs-night .cd-dock{--d-glass:rgba(41,39,36,.5);--d-edge:rgba(251,247,239,.14);--d-tile:#2c2a27;--d-tile-line:#45413c;--d-ink:#e6e0d6;--d-tip:#e6e0d6;--d-tip-ink:#1e1c1a;--d-red:#ec5a36}
.cd-dock-list{position:relative;display:flex;flex-flow:row;justify-content:center;align-items:flex-end;height:6.3em;margin:0;padding:0 .7em;list-style:none;font-size:min(10px,calc((100cqw - 16px)/56))}
.cd-dock-list::before{content:"";position:absolute;inset:0;border-radius:1.7em;background:var(--d-glass);-webkit-backdrop-filter:blur(14px) saturate(1.3);backdrop-filter:blur(14px) saturate(1.3);box-shadow:inset 0 0 0 1px var(--d-edge),0 1.8em 3em -2em rgba(40,36,30,.55)}
.cd-dock-item{position:relative;display:flex;justify-content:center;align-items:center;width:5em;margin:0;padding:0 0 .65em;transition:width .5s cubic-bezier(.16,1,.3,1)}
.cd-dock-item.sibling-far{width:6em}
.cd-dock-item.sibling-close{width:7em}
.cd-dock-item.hover{width:8em}
.cd-dock-link{position:relative;z-index:1;display:flex;justify-content:center;align-items:center;width:100%;margin:0;padding:0 .28em;border:0;background:none;-webkit-appearance:none;appearance:none;font:inherit;color:inherit}
button.cd-dock-link{cursor:pointer}
button.cd-dock-link:focus-visible{outline:2px solid #1a97d7;outline-offset:-2px;border-radius:1.4em}
.cd-dock-img{display:block;width:100%;height:auto;aspect-ratio:1;object-fit:contain;filter:drop-shadow(0 .28em .4em rgba(40,36,30,.3))}
.cd-dock-tile{fill:var(--d-tile);stroke:var(--d-tile-line);stroke-width:1}
.cd-dock-ink{fill:var(--d-ink)}
.cd-dock-day{font:700 9px "Space Mono",ui-monospace,Menlo,monospace;letter-spacing:.06em;text-transform:uppercase;fill:var(--d-red)}
.cd-dock-num{font:400 25px "Space Mono",ui-monospace,Menlo,monospace;fill:var(--d-ink)}
.cd-dock-item.is-on::after{content:"";position:absolute;left:50%;bottom:.2em;width:.34em;height:.34em;margin-left:-.17em;border-radius:50%;background:var(--d-ink);opacity:.75}
.cd-dock-sep{align-self:center;flex:none;width:1px;height:3.6em;margin:0 .55em .2em;padding:0;background:var(--d-edge)}
.cd-dock-tip{position:absolute;top:0;z-index:0;padding:.35em .7em;border-radius:.5em;background:var(--d-tip);color:var(--d-tip-ink);font-size:1.1em;line-height:1.3;white-space:nowrap;opacity:0;pointer-events:none;transform:translate(0,-80%);transition:transform .5s cubic-bezier(.16,1,.3,1),opacity .5s cubic-bezier(.16,1,.3,1)}
.cd-dock-item:hover .cd-dock-tip{opacity:1;transform:translate(0,-140%)}
@media (prefers-reduced-motion:reduce){.cd-dock-item,.cd-dock-tip{transition:none}}
`);
  s.textContent += EXTRA_CSS.join('\n');
  document.head.append(s);
}

/* ---------- a Mac's Dock, for show ([data-cadence-dock]) ----------
   Rim, 1 Dec: the real Cadence lies across the top of the screen, so a Dock under the demo makes it read as a whole
   screen; "we can actually recreate the dock, because I have the code for that". The hover is Osmo's Apple Dock
   Navigation Bar as it came: the icon under the pointer and its two neighbours on each side get wider, by class
   (hover, sibling-close, sibling-far), and CSS eases the widths. Icons: the three DFS apps (dock/*.webp next to this
   file) and neutral tiles with glyphs from the DFS pixel set. Its Cadence icon opens and closes the demo's panel. */
const DOCK_GLYPH = { files: '.........XXXX.....X...X....XXXXXXXXXX.......XX.......XX.......XX.......XXXXXXXXXX', music: '......XXX...XXX..X...X....X...X....X...X....X...X....X...X....X.XXX..XXX.XXX..XXX', notes: '.XXXXX....X...XX...X...XXX..X.....X..X.XXX.X..X.....X..X.XXX.X..X.....X..XXXXXXX.', bin: '..XXXXX..XXXXXXXXX.X.....X..X.X.X.X..X.X.X.X..X.X.X.X..X.X.X.X..X.....X...XXXXX..', mail: '.........XXXXXXXXXXX.....XXX.X...X.XX..X.X..XX...X...XX.......XXXXXXXXXX.........' };
const dockTile = name => `<svg class="cd-dock-img" viewBox="0 0 64 64" aria-hidden="true"><rect class="cd-dock-tile" x="5.5" y="5.5" width="53" height="53" rx="12.5"/>${[...DOCK_GLYPH[name]].map((c, i) => c === 'X' ? `<rect class="cd-dock-ink" x="${14 + (i % 9) * 4}" y="${14 + Math.floor(i / 9) * 4}" width="4" height="4"/>` : '').join('')}</svg>`;
const dockDate = () => `<svg class="cd-dock-img" viewBox="0 0 64 64" aria-hidden="true"><rect class="cd-dock-tile" x="5.5" y="5.5" width="53" height="53" rx="12.5"/><text class="cd-dock-day" x="32" y="23" text-anchor="middle">${DAYS[NOW.getDay()]}</text><text class="cd-dock-num" x="32" y="48" text-anchor="middle">${NOW.getDate()}</text></svg>`;
const dockApp = file => `<img class="cd-dock-img" src="${HERE}dock/${file}.webp" alt="" width="96" height="96" loading="lazy" decoding="async">`;
const DOCK = [['Files', () => dockTile('files')], ['Mail', () => dockTile('mail')], ['Calendar', dockDate], ['Rhythms', () => dockApp('rhythms'), 'on'], ['Tinko', () => dockApp('tinko'), 'on'], ['Cadence', () => dockApp('cadence'), 'on', 'cadence'], ['Music', () => dockTile('music')], ['Notes', () => dockTile('notes')], null, ['Bin', () => dockTile('bin')]];
function buildDock(host) {
  host.innerHTML = `<nav class="cd-dock" aria-label="A Mac's Dock, for show"><ul class="cd-dock-list">${DOCK.map(d => !d ? '<li class="cd-dock-sep" aria-hidden="true"></li>'
    : `<li class="cd-dock-item${d[2] ? ' is-on' : ''}">${d[3] ? `<button type="button" class="cd-dock-link" data-dock="${d[3]}" aria-label="Cadence: open or close the demo above">${d[1]()}</button>` : `<span class="cd-dock-link">${d[1]()}</span>`}<div class="cd-dock-tip"><div>${d[0]}</div></div></li>`).join('')}</ul></nav>`;
  const items = [...host.querySelectorAll('.cd-dock-item')];
  const toggle = (index, offset, name, add) => { const sib = items[index + offset]; if (sib) sib.classList.toggle(name, add); };
  items.forEach((item, index) => {
    const set = on => { item.classList.toggle('hover', on); toggle(index, -1, 'sibling-close', on); toggle(index, 1, 'sibling-close', on); toggle(index, -2, 'sibling-far', on); toggle(index, 2, 'sibling-far', on); };
    item.addEventListener('mouseenter', () => set(true));
    item.addEventListener('mouseleave', () => set(false));
  });
  host.addEventListener('click', e => { if (e.target.closest('[data-dock="cadence"]')) document.dispatchEvent(new CustomEvent('cadence:dock')); });
}


/* ---------- the page's bar: the burger and its menu ----------
   .cad_nav-end holds button.cad_nav-burger, nav.cad_nav-menu and the blue button (page markup, styled in the page head).
   The only state is aria-expanded on the burger; the CSS opens the sheet from it. */
function initNav() {
  const end = document.querySelector('.cad_nav-end'), burger = end && end.querySelector('.cad_nav-burger'), menu = end && end.querySelector('.cad_nav-menu');
  if (!burger || !menu) return;
  let width = window.innerWidth;
  const isOpen = () => burger.getAttribute('aria-expanded') === 'true';
  const set = open => burger.setAttribute('aria-expanded', open ? 'true' : 'false');
  burger.addEventListener('click', () => { set(!isOpen()); burger.focus(); });   // Safari doesn't focus a clicked button; the open menu must hold the keyboard
  menu.addEventListener('click', e => { if (e.target.closest('a')) set(false); });   // a link: close, and let it do its own thing
  document.addEventListener('pointerdown', e => { if (isOpen() && !burger.contains(e.target) && !menu.contains(e.target)) set(false); }, true);
  // the focus walks out of the menu (Tab past the last link, Shift-Tab before the burger)
  end.addEventListener('focusout', e => { if (isOpen() && e.relatedTarget && !burger.contains(e.relatedTarget) && !menu.contains(e.relatedTarget)) set(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && isOpen()) { e.preventDefault(); set(false); if (menu.contains(document.activeElement)) burger.focus(); } }, true);
  // a new width can swap the layout; a phone's address bar only changes the height, and that must not close it
  window.addEventListener('resize', () => { if (window.innerWidth === width) return; width = window.innerWidth; set(false); });
}

function start() {
  initNav();
  const hosts = document.querySelectorAll('[data-cadence-demo]'), shows = document.querySelectorAll('[data-cadence-show]'), docks = document.querySelectorAll('[data-cadence-dock]');
  if (!hosts.length && !shows.length && !docks.length) return;
  injectCSS();
  docks.forEach(buildDock);
  hosts.forEach(build);
  shows.forEach(h => (h.dataset.cadenceShow === 'insights' ? buildShow : buildVignette)(h));
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
