/* =========================================================
   home-v2 — the New Home V2 test page (/new-home-v2), Rim's place to experiment (17 Dec 2026).
   A copy of dive/dive.js at dive-v0.9.36 (New Home V1 stays on that tag, untouched). Once V2 settles, the two get
   merged again.

   <script type="module" src="https://cdn.jsdelivr.net/gh/Digital-Feng-Shui/dfs-scripts@home-v2-v0.6.1/home-v2/dive.min.js"></script>

   What's different from V1:
     - no bottom nav: the Continue box no longer turns into a menu; it fades out at the closing sentence
     - the site's own top bar (Navbar component, with the Site Menu) drops in from the top at the closing sentence,
       (Rim likes how it drops in). Past the dive it tucks away while you read down and comes back as soon as you
       scroll up (after a grace of one screen, so the drop-in is seen). Scrolling back up into the dive, it goes away
     - v0.2.0 (17 Dec): the side lines no longer come in with the bar (Rim: "the sidelines didn't need to appear")
     - v0.3.0 (17 Dec): the whole page again (Rim: "I don't mind you copying the whole page"): mission, our
       solutions (its demos from dive/solutions.js, unchanged) and the rest, as on V1; the side lines start at
       Our Solutions, as on V1
     - v0.4.0 (17 Dec): the mission's disc of dots is a glittery pixel Earth (see initMission; its map: globe-map.js)
     - v0.5.0 (17 Dec): what we stand for is a sheet of the normal site (grid, dashed lines, side lines) that slides over the
       time story and off over the world; the dithers draw one pixel per square (see lean), and the pixel grids only
       redraw when something changes
     - v0.5.1 (18 Dec): the sheet's two pictures run their story over a longer stretch (the blue state lands near the
       top of the screen); a line break set in Webflow is kept in the big lines and their notes (see brLines), and
       the sheet's heading keeps one sentence per line on phones too
     - v0.6.0 (18 Dec): the tools (Tinko, Rhythms, Cadence) share one row and are picked from a Dock with only our
       own apps in it (see initTools); Cadence's demo from /cadence joins, loaded when it is opened
     - v0.6.1 (18 Dec): Cadence's whole demo fits the Rhythms window's box (laid out wide, scaled down); the three
       rows share one height on desktop; a row sliding in no longer makes the page scroll sideways

   Webflow structure: as dive/dive.js (see there), plus
     .navbar_component           the Navbar component, first in .page-wrapper (sticky; here it takes no space)
   ========================================================= */

import { ShaderMount, ditheringFragmentShader, getShaderColorFromString as col } from 'https://cdn.jsdelivr.net/npm/@paper-design/shaders@0.0.81/+esm';

/* the arrival (see init): the heavier parts (sound, the solutions demos, the time story's dither) wait until the
   opening has come together, so they don't stall it */
let arrive;
const arrived = new Promise(r => { arrive = r; });
const idle = f => (window.requestIdleCallback ? requestIdleCallback(f, { timeout: 1500 }) : setTimeout(f, 200));
/* Paper's dithering with a reveal, for the arrival: a dot comes in when its tone passes the dither threshold, so with the
   tone scaled by u_reveal the dots arrive in the dither's own order (darkest first) and every frame stays crisp two-colour
   pixels, never the greys of an opacity fade. u_spread is a frontier (in 1000s of CSS px from the middle: GPUs often run
   this shader at half precision, where a distance in pixels squared overflows) with a soft edge (u_edge) inside which
   the tones develop; u_reveal 1 and a far frontier = Paper's shader exactly. */
const RES = 'float res = step(.5, shape + dithering);';
const revealShader = ditheringFragmentShader.includes(RES) && ditheringFragmentShader.includes('uniform float u_type;')
  ? ditheringFragmentShader
    .replace('uniform float u_type;', 'uniform float u_type;\nuniform float u_reveal;\nuniform float u_spread;\nuniform float u_edge;')
    .replace(RES, 'float far = length(canvasPixelizedUV / (u_pixelRatio * 1000.));\n  float local = clamp((u_spread - far) / max(u_edge, .001), 0., 1.);\n  float res = step(.5, shape * u_reveal * local + dithering);')
  : null;
const FAR = 100;   // 100,000 px: everything
/* a dither is made of squares of u_pxSize CSS pixels, so the canvas only needs one pixel per square (ratio 1 / u_pxSize);
   CSS scales it up without smoothing. Same picture, 16 times fewer pixels to draw on a retina screen (17 Dec 2026: four
   full-screen retina canvases kept each other waiting on the graphics card, felt as stutter). */
const area = (host, ratio) => Math.max(1, host.clientWidth * host.clientHeight * ratio * ratio);
function lean(mount, host, ratio) {
  mount.canvasElement.style.imageRendering = 'pixelated';
  const set = r => { if (r) ratio = r; mount.setMaxPixelCount(area(host, ratio)); };
  new ResizeObserver(() => set()).observe(host);
  return set;
}
// loaded as dive.min.js (jsDelivr minifies on request), its own parts come minified too
const MIN = import.meta.url.includes('.min.js') ? '.min' : '';

// a line break set in Webflow (shift + enter, or a new line in the text) is kept: each part gets its own line
const brLines = node => { const c = node.cloneNode(true); c.querySelectorAll('br').forEach(b => b.replaceWith('\n')); return c.textContent.split('\n').map(r => r.replace(/\s+/g, ' ').trim()).filter(Boolean); };
const root = document.querySelector('[data-dive]');
if (root) init(root); else arrive();
const timeRoot = document.querySelector('[data-time]');
if (timeRoot) initTime(timeRoot);
const standRoot = document.querySelector('[data-stand]');
if (standRoot) initStand(standRoot);
const missionRoot = document.querySelector('[data-mission]');
if (missionRoot) initMission(missionRoot);
const solRoot = document.querySelector('[data-sol]');
if (solRoot) initSol(solRoot);
pauseOffscreen('section');

/* sound: Timer's rule, sound means something answered you (sound/sound.js; off until the visitor turns it on).
   Mostly hover (Rim: you don't click often, and a click is usually a link): point = soft tick on hover,
   do = soft tick on hover and the press on click. The time story's clear ticks come from initTime. */
const SOUNDS = {
  '[data-dive-cue], .dfs-night-toggle, [data-sound-toggle]': 'point',
  '.sol_link, .cnb_option, .lesson-complete_overlay, [data-player-control], .c_item, [data-accordion-toggle]': 'point',
  '.rhythms-app_icon-btn, .rhythms-app_add-time, .rhythms-app_set-link, .rhythms-app_kind': 'point',
  '.journal_card, .foot_brand, .foot_link, .foot_social, .foot_base-link, .foot_cell.is-login': 'point',
  '.close_door, .close_submit, .found_play, .rhythms-app_save, [data-tk], .tk-reset': 'do',
};
// no ambience for now: Rim didn't like the wind (18 Oct); a bed that follows the sections is being explored
arrived.then(() => import(`../sound/sound${MIN}.js`)).then(() => window.dfsSound && window.dfsSound.map(SOUNDS)).catch(e => console.warn('[sound] did not load', e));

