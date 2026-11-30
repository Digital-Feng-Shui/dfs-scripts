/* Cadence (/cadence): the hero demo. One module, loaded only on that page (page head code):
   <script type="module" src="https://cdn.jsdelivr.net/gh/Digital-Feng-Shui/dfs-scripts@cadence-v0.1.0/cadence/demo.min.js"></script>

   [data-cadence-demo]: an empty Webflow div. This fills it with Cadence's panel as the app draws it (DFS/timer:
   Theme.swift for the colours, TimerView / TodoPane / Overview for the sizes): the timer, then To do sliding out from
   behind its handle, then Insights with its columns growing in. Like the app, tab walks the panes (to do, insights,
   close): here the tab keycap, the handles and the × buttons do it. Space (the keycap or the square button) stops and
   starts the clock. In Insights, Week / Month / Year and ‹ › work, and a column under the pointer splits into its
   projects.

   Sizes: everything is drawn in "u", one point of the app. Wide (the box is 900px or more) = the three panes side by
   side, 1240u in all; narrower = one pane at a time, the next one coming in from the right, with a switch underneath.
   Day and night follow the site (html.dfs-night), with the app's own light and dark colours.
   It plays once when it comes into view; the clock and the breathing row only run while it's on screen.
   All names, to-dos and hours are made up (Rim's real projects never go on the page). */

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const HERE = new URL('.', import.meta.url).href;

/* ---------- sample data ---------- */

const PROJECTS = [
  { key: 'dfs', name: 'Digital Feng Shui', tag: 'DFS' },
  { key: 'cw', name: 'Client work', tag: 'CW' },
  { key: 'adm', name: 'Admin', tag: 'ADM' },
  { key: 'lea', name: 'Learning', tag: 'LEA' },
];
const P = Object.fromEntries(PROJECTS.map(p => [p.key, p]));
const TASK = 'Write the script for lesson 3';
// stage: doing | waiting | next | later; priority: 4 urgent, 3 high, 2 medium, 1 low
const TODOS = [
  ['doing', TASK, 4], ['doing', 'Test the new onboarding', 3], ['doing', 'Finish module 2', 2],
  ['waiting', 'Feedback on the landing page', 2],
  ['next', 'Plan the beta test', 3], ['next', 'Draft the launch email', 3], ['next', 'Update the pricing page', 3],
  ['later', 'Record the intro video', 2], ['later', 'Tidy the lesson notes', 2], ['later', 'Write the welcome email', 1],
];
const STAGES = [['doing', 'Doing', 3], ['waiting', 'Waiting', 1], ['next', 'To do', 3], ['later', 'Backlog', 12]];
const TODAY = { dfs: 190, cw: 125, adm: 25 };   // minutes, before the running hour

/* ---------- time ---------- */

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const midnight = d => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const dayNumber = d => Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
const monday = d => addDays(d, -((d.getDay() + 6) % 7));
const NOW = new Date(), TODAY0 = midnight(NOW);
function isoWeek(d) {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const wd = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - wd);
  return Math.ceil(((t - Date.UTC(t.getUTCFullYear(), 0, 1)) / 864e5 + 1) / 7);
}
// "1h 20m", "45m", "3h" (Format.hours)
function hm(min) { min = Math.max(0, Math.round(min)); const h = Math.floor(min / 60), m = min % 60; return h === 0 ? m + 'm' : m === 0 ? h + 'h' : h + 'h ' + m + 'm'; }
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
  else if (n < dayNumber(TODAY0)) {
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
  donut: svg(12, '<circle cx="6" cy="6" r="4.2" stroke="currentColor" stroke-width="1.2"/><path d="M6 3.4V6l1.8 1.2" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/>'),
  bars: svg(12, '<rect x="1.5" y="6" width="2.4" height="4.5" rx=".5" fill="currentColor"/><rect x="4.8" y="3.5" width="2.4" height="7" rx=".5" fill="currentColor"/><rect x="8.1" y="1.5" width="2.4" height="9" rx=".5" fill="currentColor"/>'),
};
// A stage's diamond (StageIcon): Doing half filled in blue, Waiting violet with a dot, To do an outline, Backlog dashed
const DIA = 'M7 1.4L12.6 7 7 12.6 1.4 7z';
function stageIcon(stage) {
  const s = 'stroke-width="1.4" stroke-linejoin="round"';
  const body = stage === 'doing' ? `<path d="M1.4 7h11.2L7 12.6z" fill="var(--calm)"/><path d="${DIA}" stroke="var(--calm)" ${s}/>`
    : stage === 'waiting' ? `<path d="${DIA}" stroke="var(--p-violet)" ${s}/><circle cx="7" cy="7" r="1.7" fill="var(--p-violet)"/>`
    : stage === 'later' ? `<path d="${DIA}" stroke="var(--soft)" ${s} stroke-dasharray="2 1.8"/>`
    : `<path d="${DIA}" stroke="var(--soft)" ${s}/>`;
  return svg(14, body, 'cd-stage-i');
}
// Priority (PriorityIcon): three small diamonds, as many filled as it matters; all three vermilion for urgent
function priorityIcon(p) {
  const filled = p >= 3 ? 3 : p, tint = p === 4 ? 'var(--p-vermilion)' : 'var(--soft)';
  let out = '';
  for (let i = 0; i < 3; i++) out += i < filled ? `<path d="M${3.5 + i * 9} 0.5l3 3-3 3-3-3z" fill="${tint}"/>` : `<path d="M${3.5 + i * 9} 1l2.5 2.5-2.5 2.5-2.5-2.5z" stroke="${tint}" stroke-opacity=".6"/>`;
  return `<svg class="cd-prio" viewBox="0 0 25 7" fill="none" aria-hidden="true">${out}</svg>`;
}
const dia = (size, cls = '', inner = '') => `<span class="cd-dia ${cls}" style="--s:${size}">${inner ? `<b>${inner}</b>` : ''}</span>`;
const key = (label, act) => act ? `<button type="button" class="cd-key is-live" data-act="${act}" aria-label="${label}">${label === 'del' ? ICON.back : label}</button>` : `<span class="cd-key">${label === 'del' ? ICON.back : label}</span>`;

