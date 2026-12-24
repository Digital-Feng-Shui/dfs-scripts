// Course progress saving, without network: node tests/course-save.check.mjs main.js (13 checks; v1.7.187 failed 6 of the first 8)
import { readFileSync } from 'node:fs';
const src = readFileSync(process.argv[2], 'utf8');
const a = src.indexOf("    // Function to load member's progress from Memberstack"), b = src.indexOf('    // [data-go-lesson=', a);
const code = src.slice(a, b).replace('const SAVE_WAIT = 10000;', 'const SAVE_WAIT = 50;');
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
let fails = 0; const ok = (n, x) => { console.log(x ? 'ok   ' : 'FAIL ', n); if (!x) { fails++; process.exitCode = 1; } };
// store: {data}; ms options: hangOnce (first update never answers until released), loadFails, emptyRead
function page(store, opt = {}) {
  let updates = 0, reads = 0, release;
  const ms = {
    getMemberJSON: async () => { reads++; await 0;
      if (opt.loadFails && reads === 1) throw new Error('offline');
      if (opt.slowFirstRead && reads === 1) await sleep(opt.slowFirstRead);
      if (opt.emptyReadAt === reads) return { data: {} };
      return { data: structuredClone(store.data) }; },
    updateMemberJSON: async ({ json }) => { updates++;
      if (opt.hangFirst && updates === 1) { const snap = structuredClone(json); await new Promise(r => release = r); store.data = snap; return; }
      await sleep(2); store.data = structuredClone(json); },
  };
  const lessons = ['a', 'b', 'c', 'd'].map(id => ({ id, complete: false }));
  const ui = {};
  const f = new Function('window', 'lessons', 'currentCourse', 'updateLessonUI', 'updateProgress', 'console', 'navigator',
    code + '\nreturn { loadMemberProgress, saveVisit, saveMemberProgress };')(
    { $memberstackDom: ms }, lessons, 'fundamentals-v2', (id, c) => { ui[id] = c; }, () => {}, { error() {}, warn() {} }, opt.navigator);
  const tick = (id) => { lessons.find(l => l.id === id).complete = true; return f.saveMemberProgress(); };
  return { f, lessons, tick, ui, updates: () => updates, release: () => release && release() };
}
const v2 = (st) => (st.data.courses || {})['fundamentals-v2'] || {};
const ticked = (st) => (v2(st).lessons || []).filter(l => l.complete).map(l => l.id).join('');

// 1. A save that never answers doesn't swallow the ticks after it
let st = { data: { courses: { 'fundamentals-v2': { lessons: [] } } } };
let p = page(st, { hangFirst: true });
await p.f.loadMemberProgress();
p.tick('a'); p.tick('b'); p.tick('c'); p.tick('d');
await sleep(400);
ok('1. first save hangs: b, c and d still saved', ticked(st) === 'abcd');
p.release(); await sleep(150); // the hung one lands late with only "a"
ok('1. the late save is repaired with the full list', ticked(st) === 'abcd');

// 2. Ticking while progress failed to load keeps the earlier ticks
st = { data: { courses: { 'fundamentals-v2': { lessons: [{ id: 'a', complete: true }, { id: 'b', complete: true }] } } } };
p = page(st, { loadFails: true });
await p.f.loadMemberProgress();
await p.tick('c'); await sleep(20);
ok('2. load failed, then a tick: a and b kept, c added', ticked(st) === 'abc');
ok('2. the page shows the saved ticks too', p.ui.a === true && p.ui.b === true && p.ui.c === true);

// 2b. Ticking while progress is still loading
st = { data: { courses: { 'fundamentals-v2': { lessons: [{ id: 'a', complete: true }] } } } };
p = page(st, { slowFirstRead: 40 });
const loading = p.f.loadMemberProgress();
await p.tick('d'); await loading; await sleep(20);
ok('2b. tick while still loading: a kept, d added', ticked(st) === 'ad');
ok('2b. the late load does not undo the tick on the page', p.lessons.find(l => l.id === 'd').complete === true);

// 3. One empty answer never wipes the other courses
st = { data: { x: 1, courses: { fundamentals: { lessons: [{ id: 'z', complete: true }] }, 'fundamentals-v2': { lessons: [] } } } };
p = page(st, { emptyReadAt: 2 });
if (await p.f.loadMemberProgress()) p.f.saveVisit();
await sleep(20);
ok('3. empty fresh read: nothing written, the old course stays', p.updates() === 0 && st.data.courses.fundamentals.lessons.length === 1);

// 4. With a browser lock, saves go through it
const held = [];
const navigator = { locks: { request: async (name, cb) => { held.push(name); return cb(); } } };
st = { data: { courses: {} } }; p = page(st, { navigator });
await p.f.loadMemberProgress(); await p.tick('a'); await sleep(10);
ok('4. the save took the dfs-member-json lock', held[0] === 'dfs-member-json' && ticked(st) === 'a');

// 5. Two open tabs, minutes apart: neither undoes the other's ticks
st = { data: { courses: { 'fundamentals-v2': { lessons: [] } } } };
const A = page(st), B = page(st);
await A.f.loadMemberProgress(); await B.f.loadMemberProgress();
await A.tick('a'); await sleep(20);
await B.tick('b'); await sleep(20);
ok('5. tick a in tab A, later b in tab B: both saved', ticked(st) === 'ab');
ok('5. tab B now shows a as ticked too', B.ui.a === true);
B.lessons.find(l => l.id === 'b').complete = false; await B.f.saveMemberProgress(); await sleep(20);
await A.tick('c'); await sleep(20);
ok('5. un-tick b in B, then tick c in A: b stays un-ticked', ticked(st) === 'ac');

// 6. Two quick clicks on the same lesson, before the first save is done: the last click counts
const set = (pg, id, v) => { pg.lessons.find(l => l.id === id).complete = v; return pg.f.saveMemberProgress(); };
st = { data: { courses: { 'fundamentals-v2': { lessons: [] } } } }; p = page(st);
await p.f.loadMemberProgress(); set(p, 'a', true); set(p, 'a', false); await sleep(40);
ok('6. tick a, un-tick a at once: a saved as not ticked', ticked(st) === '' && p.lessons[0].complete === false);
st = { data: { courses: { 'fundamentals-v2': { lessons: [{ id: 'a', complete: true }] } } } }; p = page(st);
await p.f.loadMemberProgress(); set(p, 'a', false); set(p, 'a', true); await sleep(40);
ok('6. un-tick a, tick a at once: a saved as ticked', ticked(st) === 'a' && p.lessons[0].complete === true);
console.log(fails ? fails + ' failed' : 'all passed');