function init(root) {
  const q = sel => root.querySelector(sel);
  const el = {
    sticky: q('[data-dive-sticky]'), canvas: q('[data-dive-canvas]'), fade: q('[data-dive-fade]'),
    logo: q('[data-dive-logo]'), title: q('[data-dive-title]'), end: q('[data-dive-end]'), end2: q('[data-dive-end2]'),
    cue: q('[data-dive-cue]'),
  };
  if (!el.sticky || !el.canvas) { arrive(); return; }

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const num = (name, def) => { const v = parseFloat(root.dataset[name]); return Number.isFinite(v) ? v : def; };
  const S = {
    zoom: num('zoom', 2.4), spin: num('spin', 420), px: num('pixel', 2), pxGrow: num('pixelGrow', 2),
    scale0: num('startZoom', .9), speed: num('speed', .5), fade: num('fade', .42),
    titleIn: num('titleIn', .1), wordStep: num('wordStep', 70),
    type: { random: 1, '2x2': 2, '4x4': 3, '8x8': 4 }[root.dataset.pattern] || 3,
    logo: root.dataset.logo || 'keeper',
  };
  const PAL = {
    night: { back: '#0e1628', front: '#5f719c', text: '#f1ede2', accent: '#1dabfa', end: '#05070d', endText: '#f1ede2',
             glass: 'rgba(14,22,40,.42)', glassHover: 'rgba(14,22,40,.62)', glassHi: 'rgba(255,255,255,.07)',
             navBg: 'rgba(14,22,40,.82)', navLine: 'rgba(241,237,226,.14)' },
    day:   { back: '#f1ede2', front: '#3d3a35', text: '#3d3a35', accent: '#0297db', end: '#f1ede2', endText: '#3d3a35',
             glass: 'rgba(241,237,226,.5)', glassHover: 'rgba(241,237,226,.78)', glassHi: 'rgba(255,255,255,.55)',
             navBg: 'rgba(241,237,226,.86)', navLine: 'rgba(61,58,53,.14)' },
  };
  const isNight = () => document.documentElement.classList.contains('dfs-night');

  injectCSS();

  /* ---- shader ---- */
  // the arrival plays when the page opens at the top (see below); then the swirl starts with nothing developed
  const VARIANT = (new URLSearchParams(location.search).get('intro') || 'develop').toLowerCase();
  const atTop = (() => { const r = root.getBoundingClientRect(); return -r.top < 8; })();
  const willArrive = atTop && !reduce && VARIANT !== 'off';
  const sizing = { u_fit: 0, u_scale: 1, u_rotation: 0, u_offsetX: 0, u_offsetY: 0, u_originX: .5, u_originY: .5, u_worldWidth: 0, u_worldHeight: 0 };
  let mount = null, setRatio = null, pxNow = S.px;
  try {
    const p = PAL[isNight() ? 'night' : 'day'];
    const start = willArrive ? { fade: [0, FAR], opacity: [1, FAR] }[VARIANT] || [1, 0] : [1, FAR];
    mount = new ShaderMount(el.canvas, revealShader || ditheringFragmentShader, {
      ...sizing, u_colorBack: col(p.back), u_colorFront: col(p.front), u_shape: 6, u_type: S.type, u_pxSize: S.px, u_scale: S.scale0,
      ...(revealShader ? { u_reveal: start[0], u_spread: start[1], u_edge: .4 } : {}),
    }, undefined, reduce || willArrive ? 0 : S.speed, 0, 1, area(el.canvas, 1 / S.px));
    setRatio = lean(mount, el.canvas, 1 / S.px);   // minPixelRatio 1: Paper's 2 drew a 1x screen at 4x the pixels (audit, 24 Oct); retina unchanged
  } catch (e) { console.warn('[dive] shader did not start', e); }

  /* ---- the star + Keeper tick (ring +45°, inner star -45°, every 4.4 s, Osmo curve) ---- */
  let outer, inner;
  if (el.logo) {
    const STAR = 'M21.127 5.125H26.873V10.876L26.874 10.875L32 16.001L26.874 21.126L26.873 21.125V26.8691H21.126L21.127 26.8701L16.001 31.9961L10.875 26.8701L10.876 26.8691H5.12598V21.126L0 16.001L5.12598 10.875V5.125H10.875L16.001 0L21.127 5.125ZM12.375 12.374H6.625L10.252 16.001L6.63184 19.6201H12.375V25.3701L16.001 21.7451L19.624 25.3672V19.6201H25.3682L21.748 16.001L25.375 12.374H19.624V6.62793L16.001 10.251L12.375 6.625V12.374Z';
    const cut = STAR.indexOf('ZM'), id = 'dive-star-' + Math.random().toString(36).slice(2, 7);
    el.logo.innerHTML = `<svg viewBox="0 0 32 32" role="img" aria-label="Digital Feng Shui"><defs><mask id="${id}" maskUnits="userSpaceOnUse" x="-8" y="-8" width="48" height="48"><path fill="#fff" d="${STAR.slice(0, cut + 1)}"/><path fill="#000" d="M${STAR.slice(cut + 2)}"/></mask></defs><rect x="-8" y="-8" width="48" height="48" fill="currentColor" mask="url(#${id})"/></svg>`;
    [outer, inner] = el.logo.querySelectorAll('mask path');
  }
  const osmo = (() => {
    const x1 = .625, y1 = .05, x2 = 0, y2 = 1;
    const A = (a, b) => 1 - 3 * b + 3 * a, B = (a, b) => 3 * b - 6 * a, C = a => 3 * a;
    const f = (t, a, b) => ((A(a, b) * t + B(a, b)) * t + C(a)) * t, s = (t, a, b) => 3 * A(a, b) * t * t + 2 * B(a, b) * t + C(a);
    return x => { if (x <= 0) return 0; if (x >= 1) return 1; let t = x; for (let i = 0; i < 8; i++) { const d = s(t, x1, x2); if (d < 1e-6) break; t -= (f(t, x1, x2) - x) / d; } return f(t, y1, y2); };
  })();
  let t0 = performance.now();   // the arrival moves it, so a tick lands where the swirl locks
  let logoVisible = true, logoRaf = 0, lastTurns = null;
  // only while the star is there (render() starts it again when you scroll back up), and it only writes when the angle
  // changes: the Keeper tick moves 0.8 s of every 4.4 s (audit, 24 Oct: it rewrote the mask every frame, all page long)
  function tickLogo(now) {
    logoRaf = 0;
    if (!outer || reduce || !logoVisible) return;
    const t = Math.max(0, (now - t0) / 1000);
    const turns = S.logo === 'keeper' ? Math.floor(t / 4.4) + osmo(((t % 4.4) - 3.6) / .8) : S.logo === 'spin' ? t * .12 : 0;
    if (turns !== lastTurns) {
      lastTurns = turns;
      outer.setAttribute('transform', `rotate(${turns * 45} 16 16)`);
      inner.setAttribute('transform', `rotate(${-turns * 45} 16 16)`);
    }
    logoRaf = requestAnimationFrame(tickLogo);
  }
  const wakeLogo = () => { if (!logoRaf && outer && !reduce && logoVisible) logoRaf = requestAnimationFrame(tickLogo); };
  wakeLogo();

  /* ---- words: each word rises out of its own overflow-hidden box ---- */
  function split(node) {
    if (!node) return;
    const words = node.textContent.trim().split(/\s+/).filter(Boolean);
    node.setAttribute('aria-label', words.join(' '));
    node.innerHTML = '<span class="dive-txt" aria-hidden="true">' + words.map((w, i) =>
      `<span class="dive-w"><span class="dive-wi" style="transition-delay:${reduce ? 0 : i * S.wordStep}ms">${w.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</span></span>`).join(' ') + '</span>';
  }
  [el.title, el.end, el.end2].forEach(split);
  document.documentElement.classList.add('dive-ready');
  const setState = (node, state) => {
    if (!node || node.dataset.diveState === state) return;
    node.dataset.diveState = state;
    node.classList.toggle('dive-in', state === 'in');
    node.classList.toggle('dive-out', state === 'out');
  };

  /* ---- colours ---- */
  const hex3 = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const lerp = (a, b, t) => { const A = hex3(a), B = hex3(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
  const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  let P = PAL[isNight() ? 'night' : 'day'];
  function paint() {
    P = PAL[isNight() ? 'night' : 'day'];
    const s = document.documentElement.style;
    s.setProperty('--dive-back', P.back); s.setProperty('--dive-text', P.text); s.setProperty('--dive-accent', P.accent);
    s.setProperty('--dive-end', P.end); s.setProperty('--dive-endtext', P.endText);
    s.setProperty('--dive-glass', P.glass); s.setProperty('--dive-glass-hover', P.glassHover); s.setProperty('--dive-glass-hi', P.glassHi);
    s.setProperty('--dive-nav-bg', P.navBg); s.setProperty('--dive-nav-line', P.navLine);
    render();
  }
  new MutationObserver(paint).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

  /* ---- scroll ---- */
  function progress() {
    const r = root.getBoundingClientRect();
    return Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - innerHeight)));
  }
  let lastKey = '';
  function render() {
    const p = progress();
    const z = sm(.04, .7, p), f0 = S.fade;
    const drain = sm(f0, f0 + .22, p), dark = sm(f0 + .1, f0 + .3, p);
    const key = p.toFixed(4) + P.back + (A.on ? A.n : '');
    if (mount && key !== lastKey) {
      lastKey = key;
      const px = S.px + Math.round(z * S.pxGrow);
      if (px !== pxNow) { pxNow = px; setRatio(1 / px); }       // bigger squares as it dives: still one pixel each
      mount.setUniforms({
        u_scale: S.scale0 + z * S.zoom, u_rotation: z * S.spin, u_pxSize: px,
        u_colorBack: col(P.back), u_colorFront: col(lerp(P.front, P.end, drain)),
        ...(revealShader ? { u_reveal: A.on ? A.reveal : 1, u_spread: A.on ? A.spread : FAR, u_edge: A.edge } : {}),
      });
    }
    if (el.logo) {
      const lo = sm(.01, .07, p);
      el.logo.style.opacity = 1 - lo;
      el.logo.style.transform = `scale(${1 - lo * .6})`;
      logoVisible = lo < 1;
      wakeLogo();
    }
    const outAt = Math.min(f0 - .04, S.titleIn + .26);
    setState(el.title, p < S.titleIn ? 'pre' : p < outAt ? 'in' : 'out');
    const endAt = f0 + .3;
    // at the closing sentence the site's top bar drops in and the side lines draw down (and back, scrolling up)
    if (p >= endAt) showTop(true); else if (p < endAt - .03) showTop(false);
    if (el.cue) {
      const o = 1 - sm(endAt - .05, endAt, p); el.cue.style.opacity = o; el.cue.style.pointerEvents = o > .3 ? 'auto' : 'none';
      el.cue.classList.toggle('is-alt', p > .005);   // at the very top it reads "Scroll down" (hover shows "Continue")
      el.cue.setAttribute('aria-label', p > .005 ? 'Continue to the closing sentence' : 'Scroll down to the first sentence');
    }
    // once the dive lets go and the closing sentence starts to move up with the page, its words rise out of their
    // boxes into the sky, as the first sentence did (Rim, 20 Oct 2026); back down, they come back in
    const rb = root.getBoundingClientRect(), past = Math.max(0, (innerHeight - rb.bottom) / innerHeight);
    setState(el.end, p < endAt ? 'pre' : past > .18 ? 'out' : 'in');
    setState(el.end2, p < endAt + .1 ? 'pre' : past > .18 ? 'out' : 'in');
    if (el.fade) el.fade.style.opacity = dark;
  }
  /* ---- the cue is also a button: the label rolls to "Continue" (hover, or the click itself on touch).
     Click 1 glides to the first sentence, click 2 to the closing sentence ---- */
  if (el.cue) {
    const label = el.cue.querySelector('[data-dive-cue-text]');
    if (label) {
      const alt = el.cue.dataset.diveCueAlt || 'Continue';
      const words = (t, cls) => t.trim().split(/\s+/).map((w, i) =>
        `<span class="dive-w"><span class="${cls}" style="transition-delay:${reduce ? 0 : i * 45}ms">${w.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</span></span>`).join(' ');
      label.setAttribute('aria-hidden', 'true');
      label.innerHTML = `<span class="dive-roll"><span>${words(label.textContent, 'dive-ra')}</span><span>${words(alt, 'dive-rb')}</span></span>`;
    }
    el.cue.setAttribute('role', 'button');
    el.cue.setAttribute('tabindex', '0');
    el.cue.setAttribute('aria-label', 'Scroll down to the first sentence');
    const go = () => {
      const top = root.getBoundingClientRect().top + scrollY, run = root.offsetHeight - innerHeight;
      const stops = [S.titleIn + .06, S.fade + .34];          // the first sentence, the closing sentence
      const now = progress(), next = stops.find(s => s > now + .01);
      if (next === undefined) return;
      const target = top + next * run;
      const duration = Math.min(3.2, Math.max(1.6, Math.abs(target - scrollY) / innerHeight * .55));
      if (window.lenis && typeof window.lenis.scrollTo === 'function') window.lenis.scrollTo(target, { duration: reduce ? 0 : duration });
      else scrollTo({ top: target, behavior: reduce ? 'auto' : 'smooth' });
    };
    const press = () => {
      const wasAlt = el.cue.classList.contains('is-alt') || el.cue.matches(':hover');
      el.cue.classList.add('is-alt');
      setTimeout(go, reduce || wasAlt ? 0 : 420);          // on touch, let the roll to "Continue" play first
    };
    el.cue.addEventListener('click', press);
    el.cue.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); press(); } });
  }


  /* ---- the site's top bar drops in at the closing sentence (Rim, 17 Dec: "the top menu just drops down and you
     slide more into the normal design of the site"). Past the dive it tucks away while you read down and comes back
     when you scroll up (Rim, 17 Dec: "when you scroll down, don't see it, but when you scroll up it appears"); one
     screen of grace after it arrives, so the drop-in is seen. It stays while its menu is open or a key is in it.
     The states are classes on <html> (v2-top: the dive says it may show; v2-tucked: scrolled down, out of the way),
     the motion is CSS in injectCSS; here only the switches. The bar is sticky in the page flow: a negative margin
     as tall as the bar keeps it from pushing the dive down. ---- */
  const h = document.documentElement;
  const bar = document.querySelector('.navbar_component');
  const fitBar = () => { if (bar) bar.style.marginBottom = -bar.offsetHeight + 'px'; };
  fitBar();
  addEventListener('resize', fitBar);
  let topShown = null, tucked = false, arriveY = 0, lastY = scrollY, travel = 0;
  const STEP = 12;   // px of scrolling one way before the bar reacts (a jitter or a trackpad rest doesn't count)
  const held = () => bar && (bar.classList.contains('is-menu-open') || bar.contains(document.activeElement));
  function setInert() {
    if (!bar) return;
    if (topShown && !tucked) bar.removeAttribute('inert'); else bar.setAttribute('inert', '');
  }
  function tuck(t) {
    if (t === tucked) return;
    tucked = t; h.classList.toggle('v2-tucked', t); setInert();
  }
  function showTop(show) {
    if (show === topShown) return;
    topShown = show;
    // the first call (page opened further down) jumps straight to the state, without the animation
    if (h.classList.contains('v2-ready')) h.classList.toggle('v2-top', show);
    else { h.classList.toggle('v2-top', show); requestAnimationFrame(() => requestAnimationFrame(() => h.classList.add('v2-ready'))); }
    if (show) {   // the drop-in keeps its slow .9s; tucking away and back is quicker (v2-just marks the arrival)
      arriveY = scrollY; travel = 0; tuck(false);
      h.classList.add('v2-just'); clearTimeout(showTop.t); showTop.t = setTimeout(() => h.classList.remove('v2-just'), 1000);
    }
    setInert();
    // the open site menu folds shut when the bar leaves
    if (!show && bar && bar.classList.contains('is-menu-open')) { const b = bar.querySelector('[data-menu-burger]'); if (b) b.click(); }
  }
  addEventListener('scroll', () => {
    const y = scrollY, dy = y - lastY;
    lastY = y;
    if (!topShown) return;
    travel = (dy > 0) === (travel > 0) ? travel + dy : dy;   // distance scrolled in the current direction
    if (travel < -STEP || y <= arriveY) tuck(false);
    else if (travel > STEP && y > arriveY + innerHeight && !held()) tuck(true);
  }, { passive: true });
  if (bar) bar.addEventListener('focusin', () => tuck(false));


  /* ---- the arrival (Rim, 19 Oct 2026: "now we just land on it"; the glitchy first take "doesn't represent the calm
     energy": the dither should come in soothingly, with the look it has once it's there) ----
     The first paint is the still star on the page's own colour (page head CSS, before any script runs), so a slow load
     waits on something calm instead of a blank or a navy flash. The star ticks once; the swirl then develops around it,
     dot by dot in the dither's own order (revealShader), and starts to flow, from still to its own pace. Then the cue
     rises in and the corner buttons fade in (html.dive-shown), and only then do the heavier parts load (sound, the
     solutions demos, the time story's dither). Variants to compare, ?intro=
       develop  (default) the dots come in from the star outwards, a soft dithered edge spreading like ink in water
       fade     the same dot-by-dot development, everywhere at once
       opacity  a plain opacity fade, for comparison
       off      none
     Skipped when the page opens scrolled down, a short fade with reduced motion; a scroll, key or tap plays the rest
     fast. */
  const A = { on: false, n: 0, reveal: 1, spread: FAR, edge: .4 };
  const easeIO = x => { x = Math.min(1, Math.max(0, x)); return .5 - .5 * Math.cos(Math.PI * x); };
  // per variant: how long it takes (the cue comes in at done)
  // per variant (ms): when it's fully there (done) and when the cue comes in (cue), a little before, as it settles.
  // Slow on purpose (Rim: "a lot slower, more calm": at 2.4 s the shades came in one, two, three, all at once)
  const BEAT = { develop: [5000, 4000], fade: [4200, 3400], opacity: [2600, 2000] };
  const [done, cueAt] = BEAT[VARIANT] || BEAT.develop;
  function arrivalAt(t) {
    // the flow starts from still and eases into its own pace as the swirl comes in
    const speed = S.speed * Math.pow(easeIO((t - 200) / (done - 300)), 1.5);
    if (VARIANT === 'opacity' || !revealShader) return { reveal: 1, spread: FAR, speed, opacity: easeIO(t / 2400) };
    if (VARIANT === 'fade') return { reveal: easeIO((t - 200) / 3900), spread: FAR, speed };
    // develop: like ink in water, the frontier leaves the star as its tick turns and drifts out to the corners, slowing
    // a little at the end. Its edge is almost as wide as the screen, so every spot develops over about 2.5 s from the
    // moment the frontier reaches it: the shades arrive gradually across the page, never one, two, three, all at once
    const half = Math.hypot(innerWidth, innerHeight) / 2000, edge = half * .9;   // in 1000s of px, as the shader
    const x = Math.min(1, Math.max(0, (t - 200) / 4600));
    return { reveal: 1, spread: .15 + (half + edge - .15) * (1 - Math.pow(1 - x, 1.6)), edge, speed };
  }
  let shown = false;
  function show(quiet, later) {
    if (!shown) {
      shown = true;
      document.documentElement.classList.add('dive-shown');
      if (el.cue && !quiet && el.cue.animate) {
        el.cue.animate([{ opacity: 0, translate: '0 .9rem' }, { opacity: 1, translate: '0 0' }], { duration: 1100, easing: 'cubic-bezier(.625,.05,0,1)' });
      }
    }
    if (!later) arrive();
  }
  function arrival() {
    let t = 0, last = 0, fast = false;
    const hurry = () => { fast = true; };
    const INPUT = ['wheel', 'touchstart', 'keydown', 'pointerdown'];
    INPUT.forEach(e => addEventListener(e, hurry, { passive: true }));
    const finish = () => {
      A.on = false; INPUT.forEach(e => removeEventListener(e, hurry));
      el.canvas.style.opacity = '';
      if (mount) mount.setSpeed(S.speed);
      lastKey = ''; render(); show();
    };
    const step = now => {
      if (!last) { last = now; t0 = now - 3600; }   // the star's tick starts now; its turn lands as the swirl starts to come in
      t += (now - last) * (fast ? 4 : 1); last = now;
      if (t >= cueAt) show(false, true);   // the cue rises as it settles; the heavier parts wait for the end
      if (t >= done) { finish(); return; }
      const st = arrivalAt(t);
      A.n++; A.reveal = st.reveal; A.spread = st.spread; if (st.edge) A.edge = st.edge;
      if (st.opacity !== undefined) el.canvas.style.opacity = st.opacity.toFixed(3);
      if (mount) mount.setSpeed(st.speed);
      render();
      requestAnimationFrame(step);
    };
    A.on = true; Object.assign(A, arrivalAt(0)); delete A.speed; delete A.opacity;
    if (arrivalAt(0).opacity !== undefined) el.canvas.style.opacity = '0';
    requestAnimationFrame(step);
  }

  let queued = false;
  const onScroll = () => { if (queued) return; queued = true; requestAnimationFrame(() => { queued = false; render(); }); };
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);
  if (willArrive && mount) arrival();
  else {
    // no arrival: the swirl fades in (at the top), or is simply there (opened further down)
    if (atTop && el.canvas.animate) el.canvas.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 450, easing: 'ease-out' });
    show(!atTop);
  }
  paint();
}