/* ---------- the panes ---------- */

function timerPane() {
  return `<div class="cd-pane cd-timer">
  <div class="cd-thead">
    <div class="cd-row1"><div class="cd-clock" data-clock>1:02:41</div><span class="cd-sq cd-cog">${ICON.cog}</span></div>
    <div class="cd-hints" data-hints></div>
    <div class="cd-row3">
      <div class="cd-field p-dfs"><span class="cd-proj">${dia(12)}<span class="cd-proj-name">${P.dfs.name}</span>${ICON.down}</span><i class="cd-vr"></i><span class="cd-task">${TASK}</span></div>
      <button type="button" class="cd-go p-dfs" data-act="space" data-go aria-label="Stop the clock">${ICON.stop}</button>
    </div>
  </div>
  <div class="cd-hr"></div>
  <div class="cd-list" data-list></div>
</div>`;
}

// The last three days with time, each grouped per project (first start to last stop, like the app's list)
function listDays() {
  const days = [];
  for (let back = 0; days.length < 3 && back < 12; back++) {
    const d = addDays(TODAY0, -back), parts = dayParts(d);
    if (!sum(parts)) continue;
    const r = rng(dayNumber(d) + 7), order = Object.keys(parts);
    let at = 520 + Math.round(r() * 8) * 5;   // from about 08:40
    const rows = order.map(k => {
      const count = k === 'adm' ? 1 : 1 + Math.floor(r() * 3), pause = count > 1 ? 10 + Math.round(r() * 5) * 5 : 0;
      const row = { key: k, min: parts[k], count, from: at, to: at + parts[k] + pause };
      at = row.to + (r() < 0.5 ? 0 : 15 + Math.round(r() * 6) * 5);
      return row;
    });
    const label = back === 0 ? 'Today' : back === 1 ? 'Yesterday' : `${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)}`;
    days.push({ label, rows, today: back === 0 });
  }
  return days;
}
function listHTML(days) {
  return days.map(day => `<div class="cd-day"><div class="cd-day-h"><span>${day.label}</span><span${day.today ? ' data-today-total' : ''}>${hm(day.rows.reduce((a, r) => a + r.min, 0))}</span></div>
  <div class="cd-card">${day.rows.map(r => `<div class="cd-entry p-${r.key}"${day.today && r.key === 'dfs' ? ' data-today-dfs' : ''}><span class="cd-lead">${dia(28, '', r.count)}</span><span class="cd-entry-t"><span>${P[r.key].name}</span><small>${hhmm(r.from)} – ${hhmm(r.to)}</small></span><span class="cd-entry-d">${hm(r.min)}</span></div>`).join('')}</div></div>`).join('');
}

function todoPane() {
  const chips = `<span class="cd-chip is-all">All</span>` + PROJECTS.map((p, i) => `<span class="cd-chip p-${p.key}${i === 0 ? ' is-on' : ''}"><span class="cd-tag">${p.tag}</span>${i === 0 ? `<span>${p.name}</span>` : ''}</span>`).join('') + `<span class="cd-chip is-plus">${ICON.plus}</span>`;
  const sections = STAGES.map(([stage, title, count]) => `<div class="cd-sec"><div class="cd-sec-h">${stageIcon(stage)}<span>${title}</span><span class="cd-soft">${count}</span></div>
  <div class="cd-card">${TODOS.filter(t => t[0] === stage).map(t => `<div class="cd-todo${t[1] === TASK ? ' is-current' : ''}"><span class="cd-lead">${stageIcon(stage)}</span><span class="cd-todo-t">${t[1]}</span>${priorityIcon(t[2])}</div>`).join('')}</div></div>`).join('');
  return `<div class="cd-pane cd-todos">
  <div class="cd-head"><span class="cd-title">To do</span><i class="cd-grow"></i><span class="cd-ghost">+ New ${key('c')}</span><button type="button" class="cd-sq" data-act="close-todo" aria-label="Close To do">${ICON.x}</button></div>
  <div class="cd-chips">${chips}</div>
  <div class="cd-secs">${sections}</div>
</div>`;
}

