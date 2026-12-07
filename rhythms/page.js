/* Rhythms landing page: the live demos. Plain JS; GSAP, ScrollTrigger and SplitText come from the site. */
(function () {
var root = document.documentElement;
root.classList.add('rhythms-js');
var reduce = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
var gs = window.gsap;
var $ = function (s, el) { return (el || document).querySelector(s); };
var $$ = function (s, el) { return [].slice.call((el || document).querySelectorAll(s)); };
var shots = $$('[data-rhythms-night]').map(function (wrap) {
var img = wrap.tagName === 'IMG' ? wrap : $('img', wrap);
if (img) img.dataset.rhythmsNightSrc = wrap.getAttribute('data-rhythms-night');
return img;
}).filter(function (img) { return img && !img.classList.contains('rhythms-window_image'); }); // the hero's old picture is never shown (the live window replaced it), so it gets no night twin either
shots.forEach(function (img) {
var box = img.parentNode.clientWidth;
if (box && img.getAttribute('srcset')) img.setAttribute('sizes', Math.ceil(box) + 'px'); // the width it's really shown at, so a phone or a plain screen takes a smaller file
img.dataset.rhythmsDay = img.getAttribute('src');
img.dataset.rhythmsDaySet = img.getAttribute('srcset') || '';
img.dataset.rhythmsDaySizes = img.getAttribute('sizes') || '';
img.addEventListener('error', function () { if (img.getAttribute('srcset')) { img.removeAttribute('srcset'); img.removeAttribute('sizes'); } }); // a smaller size that isn't there: the full picture
});
// The other theme's picture is only fetched when it's needed: on the switch itself, or a moment earlier
// when the pointer reaches the moon. A picture that's already on screen stays until the new one has loaded.
var otherSrc = function (img, night) { return night ? img.dataset.rhythmsNightSrc : img.dataset.rhythmsDay; };
// The night picture comes in the same smaller sizes as the day one (Webflow makes them under the same
// names), so a plain screen at night takes a 75 KB file like it does by day, not the full 370 KB.
var otherSet = function (img, night) {
var set = img.dataset.rhythmsDaySet || '';
if (!night || !set) return set;
var day = (img.dataset.rhythmsDay || '').replace(/\.\w+$/, ''), dark = (img.dataset.rhythmsNightSrc || '').replace(/\.\w+$/, '');
return day && dark && set.indexOf(day) >= 0 ? set.split(day).join(dark) : '';
};
function fetchShot(img, night, done) {
var pre = new Image(), set = otherSet(img, night);
if (done) pre.onload = pre.onerror = done;
if (set) { pre.sizes = img.dataset.rhythmsDaySizes; pre.srcset = set; }
pre.src = otherSrc(img, night);
}
function applyNight() {
var night = root.classList.contains('dfs-night');
shots.forEach(function (img) {
var want = otherSrc(img, night);
if (img.getAttribute('src') === want) return;
var swap = function () {
if (root.classList.contains('dfs-night') !== night) return;
var set = otherSet(img, night);
if (set) {
if (img.dataset.rhythmsDaySizes) img.setAttribute('sizes', img.dataset.rhythmsDaySizes); // sizes first, or Safari picks the largest file for a moment
img.setAttribute('srcset', set); // and the new set before the new src: with the set gone first, Safari fetched the old full-size picture once more
img.setAttribute('src', want);
} else { img.setAttribute('src', want); img.removeAttribute('srcset'); img.removeAttribute('sizes'); }
};
if (img.complete && img.naturalWidth) fetchShot(img, night, swap);
else swap();
});
}
applyNight();
new MutationObserver(applyNight).observe(root, { attributes: true, attributeFilter: ['class'] });
var warmed = false;
document.addEventListener('pointerover', function (e) {
if (warmed || !e.target.closest || !e.target.closest('.dfs-night-toggle,[data-app-night]')) return;
warmed = true;
var night = !root.classList.contains('dfs-night');
shots.forEach(function (img) { if (img.complete && img.naturalWidth) fetchShot(img, night); });
}, { passive: true });
// Hero intro. The tag, the text and the button are in the first paint (page.css). The title's lines rise
// as soon as its font is in, or after 0.6 s without it; if this script itself came late, the title has
// already come in through CSS and is left alone. The app window shows once main.js has built it.
var title = $('[data-rhythms-intro-title]');
var tilt = $('[data-rhythms-tilt]');
var after = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
var fontsIn = Promise.race([document.fonts && document.fonts.ready ? document.fonts.ready : after(0), after(600)]);
var appIn = Promise.race([new Promise(function (r) { if (window.dfsRhythms) r(); else window.addEventListener('dfs-rhythms-ready', r, { once: true }); }), after(2500)]);
if (tilt && gs && window.ScrollTrigger && !reduce) {
// set straight away, so the window never shows flat first
gs.fromTo(tilt, { rotationX: 18, scale: 0.9, yPercent: 2 }, {
rotationX: 0, scale: 1, yPercent: 0, ease: 'none',
scrollTrigger: { trigger: tilt, start: 'top bottom', end: 'top 22%', scrub: 0.6 }
});
}
if (title && gs && window.SplitText && !reduce && parseFloat(getComputedStyle(title).opacity) === 0) {
title.style.animation = 'none'; // ours from here: it stays hidden until its lines rise
// What a screen reader hears: the two lines with a space between them (the split's own label ran them together, "Rhythm.Your")
var spoken = (function () { var c = title.cloneNode(true); $$('br', c).forEach(function (b) { b.parentNode.replaceChild(document.createTextNode(' '), b); }); return c.textContent.replace(/\s+/g, ' ').trim(); })();
fontsIn.then(function () {
title.style.visibility = 'visible';
SplitText.create(title, { type: 'lines', mask: 'lines', linesClass: 'rhythms-line', autoSplit: true,
onSplit: function (self) { title.setAttribute('aria-label', spoken); return gs.from(self.lines, { yPercent: 110, duration: 1.3, stagger: 0.12, ease: 'expo.out', delay: 0.05 }); } });
title.setAttribute('aria-label', spoken);
});
}
if (tilt) {
tilt.style.animation = 'none';
Promise.all([fontsIn, appIn]).then(function () {
if (gs && !reduce) gs.fromTo(tilt, { y: 22, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 1.1, ease: 'expo.out', delay: 0.3, clearProps: 'opacity' });
else tilt.style.visibility = 'visible';
});
}
var toast = $('[data-rhythms-toast]');
if (toast && gs && !reduce) (function () {
var tagEl = $('[data-rhythms-toast-tag]', toast), message = $('[data-rhythms-toast-message]', toast);
var bar = $('.rhythms-toast_bar', toast), close = $('[data-rhythms-toast-close]', toast);
var CLOSED = ['TikTok', 'YouTube', 'Instagram', 'Netflix', 'Reddit']; // fallback; the live list comes from the app demo above (main.js dfsRhythmsApp)
var SECONDS = 10, index = 0, drain = null, open = true, seen = true, waiting = false;
bar.style.animation = 'none';
function run() { if (drain) drain.kill(); drain = gs.to(bar, { scaleX: 0, duration: SECONDS * gs.getProperty(bar, 'scaleX'), ease: 'none', onComplete: hide, paused: !seen }); }
function show() {
if (!seen) { waiting = true; return; } // off screen: the next one waits until the hero is back
waiting = false;
open = true;
tagEl.textContent = 'Evenings'; // like the app: the toast is tagged with the rhythm's name
var list = (window.dfsRhythms && window.dfsRhythms.sitesOf('Evenings')) || [];
if (!list.length) list = CLOSED;
message.textContent = list[index % list.length] + ' is resting until tomorrow 07:00.';
gs.set(bar, { scaleX: 1 });
gs.fromTo(toast, { autoAlpha: 0, x: -14, scale: 0.97 }, { autoAlpha: 1, x: 0, scale: 1, duration: 0.7, ease: 'expo.out' });
run();
}
function hide() {
if (!open) return;
open = false;
if (drain) drain.kill();
gs.to(toast, { autoAlpha: 0, x: -10, scale: 0.97, duration: 0.35, ease: 'power2.in', onComplete: function () { index++; setTimeout(show, 2400); } });
}
toast.addEventListener('mouseenter', function () { if (!open) return; if (drain) { drain.kill(); drain = null; } gs.to(bar, { scaleX: 1, duration: 0.4, ease: 'power2.out' }); });
toast.addEventListener('mouseleave', function () { if (open) run(); });
close.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); hide(); });
run();
// Nothing ticks while the hero is off screen
if ('IntersectionObserver' in window) new IntersectionObserver(function (entries) {
seen = entries[0].isIntersecting;
if (!seen) { if (drain) drain.pause(); }
else if (waiting) show();
else if (open && drain) drain.resume();
else if (open && !toast.matches(':hover')) run();
}).observe(toast.closest('section') || toast);
})();
// The CSS loops (button shine, testimonials, the calm page's breath, typing carets) rest while their section is off screen
if ('IntersectionObserver' in window) (function () {
var io = new IntersectionObserver(function (entries) {
entries.forEach(function (e) { e.target.classList.toggle('rhythms-off', !e.isIntersecting); });
});
var watched = [];
$$('.rhythms-download_shine, [data-rhythms-reviews], [data-rhythms-blockpage], .rhythms-calmpage_breath, [data-rhythms-caret], [data-rhythms-slider], [data-rhythms-app]').forEach(function (el) {
var section = el.closest('section') || el;
if (watched.indexOf(section) < 0) { watched.push(section); io.observe(section); }
});
})();
$$('[data-rhythms-marquee]').forEach(function (marquee) {
var start = function () {
var lists = $$('[data-css-marquee-list]', marquee);
var width = lists.reduce(function (w, l) { return w + l.offsetWidth; }, 0);
var wide = Math.max(marquee.offsetWidth, window.screen ? screen.width : 0);
var copies = width ? Math.max(1, Math.ceil(wide / width)) : 1;
for (var i = 0; i < copies; i++) lists.forEach(function (l) { var c = l.cloneNode(true); c.setAttribute('aria-hidden', 'true'); marquee.appendChild(c); });
var speed = parseFloat(marquee.getAttribute('data-css-marquee-speed')) || 40;
var all = $$('[data-css-marquee-list]', marquee);
all.forEach(function (l) { l.style.animationDuration = l.offsetWidth / speed + 's'; });
new IntersectionObserver(function (entries) {
all.forEach(function (l) { l.style.animationPlayState = entries[0].isIntersecting && !reduce ? 'running' : 'paused'; });
}).observe(marquee);
};
document.fonts && document.fonts.ready ? document.fonts.ready.then(start) : start();
});
$$('.rhythms-calmpage_star, .rhythms-cta_star').forEach(function (star, i) {
if (reduce) return;
var angle = 0;
setTimeout(function () { setInterval(function () { angle += 45; star.style.transform = 'rotate(' + angle + 'deg)'; }, 6000); }, 4000 + i * 1500);
});
$$('[data-rhythms-zips]').forEach(function (grid) {
if (reduce || !gs) return;
var visible = false, live = 0;
var avoid = grid.getAttribute('data-rhythms-zips') ? $(grid.getAttribute('data-rhythms-zips')) : null;
new IntersectionObserver(function (entries) { visible = entries[0].isIntersecting; }).observe(grid);
function zip() {
setTimeout(zip, 2000 + Math.random() * 2000); // the app's own pace (GridZips): one every 2 to 4 s, at most three
if (!visible || document.hidden || live >= 3) return;
var box = grid.getBoundingClientRect(), cols = Math.floor(box.width / 32);
var top = Math.max(0, -box.top), bottom = Math.min(box.height, window.innerHeight - box.top);
var length = 56 + Math.random() * 120, travel = 140 + Math.random() * 300;
if (cols < 2 || bottom - top < length + travel) return;
var x = (1 + Math.floor(Math.random() * (cols - 1))) * 32;
var y = top + Math.random() * (bottom - top - length - travel);
if (avoid) { // not behind the app window
var a = avoid.getBoundingClientRect();
if (x > a.left - box.left && x < a.right - box.left && y + length + travel > a.top - box.top && y < a.bottom - box.top) return;
}
var line = document.createElement('span');
line.className = 'rhythms-zip';
line.style.left = x + 'px';
line.style.top = y + 'px';
line.style.height = length + 'px';
grid.appendChild(line); live++;
gs.fromTo(line, { y: 0, autoAlpha: 0 }, {
y: travel, duration: 1.4 + Math.random() * 1.2, ease: 'power1.inOut',
keyframes: { autoAlpha: [0, 1, 1, 0] },
onComplete: function () { line.remove(); live--; }
});
}
setTimeout(zip, 400);
});
var shotFrame = $('[data-rhythms-shot]'), steps = $$('[data-rhythms-step]');
if (shotFrame && steps.length) (function () {
var img = $('img', shotFrame);
var STOPS = (shotFrame.getAttribute('data-rhythms-stops') || '0,0.38,1').split(',').map(Number); // where each step starts, as a share of the picture's height (the empty space above When, What closes and Lock). Set on the picture's frame, so a new picture only needs new numbers there
var STEP_TIME = 5.5, current = -1, visible = false, timer = null;
var stacked = window.matchMedia('(max-width: 767px)'); // phones: the picture sticks under the nav and the step you scroll to is the one on show (no timer)
// The steps move on by themselves until you take over: they wait while the pointer is on the steps or the
// picture, and a click on a step ends it (that step then stays, its line full)
var auto = !!gs && !reduce, held = false, filling = null;
function go(i) {
current = i;
if (timer) timer.kill();
timer = filling = null;
steps.forEach(function (s, j) {
s.classList.toggle('is-active', j === i);
s.setAttribute('aria-pressed', j === i);
var fill = $('.rhythms-step_fill', s);
if (!fill || !gs) return;
gs.killTweensOf(fill);
if (j === i && !auto) { gs.to(fill, { scaleX: 1, duration: reduce ? 0 : 0.4, ease: 'power2.out' }); return; }
gs.set(fill, { scaleX: 0 });
if (j === i && stacked.matches) gs.set(fill, { scaleX: 1 });
else if (j === i && visible) filling = gs.to(fill, { scaleX: 1, duration: STEP_TIME, ease: 'none', paused: held });
});
var room = i === STOPS.length - 1 ? img.clientWidth * 24 / 1080 : 0; // under the last screen: a little more room below Add rhythm than the screenshot has
var max = 1 - (shotFrame.clientHeight - room) / Math.max(1, img.clientHeight);
var y = -Math.min(STOPS[i] || 0, Math.max(0, max)) * 100;
if (gs && !reduce) gs.to(img, { yPercent: y, duration: 1.1, ease: 'expo.inOut', overwrite: true });
else img.style.transform = 'translateY(' + y + '%)';
if (visible && auto && !stacked.matches) timer = gs.delayedCall(STEP_TIME, function () { go((current + 1) % steps.length); }).paused(held);
}
steps.forEach(function (s, i) {
s.setAttribute('role', 'button'); // links in Webflow (href="#") that do a button's job
s.addEventListener('click', function (e) { e.preventDefault(); auto = false; go(i); });
s.addEventListener('keydown', function (e) { if (e.key === ' ') { e.preventDefault(); auto = false; go(i); } });
});
[steps[0].parentNode, shotFrame].forEach(function (el) {
el.addEventListener('pointerenter', function (e) { if (e.pointerType !== 'mouse') return; held = true; if (timer) timer.pause(); if (filling) filling.pause(); });
el.addEventListener('pointerleave', function (e) { if (e.pointerType !== 'mouse') return; held = false; if (timer) timer.resume(); if (filling) filling.resume(); });
});
go(0);
if (!img.complete) img.addEventListener('load', function () { go(current < 0 ? 0 : current); }, { once: true }); // on /rhythms#how the lazy picture is still 0 high here
if (!('IntersectionObserver' in window)) return;
new IntersectionObserver(function (entries) {
var was = visible; visible = entries[0].isIntersecting;
if (visible && !was) go(current < 0 ? 0 : current);
if (!visible && timer) timer.kill();
}, { threshold: 0.35 }).observe(shotFrame.parentNode);
var lastWidth = window.innerWidth, band = null;
// phones: a thin line just under the stuck picture; the step that crosses it goes on show
// the stuck picture lets go when the last step reaches it, so that step never slides under it (styles.css uses this height)
function lastStep() {
var tail = steps[steps.length - 1].offsetHeight;
for (var after = steps[0].parentNode.nextElementSibling; after; after = after.nextElementSibling) tail += after.offsetHeight + (parseFloat(getComputedStyle(after).marginTop) || 0); // and whatever follows the steps (the "read how" link)
shotFrame.closest('section').style.setProperty('--rhythms-last-step', (stacked.matches ? tail : 0) + 'px');
}
if ('ResizeObserver' in window) (function (ro) { for (var el = steps[0].parentNode; el; el = el.nextElementSibling) ro.observe(el); })(new ResizeObserver(lastStep)); // they grow when the fonts arrive
function watchSteps() {
if (band) band.disconnect();
band = null;
lastStep();
if (!stacked.matches) return;
// The step on show is the first one whose title is still in sight under the stuck picture (it used to be
// the one sliding under it, so the picture showed a step whose title you could no longer read). The
// observer only says "something moved"; a step's own position decides.
var line = Math.round(shotFrame.parentNode.getBoundingClientRect().height) + 64; // the nav and the picture's block: the picture's lower edge
var marks = []; for (var m = 0; m <= 20; m++) marks.push(m / 20);
band = new IntersectionObserver(function () {
if (!stacked.matches) return;
var i = steps.length - 1;
for (var j = 0; j < steps.length; j++) if (steps[j].getBoundingClientRect().top >= line - 28) { i = j; break; } // 28px: the step's own air above its title
if (i !== current) go(i);
}, { rootMargin: '-' + line + 'px 0px 0px 0px', threshold: marks });
steps.forEach(function (s) { band.observe(s); });
}
watchSteps();
// only when the width changes: iOS Safari also fires resize when its toolbar slides away mid-scroll, which restarted the step
window.addEventListener('resize', function () { if (window.innerWidth === lastWidth) return; lastWidth = window.innerWidth; go(current); watchSteps(); });
})();
// Links to a place on this page (nav, buttons): a quick jump that starts at once and eases out, through
// Lenis, instead of Webflow's slow start. On the way Amber's orange stays out (page.css: .rhythms-jump).
// It listens on the body: a link's own click handler runs first (and can take the click), Webflow's
// handler on the document comes after and is stopped here.
var jumpTimer = null;
document.body.addEventListener('click', function (e) {
var a = e.target.closest && e.target.closest('a[href^="#"]');
if (!a || !window.lenis || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
var id = a.getAttribute('href').slice(1), target = id && document.getElementById(id);
if (!target) return;
e.preventDefault();
e.stopPropagation();
var nav = $('.navbar_component'), seconds = reduce ? 0 : 1.2;
root.classList.add('rhythms-jump');
clearTimeout(jumpTimer);
jumpTimer = setTimeout(function () {
root.classList.remove('rhythms-jump');
// like Webflow: the keyboard carries on from where the page went
var had = target.hasAttribute('tabindex');
if (!had) target.setAttribute('tabindex', '-1');
target.classList.add('wf-force-outline-none');
target.focus({ preventScroll: true });
target.classList.remove('wf-force-outline-none');
if (!had) target.removeAttribute('tabindex');
}, seconds * 1000 + 200);
window.lenis.scrollTo(target, { offset: -(nav ? nav.offsetHeight : 0), duration: seconds, immediate: reduce, easing: function (t) { return 1 - Math.pow(1 - t, 4); } });
if (history.pushState && location.hash !== '#' + id) history.pushState(null, '', '#' + id);
});
var table = $('[data-rhythms-table]');
var corner = table && $('[role="columnheader"]', table);
if (corner && !corner.textContent.trim()) corner.innerHTML = '<span class="rhythms-sr">Feature</span>'; // the empty corner cell gets a name for screen readers
if (table && gs && !reduce && 'IntersectionObserver' in window) (function () {
var rows = $$('[data-rhythms-table-row]', table);
gs.set(rows, { autoAlpha: 0, y: 10 });
var io = new IntersectionObserver(function (entries) {
if (!entries[0].isIntersecting) return;
io.disconnect();
gs.to(rows, { autoAlpha: 1, y: 0, duration: 0.6, stagger: 0.12, ease: 'expo.out' });
}, { threshold: 0.3 });
io.observe(table);
})();
$$('[data-rotating-title]').forEach(function (heading) {
if (reduce) {
var span = $('[data-rotating-words]', heading), words = (span.getAttribute('data-rotating-words') || '').split(',');
span.textContent = words[words.length - 1].trim();
return;
}
if (gs && window.ScrollTrigger) gs.from(heading, { y: 24, autoAlpha: 0, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: heading, start: 'top 85%', once: true } });
});
// Testimonials on touch: the columns hold still while a finger rests on a card (a pointer does the same through CSS)
$$('.rhythms-reviews_columns').forEach(function (cols) {
var hold = function (on) { return function () { cols.classList.toggle('is-held', on); }; };
cols.addEventListener('touchstart', hold(true), { passive: true });
cols.addEventListener('touchend', hold(false), { passive: true });
cols.addEventListener('touchcancel', hold(false), { passive: true });
});
$$('[data-rhythms-reviews]').forEach(function (column) {
var track = $('.rhythms-reviews_track', column);
if (!track) return;
if (gs && window.ScrollTrigger && !reduce) {
var way = column.getAttribute('data-rhythms-reviews') === 'down' ? 1 : -1;
gs.fromTo(column, { y: -way * 70 }, { y: way * 70, ease: 'none', scrollTrigger: { trigger: column.parentNode, start: 'top bottom', end: 'bottom top', scrub: 0.8 } });
}
$$('.rhythms-review', track).forEach(function (card) { var c = card.cloneNode(true); c.setAttribute('aria-hidden', 'true'); track.appendChild(c); });
});
})();
/* 3D Perspective Hover by Osmo Supply (osmo.supply), as provided. Used on the hero window. */
function init3dPerspectiveHover() {
const canHover = window.matchMedia?.('(hover: hover) and (pointer: fine)').matches;
if (!canHover) return () => {};
const nodeList = document.querySelectorAll('[data-3d-hover-target]');
if (!nodeList.length) return () => {};
if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return () => {};
const DEFAULT_MAX_DEG = 20;
const EASE = 'power3.out';
const DURATION  = 0.5;
const targets = Array.from(nodeList).map((el) => {
const maxAttr = parseFloat(el.getAttribute('data-max-rotate'));
const maxRotate = Number.isFinite(maxAttr) ? maxAttr : DEFAULT_MAX_DEG;
const setRotationX = gsap.quickSetter(el, 'rotationX', 'deg');
const setRotationY = gsap.quickSetter(el, 'rotationY', 'deg');
return {
el,
maxRotate,
rect: el.getBoundingClientRect(),
proxy: { rx: 0, ry: 0 },
setRotationX,
setRotationY,
};
});
let mouseX = window.innerWidth / 2;
let mouseY = window.innerHeight / 2;
let isFrameScheduled = false;
function measureAll() {
for (const target of targets) {
target.rect = target.el.getBoundingClientRect();
}
}
function onPointerMove(event) {
mouseX = event.clientX;
mouseY = event.clientY;
if (!isFrameScheduled) {
isFrameScheduled = true;
requestAnimationFrame(updateAll);
}
}
function updateAll() {
isFrameScheduled = false;
for (const target of targets) {
const { rect, maxRotate, proxy, setRotationX, setRotationY } = target;
const centerX = rect.left + rect.width  / 2;
const centerY = rect.top  + rect.height / 2;
const normX = Math.max(-1, Math.min(1, (mouseX - centerX) / ((rect.width  / 2) || 1)));
const normY = Math.max(-1, Math.min(1, (mouseY - centerY) / ((rect.height / 2) || 1)));
// DFS: it leans towards the pointer from outside, and lies flat while the pointer is on it, so what you click holds still
const inside = mouseX >= rect.left && mouseX <= rect.right && mouseY >= rect.top && mouseY <= rect.bottom;
const rotationY = inside ? 0 : normX * maxRotate;
const rotationX = inside ? 0 : -normY * maxRotate;
gsap.to(proxy, {
rx: rotationX,
ry: rotationY,
duration: DURATION,
ease: EASE,
overwrite: true,
onUpdate: () => {
setRotationX(proxy.rx);
setRotationY(proxy.ry);
}
});
}
}
function onResize() { requestAnimationFrame(measureAll); }
function onScroll() { requestAnimationFrame(measureAll); }
measureAll();
document.addEventListener('pointermove', onPointerMove, { passive: true });
window.addEventListener('resize', onResize, { passive: true });
window.addEventListener('scroll', onScroll, { passive: true });
function destroy() {
document.removeEventListener('pointermove', onPointerMove);
window.removeEventListener('resize', onResize);
window.removeEventListener('scroll', onScroll);
}
return destroy;
}
document.addEventListener('DOMContentLoaded', () => {
init3dPerspectiveHover();
});
/* Rotating Text by Osmo Supply (osmo.supply), as provided. Used on the features heading. */
gsap.registerPlugin(SplitText);
function initRotatingText() {
document.querySelectorAll('[data-rotating-title]').forEach((heading) => {
const stepDuration = parseFloat(heading.getAttribute('data-step-duration') || '1.75');
SplitText.create(heading, {
type: 'lines',
mask: 'lines',
autoSplit: true,
linesClass: 'rotating-line',
onSplit(instance) {
const rotatingSpan = heading.querySelector('[data-rotating-words]');
if (!rotatingSpan) return;
const rawWords = rotatingSpan.getAttribute('data-rotating-words') || '';
const words = rawWords
.split(',')
.map((w) => w.trim())
.filter(Boolean);
if (!words.length) return;
const wrapper = document.createElement('span');
wrapper.className = 'rotating-text__inner';
const wordEls = words.map((word) => {
const el = document.createElement('span');
el.className = 'rotating-text__word';
el.textContent = word;
wrapper.appendChild(el);
return el;
});
rotatingSpan.textContent = '';
rotatingSpan.appendChild(wrapper);
requestAnimationFrame(() => {
const inDuration = 0.75;
const outDuration = 0.6;
gsap.set(wordEls, { yPercent: 150, autoAlpha: 0 });
let activeIndex = 0;
const firstWord = wordEls[activeIndex];
gsap.set(firstWord, { yPercent: 0, autoAlpha: 1 });
const firstWidth = firstWord.getBoundingClientRect().width;
wrapper.style.width = firstWidth + 'px';
function showNext() {
const nextIndex = (activeIndex + 1) % wordEls.length;
const prev = wordEls[activeIndex];
const current = wordEls[nextIndex];
const targetWidth = current.getBoundingClientRect().width;
gsap.to(wrapper, {
width: targetWidth,
duration: inDuration,
ease: 'power4.inOut'
});
if (prev && prev !== current) {
gsap.to(prev, {
yPercent: -150,
autoAlpha: 0,
duration: outDuration,
ease: 'power4.inOut'
});
}
gsap.fromTo(
current,
{ yPercent: 150, autoAlpha: 0 },
{
yPercent: 0,
autoAlpha: 1,
duration: inDuration,
ease: 'power4.inOut'
}
);
activeIndex = nextIndex;
gsap.delayedCall(stepDuration, showNext);
}
if (wordEls.length > 1) {
gsap.delayedCall(stepDuration, showNext);
}
});
}
});
});
}
document.addEventListener("DOMContentLoaded", function () {
if (!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) initRotatingText();
});