/* =========================================================
   Section 2 — the time story ("the space we never designed")
   Starts in the same black/paper the dive ends in, pinned:
     1. "7+ Hours A Day."      24 hour-pixels in a row, 7 light up
     2. "2,555 Hours A Year."  the row breaks into its four sixes (up one, stay, down one, down two), they slide
                               together into one 6×4 day tile (the last bit by a magnet, with the soft lock), and the
                               year fills in with the scroll; the number rolls up once (Osmo's odometer) as soon as the
                               line appears
     3. orange                 lit hours turn orange and blink like badges, the dither creeps in at the edges
     4. blue                   orange becomes blue, the dither calms: "Tech can make life better"
   Webflow:
     [data-time]                 section (height = scroll length, e.g. 440vh)
       [data-time-sticky]        sticky 100vh
         [data-time-canvas]      dither around the edges (Paper Shaders, warp)
         [data-time-line="1-4"]  the four big lines (stacked, words rise in/out)
         [data-time-count]       inside line 2: the number (rolled by Osmo's Number Odometer, window.dfsOdometer)
         [data-time-grid]        the pixel hours (canvas is added here)
         [data-time-note="1-4"]  the small mono line under each beat
   ========================================================= */
function initTime(root) {
  const q = s => root.querySelector(s);
  const sticky = q('[data-time-sticky]'), gridHost = q('[data-time-grid]'), ditherHost = q('[data-time-canvas]');
  if (!sticky || !gridHost) return;
  const byNum = attr => [...root.querySelectorAll(`[${attr}]`)].sort((a, b) => +a.getAttribute(attr) - +b.getAttribute(attr));
  const lines = byNum('data-time-line'), notes = byNum('data-time-note');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isNight = () => document.documentElement.classList.contains('dfs-night');
  const PAL = {
    // orange = attention taken (the opposite hue of the brand blue), bleeding to red at its worst; blue = digital done right
    night: { text: [241, 237, 226], orange: [240, 110, 40], red: [215, 55, 40], blue: [29, 171, 250], back: '#05070d', tense: '#361509', calm: '#0f3a57', calmTo: .75 },
    day:   { text: [61, 58, 53],    orange: [216, 67, 2],   red: [200, 25, 15], blue: [2, 151, 219],  back: '#f1ede2', tense: '#dca98d', calm: '#c9e2ef', calmTo: 1 },
  };
  injectCSS();

  /* words (keeps the counter element as one "word") */
  function split(node, step) {
    const parts = [];
    [...node.childNodes].forEach(n => {
      if (n.nodeType === 3) n.textContent.split('\n').forEach((row, r) => { if (r) parts.push({ br: true }); row.split(/\s+/).filter(Boolean).forEach(t => parts.push({ t })); });
      else if (n.nodeName === 'BR') parts.push({ br: true });
      else if (n.nodeType === 1) parts.push({ el: n });
    });
    node.setAttribute('aria-label', node.textContent.replace(/\s+/g, ' ').trim());
    node.textContent = '';
    // every line set in Webflow is its own row of words
    let txt = null, i = 0;
    const row = () => { txt = document.createElement('span'); txt.className = 'dive-txt'; txt.setAttribute('aria-hidden', 'true'); node.append(txt); };
    row();
    parts.forEach(p => {
      if (p.br) { if (txt.childNodes.length) row(); return; }
      if (txt.childNodes.length) txt.append(' ');
      const w = document.createElement('span'); w.className = 'dive-w';
      const wi = document.createElement('span'); wi.className = 'dive-wi';
      wi.style.transitionDelay = (reduce ? 0 : i++ * step) + 'ms';
      if (p.el) wi.append(p.el); else wi.textContent = p.t;
      w.append(wi); txt.append(w);
    });
    if (!txt.childNodes.length && node.childNodes.length > 1) txt.remove();
  }
  const countEl = q('[data-time-count]');
  const countFinal = countEl ? countEl.textContent.trim() : '';
  let countBox = null;
  if (countEl) {
    // the number gets its own box, as wide as the final number, so nothing around it shifts while it rolls
    countBox = document.createElement('span'); countBox.className = 'time-count-box';
    countEl.replaceWith(countBox); countBox.append(countEl);
    countEl.setAttribute('data-odometer-element', '');
  }
  lines.forEach(l => split(l, 70));
  /* the number is always drawn the way the odometer draws it: one equal-width cell per digit (Mondwest's digits are
     not equal width, and the rolling columns are as wide as the widest digit), so nothing jumps when it starts or ends */
  const lineStep = () => { const cs = getComputedStyle(countEl); return cs.lineHeight === 'normal' ? 1.2 : parseFloat(cs.lineHeight) / parseFloat(cs.fontSize); };
  function drawCount(text) {
    const step = lineStep();
    countEl.style.width = countEl.style.overflow = '';
    countEl.innerHTML = [...text].map(ch => `<span data-odometer-part="${/\d/.test(ch) ? 'mask' : 'static'}" style="height:${step}em;line-height:${step}">${ch}</span>`).join('');
  }
  function sizeCountBox() {
    if (!countBox) return;
    const keep = countEl.textContent, fs = parseFloat(getComputedStyle(countEl).fontSize);
    const probe = document.createElement('span'); probe.style.cssText = 'position:absolute;visibility:hidden;white-space:pre';
    countEl.append(probe);
    let dw = 0; for (let d = 0; d < 10; d++) { probe.textContent = d; dw = Math.max(dw, probe.getBoundingClientRect().width); }
    probe.remove();
    countEl.style.setProperty('--time-digit', (dw / fs).toFixed(3) + 'em');
    drawCount(countFinal); countBox.style.width = '';
    countBox.style.width = (countEl.getBoundingClientRect().width / fs + .04).toFixed(3) + 'em';
    drawCount(keep);
  }
  if (countEl) { countEl.textContent = '7'; sizeCountBox(); (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => { if (!countUp) sizeCountBox(); }); }
  notes.forEach(n => split(n, 25));
  const setState = (node, state) => {
    if (!node || node.dataset.diveState === state) return;
    node.dataset.diveState = state;
    node.classList.toggle('dive-in', state === 'in');
    node.classList.toggle('dive-out', state === 'out');
  };

  /* the number: one smooth roll from 7 to the year total with Osmo's Number Odometer (window.dfsOdometer, set in the
     page code as  window.dfsOdometer = initNumberOdometer()), new columns opening up the Osmo way. It isn't tied to the
     scroll on purpose: the grid shows the year filling, the number just needs to be seen, so it starts the moment its
     line appears and takes its own time, however fast you scroll (the same roll as dive-v0.3.12). Back above the line,
     it resets to 7 once the line is gone, ready to roll again. Without the odometer (or with reduced motion) it simply
     switches. */
  const finalCount = countFinal;
  let countTimer = 0, countUp = false;
  function rollCount(up) {
    if (!countEl || up === countUp) return;
    countUp = up;
    clearTimeout(countTimer);
    if (!window.dfsOdometer || reduce) { drawCount(up ? finalCount : '7'); return; }
    countTimer = setTimeout(() => {
      // always start from a clean 7 (a roll that was cut short leaves its strips behind)
      if (window.gsap) gsap.killTweensOf([countEl, ...countEl.querySelectorAll('*')]);
      countEl.style.width = countEl.style.overflow = '';
      drawCount('7');
      if (!up) return;
      window.dfsOdometer(countEl, finalCount, { duration: 2.2 });
      // the box already has the final width: drop the odometer's width squeeze (it clipped the digits)
      if (window.gsap) gsap.killTweensOf(countEl);
      countEl.style.width = countEl.style.overflow = '';
      // the comma waits for the thousands digit instead of floating in alone
      const statics = countEl.querySelectorAll('[data-odometer-part="static"]');
      if (window.gsap && statics.length) { gsap.killTweensOf(statics); gsap.fromTo(statics, { opacity: 0 }, { opacity: 1, duration: .35, delay: .3, ease: 'power2.out' }); }
    }, up ? 380 : 700);   // up: once the words have risen; down: quietly, once the line has left
  }

  /* the year: 365 days × 24 hours, 7 of them on a screen (seeded, so it looks the same every visit) */
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const days = Array.from({ length: 365 }, () => {
    const pool = [7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23];
    const lit = [];
    while (lit.length < 7) { const h = pool.splice(Math.floor(rnd() * pool.length), 1)[0]; lit.push(h); }
    lit.sort((a, b) => a - b);
    return { lit, taken: lit.filter(() => rnd() < .45), tOrange: rnd(), tBlue: rnd(), phase: lit.map(() => rnd() * 6.28), grab: lit.map(() => rnd()) };
  });

  const cv = document.createElement('canvas'); cv.setAttribute('aria-hidden', 'true');
  gridHost.append(cv);
  const g = cv.getContext('2d');
  let L = null;
  function layout() {
    const dpr = Math.min(devicePixelRatio || 1, 2), W = gridHost.clientWidth || 300;
    const cols = W >= 640 ? 53 : 19, rows = Math.ceil(365 / cols);
    // one hour-pixel in whole device pixels (a day is 6×4 of them, 2 between days), so the year is a crisp microgrid:
    // every hour its own square with a one-pixel seam, never a soft blob
    const U = Math.max(2, Math.floor(W * dpr / (cols * 8 - 2))), u = U / dpr;
    const gridW = (cols * 8 - 2) * u, gridH = rows * 6 * u - 2 * u;
    const big = Math.min(W / 31, 28);                            // one hour in beat 1 (the strip of 24)
    const H = Math.ceil(Math.max(gridH, big * 5.6));             // room for the four levels of the fold
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    cv.style.width = W + 'px'; cv.style.height = H + 'px';
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const snap = v => Math.round(v * dpr) / dpr;
    const ox = snap((W - gridW) / 2), oy = snap((H - gridH) / 2);
    const cell = d => cols === 53
      ? { x: ox + Math.floor(d / 7) * 8 * u, y: oy + (d % 7) * 6 * u }
      : { x: ox + (d % cols) * 8 * u, y: oy + Math.floor(d / cols) * 6 * u };
    const rowX = h => W / 2 - 15 * big + h * big * 1.25;          // the strip, centred
    const blockX = h => W / 2 - 3.75 * big + (h % 6) * big * 1.25; // the sixes slid together
    L = { W, H, u, U, dpr, big, cell, rowX, blockX, rowY: H / 2 - big * 1.25 * .5 - big / 2 };
  }
  new ResizeObserver(layout).observe(gridHost);
  layout();

  const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
  const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
  let P = PAL[isNight() ? 'night' : 'day'];

  /* the dither: one fixed layer behind the time story AND what we stand for (clipped to those two sections), so it
     never stops at a hard edge. In the time story it's the dither around the edges; as the cards come up it fades out,
     quietly turns into calm ripples, and fades back in. At night it leaves the dive's black early in the time story and
     settles on the site's dark navy. ([data-time-canvas] is no longer drawn into; it can stay or go in Webflow.) */
  const NAVY = '#0e1628';
  const standEl = document.querySelector('[data-stand]');
  const lastEl = document.querySelector('[data-mission]') || standEl;   // the layer runs on to the end of the mission
  const bgEl = document.createElement('div'); bgEl.className = 'dive-bg'; bgEl.setAttribute('aria-hidden', 'true');
  const shaderEl = document.createElement('div'); shaderEl.className = 'dive-bg-shader'; bgEl.append(shaderEl);
  document.body.append(bgEl);
  if (ditherHost) ditherHost.style.display = 'none';
  // compiled once the opening has come together (or the moment it's needed), so it doesn't stall the arrival
  let mount = null, mountTried = false;
  function makeMount() {
    if (mountTried) return; mountTried = true;
    try {
      mount = new ShaderMount(shaderEl, ditheringFragmentShader, {
        u_fit: 0, u_scale: 1, u_rotation: 0, u_offsetX: 0, u_offsetY: 0, u_originX: .5, u_originY: .5, u_worldWidth: 0, u_worldHeight: 0,
        u_colorBack: col(P.back), u_colorFront: col(P.back), u_shape: 2, u_type: 3, u_pxSize: 2, u_scale: .7,
      }, undefined, 0, 0, 1, area(shaderEl, .5));   // minPixelRatio 1, as the dive's
      lean(mount, shaderEl, .5);
    } catch (e) { console.warn('[time] dither did not start', e); }
  }
  arrived.then(() => idle(makeMount));
  // mixes two colours, each '#rrggbb' or 'rgb(r,g,b)'
  const parseCol = c => c[0] === '#' ? [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)) : c.match(/\d+/g).slice(0, 3).map(Number);
  const hexLerp = (a, b, t) => { const A = parseCol(a), B = parseCol(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',')})`; };

  function progress() {
    const r = root.getBoundingClientRect();
    return Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - innerHeight)));
  }

  // the year fills with the scroll: every bit of scroll adds days (and the odometer rolls with them), a little
  // smoothed so a fast flick doesn't jump; scrolling back takes them away again
  let fillT = 0;
  let soundLit = null, soundWeek = null;   // for the ticks: hours lit, weeks filled
  /* the snap (Rim, 19 Oct 2026, after the snap lab): the scroll brings the four rows most of the way, slowing a little
     as they near; then a magnet takes over, pulls them in by itself (faster and faster) and they stop dead in one
     square, with the soft lock (dfsSound.snap) and a tiny press. Scrolling back past the lock lets go (the soft tick). */
  const MAG = .8, PULL_MS = 120, PRESS_MS = 140;
  let locked = null, lockT = -1e9, lockFrom = 0, slideNow = 0;
  const drift = x => MAG * (1 - Math.pow(1 - Math.min(x, MAG) / MAG, 1.6));
  const pressAt = t => { const k = t / PRESS_MS; return k < 0 || k > 1 ? 0 : k < .3 ? k / .3 : 1 - (k - .3) / .7; };
  let visible = false, p = 0, lastSpeed = -1, lastHole = -1, lastShape = 2, lastBack = '', lastKey = '', bgOn = null;
  let orangeNow = 0, blueNow = 0, heatNow = 0, lastPic = '', lastDraw = 0;
  new IntersectionObserver(es => { visible = es[0].isIntersecting; }).observe(root);

  function bgFrame(now) {
    const tr = root.getBoundingClientRect(), sr = standEl ? standEl.getBoundingClientRect() : tr, br = lastEl ? lastEl.getBoundingClientRect() : tr, vh = innerHeight;
    const on = br.bottom > 0 && tr.top < vh;
    if (on && !mount) makeMount();
    if (on !== bgOn) { bgOn = on; bgEl.style.visibility = on ? 'visible' : 'hidden'; if (!on && mount) { mount.setSpeed(0); lastSpeed = 0; } }
    if (on && mount) {
      bgEl.style.clipPath = `inset(${Math.max(0, tr.top).toFixed(1)}px 0 ${Math.max(0, vh - br.bottom).toFixed(1)}px 0)`;
      const t = now / 1000, P = PAL[isNight() ? 'night' : 'day'];
      const tp = Math.min(1, Math.max(0, -tr.top / Math.max(1, tr.height - vh)));
      const back = isNight() ? hexLerp(P.back, NAVY, sm(.02, .14, tp)) : P.back;
      let front, shape, u = {}, spd, hole;
      if (!standEl || sr.top > 0) {
        const heat = heatNow, orange = orangeNow, blue = blueNow;
        // nothing at first; with the orange it turns into restless noise, speeds up, shakes and closes in;
        // with the blue it goes back to an ordered pattern, slows down and pulls back to the edges
        front = blue > 0 ? hexLerp(P.tense, P.calm, blue) : hexLerp(back, P.tense, orange);
        shape = 2; u = { u_type: heat > .35 ? 1 : 3, u_scale: .7 + orange * .7 - blue * .45, u_rotation: tp * 120 + (reduce ? 0 : heat * Math.sin(t * 9) * 6) };
        spd = reduce ? 0 : Math.max(.12, .35 + heat * 1.8 - blue * .22);
        hole = 42 - heat * 30 + blue * 22;
      } else {
        // past the sheet (what we stand for), around the world: calm ripples, the middle kept clear
        front = hexLerp(back, P.calm, .75);
        shape = 5; u = { u_type: 3, u_scale: .85, u_rotation: 0 };
        spd = reduce || sr.bottom >= vh ? 0 : .18;   // still while the sheet covers it
        hole = 50;
      }
      if (shape !== lastShape) { lastShape = shape; u.u_shape = shape; }
      const key = back + front + Object.values(u);       // only when something changed: every set draws a frame
      if (key !== lastKey) { lastKey = key; mount.setUniforms({ u_colorBack: col(back), u_colorFront: col(front), ...u }); }
      if (back !== lastBack) { lastBack = back; bgEl.style.background = back; }
      if (Math.abs(spd - lastSpeed) > .05 || (spd === 0) !== (lastSpeed === 0)) { lastSpeed = spd; mount.setSpeed(spd); }
      if (Math.abs(hole - lastHole) > .5) {
        lastHole = hole;
        const m = `radial-gradient(ellipse 72% 64% at 50% 50%,transparent ${hole.toFixed(1)}%,#000 100%)`;
        shaderEl.style.webkitMaskImage = m; shaderEl.style.maskImage = m;
      }
    }
    bgRaf = near.size || bgOn ? requestAnimationFrame(bgFrame) : 0;   // one more frame after leaving, to hide it
  }
  // the layer's loop runs while one of its sections is on screen (audit, 24 Oct: it measured three sections every frame,
  // all page long)
  let bgRaf = 0;
  const near = new Set();
  const nearIO = new IntersectionObserver(es => {
    es.forEach(e => e.isIntersecting ? near.add(e.target) : near.delete(e.target));
    if (near.size && !bgRaf) bgRaf = requestAnimationFrame(bgFrame);
  });
  [root, standEl, lastEl].forEach(el => el && nearIO.observe(el));
  bgRaf = requestAnimationFrame(bgFrame);

  function frame(now) {
    if (visible && L) {
      P = PAL[isNight() ? 'night' : 'day'];
      p = progress();
      const t = now / 1000;
      // words. The first line rises in while the section is still coming up (two thirds in), not once it's pinned: the
      // empty stretch after the dive's closing sentence rises out is then about 10% shorter (Rim, 20 Oct 2026)
      const top = root.getBoundingClientRect().top, coming = top > 0 ? 1 - top / innerHeight : 1;
      setState(lines[0], coming < .68 ? 'pre' : p < .43 ? 'in' : 'out');
      setState(lines[1], p < .45 ? 'pre' : p < .6 ? 'in' : 'out');
      setState(lines[2], p < .62 ? 'pre' : p < .78 ? 'in' : 'out');
      setState(lines[3], p < .8 ? 'pre' : 'in');
      setState(notes[0], p < .08 ? 'pre' : p < .43 ? 'in' : 'out');
      setState(notes[1], p < .5 ? 'pre' : p < .6 ? 'in' : 'out');
      setState(notes[2], p < .65 ? 'pre' : p < .78 ? 'in' : 'out');
      setState(notes[3], p < .85 ? 'pre' : 'in');
      // the beats: the strip lights up, breaks into four levels, slides together, shrinks into day one; the year fills
      const rowIn = sm(.04, .09, p), litN = Math.floor(sm(.08, .22, p) * 7.999);
      const levels = sm(.26, .33, p), pushed = sm(.33, .4, p), shrink = sm(.4, .46, p);
      const pull = reduce ? .5 : MAG;
      if (locked === null) locked = pushed >= pull;            // the first frame: as it is, silent
      else if (!locked && pushed >= pull) {
        locked = true; lockT = now; lockFrom = slideNow;
        if (shrink < .5) window.dfsSound?.snap(reduce ? 0 : PULL_MS / 1000);   // lands on the stop
      } else if (locked && pushed < pull - .06) { locked = false; window.dfsSound?.point(); }
      let slide;
      if (reduce) slide = locked ? 1 : 0;
      else if (locked) { const k = Math.min(1, (now - lockT) / PULL_MS); slide = lockFrom + (1 - lockFrom) * k * k * k; }
      else slide = drift(pushed);
      slideNow = slide;
      const press = reduce || !locked ? 1 : 1 - .018 * pressAt(now - lockT - PULL_MS);   // the square's scale
      const target = sm(.46, .6, p);
      fillT = reduce ? target : fillT + (target - fillT) * .2;
      if (Math.abs(target - fillT) < .0005) fillT = target;
      const shown = shrink < 1 ? 0 : Math.max(1, Math.round(fillT * 365));
      // sound: a clear tick for each hour that lights up, then for each week as the year fills (silent while sound is off)
      const week = Math.ceil(shown / 7);
      if (soundLit !== null && (litN !== soundLit || week !== soundWeek)) window.dfsSound?.look();
      soundLit = litN; soundWeek = week;
      rollCount(p >= .45);
      const orange = sm(.62, .7, p), blue = sm(.8, .92, p);
      const heat = orange * (1 - blue) * P.calmTo;         // how hectic it is right now (a little softer at night)
      orangeNow = orange; blueNow = blue; heatNow = heat;   // the dither layer (bgFrame) follows these
      // pixels
      const { u, U, dpr, big, cell, rowX, blockX, rowY } = L;
      // nothing moves by itself before the orange: draw only when the picture changes; the blue's rare sparks do with 30 a second
      const pic = [L.W, L.H, isNight(), litN, rowIn, levels, slide, shrink, press, shown, orange, blue].join();
      if (pic === lastPic && (reduce || orange === 0 || (heat < .02 && now - lastDraw < 32))) { requestAnimationFrame(frame); return; }
      lastPic = pic; lastDraw = now;
      g.clearRect(0, 0, L.W, L.H);
      const seam = U >= 3 ? 1 / dpr : 0;                // one device pixel between hours
      for (let d = 0; d < 365; d++) {
        if (d > 0 && d >= shown) continue;
        if (d === 0 && shown === 0 && shrink >= 1) continue;
        const day = days[d], c = cell(d);
        const isO = orange > day.tOrange, isB = blue > day.tBlue;
        for (let h = 0; h < 24; h++) {
          const litIdx = day.lit.indexOf(h);
          let x, y, s;
          const hx = c.x + (h % 6) * u, hy = c.y + Math.floor(h / 6) * u;
          const strip = d === 0 && shrink < 1;
          if (strip) {                                   // beat 1: the strip of 24 → four levels → one block → day one
            const lv = reduce ? (levels > .5 ? 1 : 0) : levels, sl = slide, sh = reduce ? (shrink > .5 ? 1 : 0) : shrink;
            const seg = Math.floor(h / 6);
            let bx = rowX(h) + (blockX(h) - rowX(h)) * sl, by = rowY + (seg - 1) * big * 1.25 * lv, bs = big;
            if (press < 1) {                               // the press, around the square's middle
              const cx = (blockX(0) + blockX(5) + big) / 2, cy = rowY + big * 1.125;
              bx = cx + (bx - cx) * press; by = cy + (by - cy) * press; bs = big * press;
            }
            x = bx + (hx - bx) * sh; y = by + (hy - by) * sh; s = bs + (u - bs) * sh;
          } else { x = hx; y = hy; s = u; }
          const inset = strip ? s * .14 * (1 - shrink) + seam * shrink : seam;
          let fill;
          if (litIdx === -1 || (strip && levels === 0 && litIdx >= litN)) {
            fill = rgba(P.text, strip ? .14 : .1);
          } else if (isO && !isB && (day.taken.includes(h) || day.grab[litIdx] < heat * .85)) {
            // taken: blinks faster, bleeds red and jitters the more hectic it gets
            const ph = day.phase[litIdx];
            const on = reduce || Math.sin(t * (5 + heat * 11) + ph) > -.35 + Math.sin(t * 2.3 + ph * 3) * .3 * heat;
            const c = mix(P.orange, P.red, heat * (.35 + .35 * Math.sin(t * 6 + ph)));
            fill = rgba(c, on ? 1 : .28);
            if (!reduce && heat > .15) { x += Math.sin(t * 31 + ph * 17) * u * .7 * heat; y += Math.cos(t * 27 + ph * 11) * u * .5 * heat; }
          } else if (isB && (day.taken.includes(h) || blue > .6)) {
            // a few blue sparks: rare, short glints with a soft glow
            const ph = day.phase[litIdx];
            const spark = reduce || day.grab[litIdx] > .09 ? 0 : Math.pow(Math.max(0, Math.sin(t * .8 + ph * 5.3)), 60) * blue;
            fill = spark > .02 ? rgba(mix(P.blue, [255, 255, 255], spark * .85), 1) : rgba(P.blue, 1);
            if (spark > .02) { g.globalAlpha = spark * .55; g.fillStyle = rgba(P.blue, 1); g.fillRect(x - s, y - s, s * 3, s * 3); g.globalAlpha = 1; }
          } else {
            fill = rgba(P.text, .86);
          }
          if (strip && levels === 0 && rowIn < 1) g.globalAlpha = rowIn; else g.globalAlpha = 1;
          g.fillStyle = fill;
          if (strip) g.fillRect(x + inset / 2, y + inset / 2, s - inset, s - inset);
          else g.fillRect(x, y, s - inset, s - inset);   // snapped: the square, then the seam
        }
      }
      g.globalAlpha = 1;
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

/* =========================================================
   Section 3 — what we stand for
   A sheet of the normal site (its grid, dashed lines and dividers, as Our Solutions; Rim, 17 Dec 2026: "I love that
   stuff, this part should come in a section like that, parallaxing over"). It slides up over the time story's last line
   and off again over the turning world; both lag behind it (see handover in initSol). Three cells side by side, each with
   a 24×12 pixel grid that tells its idea, all on the scroll, so they charge up together and spark at the same moment:
     flow   attention scattered over the field flows into a heart, then slowly turns blue and starts to glow
     depth  eight scattered hours a day; six fade, the two that stay close up into one beam in the middle
     chosen a crowded feed with a few orange badges thins out to the few you chose
   Webflow:
     [data-stand]                section.sol_section.is-stand
         [data-stand-rise]       the heading, words rise in
         [data-stand-card="flow|depth|chosen"]  a cell; its h3 rises too
           [data-stand-canvas]   the pixel grid (canvas is added here)
   ========================================================= */
function initStand(root) {
  const cards = [...root.querySelectorAll('[data-stand-card]')].map(el => {
    const host = el.querySelector('[data-stand-canvas]');
    const cv = document.createElement('canvas'); cv.setAttribute('aria-hidden', 'true'); cv.style.cssText = 'display:block;width:100%;height:100%';
    if (host) host.append(cv);
    return { el, cv, g: cv.getContext('2d'), kind: el.getAttribute('data-stand-card'), k: 0, host, pic: '', sparked: false, sparkAt: 0 };
  });
  if (!cards.length) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isNight = () => document.documentElement.classList.contains('dfs-night');
  const PAL = { night: { ink: [241, 237, 226], blue: [29, 171, 250], orange: [240, 110, 40] }, day: { ink: [61, 58, 53], blue: [2, 151, 219], orange: [216, 67, 2] } };
  injectCSS();

  // words rise in once they're in view (the heading and the card titles)
  const rise = [...root.querySelectorAll('[data-stand-rise], [data-stand-card] h3')];
  // in the heading every sentence gets its own line ("You Don't Have A Discipline Problem." / "You Have A Design Problem.")
  rise.forEach(node => {
    const text = node.textContent.trim(), heading = node.hasAttribute('data-stand-rise');
    const lines = heading ? brLines(node).flatMap(r => r.split(/(?<=[.!?])\s+/)) : [text];
    let n = 0;
    node.setAttribute('aria-label', text);
    node.innerHTML = lines.map(line => `<span class="dive-txt" aria-hidden="true">${line.split(/\s+/).map(w => `<span class="dive-w"><span class="dive-wi" style="transition-delay:${reduce ? 0 : n++ * 55}ms">${w}</span></span>`).join(' ')}</span>`).join(' ');
  });
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) e.target.classList.add('dive-in'); }), { threshold: .4 });
  rise.forEach(n => io.observe(n));

  const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const lerp = (a, b, t) => a + (b - a) * t;
  const rgb = c => `rgb(${c.map(v => Math.round(v)).join(',')})`;
  const mixc = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const hr = (i, s) => { const v = Math.sin(i * 12.9898 + s * 78.233) * 43758.5453; return v - Math.floor(v); };
  // depth: per day eight scattered hours; two of them stay and close up into one focused stretch
  const DEPTH = Array.from({ length: 12 }, (_, d) => { const set = new Set(); let i = 0; while (set.size < 8) set.add(Math.floor(hr(d * 31 + i++, 7) * 24)); return [...set].sort((a, b) => a - b); });
  const HEART = ['.##..##.', '########', '########', '########', '########', '.######.', '..####..', '...##...']
    .flatMap((row, y) => [...row].map((c, x) => c === '#' ? [8 + x, 2 + y] : null)).filter(Boolean);

  function motif(c, W, H, k, t, spark) {
    const g = c.g, P = PAL[isNight() ? 'night' : 'day'];
    const cols = 24, rows = 12, u = Math.min(W / cols, H / rows), ox = (W - cols * u) / 2, oy = (H - rows * u) / 2;
    const ink = rgb(P.ink), blue = rgb(P.blue), dim = `rgba(${P.ink.join(',')},${isNight() ? .09 : .11})`;
    // the final moment. At night the blue flares up nearly white with a neon glow, then settles; by day it stays the same
    // blue and only the glow swells a little (lighter pixels look wrong on cream), and the glow itself is about half
    const night = isNight();
    const charge = sm(.5, .97, k), chargeCol = rgb(mixc(P.ink, P.blue, charge));
    const flare = night && spark > 0 ? rgb(mixc(P.blue, [255, 255, 255], .75 * spark)) : null;
    const glowCol = night ? blue : `rgba(${P.blue.join(',')},.55)`, gl = night ? [1.6, 3.2] : [.8, 1.4];
    const glow = on => { g.shadowColor = glowCol; g.shadowBlur = on ? u * gl[0] * charge + u * gl[1] * spark : 0; };
    const px = (x, y, col, a = 1, lit = false) => {
      g.globalAlpha = a; g.fillStyle = lit && flare ? flare : col;
      g.fillRect(ox + x * u + u * .1, oy + y * u + u * .1, u * .8, u * .8);
    };
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) px(x, y, dim);
    if (c.kind === 'flow') {
      const back = sm(.02, .62, k);
      HEART.forEach(([hx, hy]) => px(hx, hy, dim, .9));                    // the heart, barely there
      HEART.forEach(([hx, hy], i) => {
        const sx = 1 + hr(i, 11) * 22, sy = 1 + hr(i, 12) * 10;               // where your attention is: all over
        const land = sm(hr(i, 15) * .45, .55 + hr(i, 15) * .45, back);        // it arrives bit by bit
        const home = land > .97;
        glow(home);
        px(Math.round(lerp(sx, hx, land)), Math.round(lerp(sy, hy, land)), home ? chargeCol : ink, home ? .75 + .25 * charge : .5 + .3 * land, home);
        glow(false);
      });
    } else if (c.kind === 'depth') {
      const fade = sm(.04, .45, k), close = sm(.2, .62, k);
      DEPTH.forEach((hrs, d) => hrs.forEach((h, j) => {
        const keep = j === 2 || j === 3;
        if (!keep) { if (fade < 1) px(h, d, ink, (1 - fade) * .8); return; }
        const there = close > .95;
        glow(there);
        px(Math.round(lerp(h, j === 2 ? 11 : 12, close)), d, there ? chargeCol : ink, .8 + .2 * close, there);   // the exact middle of 24
        glow(false);
      }));
    } else {
      // chosen: a crowded feed, a few orange badges; it thins to the handful you chose
      for (let i = 0; i < 18; i++) {
        const x = 1 + (i % 6) * 4, y = 1 + Math.floor(i / 6) * 4, keep = i % 5 === 0;
        const a = keep ? 1 : 1 - sm(.06 + hr(i, 5) * .35, .4 + hr(i, 5) * .35, k);
        if (a <= .02) continue;
        glow(keep);
        for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) px(x + dx, y + dy, keep ? chargeCol : ink, a, keep);
        glow(false);
        if ((i === 3 || i === 8 || i === 13) && k < .55 && (reduce || Math.sin(t * 6 + i) > 0)) px(x + 2, y - 1 < 0 ? y : y - 1, rgb(P.orange), a);
      }
    }
    g.globalAlpha = 1;
  }

  // the story runs while the pixel grid travels from the bottom of the screen to near its top: the blue state lands
  // when the picture sits in the upper part of the screen (Rim, 18 Dec: it ran too fast, the blue came too early)
  const target = c => reduce ? 1 : sm(.08, .82, (innerHeight - c.host.getBoundingClientRect().top) / innerHeight);

  let visible = false;
  new IntersectionObserver(es => { visible = es[0].isIntersecting; }, { rootMargin: '20% 0px' }).observe(root);
  function frame(now) {
    if (visible) {
      const t = now / 1000, dpr = Math.min(devicePixelRatio || 1, 2), goals = cards.map(target);
      cards.forEach((c, i) => {
        c.k += (goals[i] - c.k) * .1; if (Math.abs(goals[i] - c.k) < .0005) c.k = goals[i];
        const W = c.host.clientWidth, H = c.host.clientHeight;
        if (!W || !H) return;
        // once a card's story is complete: one short spark (and again if you come back to it)
        if (c.k > .985 && !c.sparked) { c.sparked = true; c.sparkAt = now; }
        if (c.k < .9) c.sparked = false;
        const se = c.sparked && !reduce ? (now - c.sparkAt) / 1000 : 9;
        const spark = se < 1.1 ? Math.sin(Math.min(1, se / .18) * Math.PI / 2) * Math.pow(1 - se / 1.1, 2) : 0;
        // only when the picture changes (the glow is costly to draw); the feed's badges blink until it has thinned out
        const pic = [W, H, dpr, isNight(), c.k, spark, c.kind === 'chosen' && c.k < .55 ? Math.floor(t * 12) : 0].join();
        if (pic === c.pic) return; c.pic = pic;
        if (c.cv.width !== Math.round(W * dpr) || c.cv.height !== Math.round(H * dpr)) { c.cv.width = Math.round(W * dpr); c.cv.height = Math.round(H * dpr); }
        c.g.setTransform(dpr, 0, 0, dpr, 0, 0); c.g.clearRect(0, 0, W, H);
        motif(c, W, H, c.k, t, spark);
      });
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

/* =========================================================
   Section 4 — the mission
   A glittery pixel Earth (V2 only, Rim, 17 Dec 2026: "use the world globe", after two references: the pixel grid stands
   still, the Earth turns behind it, and the pixels glitter as the land passes). Land sparkles, most where most people
   live; about a quarter of it stays dim (offline). The scroll turns it along. Five beats:
     1 the world grows out of a few pixels and its lights come on   "Six Billion Of Us Live Online."
     2 the lights turn orange, the world turns faster               "Over Six Hours A Day, On Average."
     3 faster still, restless                                       "And Nobody Ever Taught Us How."
     4 one pixel in the middle turns blue; its ripple turns every light it passes steady blue and slows the world down
                                                                    "We Want To Be The Guiding Voice."
     5 a calm blue world, turned home, a rare glint                 "Working With Technology, Not Against It."
   (V1 has a flat disc of 8,240 dots. Its empty bands came from shuffling with sort(() => random - .5): how well that
   mixes depends on the browser. Here every place has its own fixed random number, so no shuffle.)
   Figures: DataReportal, Digital 2026 (6.04 bn online, 2.2 bn offline, 6 h 38 min a day for adults 16 to 64).
   Webflow (the time story's classes, its own attributes):
     [data-mission]              section (height = scroll length, e.g. 520vh)
       [data-mission-sticky]     sticky 100vh
         [data-mission-line="1-5"]  the big lines (stacked, words rise in/out)
         [data-mission-globe]    the world (canvas is added here; make it square)
         [data-mission-note="1-5"]  the small line under each beat
   ========================================================= */
function initMission(root) {
  const host = root.querySelector('[data-mission-globe]');
  if (!host) return;
  const byNum = attr => [...root.querySelectorAll(`[${attr}]`)].sort((a, b) => +a.getAttribute(attr) - +b.getAttribute(attr));
  const lines = byNum('data-mission-line'), notes = byNum('data-mission-note');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isNight = () => document.documentElement.classList.contains('dfs-night');
  const PAL = { night: { ink: [241, 237, 226], blue: [29, 171, 250], orange: [240, 110, 40] }, day: { ink: [61, 58, 53], blue: [2, 151, 219], orange: [216, 67, 2] } };
  injectCSS();
  const split = (node, step) => {
    const rows = brLines(node); let n = 0;
    node.setAttribute('aria-label', rows.join(' '));
    node.innerHTML = rows.map(r => `<span class="dive-txt" aria-hidden="true">${r.split(' ').map(w => `<span class="dive-w"><span class="dive-wi" style="transition-delay:${reduce ? 0 : n++ * step}ms">${w}</span></span>`).join(' ')}</span>`).join(' ');
  };
  lines.forEach(l => split(l, 70)); notes.forEach(n => split(n, 25));
  const setState = (node, state) => {
    if (!node || node.dataset.diveState === state) return;
    node.dataset.diveState = state;
    node.classList.toggle('dive-in', state === 'in'); node.classList.toggle('dive-out', state === 'out');
  };
  const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const mixc = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const rgb = c => `rgb(${c.map(v => Math.round(v)).join(',')})`;

  // the grid: N×N pixels that never move; each knows its distance from the middle and has its own glitter rhythm
  const N = 72, c0 = (N - 1) / 2, R = N / 2 - .3, px = [];
  const hash = (a, b) => { let h = Math.imul(a + 1, 374761393) ^ Math.imul(b + 1, 668265263); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const d = Math.hypot(x - c0, y - c0), i = y * N + x;
    if (d <= R) px.push({ x, y, i, r: d / R, sp: 1.2 + hash(i, 1) * 2.6, ph: hash(i, 2) * 9, o: hash(i, 3), row: -1, lon: 0, rim: 0 });
  }
  // which place on Earth a pixel looks at (seen from a little north, the axis leaning), for a world k times full size
  const DEG = Math.PI / 180, VIEW = 18 * DEG, LEAN = -14 * DEG;
  let map = null, aimed = -1;
  function aim(k) {
    if (k === aimed || !map) return; aimed = k;
    const rk = R * k, sv = Math.sin(VIEW), cv = Math.cos(VIEW), sl = Math.sin(LEAN), cl = Math.cos(LEAN);
    for (const c of px) {
      const X = (c.x - c0) / rk, Y = (c0 - c.y) / rk, q = X * X + Y * Y;
      if (q > 1) { c.row = -1; continue; }
      const x = X * cl - Y * sl, y = X * sl + Y * cl, z = Math.sqrt(1 - q);
      c.row = Math.min(map.H - 1, Math.floor((.5 - Math.asin(Math.max(-1, Math.min(1, z * sv + y * cv))) / Math.PI) * map.H));
      c.lon = Math.atan2(x, z * cv - y * sv) / DEG;
      c.rim = c.r * R > rk - 1.15 ? 1 : 0;
    }
  }
  arrived.then(() => import(`./globe-map${MIN}.js`)).then(m => { map = m; aimed = -1; }).catch(e => console.warn('[mission] the world did not load', e));

  const cv = document.createElement('canvas'); cv.setAttribute('aria-hidden', 'true'); cv.style.cssText = 'display:block;width:100%;height:100%';
  host.append(cv);
  const g = cv.getContext('2d');
  let visible = false, size = 0, last = 0, turn = 0, clock = 0, home = false;   // turn: degrees turned by time; clock: the glitter's own time
  new IntersectionObserver(es => { visible = es[0].isIntersecting; }).observe(root);
  const progress = () => { const r = root.getBoundingClientRect(); return Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - innerHeight))); };
  const win = (p, a, b) => p < a ? 'pre' : p < b ? 'in' : 'out';

  function frame(now) {
    if (visible) {
      const p = progress(), t = now / 1000, P = PAL[isNight() ? 'night' : 'day'];
      setState(lines[0], win(p, .02, .28)); setState(lines[1], win(p, .3, .48)); setState(lines[2], win(p, .5, .64));
      setState(lines[3], win(p, .66, .84)); setState(lines[4], p < .86 ? 'pre' : 'in');
      setState(notes[0], win(p, .05, .28)); setState(notes[1], win(p, .33, .48)); setState(notes[2], win(p, .53, .64));
      setState(notes[3], win(p, .69, .84)); setState(notes[4], p < .89 ? 'pre' : 'in');
      if (now - last < 30) { requestAnimationFrame(frame); return; }   // the pixels stand still and only change tone: 30 a second is plenty
      const W = host.clientWidth, dpr = Math.min(devicePixelRatio || 1, 2);
      if (W && W !== size) { size = W; cv.width = cv.height = Math.round(W * dpr); }
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height);
      // the world grows while the section arrives (in screens scrolled: from a third before it locks to half after)
      const top = root.getBoundingClientRect().top, grow = reduce ? 1 : sm(-.35, .5, -top / innerHeight);
      const light = sm(.01, .15, p), rest = sm(.3, .42, p), pull = sm(.5, .6, p), rr = sm(.66, .86, p) * 1.12;
      const heat = rest * (1 - sm(.66, .8, p)), calmed = sm(.7, .86, p), dt = Math.min(.05, (now - last) / 1000); last = now;
      // the empty Pacific (around 160° W) passes quicker, so there is mostly land to see
      const sea0 = ((12 - turn - p * 150 + 160) % 360 + 540) % 360 - 180, hurry = 1 + 2.2 * Math.exp(-sea0 * sea0 / 3200);
      if (!reduce) {
        // once calm, the world turns home (Europe and Africa in front), slowing down as it gets there, and drifts on from there
        let pace = hurry * (8 + heat * (14 + pull * 26) - calmed * 3);
        if (calmed < .3) home = false;
        else if (!home) {
          const left = ((12 - turn - p * 150 - 22) % 360 + 360) % 360;
          if (left < 4 || left > 350) home = true;
          pace += (Math.min(75, Math.max(6, left * .9)) - pace) * calmed;
        }
        turn += dt * pace; clock += dt * (1 + heat * (1.2 + pull * 1.6) - calmed * .55);
      }
      if (map && grow > .02) {
        aim(Math.max(.03, grow));
          // whole device pixels per dot, so the rows stay even
        const up = Math.max(2, Math.floor(cv.width / N)), s = Math.max(1, Math.round(up * .8)), o0 = Math.floor((cv.width - up * N) / 2);
        const mid = 12 - turn - p * 150, white = isNight() ? [255, 255, 255] : P.ink, sea = isNight() ? .07 : .09, sparks = [];
        for (const c of px) {
          if (c.row < 0) continue;
          const x = o0 + c.x * up, y = o0 + c.y * up;
          const cell = c.row * map.W + (Math.floor(((c.lon + mid) / 360 + 2.5) * map.W) % map.W + map.W) % map.W, v = map.cells[cell];
          const calm = sm(0, .14, rr - c.r), front = rr > 0 && rr < 1.1 ? Math.max(0, 1 - Math.abs(c.r - rr) / .045) : 0;
          const voice = rr > 0 && rr < .9 && c.r < 1.2 / R;                   // the one in the middle: the voice starts here
          // a place is online for good once its light came on; the more people, the more lights
          const lit = voice || (v && hash(cell, 7) < light * [0, .62, .84, .96][v]);
          if (!lit) {
            const a = (v ? .2 : c.rim ? .26 : sea) + front * .4;
            g.globalAlpha = a; g.fillStyle = rgb(mixc(P.ink, P.blue, Math.max(calm, front))); g.fillRect(x, y, s, s); continue;
          }
          // the glitter: every pixel draws a new number a few times a second; some flash up and fade
          const k = clock * c.sp + c.ph, n = Math.floor(k), h = hash(c.i, n);
          const base = v === 3 ? .72 : v === 2 ? .58 : .42, odds = (v === 3 ? .34 : v === 2 ? .24 : .15) * (1 - calm * .82);
          const flash = reduce || h > odds ? 0 : Math.pow(1 - (k - n), 1.6);
          let a = base + (h - .5) * .24 * (1 - calm);
          const restless = rest * (.55 + .45 * c.o) * (1 - calm);
          let col = mixc(mixc(P.ink, P.orange, restless), P.blue, calm);
          a += (Math.max(.78, a) - a) * Math.max(restless, calm);
          a += (1 - a) * Math.max(flash, front, voice ? 1 : 0);
          col = mixc(col, white, Math.max(flash * (restless > .3 ? .35 : .75), front * .6));
          g.globalAlpha = a; g.fillStyle = rgb(col); g.fillRect(x, y, s, s);
          if (flash > .35 && h < odds * .3) sparks.push(x, y, flash, col);
        }
        // the brightest ones glow a little onto their neighbours
        for (let i = 0; i < sparks.length; i += 4) { g.globalAlpha = sparks[i + 2] * .2; g.fillStyle = rgb(sparks[i + 3]); g.fillRect(sparks[i] - up, sparks[i + 1] - up, up * 2 + s, up * 2 + s); }
      }
      g.globalAlpha = 1;
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

/* =========================================================
   Section 5 — our solutions (what we teach, what we build)
   Here the experience hands over to the normal site: the section is the site's own background and slides up over the
   dark mission, which moves on at about a third of the speed behind it (parallax); the site's side lines start at its top edge.
     Fundamentals, Tinko and Rhythms each show what they do: see dive/solutions.js (loaded only on this page).
     Rhythms is the real app, the "Rhythms App Window" component, brought to life by main.js (dfsRhythmsApp).
   Webflow:
     [data-sol]                  the section (z-index above the mission, site background)
       [data-sol-lines]          .page_side-lines (fixed); clipped here so the lines start where the section starts
       [data-sol-rise]           the heading, words rise in
       [data-sol-path]           01 Learn it — 02 Set it up — 03 Protect it (.sol_seg lines draw in)
       [data-course-demo], [data-tinko-demo], [data-sol-rhythms]   the three demos (dive/solutions.js)
   ========================================================= */
function initSol(root) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  injectCSS();
  initTools(root);   // before main.js starts the Rhythms window and before the demos load, so only the first tool is laid out
  // the app icons. main.js's Rhythms app takes them from the Rhythms page's marquee chips; on this page there are
  // none, so a hidden set goes in now (dive.js runs before main.js's DOMContentLoaded start). Tinko's Dock uses them too.
  const CDN = 'https://cdn.prod.website-files.com/67f2341f69b4c6d58de38b9d/';
  const ICONS = [
    ['Instagram', CDN + '6ac8de5911e382a414a9e78c_rhythms-icon-instagram.png'],
    ['TikTok', CDN + '6ac8de5b08422163a5999814_rhythms-icon-tiktok.png'],
    ['YouTube', CDN + '6ac8de5d7bfdc43ba814b89d_rhythms-icon-youtube.png'],
    ['Reddit', CDN + '6ac8de5a63ab4f776e9138f1_rhythms-icon-reddit.png'],
    ['X (Twitter)', CDN + '6ac8de5cba765999ae0804c9_rhythms-icon-x.png'],
    ['Netflix', CDN + '6ac8de596ae1942412de144c_rhythms-icon-netflix.png'],
    ['Facebook', CDN + '6ac8de596ae1942412de1406_rhythms-icon-facebook.png'],
    ['Amazon', CDN + '6ac8de588b55c5ad693413d6_rhythms-icon-amazon.png'],
    ['Temu', CDN + '6ac8de5bfd45b280fff03bf4_rhythms-icon-temu.png'],
    ['CNN', CDN + '6ac8de5811d114640a3c42cf_rhythms-icon-cnn.png'],
    ['The New York Times', CDN + '6ac8de599d1e4163a8f5c5e9_rhythms-icon-nytimes.png'],
    ['Slack', CDN + '6ac8de5a11e382a414a9e88c_rhythms-icon-slack.png'],
    ['Messages', CDN + '6ac8de59bb2072d45c37fa8d_rhythms-icon-messages.png'],
    ['WhatsApp', CDN + '6ac8de5c11e382a414a9e946_rhythms-icon-whatsapp.png'],
    ['Discord', CDN + '6ac8de5908610c5688634232_rhythms-icon-discord.png'],
    ['Twitch', CDN + '6ac8de5c137df461d838e865_rhythms-icon-twitch.png']
  ];
  if (!document.querySelector('.rhythms-chip')) {
    const src = document.createElement('div'); src.hidden = true; src.setAttribute('aria-hidden', 'true');
    src.innerHTML = ICONS.map(([n, u]) => `<div class="rhythms-chip"><img src="${u}" alt="" loading="lazy"><span class="rhythms-chip_name">${n}</span></div>`).join('');
    root.append(src);
  }

  // the hand-over: side lines from the section's top edge down; the mission behind moves on at about a third of the
  // scroll, so the site slides over it quickly
  const lines = root.querySelector('[data-sol-lines]');
  const behind = document.querySelector('[data-mission-sticky]');
  // the sheet before it ([data-stand], what we stand for) does the same over the time story, and slides off over the mission
  const sheet = document.querySelector('[data-stand]'), story = document.querySelector('[data-time-sticky]');
  const shift = (el, y) => { const v = y ? `translate3d(0,${y.toFixed(1)}px,0)` : ''; if (el && !reduce && el.style.transform !== v && el._y !== v) { el._y = v; el.style.transform = v; } };
  // the section after this one opens on a full-width field that this one slides off ([data-found-field], see
  // dive/solutions.js): there the lines stop at this section's bottom edge, and come back once the field has gone by
  const field = document.querySelector('[data-found-field]');
  // and the close ([data-close], the dive's colours) at the end: the lines stop where it begins
  const close = document.querySelector('[data-close]');
  let last = '';
  function handover() {
    const r = root.getBoundingClientRect(), top = r.top, vh = innerHeight;
    let t = Math.max(0, Math.min(vh, top)), b = 0;
    if (field) {
      b = Math.max(0, Math.min(vh, vh - r.bottom));
      const fb = field.getBoundingClientRect().bottom;
      if (fb < vh) { t = Math.max(0, fb); b = 0; }
    }
    if (close) b = Math.max(b, Math.min(vh, vh - close.getBoundingClientRect().top));
    const s = sheet && sheet.getBoundingClientRect();
    if (s && s.top < vh && s.bottom > 0) { t = Math.max(0, s.top); b = Math.max(0, vh - s.bottom); }   // the lines along the sheet
    const clip = `inset(${t.toFixed(1)}px 0 ${b.toFixed(1)}px 0)`;
    if (lines && clip !== last) { last = clip; lines.style.clipPath = clip; }
    const over = y => { const d = vh - y; return d > 0 && d < vh ? d * .7 : 0; };          // covered from below: stays behind
    const off = y => y > 0 && y < vh ? -y * .7 : 0;                                        // uncovered: already there, under it
    if (s) shift(story, over(s.top));
    shift(behind, (s && off(s.bottom)) || over(top));
  }
  // it only follows the scroll (Lenis scrolls the window, so it fires every frame while moving), so it runs on scroll and
  // resize, not every frame (audit, 24 Oct)
  let hoRaf = 0;
  const kickHandover = () => { if (!hoRaf) hoRaf = requestAnimationFrame(() => { hoRaf = 0; handover(); }); };
  addEventListener('scroll', kickHandover, { passive: true });
  addEventListener('resize', kickHandover);
  new ResizeObserver(kickHandover).observe(document.body);
  kickHandover();

  // the heading rises in; the path draws its lines once it's in view
  const rise = root.querySelector('[data-sol-rise]');
  if (rise) {
    const text = rise.textContent.trim(); rise.setAttribute('aria-label', text);
    rise.innerHTML = `<span class="dive-txt" aria-hidden="true">${text.split(/\s+/).map((w, i) => `<span class="dive-w"><span class="dive-wi" style="transition-delay:${reduce ? 0 : i * 55}ms">${w}</span></span>`).join(' ')}</span>`;
  }
  const path = root.querySelector('[data-sol-path]');
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) e.target.classList.add(e.target === path ? 'is-in' : 'dive-in'); }), { threshold: .5 });
  [rise, path].filter(Boolean).forEach(n => io.observe(n));

  // the three products show what they do (dive/solutions.js, loaded only here): after the arrival, or straight away
  // when the page opens near them (a reload further down, a link to the footer)
  let solLoaded = false;
  const loadSol = () => {
    if (solLoaded) return; solLoaded = true;
    import(`../dive/solutions${MIN}.js`).then(m => m.initSolutions(root)).catch(e => console.warn('[sol] demos did not load', e));
  };
  arrived.then(() => idle(loadSol));
  if (location.hash) loadSol();
  new IntersectionObserver((es, o) => { if (es[0].isIntersecting) { o.disconnect(); loadSol(); } }, { rootMargin: '200% 0px' }).observe(root);
}