function insightsPane() {
  return `<div class="cd-pane cd-ins" data-ins>
  <div class="cd-head"><span class="cd-title">Insights</span><i class="cd-grow"></i>
    <div class="cd-seg" data-seg><i class="cd-seg-pill"></i>${['Days', 'Week', 'Month', 'Year'].map(t => `<button type="button" data-tab="${t.toLowerCase()}"${t === 'Days' ? ' tabindex="-1" aria-disabled="true"' : ''}>${t}</button>`).join('')}</div>
    <button type="button" class="cd-sq" data-act="close-ins" aria-label="Close Insights">${ICON.x}</button></div>
  <div class="cd-range"><button type="button" class="cd-sq" data-step="-1" aria-label="Earlier">${ICON.left}</button><span class="cd-range-t" data-range></span><button type="button" class="cd-sq" data-step="1" aria-label="Later">${ICON.right}</button></div>
  <div class="cd-body">
    <div class="cd-tiles"><div class="cd-card cd-tile"><small>Logged</small><span data-logged></span></div><div class="cd-card cd-tile"><small>Daily average</small><span data-average></span></div></div>
    <div class="cd-card cd-chart"><div class="cd-cap" data-unit></div>
      <div class="cd-plotrow"><div class="cd-axis" data-axis></div><div class="cd-plot" data-plot></div></div>
      <div class="cd-xl" data-xl></div><div class="cd-detail" data-detail></div></div>
    <div class="cd-card cd-projects"><div class="cd-cap cd-phead"><span>Projects</span><span class="cd-pswitch"><i>${ICON.donut}</i><i class="is-on">${ICON.bars}</i></span><i class="cd-grow"></i><span data-ptotal></span></div><div class="cd-pbars" data-pbars></div></div>
  </div>
</div>`;
}

/* ---------- Insights: ranges, the chart, the projects ---------- */

// A week, month or year, as the app's TimeRange has them
function rangeOf(kind, d) {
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
      out.push({ parts, days, label: i % 4 === 0 ? 'W' + isoWeek(s) : '', name: `W${isoWeek(s)} · ${s.getDate()} ${MONTHS[s.getMonth()].slice(0, 3)}`, now: s <= NOW && NOW < addDays(s, 7) });
    }
    return out;
  }
  for (let d = r.start; d < r.end; d = addDays(d, 1)) {
    const parts = dayParts(d), i = out.length;
    const label = r.kind === 'week' ? `${DAYS[d.getDay()]}<br>${d.getDate()}` : (d.getDay() === 1 || i === 0 ? String(d.getDate()) : '');
    out.push({ parts, days: sum(parts) ? 1 : 0, label, name: `${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)}`, now: +d === +TODAY0 });
  }
  return out;
}
// Clean whole hours on the axis, four steps at most
function scaleFor(maxMin) {
  const hours = Math.max(1, maxMin / 60);
  const step = [1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 25, 30, 40, 50].find(s => Math.ceil(hours / s) <= 4) || 60;
  const top = Math.ceil(hours / step) * step, ticks = [];
  for (let t = 0; t <= top; t += step) ticks.push(t);
  return { top: top * 60, ticks };
}

