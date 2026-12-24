/* DFS night mode, part 2 (end of <body>): the toggle button and the shift. */
(function () {
  var root = document.documentElement;
  // The night images sit next to this script (dfs-scripts/night/ on jsDelivr).
  var BASE = ((document.currentScript && document.currentScript.src) || '').replace(/[^/]*$/, '');
  var NIGHT_HERO = BASE + 'HERO_BG_4-night.webp';
  var NIGHT_OVERVIEW = BASE + 'BG_v5-night.webp';
  var THEME = { day: '#201A1A', night: '#141820' };

  // Pixel icons, drawn on a 9x9 grid so they match the pixel-zen look.
  function pixels(rows, cls) {
    var r = '';
    rows.forEach(function (row, y) {
      for (var x = 0; x < row.length; x++) if (row[x] === 'X') r += '<rect x="' + x + '" y="' + y + '" width="1" height="1"/>';
    });
    return '<svg class="' + cls + '" viewBox="0 0 9 9" fill="currentColor" aria-hidden="true">' + r + '</svg>';
  }
  var MOON = pixels(['...XXXX..', '.XXXX....', '.XXX.....', 'XXX......', 'XXX......', 'XXX......', '.XXX.....', '.XXXX....', '...XXXX..'], 'dfs-moon');
  var SUN = pixels(['....X....', '.X.....X.', '...XXX...', '..XXXXX..', 'X.XXXXX.X', '..XXXXX..', '...XXX...', '.X.....X.', '....X....'], 'dfs-sun');

  var isNight = function () { return root.classList.contains('dfs-night'); };

  // Hero is an <img>, so swap its source (backgrounds are handled in CSS).
  var heroes = [].slice.call(document.querySelectorAll('.hero_background-image'));
  heroes.forEach(function (img) { img.dataset.daySrc = img.getAttribute('src'); img.dataset.daySrcset = img.getAttribute('srcset') || ''; });
  function applyImages(night) {
    heroes.forEach(function (img) {
      if (night) { img.removeAttribute('srcset'); img.src = NIGHT_HERO; }
      else { img.src = img.dataset.daySrc; if (img.dataset.daySrcset) img.setAttribute('srcset', img.dataset.daySrcset); }
    });
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', night ? THEME.night : THEME.day);
  }
  // Warm the night images up so the first switch has nothing to wait for, but only on pages that
  // show them (the hero, the CTA background, the course overview), and once the page is idle.
  var warm = [];
  if (heroes.length || document.querySelector('.cta_bg')) warm.push(NIGHT_HERO);
  if (document.querySelector('.course-overview_background')) warm.push(NIGHT_OVERVIEW);
  if (warm.length) (window.requestIdleCallback || setTimeout)(function () { warm.forEach(function (u) { new Image().src = u; }); });
  applyImages(isNight());

  var btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'dfs-night-toggle';
  // Moon <-> sun, "gather and burst" (Rim picked it in the Rhythms lab, 1 Dec: N1c): one set of
  // pixels; the old shape pulls together in the centre, then bursts out as the new one, like heat.
  function cellsOf(svg) { var out = []; svg.replace(/x="(\d)" y="(\d)"/g, function (m, x, y) { out.push([+x, +y]); }); return out; }
  var ang = function (p) { return Math.atan2(p[1] - 4, p[0] - 4); };
  var byAngle = function (l) { return l.slice().sort(function (a, b) { return ang(a) - ang(b); }); };
  var mc = byAngle(cellsOf(MOON)), sc = byAngle(cellsOf(SUN)), count = Math.max(mc.length, sc.length);
  var CENTRE = [[3, 3], [4, 3], [5, 3], [3, 4], [4, 4], [5, 4], [3, 5], [4, 5], [5, 5]];
  var pick = function (l, i) { return l[Math.round(i * (l.length - 1) / (count - 1))]; };
  var pairs = []; for (var pi = 0; pi < count; pi++) pairs.push([pick(mc, pi), pick(sc, pi), CENTRE[pi % 9]]);
  // One icon in its own place: the bar's button, and the day/night switch at the end of the phone menu
  function icon(host) {
  host.innerHTML = '<svg class="dfs-morph" viewBox="0 0 9 9" fill="currentColor" aria-hidden="true">' + pairs.map(function () { return '<rect width="1" height="1"/>'; }).join('') + '</svg>';
  var rects = host.querySelectorAll('rect'), morphRaf = 0, morphTimer = 0;
  function place(toSun, t, fromSun) {
    pairs.forEach(function (p, i) {
      var a = fromSun ? p[1] : p[0], b = toSun ? p[1] : p[0], c = p[2], x, y;
      if (t < .42) { var e = t / .42; e = e * e * e; x = a[0] + (c[0] - a[0]) * e; y = a[1] + (c[1] - a[1]) * e; }
      else { var f = 1 - Math.pow(1 - (t - .42) / .58, 4); x = c[0] + (b[0] - c[0]) * f; y = c[1] + (b[1] - c[1]) * f; }
      rects[i].setAttribute('x', x.toFixed(3)); rects[i].setAttribute('y', y.toFixed(3));
    });
  }
  function morph(night, delay) {
    cancelAnimationFrame(morphRaf); clearTimeout(morphTimer);
    if (delay == null) { place(night, 1, night); return; }
    morphTimer = setTimeout(function () {
      var start = performance.now();
      (function step(now) {
        var t = Math.min(1, (now - start) / 760);
        place(night, t, !night);
        if (t < 1) morphRaf = requestAnimationFrame(step);
      })(start);
    }, Math.max(0, delay));
  }
  return { el: host, morph: morph };
  }
  var icons = [icon(btn)];
  // The menu's own switch ([data-night-switch], in the Site Menu component): it has the moon's place on phones
  var switches = [].slice.call(document.querySelectorAll('[data-night-switch]'));
  switches.forEach(function (sw) { var host = sw.querySelector('[data-night-icon]'); if (host) icons.push(icon(host)); });
  // delayed: each icon changes as the sky's edge reaches it. One you can't see just changes
  function morphAll(night, delayed) {
    icons.forEach(function (k) {
      var seen = delayed && k.el.getClientRects().length && getComputedStyle(k.el).visibility !== 'hidden';
      if (!seen) k.morph(night); else k.morph(night, document.startViewTransition ? reachedAt(k.el, night) - 200 : 0);
    });
  }
  // When the wipe's soft edge reaches the button (the mask in night.css: 250% tall, its edge runs from
  // -25% to 125% of the screen in 1.4 s on cubic-bezier(.45,0,.25,1); down at dusk, up at dawn)
  function reachedAt(el, night) {
    var r = el.getBoundingClientRect(), y = (r.top + r.height / 2) / (window.innerHeight || 1);
    var e = Math.min(1, Math.max(0, night ? (y + .25) / 1.5 : (1.25 - y) / 1.5));
    var bx = function (t) { return 3 * .45 * t * (1 - t) * (1 - t) + 3 * .25 * t * t * (1 - t) + t * t * t; };
    var by = function (t) { return 3 * t * t * (1 - t) + t * t * t; };
    var lo = 0, hi = 1; for (var k = 0; k < 24; k++) { var m = (lo + hi) / 2; if (by(m) < e) lo = m; else hi = m; }
    return bx((lo + hi) / 2) * 1400;
  }
  morphAll(isNight());
  // One fixed name plus the pressed state ("Night mode, pressed"); a name that changed as well said two things at once.
  // The tooltip still says what a click does.
  function label() {
    btn.setAttribute('aria-label', 'Night mode');
    btn.title = isNight() ? 'Switch to day mode' : 'Switch to night mode';
    btn.setAttribute('aria-pressed', isNight() ? 'true' : 'false');
    switches.forEach(function (sw) { var t = sw.querySelector('[data-night-label]'); if (t) t.textContent = isNight() ? 'Day mode' : 'Night mode'; });
  }
  label();
  // Always right next to the nav's right-hand button (Login / Logout / My courses).
  // Pages without a nav get a small button in the bottom-left corner instead.
  var group = document.querySelector('.navbar_account');
  var bar = document.querySelector('.navbar_container');
  var lone = bar && bar.querySelector(':scope > .btn-animate-chars');
  var menu = bar && bar.querySelector('[data-menu]');   // the site menu's burger: the moon goes right before it
  if (menu && menu.querySelector('[data-night-switch]')) btn.classList.add('is-in-menu');
  if (group) group.insertBefore(btn, group.firstChild);
  else if (menu && lone) { btn.classList.add('is-pushed'); menu.classList.add('is-pushed'); menu.parentNode.insertBefore(btn, menu); }
  else if (lone) { btn.classList.add('is-pushed'); lone.parentNode.insertBefore(btn, lone); }
  else { btn.classList.add('is-floating'); document.body.appendChild(btn); }

  var wipe = null;   // the last wipe: an older one that is cut short leaves the classes to it
  function set(night) {
    if (night === isNight()) return;
    var flip = function () { root.classList.toggle('dfs-night', night); applyImages(night); label(); };
    var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce || document.visibilityState === 'hidden') { morphAll(night); return flip(); }
    // The icon changes as the dusk (or dawn) reaches it, a moment before, so it's mid-burst on arrival
    morphAll(night, true);
    if (document.startViewTransition) {
      root.classList.toggle('dfs-dawn', !night);
      root.classList.add('dfs-wiping');   // the open site menu ignores clicks meanwhile (main.js)
      var vt = document.startViewTransition(flip);
      var done = function () { if (vt === wipe) root.classList.remove('dfs-dawn', 'dfs-wiping'); };
      wipe = vt;
      // A transition can be cut short (double click, tab hidden): the flip still
      // happens, so just tidy up quietly.
      vt.ready.catch(function () {});
      vt.finished.then(done, done);
    } else {
      root.classList.add('dfs-shifting');
      flip();
      setTimeout(function () { root.classList.remove('dfs-shifting'); }, 1300);
    }
  }

  function turn() {
    var night = !isNight();
    try { localStorage.setItem('dfs-theme', night ? 'night' : 'day'); } catch (e) {}
    set(night);
  }
  btn.addEventListener('click', turn);
  switches.forEach(function (sw) { sw.addEventListener('click', turn); });

  // In 'system' mode, follow the device live (until the visitor picks by hand).
  if ((window.DFS_NIGHT_AUTO || 'system') === 'system' && window.matchMedia) {
    var mq = matchMedia('(prefers-color-scheme: dark)');
    var follow = function (e) { var s = null; try { s = localStorage.getItem('dfs-theme'); } catch (x) {} if (!s) set(e.matches); };
    mq.addEventListener ? mq.addEventListener('change', follow) : mq.addListener(follow);
  }

  window.dfsNight = { set: set, isNight: isNight, reachedAt: reachedAt };
})();