/* ---------- the tools, picked from a Dock ([data-tools]) ----------
   Rim, 18 Dec: the homepage gets a part for courses and a part for tools, and the tools are picked from a Mac's Dock
   with only our own apps in it. "People know what the Dock is", and three icons on one bar read as a suite.
   What it has to say: these three live on your Mac, side by side; press one and it shows what it does.

     [data-tools]                 the part (.sol_tools)
     [data-tool="tinko"]          an icon in the Dock (.sol_dock-item), its name inside (.sol_dock-name); the script
                                  adds the picture (cadence/dock/*.webp, a day and a night one)
     [data-tool-panel="tinko"]    what that tool shows: the row with its words and its demo

   The open tool is the Dock's own sign for it: the icon is larger and has the dot under it, and its name stands
   above. Only the open tool's row is laid out, so a demo that isn't shown is off screen to its own script and
   rests. Cadence's demo (cadence/demo.js, the one on /cadence) is fetched when the Dock comes near and started the
   first time Cadence is opened. A row comes in from the side it lies on in the Dock.

   Cadence at the Rhythms window's size (Rim, 18 Dec: "make the Cadence demo the same size as the Rhythms", he wants
   the whole demo in one view with the words beside it). In a column its own layout is one tall pane; so where the
   column has room (600 px and up) the demo is laid out 1000 wide, its full bar with all three panes, and scaled
   down into a box as tall as the Rhythms window (.sol_cadence around [data-cadence-demo]). Narrower, it keeps its
   own phone layout. With the rows side by side they also get one height, the tallest of the three, so nothing
   under the Dock moves when you switch. */