function drawRange(host, r, extra) {
  const q = s => host.querySelector(s), list = buckets(r), n = list.length;
  list.forEach(b => { b.total = sum(b.parts); });
  if (extra) { const t = list.find(b => b.now); if (t) { t.parts = { ...t.parts, dfs: (t.parts.dfs || 0) + extra }; t.total += extra; } }
  const total = list.reduce((a, b) => a + b.total, 0), days = list.reduce((a, b) => a + b.days, 0);
  const scale = scaleFor(Math.max(...list.map(b => b.total))), values = n <= 14, inset = n <= 7 ? 7 : n <= 14 ? 4 : n <= 31 ? 2 : 1;
  q('[data-range]').textContent = rangeTitle(r);
  q('[data-logged]').textContent = hm(total);
  q('[data-average]').textContent = hm(days ? total / days : 0);
  q('[data-unit]').textContent = r.kind === 'year' ? 'Per week' : 'Per day';
  q('[data-axis]').innerHTML = scale.ticks.map(t => `<span style="bottom:${t * 60 / scale.top * 100}%">${t}h</span>`).join('');
  const plot = q('[data-plot]');
  plot.style.setProperty('--inset', inset);
  plot.classList.toggle('is-thin', n > 31);
  plot.innerHTML = scale.ticks.map(t => `<i class="cd-grid" style="bottom:${t * 60 / scale.top * 100}%"></i>`).join('') + list.map((b, i) => {
    const h = b.total ? Math.max(1.4, b.total / scale.top * 100) : 0;
    const segs = PROJECTS.filter(p => b.parts[p.key]).map(p => `<i class="cd-seg-p p-${p.key}" style="flex-grow:${b.parts[p.key]}"></i>`).join('');
    return `<div class="cd-col" data-i="${i}" style="--i:${Math.min(i, 40)}">${values && b.total ? `<span class="cd-val" style="bottom:${h}%">${hm(b.total)}</span>` : ''}<div class="cd-bar" style="height:${h}%">${segs}</div></div>`;
  }).join('');
  q('[data-xl]').innerHTML = list.map(b => `<span class="cd-x${b.now ? ' is-now' : ''}"><span>${b.label}</span></span>`).join('');
  q('[data-detail]').innerHTML = '';
  const next = q('[data-step="1"]'), can = stepRange(r, 1).start <= NOW;
  next.disabled = !can;
  // the projects card: one column each, as tall as its share of the biggest
  const per = PROJECTS.map(p => ({ p, min: list.reduce((a, b) => a + (b.parts[p.key] || 0), 0) })).filter(x => x.min).sort((a, b) => b.min - a.min);
  const biggest = per.length ? per[0].min : 1;
  q('[data-ptotal]').textContent = hm(total);
  q('[data-pbars]').innerHTML = per.map((x, i) => {
    const h = Math.max(3, 166 * x.min / biggest), share = `<span class="cd-share"><b>${Math.round(x.min / total * 100) || '<1'}</b>%</span>`;
    return `<div class="cd-pcol p-${x.p.key}" style="--i:${i}">${h >= 46 ? '' : share}<div class="cd-pbar" style="--h:${h}">${h >= 46 ? share : ''}</div></div>`;
  }).join('');
  return list;
}

/* ---------- the demo ---------- */