function initTools(root) {
  const host = root.querySelector('[data-tools]');
  if (!host) return;
  const tabs = [...host.querySelectorAll('[data-tool]')], panels = [...host.querySelectorAll('[data-tool-panel]')];
  const panelOf = t => panels.find(p => p.dataset.toolPanel === t.dataset.tool);
  if (tabs.length < 2 || !tabs.every(panelOf)) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const icon = n => new URL(`../cadence/dock/${n}.webp`, import.meta.url).href;
  const img = (n, cls) => `<img class="${cls}" src="${icon(n)}" alt="" width="96" height="96" loading="lazy" decoding="async">`;
  tabs[0].parentElement.setAttribute('role', 'tablist');
  tabs.forEach(t => {
    const name = t.dataset.tool, panel = panelOf(t);
    t.setAttribute('role', 'tab'); t.id = `tool-tab-${name}`;
    t.insertAdjacentHTML('afterbegin', `<span class="sol_dock-icon" aria-hidden="true">${img(name, 'is-day')}${img(name + '-night', 'is-night')}</span>`);
    panel.id = panel.id || `tool-${name}`; panel.setAttribute('role', 'tabpanel'); panel.setAttribute('aria-labelledby', t.id); t.setAttribute('aria-controls', panel.id);
  });

  const cadenceURL = new URL(`../cadence/demo${MIN}.js`, import.meta.url).href;
  let cadence = false;
  const startCadence = () => { if (cadence) return; cadence = true; import(cadenceURL).catch(e => { cadence = false; console.warn('[tools] the Cadence demo did not load', e); }); };

  // One measurement with all three rows laid out (never painted: the class goes on and off in one go): Cadence's
  // box takes the Rhythms window's height and its scale, and the rows take the height of the tallest.
  const cadHost = host.querySelector('[data-cadence-demo]'), cadBox = cadHost && cadHost.parentElement.matches('.sol_cadence') ? cadHost.parentElement : null;
  const CAD_W = 1000;
  let seen = {}, seenAt = 0;
  const measure = () => {
    host.classList.add('is-measuring'); host.classList.remove('is-even');
    let wide = false;
    if (cadBox) {
      cadBox.classList.remove('is-wide'); cadBox.style.height = '';
      const w = cadBox.clientWidth, rh = host.querySelector('[data-sol-rhythms]');
      wide = w >= 600;
      if (wide) { cadBox.classList.add('is-wide'); cadBox.style.setProperty('--cad-s', (w / CAD_W).toFixed(4)); cadBox.style.height = Math.round(rh && rh.offsetHeight || w / 1.5) + 'px'; }
    }
    if (wide && innerWidth >= 992) {
      // a row that isn't shown can measure short (Tinko's demo sizes itself while it is on screen), so each row also
      // keeps the height it had when it was last the open one, for as long as the window keeps its width
      if (seenAt !== innerWidth) { seen = {}; seenAt = innerWidth; }
      const tall = panels.map(p => { const k = p.dataset.toolPanel, h = p.offsetHeight; if (p.classList.contains('is-active')) seen[k] = h; return Math.max(h, seen[k] || 0); });
      host.style.setProperty('--tool-row', Math.max(...tall) + 'px'); host.classList.add('is-even');
    }
    host.classList.remove('is-measuring');
  };
  let due = 0;
  const remeasure = () => { if (!due) due = requestAnimationFrame(() => { due = 0; measure(); }); };
  addEventListener('resize', remeasure);
  // a row that gets its size later (the demos load after the page, and add to their cell) is measured again; setting
  // the shared height changes the cells once more, which settles on the next measurement
  const sized = new ResizeObserver(remeasure);
  panels.forEach(p => p.querySelectorAll('.split_section').forEach(c => sized.observe(c)));

  let at = -1;
  const show = i => {
    if (i === at || !tabs[i]) return;
    host.style.setProperty('--tool-dir', i > at ? 1 : -1);
    host.classList.toggle('is-moving', at >= 0 && !reduce);
    at = i;
    tabs.forEach((t, k) => { t.classList.toggle('is-on', k === i); t.setAttribute('aria-selected', k === i); t.tabIndex = k === i ? 0 : -1; panelOf(t).classList.toggle('is-active', k === i); });
    if (tabs[i].dataset.tool === 'cadence' && host.querySelector('[data-cadence-demo]')) startCadence();
    // the page below moved: anything that measured it measures again
    requestAnimationFrame(() => { if (window.ScrollTrigger) window.ScrollTrigger.refresh(); });
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => show(i));
    t.addEventListener('keydown', e => {
      const k = e.key, to = k === 'ArrowRight' ? (i + 1) % tabs.length : k === 'ArrowLeft' ? (i + tabs.length - 1) % tabs.length : k === 'Home' ? 0 : k === 'End' ? tabs.length - 1 : k === 'Enter' || k === ' ' ? i : -1;
      if (to < 0) return;
      e.preventDefault(); e.stopPropagation(); show(to); tabs[to].focus();
    });
  });
  show(0);
  host.classList.add('is-ready');
  measure();

  // Cadence's demo is fetched ahead, so opening it doesn't wait for the download
  if (host.querySelector('[data-cadence-demo]')) new IntersectionObserver((es, o) => {
    if (!es[0].isIntersecting) return;
    o.disconnect();
    const l = document.createElement('link'); l.rel = 'modulepreload'; l.href = cadenceURL; document.head.append(l);
  }, { rootMargin: '100% 0px' }).observe(host);
}