function build(host) {
  host.innerHTML = `<div class="cd-stage"><div class="cd${reduce ? ' is-still' : ''}" data-level="0" role="group" aria-label="Cadence, shown working: the timer, To do and Insights">
  <div class="cd-panel"><div class="cd-track">
    ${timerPane()}
    <button type="button" class="cd-handle" data-act="handle-1" aria-label="Open To do">${ICON.right}${ICON.left}</button>
    <div class="cd-out"><div class="cd-out-in">
      ${todoPane()}
      <button type="button" class="cd-handle is-second" data-act="handle-2" aria-label="Open Insights">${ICON.right}${ICON.left}</button>
      <div class="cd-inw">${insightsPane()}</div>
    </div></div>
  </div></div>
  <div class="cd-switch" data-switch><i class="cd-seg-pill"></i><button type="button" data-level="0">Timer</button><button type="button" data-level="1">To do</button><button type="button" data-level="2">Insights</button></div>
</div></div>`;

  const root = host.querySelector('.cd'), stage = host.querySelector('.cd-stage'), q = s => root.querySelector(s);
  const ins = q('[data-ins]'), clock = q('[data-clock]'), hints = q('[data-hints]'), go = q('[data-go]');
  const wide = () => stage.clientWidth >= 900;
  const state = { level: 0, running: true, base: 3761, since: Date.now(), tab: 'month', range: firstRange('month'), extra: 0, auto: [], played: false, visible: false };

  // the timer's list, and today's totals
  const days = listDays();
  q('[data-list]').innerHTML = listHTML(days);
  const todayRow = days[0] && days[0].today ? days[0].rows.find(r => r.key === 'dfs') : null;

  /* the panes */
  function setLevel(n) {
    const was = state.level;
    state.level = n;
    root.dataset.level = n;
    root.style.setProperty('--lvl', n);
    q('[data-act="handle-1"]').setAttribute('aria-label', n ? 'Close To do' : 'Open To do');
    q('[data-act="handle-2"]').setAttribute('aria-label', n > 1 ? 'Close Insights' : 'Open Insights');
    root.querySelectorAll('[data-switch] button').forEach(b => b.classList.toggle('is-on', +b.dataset.level === n));
    paintHints();
    if (n === 2 && was !== 2) grow();
  }
  // The columns grow up from the baseline each time Insights opens or its range changes
  function grow() {
    ins.classList.remove('is-grown');
    if (reduce) { ins.classList.add('is-grown'); return; }
    requestAnimationFrame(() => requestAnimationFrame(() => ins.classList.add('is-grown')));
  }
  const tabLabel = () => state.level === 0 ? 'to do' : state.level === 1 ? 'insights' : 'close';
  function paintHints() {
    hints.innerHTML = state.running
      ? `<span class="cd-hint">${key('space', 'space')}stop</span><span class="cd-hint">${key('tab', 'tab')}${tabLabel()}</span>`
      : `<span class="cd-hint">${key('space', 'space')}start</span><span class="cd-hint">${key('del')}change</span><span class="cd-hint">${key('tab', 'tab')}${tabLabel()}</span>`;
  }
  function press(act) {
    const k = hints.querySelector(`[data-act="${act}"]`);
    if (!k || reduce) return;
    k.classList.add('is-down');
    setTimeout(() => k.classList.remove('is-down'), 160);
  }

  /* the clock */
  const seconds = () => state.running ? state.base + Math.floor((Date.now() - state.since) / 1000) : 0;
  let shownClock = '';
  function paintClock() { const t = clockText(seconds()); if (t !== shownClock) { shownClock = t; clock.textContent = t; } }
  let ticking = 0;
  function tick(on) {
    clearInterval(ticking); ticking = 0;
    if (on && state.running) { paintClock(); ticking = setInterval(paintClock, 1000); }
  }
  // Space: stops and saves (the time lands in today's list and in Insights), or starts again from zero
  function toggleClock() {
    if (state.running) {
      const min = Math.floor(seconds() / 60);
      state.running = false;
      if (min && todayRow) {
        todayRow.min += min; todayRow.count += 1; state.extra += min;
        const row = q('[data-today-dfs]');
        if (row) { row.querySelector('.cd-entry-d').textContent = hm(todayRow.min); row.querySelector('.cd-dia b').textContent = todayRow.count; }
        const total = q('[data-today-total]');
        if (total) total.textContent = hm(days[0].rows.reduce((a, r) => a + r.min, 0));
        redraw(false);
      }
    } else { state.running = true; state.base = 0; state.since = Date.now(); }
    root.classList.toggle('is-idle', !state.running);
    go.innerHTML = state.running ? ICON.stop : ICON.play;
    go.setAttribute('aria-label', state.running ? 'Stop the clock' : 'Start the clock');
    paintHints(); paintClock(); tick(state.visible);
  }

  /* Insights */
  let shown = [];
  function redraw(regrow = true) {
    shown = drawRange(ins, state.range, state.extra);
    const i = ['days', 'week', 'month', 'year'].indexOf(state.tab);
    q('[data-seg]').style.setProperty('--at', i);
    q('[data-seg]').querySelectorAll('button').forEach(b => b.classList.toggle('is-on', b.dataset.tab === state.tab));
    if (regrow) grow();
  }
  const plot = q('[data-plot]'), detail = q('[data-detail]');
  let hovered = -1;
  function hover(i) {
    if (i === hovered) return;
    hovered = i;
    plot.querySelectorAll('.cd-col.is-hov').forEach(c => c.classList.remove('is-hov'));
    const b = shown[i];
    if (!b || !b.total) { plot.classList.remove('is-hov'); detail.innerHTML = ''; return; }
    plot.classList.add('is-hov');
    plot.querySelector(`.cd-col[data-i="${i}"]`).classList.add('is-hov');
    const top = PROJECTS.filter(p => b.parts[p.key]).sort((x, y) => b.parts[y.key] - b.parts[x.key]).slice(0, 2);
    detail.innerHTML = `<span>${b.name} · ${hm(b.total)}</span><span class="cd-soft">${top.map(p => `<span class="cd-dot p-${p.key}"></span>${p.name} ${hm(b.parts[p.key])}`).join('<i></i>')}</span>`;
  }
  plot.addEventListener('pointermove', e => { const c = e.target.closest('.cd-col'); hover(c ? +c.dataset.i : -1); });
  plot.addEventListener('pointerleave', () => hover(-1));

  /* clicks: the keys, the handles, the ×, the tabs */
  function stopAuto() { state.auto.forEach(clearTimeout); state.auto = []; }
  function act(name) {
    if (name === 'tab') setLevel(state.level === 2 ? 0 : state.level + 1);
    else if (name === 'space') toggleClock();
    else if (name === 'handle-1' || name === 'close-todo') setLevel(state.level ? 0 : 1);
    else if (name === 'handle-2') setLevel(state.level === 2 ? 1 : 2);
    else if (name === 'close-ins') setLevel(1);
  }
  root.addEventListener('click', e => {
    const t = e.target.closest('[data-act],[data-tab],[data-step],[data-switch] button');
    if (!t || t.disabled) return;
    stopAuto();
    if (t.dataset.act) { act(t.dataset.act); if (t.classList.contains('cd-key')) press(t.dataset.act); }
    else if (t.dataset.tab) { if (t.dataset.tab !== 'days' && t.dataset.tab !== state.tab) { state.tab = t.dataset.tab; state.range = firstRange(state.tab); redraw(); } }
    else if (t.dataset.step) { state.range = stepRange(state.range, +t.dataset.step); redraw(); }
    else setLevel(+t.dataset.level);
  });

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

  redraw(false);
  setLevel(0);
  paintClock();

  new IntersectionObserver(([e]) => {
    state.visible = e.isIntersecting;
    root.classList.toggle('is-off', !state.visible);
    tick(state.visible);
    if (e.intersectionRatio >= 0.35) play();
  }, { threshold: [0, 0.35] }).observe(root);
}

/* ---------- the look ---------- */

// "12u" = 12 points of the app, scaled with the box
const u = css => css.replace(/(-?\d*\.?\d+)u\b/g, 'calc(var(--u)*$1)');

function injectCSS() {
  const s = document.createElement('style');
  s.textContent = `@font-face{font-family:"Space Mono";font-style:normal;font-weight:400;font-display:swap;src:url("${HERE}SpaceMono-Regular.woff2") format("woff2")}` + u(`
.cd-stage{container-type:inline-size;width:100%}
.cd{--u:min(1px,calc(100cqw/1240));--calm:#1a97d7;--sand:#f1ede3;--card:#fbf7ef;--ink:#3d3a36;--soft:#7d776f;--line:#dfd5ca;--bar:#5e5a55;--seg:#e6ddd2;--pill:#fbf7ef;
  --p-vermilion:#e9502e;--p-mint:#1c9e83;--p-violet:#7b52de;--p-sky:#2a9fd6;--p-marigold:#e5a532;--shade:rgba(61,58,54,.4);
  display:flex;flex-direction:column;align-items:center;font-family:"Space Mono",ui-monospace,Menlo,monospace;font-size:12u;line-height:1.48;letter-spacing:0;font-weight:400;color:var(--ink);text-align:left;-webkit-font-smoothing:antialiased;-webkit-user-select:none;user-select:none;cursor:default}
html.dfs-night .cd{--calm:#1dabfa;--sand:#1e1c1a;--card:#292724;--ink:#fbf7ef;--soft:#b3aca2;--line:#3d3a36;--bar:#e6e0d6;--seg:#1a1816;--pill:#4a4640;
  --p-vermilion:#ec5a36;--p-mint:#22a288;--p-violet:#9270ee;--p-sky:#2c9dd4;--p-marigold:#be891f;--shade:rgba(0,0,0,.6)}
.cd *,.cd *::before,.cd *::after{box-sizing:border-box}
:where(.cd) button{all:unset;box-sizing:border-box;cursor:pointer}
.cd button:focus-visible{outline:2px solid var(--calm);outline-offset:1px}
.cd small{font-size:inherit}
.cd .p-dfs{--c:var(--p-sky);--on:#141b4d}.cd .p-cw{--c:var(--p-mint);--on:#073b30}.cd .p-adm{--c:var(--p-marigold);--on:#4a0b26}.cd .p-lea{--c:var(--p-violet);--on:#c6f5e6}
.cd-i{display:block;width:12u;height:12u;flex:none}
.cd-soft{color:var(--soft)}
.cd-grow{flex:1 1 0}

.cd-panel{height:600u;border-radius:10u;background:var(--sand);overflow:hidden;box-shadow:0 0 0 1px var(--line),0 44u 80u -44u var(--shade);opacity:0;transform:translateY(-16u) scale(.985);transition:opacity .25s,transform .55s cubic-bezier(.34,1.56,.64,1)}
.cd.is-in .cd-panel{opacity:1;transform:none}
.cd-track{display:flex;height:100%}
.cd-pane{flex:none;width:392u;height:100%;overflow:hidden;background:var(--sand)}
.cd-out,.cd-inw{display:flex;justify-content:flex-end;flex:none;overflow:hidden;width:0;transition:width .5s cubic-bezier(.3,1.18,.45,1)}
.cd-out-in{display:flex;flex:none}
.cd[data-level="1"] .cd-out{width:424u}.cd[data-level="2"] .cd-out{width:816u}.cd[data-level="2"] .cd-inw{width:392u}
.cd-handle{flex:none;width:32u;height:100%;display:grid!important;place-items:center;background:color-mix(in srgb,var(--card) 50%,transparent);border-left:1px solid var(--line)!important;color:var(--soft)!important;transition:background-color .25s,color .25s}
.cd-handle .cd-i:last-child{display:none}
.cd[data-level="1"] .cd-handle:not(.is-second),.cd[data-level="2"] .cd-handle{border-right:1px solid var(--line)!important}
.cd[data-level="1"] .cd-handle:not(.is-second) .cd-i,.cd[data-level="2"] .cd-handle .cd-i{display:none}
.cd[data-level="1"] .cd-handle:not(.is-second) .cd-i:last-child,.cd[data-level="2"] .cd-handle .cd-i:last-child{display:block}
.cd-switch{display:none}

.cd-card{background:var(--card);border-radius:4u;box-shadow:inset 0 0 0 1px var(--line)}
.cd-sq{flex:none;display:grid!important;place-items:center;width:30u;height:30u;border-radius:4u;background:var(--card)!important;box-shadow:inset 0 0 0 1px var(--line);color:var(--soft)!important}
.cd-sq .cd-i{width:11u;height:11u}
.cd-sq:disabled{opacity:.35;cursor:default}
.cd-key{display:inline-grid!important;place-items:center;min-width:18u;height:17u;padding:0 5u!important;margin-bottom:1.5u;border-radius:4u;background:var(--card)!important;box-shadow:inset 0 0 0 1px var(--line),0 1.5u 0 var(--line);font-size:10u!important;line-height:1;color:var(--ink)!important;transition:transform .1s,box-shadow .1s}
.cd-key .cd-i{width:10u;height:10u}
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
.cd-row3{display:flex;gap:8u}
.cd-field{flex:1 1 0;min-width:0;display:flex;align-items:center;height:38u;background:var(--card);border-radius:4u;box-shadow:inset 0 0 0 1px var(--line)}
.cd-proj{flex:none;display:flex;align-items:center;gap:7u;max-width:180u;padding:0 10u;font-size:13u}
.cd-proj-name{min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.cd-proj .cd-i{width:8u;height:8u;color:var(--soft)}
.cd-vr{flex:none;width:1px;height:20u;background:var(--line)}
.cd-task{flex:1 1 0;min-width:0;padding:0 10u;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.cd-go{flex:none;display:grid!important;place-items:center;width:38u;height:38u;border-radius:4u;background:var(--c)!important;color:var(--on)!important;transition:filter .12s}
.cd-go .cd-i{width:13u;height:13u}
.cd-list{display:flex;flex-direction:column;gap:18u;padding:16u}
.cd-day{display:flex;flex-direction:column;gap:6u}
.cd-day-h{display:flex;justify-content:space-between;padding:0 2u;font-size:10u;color:var(--soft)}
.cd-day-h span:first-child{text-transform:uppercase}
.cd-entry{display:flex;align-items:center;gap:10u;padding:9u 12u;transition:background-color .15s}
.cd-entry+.cd-entry,.cd-todo+.cd-todo{box-shadow:0 -1px 0 var(--line)}
.cd-entry-t{flex:1 1 0;min-width:0;display:flex;flex-direction:column;gap:2u;white-space:nowrap}
.cd-entry-t small{font-size:10u;color:var(--soft)}
.cd-entry-d{flex:none;color:var(--soft)}

.cd-todos{display:flex;flex-direction:column;gap:14u;padding:16u}
.cd-head{display:flex;align-items:center;gap:8u;height:32u}
.cd-title{font-size:13u;text-transform:uppercase;color:var(--soft)}
.cd-ghost{display:flex;align-items:center;gap:7u;height:32u;padding:0 12u;border-radius:4u;background:color-mix(in srgb,var(--soft) 7%,transparent);font-size:11u;color:var(--soft)}
.cd-chips{display:flex;flex-wrap:wrap;gap:6u}
.cd-chip{display:flex;align-items:center;gap:7u;height:26u;padding:0 6u;border-radius:4u;box-shadow:inset 0 0 0 1px var(--line);font-size:11u;color:var(--soft);white-space:nowrap}
.cd-chip.is-all{padding:0 10u}
.cd-chip.is-on{padding:0 10u;background:var(--card);color:var(--ink);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--soft) 40%,transparent)}
.cd-chip.is-plus{width:26u;justify-content:center;padding:0}
.cd-chip .cd-i{width:10u;height:10u}
.cd-tag{display:grid;place-items:center;height:17u;padding:0 5u;border-radius:3u;background:color-mix(in srgb,var(--c) 14%,transparent);color:color-mix(in srgb,var(--c) 90%,#000);font-size:9u;line-height:1;letter-spacing:.6u}
html.dfs-night .cd-tag{color:color-mix(in srgb,var(--c) 92%,#fff)}
.cd-secs{display:flex;flex-direction:column;gap:16u}
.cd-sec{display:flex;flex-direction:column;gap:6u}
.cd-sec-h{display:flex;align-items:center;gap:8u;padding:0 2u;font-size:11u}
.cd-stage-i{width:14u;height:14u}
.cd-sec-h .cd-stage-i{width:13u;height:13u}
.cd-todo{position:relative;display:flex;align-items:center;gap:10u;min-height:38u;padding:0 12u;transition:background-color .12s}
.cd-todo-t{flex:1 1 0;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.cd-prio{flex:none;width:25u;height:7u}
.cd-todo.is-current{background:color-mix(in srgb,var(--calm) 9%,transparent);border-radius:4u}
.cd-todo.is-current::after{content:"";position:absolute;inset:1u;border-radius:4u;border:1.5u solid var(--calm);opacity:.95;animation:cd-breathe 3.6s ease-in-out infinite}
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
.cd-body{display:flex;flex-direction:column;gap:14u;padding-top:2u}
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
.cd-ins.is-grown .cd-bar{transform:none}
.cd-bar{background:var(--bar)}
.cd-seg-p{flex:1 0 0}
.cd-col.is-hov .cd-bar{gap:1px;background:none}
.cd-col.is-hov .cd-seg-p{background:var(--c)}
.cd-plot.is-hov .cd-col:not(.is-hov){opacity:.4}
.cd-val{position:absolute;left:50%;margin-bottom:4u;font-size:9u;line-height:1;color:var(--soft);white-space:nowrap;transform:translateX(-50%);opacity:0;transition:opacity .4s .5s}
.cd-ins.is-grown .cd-val{opacity:1}
.cd-xl{display:flex;height:26u;margin-left:30u}
.cd-x{position:relative;flex:1 1 0;min-width:0}
.cd-x span{position:absolute;left:50%;top:0;transform:translateX(-50%);font-size:9u;line-height:1.35;color:var(--soft);white-space:nowrap;text-align:center}
.cd-x.is-now span{color:var(--ink)}
.cd-detail{display:flex;flex-direction:column;gap:4u;height:34u;font-size:10u;line-height:1.4;white-space:nowrap;overflow:hidden}
.cd-detail>span{display:flex;align-items:center}
.cd-detail i{width:10u}
.cd-dot{flex:none;width:7u;height:7u;margin-right:5u;border-radius:2u;background:var(--c)}
.cd-projects{display:flex;flex-direction:column;gap:12u;padding:14u}
.cd-phead{display:flex;align-items:center;gap:10u}
.cd-pswitch{display:flex;gap:2u;padding:2u;border-radius:4u;background:color-mix(in srgb,var(--line) 50%,transparent)}
.cd-pswitch i{display:grid;place-items:center;width:24u;height:20u;border-radius:3u}
.cd-pswitch i.is-on{background:var(--card);color:var(--ink)}
.cd-pswitch .cd-i{width:11u;height:11u}
.cd-pbars{display:flex;align-items:flex-end;gap:8u;height:200u;padding-top:6u}
.cd-pcol{flex:1 1 0;min-width:0;display:flex;flex-direction:column;align-items:stretch;gap:6u}
.cd-pbar{height:calc(var(--u)*var(--h));border-radius:4u 4u 0 0;background:var(--c);color:var(--on);text-align:center;padding-top:12u;transform:scaleY(0);transform-origin:50% 100%;transition:transform .7s cubic-bezier(.3,1.14,.45,1) calc(var(--i)*50ms)}
.cd-ins.is-grown .cd-pbar{transform:none}
.cd-share{display:block;font-size:10u;line-height:1.2;text-align:center}
.cd-share b{font-weight:400;font-size:22u}
.cd-pcol>.cd-share{color:var(--c)}

@media (hover:hover){
  .cd-handle:hover{background:color-mix(in srgb,var(--calm) 7%,var(--sand));color:var(--calm)!important}
  .cd-sq:not(:disabled):hover{color:var(--ink)!important}
  .cd-cog:hover .cd-i{transform:rotate(90deg)}
  .cd-key.is-live:hover{box-shadow:inset 0 0 0 1px var(--calm),0 1.5u 0 var(--line)}
  .cd-go:hover{filter:brightness(.94)}
  .cd-entry:hover{background:color-mix(in srgb,var(--c) 8%,transparent)}
  .cd-todo:not(.is-current):hover{background:color-mix(in srgb,var(--calm) 6%,transparent)}
  .cd-seg button:not([aria-disabled]):hover{color:var(--ink)!important}
}

/* narrower than three panes fit: one at a time, the next one from the right */
@container (max-width:899px){
  .cd{--u:min(1px,calc(100cqw/392))}
  .cd-panel{width:392u}
  .cd-track{width:max-content;transform:translateX(calc(var(--lvl,0)*-392u));transition:transform .6s cubic-bezier(.33,1,.68,1)}
  .cd-handle{display:none!important}
  .cd .cd-out,.cd .cd-inw{width:auto!important;overflow:visible;transition:none}
  .cd-switch{display:flex;margin-top:16u}
  .cd-switch button{width:92u;height:30u}
  .cd-switch .cd-seg-pill{width:92u;height:30u;transform:translateX(calc(var(--lvl,0)*94u))}
}

.cd.is-off *,.cd.is-off *::before,.cd.is-off *::after{animation-play-state:paused!important}
.cd.is-still,.cd.is-still *,.cd.is-still *::before,.cd.is-still *::after{transition:none!important;animation:none!important}
`);
  document.head.append(s);
}

function start() {
  const hosts = document.querySelectorAll('[data-cadence-demo]');
  if (!hosts.length) return;
  injectCSS();
  hosts.forEach(build);
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