function injectCSS() {
  if (document.getElementById('dive-css')) return;
  const css = `
/* Only what the Designer can't hold lives here: the canvases and SVGs the script makes, the word and label
   animations, keyframes, and states the script switches. Colours, backgrounds, glass and spacing of the dive,
   time story, stand, mission and solutions sections are on their Webflow classes (dive_*, time_*, stand_*,
   mission_section, sol_*), using the --dive-*
   colour variables set above. The top bar only gets its in/out motion here (html.v2-top, html.v2-tucked). */
[data-dive-canvas] canvas{width:100%!important;height:100%!important;display:block}
[data-dive-logo] svg{display:block;width:100%;height:auto}
.dive-roll{display:inline-grid;justify-items:center}
.dive-roll>span{grid-area:1/1;white-space:nowrap}
.dive-ra,.dive-rb{display:inline-block;transition:transform .55s cubic-bezier(.625,.05,0,1)}
.dive-rb{transform:translateY(110%)}
[data-dive-cue]:hover .dive-ra,[data-dive-cue]:focus-visible .dive-ra,[data-dive-cue].is-alt .dive-ra{transform:translateY(-110%)}
[data-dive-cue]:hover .dive-rb,[data-dive-cue]:focus-visible .dive-rb,[data-dive-cue].is-alt .dive-rb{transform:none}
[data-dive-cue].is-leaving .dive-ra,[data-dive-cue].is-leaving .dive-rb{transform:translateY(-110%)!important}
[data-dive-cue-text]{animation:dive-pulse 2.4s ease-in-out infinite}
[data-dive-cue-line]{position:relative;overflow:hidden;background:color-mix(in srgb,currentColor 25%,transparent)}
[data-dive-cue-line]::after{content:"";position:absolute;inset:0;background:currentColor;transform:scaleY(0);transform-origin:top;animation:dive-draw 2.4s cubic-bezier(.625,.05,0,1) infinite}
@keyframes dive-pulse{0%,100%{opacity:.55}50%{opacity:1}}
@keyframes dive-draw{0%{transform:scaleY(0);transform-origin:top}45%{transform:scaleY(1);transform-origin:top}55%{transform:scaleY(1);transform-origin:bottom}100%{transform:scaleY(0);transform-origin:bottom}}
.dive-txt{display:block}
.dive-w{display:inline-block;overflow:hidden;vertical-align:top;padding:.06em .02em .12em;margin:-.06em -.02em -.12em}
.dive-wi{display:inline-block;transform:translateY(130%);transition:transform .8s cubic-bezier(.625,.05,0,1)}
.dive-in .dive-wi{transform:none}
.dive-out .dive-wi{transform:translateY(-130%)}
[data-time-canvas] canvas{width:100%!important;height:100%!important;display:block}
[data-time-grid] canvas{display:block;margin:0 auto}
.time-count-box{display:inline-flex;justify-content:flex-end;vertical-align:top;white-space:nowrap}
.time-count-box [data-odometer-part="mask"]{width:var(--time-digit,auto);text-align:center}
.dive-bg{position:fixed;inset:0;z-index:0;pointer-events:none;visibility:hidden}
.dive-bg-shader{position:absolute;inset:0}
.dive-bg-shader canvas{width:100%!important;height:100%!important;display:block}
@media (max-width:767px){[data-sol-path]{flex-wrap:wrap;gap:.6rem 1.2rem}[data-sol-path] .sol_seg{display:none}}
[data-sol-path] .sol_seg{background:linear-gradient(90deg,var(--brand-colors--blue) 50%,transparent 0) 0 0/6px 2px;transform-origin:left;transform:scaleX(0);transition:transform 1.1s cubic-bezier(.625,.05,0,1)}
[data-sol-path].is-in .sol_seg{transform:none}[data-sol-path].is-in .sol_seg:nth-of-type(4){transition-delay:.5s}
[data-sol-rhythms] .rhythms-window{box-shadow:0 0 0 1px var(--brand-colors--dark-bage)}
/* the top bar: up out of view until html.v2-top, then it drops in (Osmo curve); tucked away (scrolling down past the
   dive) it slides up quicker, and back down when you scroll up */
html:not(.v2-top) .navbar_component,html.v2-tucked .navbar_component{transform:translateY(-110%)}
html.v2-ready .navbar_component{transition:transform .9s cubic-bezier(.625,.05,0,1)}
html.v2-ready:not(.v2-top) .navbar_component{transition-delay:.15s}
html.v2-ready.v2-top .navbar_component{transition-duration:.55s}
html.v2-ready.v2-top.v2-just .navbar_component{transition-duration:.9s}
/* the tools' Dock: the resting look is on the Webflow classes (sol_dock*); here the picture the script adds, night,
   and the states: hover, the open tool, the row that is shown */
[data-tools] [data-tool]{-webkit-tap-highlight-color:transparent;-webkit-user-select:none;user-select:none}
[data-tools] [data-tool]:focus-visible{outline:2px solid var(--brand-colors--blue);outline-offset:2px;border-radius:1.2em}
.sol_dock-icon{display:block;width:100%;aspect-ratio:1}
.sol_dock-icon img{display:block;width:100%;height:100%;object-fit:contain;filter:drop-shadow(0 .28em .4em rgba(40,36,30,.3))}
html.dfs-night .sol_dock-icon .is-day,html:not(.dfs-night) .sol_dock-icon .is-night{display:none}
html.dfs-night .sol_dock{background-color:rgba(41,39,36,.5);box-shadow:inset 0 0 0 1px rgba(251,247,239,.14),0 1.8em 3em -2em rgba(0,0,0,.6)}
html.dfs-night .sol_dock-name{background-color:#e6e0d6;color:#1e1c1a}
html.dfs-night .sol_dock-item{color:#e6e0d6}
[data-tools].is-ready [data-tool]{transition:width .5s cubic-bezier(.16,1,.3,1)}
[data-tools].is-ready [data-tool]::after{content:"";position:absolute;left:50%;bottom:.22em;width:.3em;height:.3em;margin-left:-.15em;border-radius:50%;background:currentColor;opacity:0;transition:opacity .3s}
[data-tools].is-ready [data-tool].is-on::after{opacity:.75}
[data-tools].is-ready .sol_dock-name{opacity:0;transform:translateY(.45em);transition:opacity .35s,transform .5s cubic-bezier(.16,1,.3,1)}
[data-tools].is-ready [data-tool].is-on .sol_dock-name,[data-tools].is-ready [data-tool]:focus-visible .sol_dock-name{opacity:1;transform:none}
[data-tools].is-ready [data-tool].is-on{width:var(--dock-open,5.9em)}
@media (hover:hover){
  [data-tools].is-ready [data-tool]:hover:not(.is-on){width:var(--dock-hover,5em)}
  [data-tools].is-ready [data-tool]:hover .sol_dock-name{opacity:1;transform:none}
  [data-tools].is-ready .sol_dock:hover [data-tool].is-on:not(:hover) .sol_dock-name{opacity:0}
}
[data-tools]{overflow-x:clip}
[data-tools].is-ready:not(.is-measuring) [data-tool-panel]:not(.is-active){display:none}
[data-tools].is-even [data-tool-panel] .split_grid{min-height:var(--tool-row)}
.sol_cadence.is-wide{display:flex;align-items:center}
.sol_cadence.is-wide [data-cadence-demo]{flex:none;width:1000px;transform-origin:0 50%;transform:scale(var(--cad-s,1))}
[data-tools].is-moving [data-tool-panel].is-active{animation:tool-in .6s cubic-bezier(.16,1,.3,1) backwards}
@keyframes tool-in{from{opacity:0;transform:translateX(calc(var(--tool-dir,1)*2rem))}}
.sol_cadence:not(.is-wide) [data-cadence-demo]:empty,.split_section>[data-cadence-demo]:empty{aspect-ratio:var(--cadence-room,704/690)}
@media (prefers-reduced-motion: reduce){[data-tools].is-ready [data-tool],[data-tools].is-ready .sol_dock-name{transition:none}}
@media (prefers-reduced-motion: reduce){html.v2-ready .navbar_component{transition-duration:.01s!important}}
@media (prefers-reduced-motion: reduce){[data-dive-cue-text],[data-dive-cue-line]::after{animation:none}[data-dive-cue-line]::after{transform:scaleY(1)}.dive-wi,.dive-ra,.dive-rb{transition:none}}
`;
  const s = document.createElement('style'); s.id = 'dive-css'; s.textContent = css; document.head.append(s);
}

/* the looping CSS and SVG animations (the cue's pulse, the Tinko and Rhythms demos, the player's spinner) keep the main thread busy every frame even out of view: they hold
   still while their part of the page is off screen (audit, 24 Oct). Only pauses what it paused itself, so a spinner
   another script stopped stays stopped. */
function pauseOffscreen(sel) {
  const st = document.createElement('style');
  st.textContent = '.dfs-off,.dfs-off *,.dfs-off *::before,.dfs-off *::after{animation-play-state:paused!important}';
  document.head.append(st);
  const held = new WeakSet();
  const io = new IntersectionObserver(es => es.forEach(e => {
    const off = !e.isIntersecting;
    e.target.classList.toggle('dfs-off', off);
    e.target.querySelectorAll('svg').forEach(s => {
      if (!s.pauseAnimations || !s.querySelector('animate, animateTransform, animateMotion')) return;
      if (off && !s.animationsPaused()) { s.pauseAnimations(); held.add(s); } else if (!off && held.has(s)) { s.unpauseAnimations(); held.delete(s); }
    });
  }), { rootMargin: '10% 0px' });
  document.querySelectorAll(sel).forEach(el => io.observe(el));
}
