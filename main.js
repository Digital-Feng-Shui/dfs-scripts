/* =========================================================
   Digital Feng Shui — site JavaScript
   Loaded once, site-wide, from Site settings → Footer:
   <script src="https://cdn.jsdelivr.net/gh/rimbodesigns/dfs-scripts@vX.Y.Z/main.min.js"></script>
   (no defer — see "Run" at the bottom for timing; jsDelivr builds
   main.min.js from this file automatically)

   Each section below is one former Slater script, wrapped in its own
   function so names can't clash. The router at the bottom decides
   which sections run on which page.
   ========================================================= */

(function () {

  // =========================================================
  // SETTINGS
  // =========================================================

  // Countdown for every [data-timer] element on the site
  var COUNTDOWN_DEADLINE = '2026/10/15 00:00';

  // =========================================================
  // SHARED HELPERS — used by more than one section
  // =========================================================

  // Runs fn once Memberstack has loaded (checks every 100ms, gives up after 5s).
  function whenMemberstackReady(fn) {
    var tries = 0;
    (function check() {
      if (window.$memberstackDom) return fn();
      if (++tries < 50) setTimeout(check, 100);
      else console.warn('Memberstack never loaded');
    })();
  }

  // =========================================================
  // LOGGED IN OR NOT — every page. html.dfs-member is set in the head from the token (night-early.js);
  // where Memberstack is on the page, its answer has the last word (an expired login, logging in or out right here).
  // =========================================================
  // The bar's Login and My Courses get our own attribute before Memberstack starts (it's deferred, this script isn't).
  // It takes the button that doesn't apply out of the page, and then Back after a login had no button left to show.
  [].slice.call(document.querySelectorAll('.navbar_component [data-ms-content="members"], .navbar_component [data-ms-content="!members"]')).forEach(function (el) {
    el.setAttribute('data-dfs-content', el.getAttribute('data-ms-content'));
    el.removeAttribute('data-ms-content');
  });
  function dfsMember() {
    var root = document.documentElement;
    var mark = function (yes) { if (root.classList.contains('dfs-member') !== yes) { root.classList.toggle('dfs-member', yes); window.dispatchEvent(new Event('dfs:member')); } };
    var token = function () {
      try { if (localStorage.getItem('_ms-mid')) return true; } catch (e) {}
      return /(?:^|;\s*)_ms-mid=[^;]/.test(document.cookie);
    };
    addEventListener('pageshow', function (e) { if (e.persisted) mark(token()); });   // back to a page from before the login
    if (!window.$memberstackDom && !document.querySelector('script[data-memberstack-app]')) return;
    whenMemberstackReady(function () {
      var ms = window.$memberstackDom;
      ms.getCurrentMember().then(function (r) { mark(!!(r && r.data)); }).catch(function () {});
      if (ms.onAuthChange) ms.onAuthChange(function (member) { mark(!!(member && (member.id || member.data))); });
    });
  }

  // =========================================================
  // THE SITE MENU — component "Site Menu" ([data-menu]) in every top bar. Looks: Designer classes + styles.css.
  // Links, tags and columns are plain elements in the component: add or remove one and the rest follows.
  // =========================================================
  function dfsSiteMenu() {
    [].slice.call(document.querySelectorAll('[data-menu]')).forEach(function (menu) {
      var burger = menu.querySelector('[data-menu-burger]'), panel = menu.querySelector('[data-menu-panel]');
      if (!burger || !panel) return;
      var bar = menu.closest('.navbar_container') || menu.parentNode, nav = menu.closest('.navbar_component') || bar;
      var cols = [].slice.call(panel.querySelectorAll('.site-menu_col')), isOpen = false, width = innerWidth, stopped = false;

      // the order things come in: from the top left outwards
      var links = cols.map(function (c) { return [].slice.call(c.querySelectorAll('.site-menu_link')); });
      var longest = Math.max.apply(null, links.map(function (l) { return l.length; }).concat(1));
      panel.style.setProperty('--n', longest);
      cols.forEach(function (c, a) {
        c.style.setProperty('--i', a * 1.5);
        links[a].forEach(function (l, b) { l.style.setProperty('--i', (a * 1.5 + (b + 1) * 6 / longest).toFixed(2)); });
      });
      var foot = panel.querySelector('.site-menu_foot');
      if (foot) foot.style.setProperty('--i', 6);

      // The pattern has a line every 8px, counted from the panel's right edge. The button after the burger gets the few
      // pixels that put the burger's edges on it too.
      var fit = function () {
        var last = null, el = menu;
        while ((el = el.nextElementSibling)) { el.style.minWidth = ''; el.style.maxWidth = ''; if (el.getClientRects().length) last = el; }
        if (!burger.getClientRects().length) return;   // the menu is hidden here: the bar stays as it was
        var gap = function () { return bar.getBoundingClientRect().right - burger.getBoundingClientRect().right - 1; };
        var rest = ((gap() % 8) + 8) % 8;
        // not on the smallest phones: the logo needs those pixels, and --off lines the pattern up there
        if (innerWidth >= 360 && last && rest > .05 && rest < 7.95) { last.style.minWidth = last.style.maxWidth = (last.getBoundingClientRect().width + 8 - rest).toFixed(3) + 'px'; rest = ((gap() % 8) + 8) % 8; }
        burger.style.setProperty('--off', (rest > 7.95 ? 0 : rest).toFixed(2) + 'px');
      };
      fit();
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
      addEventListener('dfs:member', fit);

      // While it's open the page stays where it is; the menu itself can scroll
      var hold = function (e) { if (!panel.contains(e.target) || panel.scrollHeight <= panel.clientHeight) e.preventDefault(); };
      var set = function (on) {
        if (on === isOpen) return;
        isOpen = on;
        if (on) nav.style.setProperty('--menu-top', Math.round(bar.getBoundingClientRect().bottom) + 'px');
        menu.classList.toggle('is-open', on);
        nav.classList.toggle('is-menu-open', on);
        burger.setAttribute('aria-expanded', on ? 'true' : 'false');
        var act = on ? 'addEventListener' : 'removeEventListener';
        document[act]('touchmove', hold, { passive: false });
        document[act]('wheel', hold, { passive: false });
        var l = window.lenis;
        if (on && l && l.stop && !l.isStopped) { l.stop(); stopped = true; }
        if (!on && stopped) { stopped = false; if (l && l.start) l.start(); }
        if (on) panel.scrollTop = 0;
        else if (panel.contains(document.activeElement)) burger.focus({ preventScroll: true });   // not left on a hidden link
      };
      // The moon in the bar belongs with the menu: it stays open and changes colour with the page
      var inside = function (el) { return menu.contains(el) || !!(el.closest && el.closest('.dfs-night-toggle')); };
      // During the day/night wipe the browser says <html> was hit, whatever is under the finger
      var wiping = function (el) { return el === document.documentElement && el.classList.contains('dfs-wiping'); };
      burger.addEventListener('click', function () { set(!isOpen); burger.focus({ preventScroll: true }); });   // Safari doesn't focus a clicked button
      document.addEventListener('pointerdown', function (e) { if (isOpen && !inside(e.target) && !wiping(e.target)) set(false); }, true);
      menu.addEventListener('focusout', function (e) { if (isOpen && e.relatedTarget && !inside(e.relatedTarget)) set(false); });
      document.addEventListener('keydown', function (e) {
        if (!isOpen) return;
        // the keys that scroll: they move the menu, never the page behind it
        var h = panel.clientHeight * .9;
        var by = { ArrowDown: 40, ArrowUp: -40, PageDown: h, PageUp: -h, End: 1e5, Home: -1e5, ' ': e.shiftKey ? -h : h }[e.key];
        if (by && !(e.key === ' ' && e.target.closest && e.target.closest('button'))) { e.preventDefault(); panel.scrollTop += by; return; }
        if (e.key !== 'Escape') return;
        e.preventDefault(); e.stopPropagation(); set(false); burger.focus({ preventScroll: true });
      }, true);
      // a new width can swap the layout; a phone's address bar only changes the height, and that must not close it
      addEventListener('resize', function () { if (innerWidth === width) return; width = innerWidth; set(false); fit(); });
      addEventListener('pageshow', function (e) { if (e.persisted) set(false); });

      // a link that stays on this page (or opens the mail app) closes the menu
      panel.addEventListener('click', function (e) {
        var a = e.target.closest('a.site-menu_link');
        if (a && (a.protocol === 'mailto:' || (a.origin === location.origin && a.pathname === location.pathname))) set(false);
      });

      // hover: which side of the field the pointer crossed
      var side = function (k, e) {
        var r = k.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height, m = Math.min(x, 1 - x, y, 1 - y);
        var v = m === y ? ['0', '-104%'] : m === 1 - y ? ['0', '104%'] : m === x ? ['-104%', '0'] : ['104%', '0'];
        k.style.setProperty('--x', v[0]); k.style.setProperty('--y', v[1]);
      };
      panel.addEventListener('pointerover', function (e) {
        var k = e.target.closest('a.site-menu_link');
        if (e.pointerType === 'touch' || !k || k.contains(e.relatedTarget)) return;
        k.classList.add('is-jump'); side(k, e); void getComputedStyle(k, '::before').transform;
        k.classList.remove('is-jump'); k.classList.add('is-on');
      });
      panel.addEventListener('pointerout', function (e) {
        var k = e.target.closest('a.site-menu_link');
        if (!k || k.contains(e.relatedTarget)) return;
        side(k, e); k.classList.remove('is-on');
      });
    });
  }

  // Rolls the three number wheels inside [data-progress-numbers="<course>"] to a percentage.
  function animateProgressNumbers(courseName, percent, duration) {
    const container = document.querySelector(`[data-progress-numbers="${courseName}"]`);
    if (!container) return;
    const wrap = (group) => container.querySelector(
      `.loading__number-group.is--${group} .loading__number-wrap`);

    // Index of the digit to show in each wheel
    // (wheel 1 has 2 items: empty / "1"; wheels 2 and 3 have 11 items: 0–9 + final "0")
    let first = 0,
      second = 0,
      third = percent; // 0–9%: empty, empty, ones
    if (percent === 100) {
      first = 1;
      second = 10;
      third = 10;
    } else if (percent >= 10) {
      second = Math.floor(percent / 10);
      third = percent % 10;
    }

    const steps = [
      [wrap('first'), first * -50],
      [wrap('second'), second * -(100 / 11)],
      [wrap('third'), third * -(100 / 11)]
    ];
    steps.forEach(([el, yPercent]) => {
      if (el) gsap.to(el, { yPercent, duration, ease: 'power2.out' });
    });
  }

  // Slide-up panel with curved caps (.onboarding-overlay). Used by the
  // course onboarding and the feedback form.
  const OVERLAY_DURATION = 1.4;

  function overlayCoverIn(o) {
    document.querySelectorAll('video').forEach(v => {
      try { v.pause(); } catch (_) {}
    });
    gsap.set(o.panel, { yPercent: 0, y: '30vw' });
    gsap.set(o.capTop, { scaleY: 1 });
    gsap.set(o.capBottom, { scaleY: 1 });
    if (o.content) gsap.set(o.content, { autoAlpha: 0, y: 20 });
    o.overlay.style.display = 'block';
    // Let the wheel/touch scroll the overlay itself (Lenis would otherwise take it)
    o.overlay.setAttribute('data-lenis-prevent', '');
    if (o.lockScroll) document.body.style.overflow = 'hidden';

    const tl = gsap.timeline()
      .to(o.panel, { yPercent: -100, y: 0, duration: OVERLAY_DURATION, ease: 'power2.inOut' }, 0)
      .to(o.capTop, { scaleY: 0.35, duration: OVERLAY_DURATION, ease: 'none' }, 0);
    if (o.content) {
      tl.to(o.content, { autoAlpha: 1, y: 0, duration: 0.6, ease: 'power2.out' },
        OVERLAY_DURATION * 0.75);
    }
    return tl;
  }

  // =========================================================
  // CHOICE FIELDS — form pieces built in the Designer, wired up by attributes
  //
  // 1. Collapsible "pick one" field
  //   [data-choice]                 the field group
  //     [data-choice-toggle]        looks like an input; click to open/close
  //       [data-choice-value]       shows "Choose one", then the picked option
  //       [data-choice-arrow]       flips when open
  //     [data-choice-panel]         slides open; holds normal Osmo radio buttons
  //
  // 2. Panel that opens for one answer
  //   [data-choice-reveal="Plan"]   opens while the radio/checkbox with value
  //                                 "Plan" (in the same field group) is picked.
  //                                 Also for "Something else" + a text field.
  //   [data-choice-display="flex"]  optional: how it shows when open (default
  //                                 block; flex keeps the class's gap)
  //
  // 3. Day picker
  //   [data-choice-dates="next-week"] on a radio group with ONE radio button in
  //                                 it: it becomes Mon–Sun of next week
  //                                 (value = the date, e.g. 2026-10-12).
  //                                 Text goes into .choice_day-name / .choice_day-number
  //
  // 4. Type-your-own answer
  //   input[data-choice-other]      a text field inside a radio group, as one more
  //                                 option: clicking into it switches the buttons off,
  //                                 picking a button dims it. Only the active one is
  //                                 sent; the text as "<group name>-other".
  //
  // Required? Put data-validate on the field group (Osmo form validation).
  // =========================================================

  // Lenis caches the page height, so tell it when something grows or shrinks
  function relayoutScroll() {
    if (window.lenis && typeof window.lenis.resize === 'function') window.lenis.resize();
  }

  // Site-wide: whenever the page itself changes height (the course menu opening a module, a lesson
  // switching, things that only show after login), tell Lenis, at most once a frame. Without this its
  // cached height goes stale and the bottom of the page can't be reached.
  function dfsScrollHeightWatch() {
    // Reduced motion: the wheel scrolls the page the plain way (Lenis stays for the code that asks it to jump)
    if (window.lenis && window.lenis.options && window.matchMedia('(prefers-reduced-motion: reduce)').matches) window.lenis.options.smoothWheel = false;
    if (!('ResizeObserver' in window)) return;
    var queued = false, last = 0;
    var watch = new ResizeObserver(function () {
      if (queued) return;
      queued = true;
      requestAnimationFrame(function () {
        queued = false;
        var h = document.documentElement.scrollHeight;
        if (h !== last) { last = h; relayoutScroll(); }
      });
    });
    // body itself can keep a fixed height while its content grows past it (the course page does),
    // so watch the page's own blocks too: body's children and the main wrapper's children.
    watch.observe(document.body);
    [].slice.call(document.body.children).forEach(function (el) { watch.observe(el); });
    [].slice.call(document.querySelectorAll('.page-wrapper > *, .main-wrapper > *')).forEach(function (el) { watch.observe(el); });
  }

  // Webflow's API can only set data-name on radios; the browser groups radios
  // by name. Copy data-name over so one answer per question can be picked.
  function syncRadioNames(root) {
    root.querySelectorAll('input[type="radio"][data-name]').forEach(function (input) {
      if (input.name !== input.dataset.name) input.name = input.dataset.name;
    });
    // Webflow's Form Label outputs for="", which points at nothing and stops a
    // click on the label from picking the option inside it
    root.querySelectorAll('label[for=""]').forEach(function (label) {
      label.removeAttribute('for');
    });
  }

  function dfsChoiceDates() {
    const DAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const MONTH = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const pad = (n) => (n < 10 ? '0' : '') + n;

    document.querySelectorAll('[data-choice-dates="next-week"]').forEach(function (group) {
      const firstInput = group.querySelector('input[type="radio"]');
      const template = firstInput && firstInput.closest('label');
      if (!template || group.__datesReady) return;
      group.__datesReady = true;

      // Monday of next week (also when today is a Monday)
      const monday = new Date();
      monday.setHours(0, 0, 0, 0);
      monday.setDate(monday.getDate() + (((8 - monday.getDay()) % 7) || 7));

      for (let i = 0; i < 7; i++) {
        const day = new Date(monday);
        day.setDate(monday.getDate() + i);
        const iso = day.getFullYear() + '-' + pad(day.getMonth() + 1) + '-' + pad(day.getDate());

        const tile = template.cloneNode(true);
        const input = tile.querySelector('input[type="radio"]');
        input.value = iso;
        input.id = (input.dataset.name || 'day') + '-' + iso;
        input.checked = false;
        tile.dataset.choiceLabel = DAY[day.getDay()] + ' ' + day.getDate() + ' ' + MONTH[day.getMonth()];

        // Day name + number go into the template's own elements (styled in the Designer)
        const label = tile.querySelector('.radiocheck-label, span') || tile;
        const nameEl = tile.querySelector('.choice_day-name');
        const numberEl = tile.querySelector('.choice_day-number');
        if (nameEl && numberEl) {
          nameEl.textContent = DAY[day.getDay()];
          numberEl.textContent = day.getDate();
        } else {
          label.textContent = DAY[day.getDay()] + ' ' + day.getDate();
        }
        label.setAttribute('for', input.id);

        template.parentNode.insertBefore(tile, template);
      }
      template.remove();
    });
  }

  function dfsChoiceFields() {
    // 1. Collapsible "pick one" fields
    document.querySelectorAll('[data-choice]').forEach(function (field) {
      const toggle = field.querySelector('[data-choice-toggle]');
      const panel = field.querySelector('[data-choice-panel]');
      const value = field.querySelector('[data-choice-value]');
      if (!toggle || !panel || field.__choiceReady) return;
      field.__choiceReady = true;

      const placeholder = value ? value.textContent : '';
      let open = false;

      function setOpen(next) {
        if (next === open) return;
        open = next;
        field.classList.toggle('is-open', open);
        toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
        gsap.to(panel, {
          height: open ? 'auto' : 0,
          duration: open ? 0.45 : 0.35,
          ease: open ? 'power2.out' : 'power2.inOut',
          onComplete: relayoutScroll
        });
      }

      toggle.addEventListener('click', function () { setOpen(!open); });
      toggle.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setOpen(!open); }
        if (e.key === 'Escape') setOpen(false);
      });

      // Picking an option: show it in the field, then close
      panel.addEventListener('change', function (e) {
        const input = e.target;
        if (!input.matches('input[type="radio"]') || !input.checked) return;
        const label = input.closest('label');
        const text = label ? (label.dataset.choiceLabel || label.textContent.trim()) : input.value;
        if (value) value.textContent = text || placeholder;
        field.classList.add('is-filled');
        setTimeout(function () { setOpen(false); }, 200);
      });

      // Focus landing on an option (keyboard, or the form pointing at a missing
      // answer) opens the panel, so the option is visible
      panel.addEventListener('focusin', function () { setOpen(true); });

      // Clicking anywhere else closes it
      document.addEventListener('click', function (e) {
        if (open && !field.contains(e.target)) setOpen(false);
      });
    });

    // 2. Panels that open for one answer (e.g. "Plan" → pick a day)
    document.querySelectorAll('[data-choice-reveal]').forEach(function (reveal) {
      if (reveal.__revealReady) return;
      reveal.__revealReady = true;

      const answer = reveal.getAttribute('data-choice-reveal');
      const group = reveal.closest('[data-validate]') || reveal.parentElement;
      let open = false;

      function setOpen(next) {
        if (next === open) return;
        open = next;
        reveal.classList.toggle('is-open', open);
        if (open) {
          reveal.style.display = reveal.getAttribute('data-choice-display') || 'block';
          gsap.fromTo(reveal, { height: 0 }, {
            height: 'auto', duration: 0.5, ease: 'power2.out', onComplete: relayoutScroll
          });
        } else {
          // Leaving this answer: forget what was picked or typed inside the panel
          reveal.querySelectorAll('input:checked').forEach(function (i) { i.checked = false; });
          reveal.querySelectorAll('input[type="text"], input:not([type]), textarea').forEach(function (i) { i.value = ''; });
          gsap.to(reveal, {
            height: 0, duration: 0.35, ease: 'power2.inOut',
            onComplete: function () {
              reveal.style.display = 'none';
              // Clear red/green states once hidden, so reopening starts fresh
              reveal.querySelectorAll('[data-validate]').forEach(function (g) {
                g.classList.remove('is--error', 'is--success', 'is--filled');
              });
              relayoutScroll();
            }
          });
        }
      }

      group.addEventListener('change', function (e) {
        const input = e.target;
        if (!input.matches('input[type="radio"], input[type="checkbox"]') || reveal.contains(input)) return;
        // Open while the answer is picked (works for radios and checkboxes)
        const picked = Array.prototype.some.call(group.querySelectorAll('input:checked'), function (i) {
          return i.value === answer && !reveal.contains(i);
        });
        setOpen(picked);
        // Typing field? Put the cursor in it
        if (picked) {
          const field = reveal.querySelector('input[type="text"], textarea');
          if (field) setTimeout(function () { field.focus({ preventScroll: true }); }, 300);
        }
      });
    });

    // 4. Type-your-own answer, one answer at a time: clicking into the field (or typing)
    //    switches the buttons off; picking a button switches the field off. Its text stays,
    //    dimmed (.is-inactive), and isn't sent. The active field is .is-picked and its
    //    text is sent as "<group name>-other" (e.g. problems-other).
    document.querySelectorAll('input[data-choice-other]').forEach(function (field) {
      const group = field.closest('[data-radiocheck-group]');
      const option = group && group.querySelector('input[type="radio"]');
      if (!option || field.__otherReady) return;
      field.__otherReady = true;
      const name = option.name + '-other';
      field.removeAttribute('name'); // only sent while it's the answer

      // A hidden, unnamed radio tells the form validation "answered" when the text is the answer
      const answered = document.createElement('input');
      answered.type = 'radio';
      answered.hidden = true;
      answered.tabIndex = -1;
      field.insertAdjacentElement('afterend', answered);

      let active = false;

      function update() {
        const hasText = field.value.trim() !== '';
        field.classList.toggle('is-picked', active);
        field.classList.toggle('is-inactive', !active && hasText);
        if (active) field.name = name; else field.removeAttribute('name');
        const isAnswer = active && hasText;
        if (answered.checked !== isAnswer) {
          answered.checked = isAnswer;
          answered.dispatchEvent(new Event('change', { bubbles: true }));
        }
      }

      function activate() {
        if (!active) {
          active = true;
          // Quietly, so the question doesn't flash red before anything is typed
          group.querySelectorAll('input[type="radio"]:checked:not([hidden])').forEach(function (r) {
            r.checked = false;
          });
        }
        update();
      }

      field.addEventListener('click', activate);
      field.addEventListener('input', activate);
      group.addEventListener('change', function (e) {
        if (e.target === answered || !e.target.checked) return;
        active = false; // a button was picked
        update();
      });
    });
  }

  // =========================================================
  // GLOBAL — every page
  // (was Slater GLOBAL.js)
  // =========================================================
  function dfsGlobal() {
    // Images can't be dragged out of the page (Rim, 21 Oct). styles.css does this for Chrome and Safari
    // (-webkit-user-drag); Firefox ignores that, so the drag is stopped here as well
    document.addEventListener('dragstart', function (e) {
      if (e.target && e.target.nodeName === 'IMG') e.preventDefault();
    });

    // One store link for every browser (Rim, 25 Nov): a link with data-href-firefox goes there in
    // Firefox and Zen (both say "Firefox/" in their user agent); every other browser keeps the href
    // (Chrome store: Chrome, Arc, Brave, Edge). Inside it, [data-text-firefox] swaps its text too
    if (/Firefox\//.test(navigator.userAgent)) {
      document.querySelectorAll('a[data-href-firefox]:not([data-href-chrome])').forEach(function (a) {
        a.href = a.getAttribute('data-href-firefox');
        a.querySelectorAll('[data-text-firefox]').forEach(function (t) { t.textContent = t.getAttribute('data-text-firefox'); });
      });
    }

    // Chrome | Firefox switch (Rim, 30 Nov, /extensions): fills [data-browser-switch] with two buttons that
    // start on the visitor's browser on every load (a flip isn't remembered: Rim expected a refresh in Zen
    // to bring Firefox back). Links with data-href-chrome / data-href-firefox
    // follow it; their button text (.dash-card_cta's first div, or [data-browser-cta]) says "Add to Chrome",
    // and a link without a store for that browser stops being a link and says "Not on Firefox yet"
    (function () {
      var box = document.querySelector('[data-browser-switch]');
      if (!box) return;
      var NAMES = { chrome: 'Chrome', firefox: 'Firefox' };
      var links = document.querySelectorAll('a[data-href-chrome], a[data-href-firefox]');
      var pick = /Firefox\//.test(navigator.userAgent) ? 'firefox' : 'chrome';
      box.setAttribute('role', 'group');
      box.setAttribute('aria-label', 'Show the links for');
      var buttons = Object.keys(NAMES).map(function (b) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'browser-switch_btn';
        btn.textContent = NAMES[b];
        btn.addEventListener('click', function () { show(b); });
        box.appendChild(btn);
        return { b: b, el: btn };
      });
      function show(b) {
        buttons.forEach(function (x) { x.el.setAttribute('aria-pressed', x.b === b ? 'true' : 'false'); });
        links.forEach(function (a) {
          var url = a.getAttribute('data-href-' + b);
          var cta = a.querySelector('[data-browser-cta]') || a.querySelector('.dash-card_cta > div');
          a.classList.toggle('is-unavailable', !url);
          if (url) {
            a.href = url;
            a.removeAttribute('aria-disabled');
            a.removeAttribute('tabindex');
            if (cta) cta.textContent = 'Add to ' + NAMES[b];
          } else {
            a.removeAttribute('href');
            a.setAttribute('aria-disabled', 'true');
            a.setAttribute('tabindex', '-1');
            if (cta) cta.textContent = 'Not on ' + NAMES[b] + ' yet';
          }
        });
      }
      show(pick);
    })();

    // single interval timer (updates all [data-timer] elements)
    (function () {
      const deadline = COUNTDOWN_DEADLINE;
      const elTimers = Array.from(document.querySelectorAll('[data-timer]'));

      function pad(num, size = 2) {
        let s = "0" + Math.abs(num);
        return s.substr(s.length - size);
      }

      function parseDate(date) {
        const parsed = Date.parse(date);
        if (!isNaN(parsed)) return parsed;
        return Date.parse(date.replace(/-/g, '/').replace(/[a-z]+/gi, ' '));
      }

      function getTimeRemaining(endtimeMs) {
        const total = endtimeMs - Date.now();
        const seconds = Math.floor((total / 1000) % 60);
        const minutes = Math.floor((total / 1000 / 60) % 60);
        const hours = Math.floor((total / (1000 * 60 * 60)) % 24);
        const days = Math.floor(total / (1000 * 60 * 60 * 24));
        return { total, days, hours, minutes, seconds };
      }

      const endMs = parseDate(deadline);
      if (elTimers.length === 0) return;

      // cache nodes to avoid querying every tick
      const cached = elTimers.map(el => ({
        el,
        days: el.querySelector('[data-days]'),
        hours: el.querySelector('[data-hours]'),
        minutes: el.querySelector('[data-minutes]'),
        seconds: el.querySelector('[data-seconds]')
      }));

      const tick = () => {
        const t = getTimeRemaining(endMs);
        if (t.total <= 0) {
          cached.forEach(c => {
            if (c.days) c.days.textContent = '00';
            if (c.hours) c.hours.textContent = '00';
            if (c.minutes) c.minutes.textContent = '00';
            if (c.seconds) c.seconds.textContent = '00';
          });
          clearInterval(intervalId);
          return;
        }
        cached.forEach(c => {
          if (c.days) c.days.textContent = pad(t.days);
          if (c.hours) c.hours.textContent = pad(t.hours);
          if (c.minutes) c.minutes.textContent = pad(t.minutes);
          if (c.seconds) c.seconds.textContent = pad(t.seconds);
        });
      };

      // The timer exists before the first tick: once the deadline has passed, that first tick stops it
      // straight away (it used to stop a timer that didn't exist yet, which threw and ended dfsGlobal).
      let intervalId = null;
      intervalId = setInterval(tick, 1000);
      tick(); // initial render
    })();

    // ---- TEXT REVEAL (Osmo) ----
    const splitConfig = {
      lines: { duration: 0.8, stagger: 0.08 },
      words: { duration: 0.6, stagger: 0.06 },
      chars: { duration: 0.4, stagger: 0.01 }
    }

    async function initMaskTextScrollReveal() {
      // Reduced motion: the headings simply stand there
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
      document.querySelectorAll('[data-split="heading"]').forEach(heading => {
        // Find the split type, the default is 'lines'
        const type = heading.dataset.splitReveal || 'lines'
        const typesToSplit =
          type === 'lines' ? ['lines'] :
          type === 'words' ? ['lines', 'words'] : ['lines', 'words', 'chars']

        const offset = parseFloat(heading.dataset.splitDelay) || 0
        const startPct = 80 - (offset * 25)

        // Split the text
        SplitText.create(heading, {
          type: typesToSplit.join(', '), // split into required elements
          mask: 'lines', // wrap each line in an overflow:hidden div
          autoSplit: true,
          linesClass: 'line',
          wordsClass: 'word',
          charsClass: 'letter',
          onSplit: function (instance) {
            const targets = instance[type] // Register animation targets
            const config = splitConfig[
              type] // Find matching duration and stagger from our splitConfig
            return gsap.from(targets, {
              yPercent: 110,
              duration: config.duration,
              stagger: config.stagger,
              ease: 'expo.out',
              scrollTrigger: {
                trigger: heading,
                start: `clamp(top ${startPct}%)`,
                // every line has landed by the time the heading is near mid-screen (without an end it ran
                // until the heading left the screen, so the last words were still hidden where people read)
                end: `clamp(top ${startPct - 35}%)`,
                scrub: true
                // once: true
              }
            });
          }
        })
      })
    }
    initMaskTextScrollReveal()

    //360

    document.querySelectorAll("[rotate360], [rotate360_F]").forEach(el => {
      const duration = parseFloat(el.getAttribute("rotate360")) || 12;
      const forward = !el.hasAttribute("rotate360_F");
      gsap.to(el, {
        rotation: forward ? 360 : -360,
        repeat: -1,
        ease: "none",
        duration,
        transformOrigin: "center center"
      });
    });

    // Logo: the Keeper, like the Rhythms app's menu bar icon. Every 4.4s the outer ring turns an eighth
    // and the inner star turns an eighth the other way, on the Osmo button curve. The star has eight-fold
    // symmetry, so after every tick it is the plain mark again. The embed is one even-odd path; the inner
    // star is split off here into a mask, so the Webflow embed stays as it is. The ring path turns, not the
    // wrapper: a turn of the wrapper would carry the mask (and the inner star) along with it.
    const logos = document.querySelectorAll("#LOGO_ICON, #LOGO_ICON_2");
    if (logos.length) {
      const ns = "http://www.w3.org/2000/svg";
      const rings = [], inners = [], plain = [];
      logos.forEach((logo, i) => {
        const path = logo.querySelector("svg > path");
        const d = path && path.getAttribute("d");
        const cut = d ? d.indexOf("ZM") : -1;
        if (cut < 0) { plain.push(logo); return; }
        const svg = path.ownerSVGElement;
        const box = svg.viewBox.baseVal;
        const mask = document.createElementNS(ns, "mask");
        mask.id = "dfs-logo-hole-" + i;
        const keep = document.createElementNS(ns, "rect");
        keep.setAttribute("width", box.width);
        keep.setAttribute("height", box.height);
        keep.setAttribute("fill", "#fff");
        const inner = document.createElementNS(ns, "path");
        inner.setAttribute("d", "M" + d.slice(cut + 2));
        inner.setAttribute("fill", "#000");
        // The mask is luminance: whatever recolours the logo's paths (night mode) must not touch these two.
        keep.style.setProperty("fill", "#fff", "important");
        inner.style.setProperty("fill", "#000", "important");
        mask.append(keep, inner);
        const defs = document.createElementNS(ns, "defs");
        defs.append(mask);
        const group = document.createElementNS(ns, "g");
        group.setAttribute("mask", "url(#" + mask.id + ")");
        path.setAttribute("d", d.slice(0, cut + 1));
        path.removeAttribute("fill-rule");
        svg.insertBefore(defs, path);
        group.append(path);
        svg.append(group);
        rings.push(path);
        inners.push(inner);
      });
      const ease = window.CustomEase ? CustomEase.create("dfsKeeper", "0.625,0.05,0,1") : "power2.inOut";
      let angle = 0;
      if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) setInterval(() => {
        angle += 45;
        gsap.to(rings, { rotation: angle, duration: 0.6, ease, transformOrigin: "50% 50%" });
        gsap.to(inners, { rotation: -angle, duration: 0.6, ease, transformOrigin: "50% 50%" });
        if (plain.length) gsap.to(plain, { rotation: angle, duration: 0.6, ease, transformOrigin: "center center" });
      }, 4400);
    }

    // ---- PARALLAX ----

    function initGlobalParallax() {
      const mm = gsap.matchMedia()

      mm.add(
        {
          isMobile: "(max-width:479px)",
          isMobileLandscape: "(max-width:767px)",
          isTablet: "(max-width:991px)",
          isDesktop: "(min-width:992px)"
        },
        (context) => {
          const { isMobile, isMobileLandscape, isTablet } = context.conditions

          const ctx = gsap.context(() => {
            document.querySelectorAll('[data-parallax="trigger"]').forEach((trigger) => {
              // Check if this trigger has to be disabled on smaller breakpoints
              const disable = trigger.getAttribute("data-parallax-disable")
              if (
                (disable === "mobile" && isMobile) ||
                (disable === "mobileLandscape" && isMobileLandscape) ||
                (disable === "tablet" && isTablet)
              ) {
                return
              }

              // Optional: you can target an element inside a trigger if necessary
              const target = trigger.querySelector('[data-parallax="target"]') || trigger

              // Get the direction value to decide between xPercent or yPercent tween
              const direction = trigger.getAttribute("data-parallax-direction") || "vertical"
              const prop = direction === "horizontal" ? "xPercent" : "yPercent"

              // Get the scrub value, our default is 'true' because that feels nice with Lenis
              const scrubAttr = trigger.getAttribute("data-parallax-scrub")
              const scrub = scrubAttr ? parseFloat(scrubAttr) : true

              // Get the start position in %
              const startAttr = trigger.getAttribute("data-parallax-start")
              const startVal = startAttr !== null ? parseFloat(startAttr) : 20

              // Get the end position in %
              const endAttr = trigger.getAttribute("data-parallax-end")
              const endVal = endAttr !== null ? parseFloat(endAttr) : -20

              // Get the start value of the ScrollTrigger
              const scrollStartRaw = trigger.getAttribute("data-parallax-scroll-start") ||
                "top bottom"
              const scrollStart = `clamp(${scrollStartRaw})`

              // Get the end value of the ScrollTrigger
              const scrollEndRaw = trigger.getAttribute("data-parallax-scroll-end") ||
                "bottom top"
              const scrollEnd = `clamp(${scrollEndRaw})`

              gsap.fromTo(
                target, {
                  [prop]: startVal
                },
                {
                  [prop]: endVal,
                  ease: "none",
                  scrollTrigger: {
                    trigger,
                    start: scrollStart,
                    end: scrollEnd,
                    scrub,
                  },
                }
              )
            })
          })

          return () => ctx.revert()
        }
      )
    }
    initGlobalParallax()

    // button

    function initButtonCharacterStagger() {
      const offsetIncrement = 0.01; // Transition offset increment in seconds
      const buttons = document.querySelectorAll('[data-button-animate-chars]');

      buttons.forEach(button => {
        const text = button.textContent; // Get the button's text content
        button.innerHTML = ''; // Clear the original content

        [...text].forEach((char, index) => {
          const span = document.createElement('span');
          span.textContent = char;
          span.style.transitionDelay = `${index * offsetIncrement}s`;

          // Handle spaces explicitly
          if (char === ' ') {
            span.style.whiteSpace = 'pre'; // Preserve space width
          }

          button.appendChild(span);
        });
      });
    }

    initButtonCharacterStagger();

    // Page scroll progress bar (only on pages that have one)
    if (document.getElementById("progress_bar")) {
      gsap.to("#progress_bar", {
        width: "85%",
        ease: "none",
        scrollTrigger: {
          trigger: "body",
          start: "top top",
          end: "bottom bottom",
          scrub: true
        }
      });
    }

    // ---- FAQ ACCORDION ----

    function initAccordionCSS() {
      document.querySelectorAll('[data-accordion-css-init]').forEach((accordion) => {
        const closeSiblings = accordion.getAttribute('data-accordion-close-siblings') === 'true';

        // Keyboard and screen readers (7 Dec): the FAQ's question becomes a real button inside its heading, so
        // Tab reaches it and Enter or Space opens it; any other toggle (the course menu) gets the same as a
        // role. aria-expanded follows data-accordion-status, whoever sets it.
        accordion.querySelectorAll('[data-accordion-toggle]').forEach((toggle, i) => {
          const item = toggle.closest('[data-accordion-status]');
          if (!item) return;
          const heading = toggle.querySelector('.accordion-css__item-h3, .sales-faq_q');
          const panel = item.querySelector('.accordion-css__item-bottom, .sales-faq_bottom');
          let button = toggle;
          if (heading && !heading.querySelector('a, button')) {
            button = document.createElement('button');
            button.type = 'button';
            button.className = 'accordion-css__button';
            while (heading.firstChild) button.appendChild(heading.firstChild);
            heading.appendChild(button);
          } else {
            toggle.setAttribute('role', 'button');
            toggle.tabIndex = 0;
            toggle.addEventListener('keydown', (event) => {
              if (event.target !== toggle || (event.key !== 'Enter' && event.key !== ' ')) return;
              event.preventDefault();
              toggle.click();
            });
          }
          if (panel) {
            if (!panel.id) panel.id = 'accordion-' + [...document.querySelectorAll('[data-accordion-css-init]')].indexOf(accordion) + '-' + i;
            button.setAttribute('aria-controls', panel.id);
          }
          toggle.querySelectorAll('svg').forEach((svg) => svg.setAttribute('aria-hidden', 'true'));
          const sync = () => button.setAttribute('aria-expanded', item.getAttribute('data-accordion-status') === 'active');
          sync();
          new MutationObserver(sync).observe(item, { attributes: true, attributeFilter: ['data-accordion-status'] });
        });

        accordion.addEventListener('click', (event) => {
          const toggle = event.target.closest('[data-accordion-toggle]');
          if (!toggle) return; // Exit if the clicked element is not a toggle

          const singleAccordion = toggle.closest('[data-accordion-status]');
          if (!singleAccordion) return; // Exit if no accordion container is found

          const isActive = singleAccordion.getAttribute('data-accordion-status') === 'active';
          singleAccordion.setAttribute('data-accordion-status', isActive ? 'not-active' :
            'active');

          // When [data-accordion-close-siblings="true"]
          if (closeSiblings && !isActive) {
            accordion.querySelectorAll('[data-accordion-status="active"]').forEach((
              sibling) => {
              if (sibling !== singleAccordion) sibling.setAttribute('data-accordion-status',
                'not-active');
            });
          }
        });
      });
    }

    initAccordionCSS();
  }

  // =========================================================
  // HOME — home + /course sales page
  // (was Slater HOME.js)
  // =========================================================
  function dfsHome() {
    /* =========================================================
       Digital Feng Shui — homepage GSAP script (v7)
       ---------------------------------------------------------
       [data-logo-spin]: ONE full turn, then pause, repeating
       every ~5s (not a continuous spin).
       Two knobs:
         duration    = how fast the single turn is
         repeatDelay = how long it waits between turns
       (duration 1 + repeatDelay 4 = one turn every 5s)

       No float/bounce on any logo. Course Overview: single toArray.
       Requires: gsap + ScrollTrigger registered before this runs.
       ========================================================= */

    // // --- logo spin (one turn every ~5s) -------------------------------
    // gsap.utils.toArray('[data-logo-spin]').forEach(logo => {
    //   gsap.to(logo, {
    //     rotation: 360,
    //     transformOrigin: "50% 50%",
    //     duration: 1,
    //     ease: "power1.inOut",
    //     repeat: -1,
    //     repeatDelay: 4
    //   });
    // });

    // DFS — Get Started popup
    (function () {
      var popup = document.querySelector('[get-started], .get_started_container');
      if (!popup || typeof gsap === 'undefined') return;

      gsap.set(popup, { clearProps: 'transform' });
      gsap.set(popup, { y: 0, yPercent: 100 });

      var isOpen = false;

      function open() {
        if (isOpen) return;
        isOpen = true;
        gsap.to(popup, { y: 0, yPercent: 0, duration: 0.6, ease: 'power2.out', overwrite: 'auto' });
      }

      function close() {
        if (!isOpen) return;
        isOpen = false;
        gsap.to(popup, { y: 0, yPercent: 100, duration: 0.6, ease: 'power2.in', overwrite: 'auto' });
      }

      document.addEventListener('click', function (e) {
        if (e.target.closest('[start-popup]')) {
          e.preventDefault();
          open();
          return;
        }
        if (e.target.closest('[close_btn], .close_btn')) {
          e.preventDefault();
          close();
        }
      }, true);

      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') close();
      });

      window.dfsPopup = { open: open, close: close };
    })();

    // DFS — submit to Webflow, then go to Stripe with the email prefilled
    (function () {
      var form = document.querySelector('.is-signup_xp');
      if (!form) return;

      // Stripe link per price-test group (set by the price test script in localStorage 'dfs_pg'),
      // so the checkout shows the same price the page showed: a = $67, b = $47, c = $97
      var STRIPE_URLS = {
        a: 'https://buy.stripe.com/5kQbIUaGJ6JdcZE2BddjO01',
        b: 'https://buy.stripe.com/14A7sE1694B50cSejVdjO02',
        c: 'https://buy.stripe.com/bJe6oA5mpffJ4t8fnZdjO03'
      };
      // Abandoned-checkout reminders (Cloudflare worker dfs-cart)
      var CART_URL = 'https://dfs-cart.thomas-aukema.workers.dev/start';

      form.addEventListener('submit', function () {
        var input = form.querySelector('input[type="email"]');
        var email = input ? input.value.trim() : '';
        if (!email) return;

        var group = 'a';
        try { group = localStorage.getItem('dfs_pg') || 'a'; } catch (e) {}
        var stripeUrl = STRIPE_URLS[group] || STRIPE_URLS.a;

        // Unique reference so the payment can be matched to this checkout
        var ref = 'dfs-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2,
          10);
        try {
          navigator.sendBeacon(CART_URL, JSON.stringify({
            ref: ref,
            email: email,
            link: stripeUrl
          }));
        } catch (e) {}

        // The success state appears after Webflow handles the submit,
        // so look for the icon once it exists
        setTimeout(function () {
          var spinIcon = document.getElementById('spin_this');
          if (spinIcon) {
            gsap.to(spinIcon, {
              rotation: -360,
              duration: 1,
              ease: 'none',
              repeat: -1,
              transformOrigin: '50% 50%'
            });
          }
        }, 100);

        setTimeout(function () {
          window.location.href = stripeUrl +
            '?client_reference_id=' + encodeURIComponent(ref) +
            '&prefilled_email=' + encodeURIComponent(email);
        }, 1200);
      }, true);
    })();

    // --- tiny helpers -------------------------------------------------
    const q = (sel, root = document) => root.querySelector(sel);
    const qa = (sel, root = document) => root.querySelectorAll(sel);

    // Loop/float a single element by selector, only if it exists.
    function floatEl(sel, vars) {
      const el = q(sel);
      if (el) gsap.to(el, vars);
    }

    // --- Meet rimbo ---------------------------------------------------
    floatEl("#rimbo_img", {
      y: -12,
      duration: 3,
      ease: "sine.inOut",
      yoyo: true,
      repeat: -1
    });

    // --- POWER BAR 1 --------------------------------------------------
    const powerBar1 = q('[power_bar="1"]');
    if (powerBar1) {
      const pb1_bars1to4 = powerBar1.querySelectorAll(
        '.e_bar[e_number="1"], .e_bar[e_number="2"], .e_bar[e_number="3"], .e_bar[e_number="4"]'
      );
      const pb1_bar5 = powerBar1.querySelector('.e_bar[e_number="5"]');

      const tl_pb1 = gsap.timeline({
        scrollTrigger: { trigger: powerBar1, start: "top 80%", end: "top 40%" }
      });

      tl_pb1.to(pb1_bars1to4, {
        backgroundColor: "#0297DB",
        stagger: 0.2,
        ease: "power2.out"
      });

      if (pb1_bar5) {
        const pb1_pulse = gsap.to(pb1_bar5, {
          opacity: 1,
          backgroundColor: "#0297DB",
          repeat: -1,
          yoyo: true,
          duration: 0.8,
          ease: "power1.inOut",
          paused: true
        });
        tl_pb1.add(() => pb1_pulse.play());
      }
    }

    // --- POWER BAR 2 --------------------------------------------------
    const powerBar2 = q('[power_bar="2"]');
    if (powerBar2) {
      const pb2_bars1to15 = powerBar2.querySelectorAll(`
        .e_bar[e_number="1"],
        .e_bar[e_number="2"],
        .e_bar[e_number="3"],
        .e_bar[e_number="4"],
        .e_bar[e_number="5"],
        .e_bar[e_number="6"],
        .e_bar[e_number="7"],
        .e_bar[e_number="8"],
        .e_bar[e_number="9"],
        .e_bar[e_number="10"],
        .e_bar[e_number="12"],
        .e_bar[e_number="13"],
        .e_bar[e_number="14"],
        .e_bar[e_number="15"]
      `);
      const pb2_bars16to17 = powerBar2.querySelectorAll(
        '.e_bar[e_number="16"], .e_bar[e_number="17"]'
      );

      const tl_pb2 = gsap.timeline({
        scrollTrigger: { trigger: powerBar2, start: "top 80%", end: "top 40%" }
      });

      tl_pb2.to(pb2_bars1to15, {
        backgroundColor: "#0297DB",
        stagger: 0.15,
        ease: "power2.out"
      });

      if (pb2_bars16to17.length) {
        const pb2_pulse = gsap.to(pb2_bars16to17, {
          opacity: 1,
          backgroundColor: "#0297DB",
          repeat: -1,
          yoyo: true,
          duration: 0.8,
          stagger: 0.1,
          ease: "power1.inOut",
          paused: true
        });
        tl_pb2.add(() => pb2_pulse.play());
      }
    }

    // --- COURSE OVERVIEW ----------------------------------------------
    const courseOverview = q("#Course_Overview");
    if (courseOverview) {
      // Query the items once, derive the inner wraps from that.
      const items = gsap.utils.toArray("#Course_Overview .course_item");

      const ciWraps = items
        .map(item => item.querySelector(".ci_wrap"))
        .filter(Boolean);

      if (ciWraps.length) {
        gsap.from(ciWraps, {
          y: 60,
          x: 33,
          rotation: -10,
          opacity: 0,
          ease: "power2.out",
          stagger: 0.1,
          duration: 1,
          scrollTrigger: {
            trigger: "#Course_Overview",
            start: "top 60%"
          }
        });
      }

      // Hover animation (on each course_item)
      items.forEach((item) => {
        let subtleJiggle = gsap.timeline({ paused: true, repeat: -1, yoyo: true })
          .to(item, { rotation: 0.2, x: 1, y: -1, duration: 0.2, ease: "sine.inOut" })
          .to(item, { rotation: -0.2, x: -1, y: 1, duration: 0.2, ease: "sine.inOut" });

        item.addEventListener("mouseenter", () => {
          gsap.to(item, { scale: 1.1, duration: 0.3, ease: "power2.out" });
          subtleJiggle.play();
        });
        item.addEventListener("mouseleave", () => {
          gsap.to(item, {
            scale: 1,
            rotation: 0,
            x: 0,
            y: 0,
            duration: 0.4,
            ease: "power2.inOut"
          });
          subtleJiggle.pause(0);
        });
      });
    }

    // --- TESTIMONIAL --------------------------------------------------
    qa('[data-testimonial]').forEach((section, idx) => {
      let currentTState = null;
      const T1 = section.querySelector('[data-t="1"]');
      const T2 = section.querySelector('[data-t="2"]');
      const T3 = section.querySelector('[data-t="3"]');
      const btnT1 = section.querySelector('[data-btn-t="1"]');
      const btnT2 = section.querySelector('[data-btn-t="2"]');
      const btnT3 = section.querySelector('[data-btn-t="3"]');
      const wrapT1 = section.querySelector('[data-wrap-t="1"]');
      const wrapT2 = section.querySelector('[data-wrap-t="2"]');
      const wrapT3 = section.querySelector('[data-wrap-t="3"]');
      const progressBar =
        section.querySelector('[data-progress]') ||
        section.querySelector('[progress_bar_t]') ||
        section.querySelector('#Progress_bar_T');

      if (!T1 || !T2 || !T3 || !btnT1 || !btnT2 || !btnT3 ||
        !wrapT1 || !wrapT2 || !wrapT3 || !progressBar) {
        console.warn('Missing testimonial parts in section', idx);
        return;
      }

      const slides = [T1, T2, T3];
      const btns = [btnT1, btnT2, btnT3];

      // --- initial state: hard set, geen fade/flits bij load ---
      gsap.set([T2, T3], { autoAlpha: 0, pointerEvents: "none" });
      gsap.set(T1, { autoAlpha: 1, pointerEvents: "auto" });
      section.querySelectorAll(".t-btn").forEach((b) => b.classList.remove("is-active"));
      btnT1.classList.add("is-active");
      currentTState = 1;

      // --- line reveal: oude regels schuiven omhoog weg, nieuwe komen van onder ---
      const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const imgHidden = 'inset(50% 50% 50% 50%)';
      const imgVisible = 'inset(0% 0% 0% 0%)';
      let isAnimating = false;

      const parts = slides.map((slide, i) => {
        const part = { lines: [], image: slide.querySelector('.testimonial_profile-image') };
        if (reduceMotion || typeof SplitText === 'undefined') return part;
        const targets = slide.querySelectorAll('.testimonial_quote, .testimonial_name');
        const splits = [];
        targets.forEach((el) => {
          // SplitText can't find lines in a flex/grid box: split an inner block instead
          if (/flex|grid/.test(getComputedStyle(el).display)) {
            const inner = document.createElement('div');
            inner.style.width = '100%';
            while (el.firstChild) inner.appendChild(el.firstChild);
            el.appendChild(inner);
            el = inner;
          }
          splits.push(SplitText.create(el, {
          type: 'lines',
          mask: 'lines',
          linesClass: 'text-line',
          autoSplit: true,
          onSplit(self) {
            // autoSplit re-splits on resize/font load: gather fresh lines each time
            part.lines = splits.concat(self).filter((sp, k, a) => sp && a.indexOf(sp) === k).flatMap((sp) => sp.lines);
            const active = i === currentTState - 1;
            if (!isAnimating) gsap.set(self.lines, { yPercent: active ? 0 : 110 });
          }
        }));
        });
        part.lines = splits.flatMap((sp) => sp.lines);
        if (part.image) gsap.set(part.image, { clipPath: i === 0 ? imgVisible : imgHidden });
        return part;
      });

      function goToState(n) {
        if (currentTState === n || isAnimating) return;
        const from = currentTState - 1;
        const to = n - 1;
        const out = slides[from];
        const inc = slides[to];
        isAnimating = true;

        section.querySelectorAll(".t-btn").forEach((b) => b.classList.remove("is-active"));
        btns[to].classList.add("is-active");
        currentTState = n;
        resetProgress();

        const done = () => {
          gsap.set(out, { autoAlpha: 0, pointerEvents: "none" });
          gsap.set(inc, { pointerEvents: "auto" });
          isAnimating = false;
        };

        if (reduceMotion || !parts[to].lines.length) {
          gsap.to(out, { autoAlpha: 0, duration: 0.4, ease: "power2" });
          gsap.fromTo(inc, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.4, ease: "power2", onComplete: done });
          return;
        }

        gsap.set(inc, { autoAlpha: 1 });
        gsap.set(parts[to].lines, { yPercent: 110 });

        const tl = gsap.timeline({ onComplete: done });
        tl.to(parts[from].lines, { yPercent: -110, duration: 0.6, ease: "power4.inOut", stagger: { amount: 0.25 } }, 0);
        // fromTo with both values spelled out: the browser shortens inset(50% 50% 50% 50%) to inset(50%), which GSAP can't tween from
        if (parts[from].image) tl.fromTo(parts[from].image, { clipPath: imgVisible }, { clipPath: imgHidden, duration: 0.6, ease: "power4.inOut" }, 0);
        tl.to(parts[to].lines, { yPercent: 0, duration: 0.7, ease: "power4.inOut", stagger: { amount: 0.4 } }, ">-=0.3");
        if (parts[to].image) tl.fromTo(parts[to].image, { clipPath: imgHidden }, { clipPath: imgVisible, duration: 0.75, ease: "power4.inOut", immediateRender: true }, "<");
      }

      wrapT1.addEventListener("click", () => goToState(1));
      wrapT2.addEventListener("click", () => goToState(2));
      wrapT3.addEventListener("click", () => goToState(3));

      function startProgressLoop() {
        gsap.set(progressBar, { x: "-100%" });
        gsap.to(progressBar, {
          x: "0%",
          duration: 12,
          ease: "none",
          onComplete: () => goToState(currentTState === 3 ? 1 : currentTState + 1)
        });
      }

      function resetProgress() {
        gsap.killTweensOf(progressBar);
        startProgressLoop();
      }

      // één keer starten — niet dubbel
      startProgressLoop();
    });

    // --- nice blue line animation -------------------------------------
    qa('[data-line-container]').forEach((container) => {
      const line = container.querySelector('[data-bleu-line]');
      if (!line) return;
      const containerWidth = container.offsetWidth;

      gsap.set(line, { x: "-2rem", scaleX: 0.2, transformOrigin: "left center" });
      gsap.timeline({ repeat: -1, repeatDelay: 0.2 })
        .to(line, { duration: 0.3, ease: "power1.in" })
        .to(line, { x: containerWidth + 160, scaleX: 1.4, duration: 4.4, ease: "power2.inOut" })
        .to(line, { duration: 0.3, ease: "power1.out" })
        .add(() => { gsap.set(line, { x: "-2rem", scaleX: 0.2 }); });
    });

    // --- dino stuff ---------------------------------------------------
    floatEl("#dino", {
      xPercent: -2,
      rotation: -6,
      duration: 1,
      yoyo: true,
      repeat: -1,
      ease: "sine.inOut",
      transformOrigin: "center"
    });
    floatEl("#hourglass", {
      rotation: 360,
      transformOrigin: "50% 50%",
      repeat: -1,
      ease: "linear",
      duration: 3
    });
    floatEl("#hourglass", {
      xPercent: -4,
      duration: 1,
      yoyo: true,
      repeat: -1,
      ease: "sine.inOut",
      transformOrigin: "center"
    });
    floatEl("#ERROR", {
      opacity: 1,
      xPercent: -4,
      rotation: -2,
      scale: 1.2,
      duration: 1,
      ease: "sine.inOut",
      repeat: -1,
      yoyo: true
    });
    floatEl("#ERROR2", {
      opacity: 1,
      xPercent: 2,
      rotation: 2,
      scale: 1.4,
      duration: 2,
      ease: "sine.inOut",
      repeat: -1,
      yoyo: true
    });
    floatEl("#ERROR3", {
      opacity: 1,
      xPercent: 6,
      rotation: -2,
      scale: 1.8,
      duration: 2.2,
      ease: "sine.inOut",
      repeat: -1,
      yoyo: true
    });

    function initCSSMarquee() {
      const defaultSpeed = 60; // fallback when no attribute is set
      const marquees = qa('[data-css-marquee]');
      if (!marquees.length) return;

      // Copy the list until it fills the widest screen the marquee may stretch to
      // (one copy was too short on very wide screens, so its end came into view)
      marquees.forEach(marquee => {
        const originals = [...marquee.querySelectorAll('[data-css-marquee-list]')];
        const listWidth = originals.reduce((w, list) => w + list.offsetWidth, 0);
        const wide = Math.max(marquee.offsetWidth, window.screen ? screen.width : 0);
        const copies = listWidth ? Math.max(1, Math.ceil(wide / listWidth)) : 1;
        for (let i = 0; i < copies; i++) {
          originals.forEach(list => {
            const duplicate = list.cloneNode(true);
            duplicate.setAttribute('aria-hidden', 'true');
            marquee.appendChild(duplicate);
          });
        }
      });

      // Pause/run based on whether the marquee is in view
      const observer = new IntersectionObserver(entries => {
        entries.forEach(entry => {
          entry.target.querySelectorAll('[data-css-marquee-list]').forEach(list =>
            list.style.animationPlayState = entry.isIntersecting ? 'running' : 'paused'
          );
        });
      }, { threshold: 0 });

      // Set duration from width + per-marquee speed, then observe.
      // Measure every list first and only then write styles, so the browser
      // lays out the page once instead of once per list.
      const lists = [];
      marquees.forEach(marquee => {
        const pixelsPerSecond =
          parseFloat(marquee.getAttribute('data-css-marquee-speed')) || defaultSpeed;
        marquee.querySelectorAll('[data-css-marquee-list]').forEach(list => {
          lists.push([list, list.offsetWidth / pixelsPerSecond]);
        });
      });
      lists.forEach(([list, seconds]) => {
        list.style.animationDuration = seconds + 's';
        list.style.animationPlayState = 'paused';
      });
      marquees.forEach(marquee => observer.observe(marquee));
    }
    initCSSMarquee();

    // Hero members row: the avatars in view tumble in once (like the InnerGym hero),
    // then the marquee keeps carrying them left. Add data-marquee-intro to the marquee.
    qa('[data-marquee-intro]').forEach(marquee => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const right = marquee.getBoundingClientRect().right;
      const inView = [...qa('[data-css-marquee-list] > *', marquee)]
        .filter(el => el.getBoundingClientRect().left < right);
      if (!inView.length) return;   // nothing in view (the V2 sales page's rows start further down): no empty tween
      gsap.from(inView, {
        opacity: 0, yPercent: 40, xPercent: 30, rotate: 30,
        duration: 0.9, ease: 'expo.out', stagger: 0.1, delay: 0.5
      });
    });

    // --- globe --------------------------------------------------------
    function initAcceleratingGlobe() {
      qa('[data-accelerating-globe]').forEach(function (globe) {
        const circles = globe.querySelectorAll('[data-accelerating-globe-circle]');
        if (circles.length < 8) return; // needs at least 8

        const tl = gsap.timeline({
          repeat: -1,
          defaults: { duration: 1, ease: "none" }
        });

        const widths = [
          ["50%", "37.5%"],
          ["37.5%", "25%"],
          ["25%", "12.5%"],
          ["calc(12.5% + 1px)", "calc(0% + 1px)"],
          ["calc(0% + 1px)", "calc(12.5% + 1px)"],
          ["12.5%", "25%"],
          ["25%", "37.5%"],
          ["37.5%", "50%"]
        ];

        circles.forEach((el, i) => {
          const [fromW, toW] = widths[i];
          tl.fromTo(el, { width: fromW }, { width: toW }, i === 0 ? 0 : "<");
        });

        let lastY = window.scrollY;
        let lastT = performance.now();
        let stopTimeout;

        function onScroll() {
          const now = performance.now();
          const dy = window.scrollY - lastY;
          const dt = now - lastT;
          lastY = window.scrollY;
          lastT = now;

          const velocity = dt > 0 ? (dy / dt) * 1000 : 0; // px/s
          const boost = Math.abs(velocity * 0.005);
          const targetScale = boost + 1;
          tl.timeScale(targetScale);

          clearTimeout(stopTimeout);
          stopTimeout = setTimeout(() => {
            gsap.to(tl, {
              timeScale: 1,
              duration: 0.6,
              ease: "power2.out",
              overwrite: true
            });
          }, 100);
        }

        window.addEventListener("scroll", onScroll, { passive: true });
      });
    }
    initAcceleratingGlobe();

    // DFS block assembly
    // Host: any element with the custom attribute  data-dfs-blocks
    // Look is controlled by CSS on the host div:
    //   --blk-tone, --blk-radius, --blk-gap, --blk-shadow
    // Optional attributes on the host:
    //   data-merge="#4696E2"   colour the pieces settle to (default: same as --blk-tone)
    //   data-bleed="1.15"      how far the scatter spills past the panel (1 = stays inside)
    (function () {
      'use strict';
      // 5 rows x 8 cols, tiled by 10 tetrominoes
      var PIECES = [
        [
          [0, 0],
          [0, 1],
          [1, 1],
          [1, 2]
        ],
        [
          [0, 2],
          [0, 3],
          [0, 4],
          [0, 5]
        ],
        [
          [0, 6],
          [0, 7],
          [1, 6],
          [1, 7]
        ],
        [
          [1, 3],
          [1, 4],
          [1, 5],
          [2, 5]
        ],
        [
          [1, 0],
          [2, 0],
          [3, 0],
          [3, 1]
        ],
        [
          [2, 1],
          [2, 2],
          [3, 2],
          [3, 3]
        ],
        [
          [2, 3],
          [2, 4],
          [3, 4],
          [3, 5]
        ],
        [
          [2, 6],
          [2, 7],
          [3, 7],
          [4, 7]
        ],
        [
          [3, 6],
          [4, 6],
          [4, 5],
          [4, 4]
        ],
        [
          [4, 0],
          [4, 1],
          [4, 2],
          [4, 3]
        ]
      ];
      // Per-piece lightness, so they start mismatched and resolve to one tone
      var TONE_STEPS = [1.16, 0.84, 1.06, 0.75, 0.95, 1.11, 0.88, 1.00, 0.80, 1.08];
      var COLS = 8,
        ROWS = 5,
        MAX_CELL = 46,
        MIN_CELL = 14;
      // Glow once the pieces come together. 0 = off.
      var GLOW_HOLD = 0.55; // steady glow while assembled
      var GLOW_FLASH = 0.45; // extra burst at the moment they merge
      var GLOW_SIZE = 0.55; // blur radius as a fraction of one block
      // Colour the pieces settle to once assembled. Set to null to keep the base tone.
      var MERGE_TONE = '#4696E2';
      // Pixel-stepped corners instead of a CSS radius.
      var CORNER_STEPS = 2; // steps cut from each corner (0 = plain square)
      var CORNER_UNIT = 0.06; // size of one step, as a fraction of the block
      // Builds a clip-path with staircase corners for a square of side s
      function pixelCorners(s, steps, u) {
        if (!steps || u < 1) return 'none';
        var p = [],
          i;
        p.push([steps * u, 0]);
        p.push([s - steps * u, 0]);
        for (i = 1; i <= steps; i++) {
          p.push([s - (steps - i + 1) * u, i * u]);
          p.push([s - (steps - i) * u, i * u]);
        }
        p.push([s, s - steps * u]);
        for (i = 1; i <= steps; i++) {
          p.push([s - i * u, s - (steps - i + 1) * u]);
          p.push([s - i * u, s - (steps - i) * u]);
        }
        p.push([steps * u, s]);
        for (i = 1; i <= steps; i++) {
          p.push([(steps - i + 1) * u, s - i * u]);
          p.push([(steps - i) * u, s - i * u]);
        }
        p.push([0, steps * u]);
        for (i = steps; i >= 1; i--) {
          p.push([(steps - i) * u, i * u]);
          p.push([(steps - i + 1) * u, i * u]);
        }
        return 'polygon(' + p.map(function (q) {
          return q[0].toFixed(1) + 'px ' + q[1].toFixed(1) + 'px';
        }).join(',') + ')';
      }
      var T = { drift: 3000, gather: 2100, merge: 1100, hold: 3200, out: 900, back: 900 };
      var CYCLE = T.drift + T.gather + T.merge + T.hold + T.out + T.back;

      function easeInOut(x) { return 0.5 - 0.5 * Math.cos(Math.PI * x); }

      function toRGB(str) {
        var m = String(str).trim().match(/^#?([0-9a-f]{3}|[0-9a-f]{6})$/i);
        if (m) {
          var h = m[1];
          if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
          return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6),
            16)];
        }
        m = String(str).match(/rgba?\(([^)]+)\)/i);
        if (m) { var p = m[1].split(',').map(parseFloat); return [p[0] | 0, p[1] | 0, p[2] | 0]; }
        return [185, 175, 155];
      }

      function shade(rgb, f) {
        return rgb.map(function (v) { return Math.max(0, Math.min(255, Math.round(v * f))); });
      }

      function seeded(n) {
        var s = n;
        return function () { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; };
      }
      // Keeps a rotation in the -180..180 range. Safe to call only while the piece
      // is drawn at full angle (loose = 1), where a 360 shift looks identical.
      function wrapAngle(a) {
        a = (a + 180) % 360;
        if (a < 0) a += 360;
        return a - 180;
      }

      function mount(host) {
        if (host.dataset.dfsBlocksReady) return;
        host.dataset.dfsBlocksReady = '1';
        var cs = getComputedStyle(host);
        if (cs.position === 'static') host.style.position = 'relative';
        var baseRGB = toRGB(cs.getPropertyValue('--blk-tone') || '#B9AF9B');
        var mergeSrc = host.getAttribute('data-merge') || MERGE_TONE;
        var mergeRGB = mergeSrc ? toRGB(mergeSrc) : baseRGB;
        var gap = parseFloat(cs.getPropertyValue('--blk-gap')) || 3;
        var shadow = (cs.getPropertyValue('--blk-shadow') || '').trim() ||
          '0 3px 5px rgba(0,0,0,.16)';
        var bleed = parseFloat(host.getAttribute('data-bleed')) || 1.15;
        var layer = document.createElement('div');
        layer.className = 'dfs-blk-layer';
        host.appendChild(layer);
        var rnd = seeded(1277);
        var pieces = PIECES.map(function (cells, i) {
          var minR = 99,
            minC = 99,
            maxR = -1,
            maxC = -1;
          cells.forEach(function (q) {
            minR = Math.min(minR, q[0]);
            minC = Math.min(minC, q[1]);
            maxR = Math.max(maxR, q[0]);
            maxC = Math.max(maxC, q[1]);
          });
          var el = document.createElement('div');
          el.className = 'dfs-blk-piece';
          var squares = cells.map(function () {
            var s = document.createElement('div');
            s.className = 'dfs-blk-cell';
            el.appendChild(s);
            return s;
          });
          layer.appendChild(el);
          var theta = (i / PIECES.length) * Math.PI * 2 + rnd() * 0.5;
          return {
            el: el,
            squares: squares,
            cells: cells,
            minR: minR,
            minC: minC,
            maxR: maxR,
            maxC: maxC,
            from: shade(baseRGB, TONE_STEPS[i % TONE_STEPS.length]),
            theta: theta,
            radius: 0.82 + rnd() * 0.28,
            wobbleAmp: 0.05 + rnd() * 0.03,
            wobbleX: 0.05 + rnd() * 0.03,
            wobbleY: 0.065 + rnd() * 0.03,
            phaseX: rnd() * 6.28,
            phaseY: rnd() * 6.28,
            spin: (rnd() < 0.5 ? -1 : 1) * (8 + rnd() * 46),
            angle: rnd() * 360,
            driftX: rnd() * 6.28,
            driftY: rnd() * 6.28,
            homeX: 0,
            homeY: 0
          };
        });
        var W = 0,
          H = 0,
          cellPx = 0;

        function layout() {
          W = host.clientWidth;
          H = host.clientHeight;
          if (!W || !H) return false;
          var cell = Math.max(MIN_CELL, Math.min(W * 0.92 / COLS, H * 0.72 / ROWS, MAX_CELL));
          cellPx = cell;
          var ox = (W - cell * COLS) / 2,
            oy = (H - cell * ROWS) / 2;
          var side = cell - gap * 2;
          var clip = pixelCorners(side, CORNER_STEPS, Math.max(1, Math.round(side * CORNER_UNIT)));
          pieces.forEach(function (p) {
            p.el.style.left = (ox + p.minC * cell) + 'px';
            p.el.style.top = (oy + p.minR * cell) + 'px';
            p.el.style.width = ((p.maxC - p.minC + 1) * cell) + 'px';
            p.el.style.height = ((p.maxR - p.minR + 1) * cell) + 'px';
            p.cells.forEach(function (q, j) {
              var s = p.squares[j];
              s.style.left = ((q[1] - p.minC) * cell + gap) + 'px';
              s.style.top = ((q[0] - p.minR) * cell + gap) + 'px';
              s.style.width = side + 'px';
              s.style.height = side + 'px';
              s.style.borderRadius = '0';
              s.style.clipPath = clip;
            });
            // Scatter ring. X = how far sideways, Y = how far up/down, as a fraction of the panel.
            p.homeX = Math.cos(p.theta) * W * 0.24 * p.radius * bleed;
            p.homeY = Math.sin(p.theta) * H * 0.52 * p.radius * bleed;
          });
          return true;
        }

        function paint(gather, merge) {
          var loose = 1 - gather;
          pieces.forEach(function (p) {
            var dx = p.homeX + Math.sin(p.driftX + p.phaseX) * W * p.wobbleAmp * 0.5;
            var dy = p.homeY + Math.cos(p.driftY + p.phaseY) * H * p.wobbleAmp * 0.5;
            p.el.style.transform =
              'translate(' + (dx * loose).toFixed(2) + 'px,' + (dy * loose).toFixed(2) + 'px)' +
              ' rotate(' + (p.angle * loose).toFixed(2) + 'deg)';
            p.el.style.filter = gather > 0.85 ? 'drop-shadow(' + shadow + ')' : 'none';
            var c = 'rgb(' +
              Math.round(p.from[0] + (mergeRGB[0] - p.from[0]) * merge) + ',' +
              Math.round(p.from[1] + (mergeRGB[1] - p.from[1]) * merge) + ',' +
              Math.round(p.from[2] + (mergeRGB[2] - p.from[2]) * merge) + ')';
            p.squares.forEach(function (s) { s.style.background = c; });
          });
        }

        function renderStatic() {
          if (layout()) {
            layer.style.opacity = '1';
            paint(1, 1);
          }
        }
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
          renderStatic();
          if (window.ResizeObserver) new ResizeObserver(renderStatic).observe(host);
          return;
        }
        var clock = 0,
          last = 0,
          raf = null,
          visible = false;

        function frame(now) {
          var dt = last ? Math.min(64, now - last) : 16;
          last = now;
          clock += dt;
          var m = clock % CYCLE,
            gather, merge, opacity;
          var a = T.drift,
            b = a + T.gather,
            c = b + T.merge,
            d = c + T.hold,
            e = d + T.out;
          if (m < a) {
            gather = 0;
            merge = 0;
            opacity = 1;
          }
          else if (m < b) {
            gather = easeInOut((m - a) / T.gather);
            merge = 0;
            opacity = 1;
          }
          else if (m < c) {
            gather = 1;
            merge = easeInOut((m - b) / T.merge);
            opacity = 1;
          }
          else if (m < d) {
            gather = 1;
            merge = 1;
            opacity = 1;
          }
          else if (m < e) {
            gather = 1;
            merge = 1;
            opacity = 1 - easeInOut((m - d) / T.out);
          }
          else {
            gather = 0;
            merge = 0;
            opacity = easeInOut((m - e) / T.back);
          }
          var sec = dt / 1000,
            loose = 1 - gather;
          pieces.forEach(function (p) {
            p.angle += p.spin * sec * loose;
            // Only wrap while fully loose: rotation is drawn as angle * loose, so an
            // unwrapped angle would force the piece to unwind everything it has ever
            // spun during the gather, and that unwind gets faster the longer the page
            // stays open.
            if (loose > 0.999) p.angle = wrapAngle(p.angle);
            p.driftX += p.wobbleX * sec * 6.28 * loose;
            p.driftY += p.wobbleY * sec * 6.28 * loose;
          });
          layer.style.opacity = opacity.toFixed(3);
          paint(gather, merge);
          raf = requestAnimationFrame(frame);
        }

        function start() {
          if (!raf) {
            last = 0;
            raf = requestAnimationFrame(frame);
          }
        }

        function stop() {
          if (raf) {
            cancelAnimationFrame(raf);
            raf = null;
          }
        }
        if (!layout()) requestAnimationFrame(layout);
        if (window.ResizeObserver) new ResizeObserver(layout).observe(host);
        else window.addEventListener('resize', layout);
        if ('IntersectionObserver' in window) {
          new IntersectionObserver(function (entries) {
            visible = entries[0].isIntersecting;
            if (visible) { start(); } else { stop(); }
          }, { threshold: 0.05 }).observe(host);
        } else {
          start();
        }
        document.addEventListener('visibilitychange', function () {
          if (document.hidden) { stop(); } else if (visible) { start(); }
        });
      }
      document.querySelectorAll('[data-dfs-blocks]').forEach(mount);
    })();
  }

  // =========================================================
  // COURSE PLAYER — /courses/fundamentals
  // (was Slater Course.js)
  // =========================================================
  // demo: /helper-test shows one lesson in the real player. Nothing is read from or saved to the
  // member's progress, there's no onboarding, and the menu is only for show.
  function dfsCourse(opts) {
    const DEMO = !!(opts && opts.demo);
    // V2 (lessonsFromMenu): lesson switches ease in (text block, cards over the player) instead of cutting
    const SMOOTH = !!(opts && opts.lessonsFromMenu) && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let shownStage = null;
    const hamburger = document.querySelector('.bold-nav-full__hamburger');
    const menuWrap = document.querySelector('.absoulte_menu_wrap');
    const menuToggle = document.querySelector('.Menu_toggle');
    let isOpen = false;
    let heightUpdateTimeout = null;
    let preferredSpeed = 1;

    // Breakpoint for mobile/tablet
    const MOBILE_BREAKPOINT = 768;

    // Function to check if we're on mobile/tablet
    function isMobileView() {
      return window.innerWidth <= MOBILE_BREAKPOINT;
    }

    // Function to close the menu
    function closeMenu() {
      gsap.to(menuWrap, {
        minHeight: 0,
        duration: 0.4,
        ease: 'power2.inOut'
      });

      isOpen = false;
      document.body.classList.remove('menu-open');
    }

    // Function to update menu height when content changes
    function updateMenuHeight() {
      if (!menuWrap || !isOpen) return;

      // Get current height
      const currentHeight = menuWrap.offsetHeight;

      // Temporarily remove minHeight to measure natural height
      menuWrap.style.minHeight = 'none';
      const newHeight = menuWrap.scrollHeight;

      // Set back to current before animating
      menuWrap.style.minHeight = currentHeight + 'px';

      // Animate to new height
      gsap.to(menuWrap, {
        minHeight: newHeight,
        duration: 0.3,
        ease: 'power2.out'
      });
    }

    // Function to open the menu
    function openMenu() {
      // First, set to auto to get the natural height
      gsap.set(menuWrap, { minHeight: 'auto' });
      // Get the calculated height
      const fullHeight = menuWrap.scrollHeight;
      // Reset to 0
      gsap.set(menuWrap, { minHeight: 0 });
      // Now animate to the calculated height
      gsap.to(menuWrap, {
        minHeight: fullHeight,
        duration: 0.5,
        ease: 'power2.out'
      });

      isOpen = true;
      document.body.classList.add('menu-open');
    }

    // Function to toggle menu
    function toggleMenu() {
      if (!isOpen) {
        openMenu();
      } else {
        closeMenu();
      }
    }

    // Hamburger click handler
    if (hamburger && menuWrap) {
      hamburger.addEventListener('click', toggleMenu);

      // Listen for accordion clicks inside the menu (but not on the hamburger)
      menuWrap.addEventListener('click', (e) => {
        // Ignore if clicking the hamburger itself
        if (e.target.closest('.bold-nav-full__hamburger')) return;

        const accordionTrigger = e.target.closest('.course_module');
        if (accordionTrigger) {
          // Clear any pending update
          if (heightUpdateTimeout) clearTimeout(heightUpdateTimeout);
          // Wait for accordion animation to finish, then update
          heightUpdateTimeout = setTimeout(updateMenuHeight, 350);
        }
      });
    }

    // Also support .Menu_toggle for mobile/tablet
    if (menuToggle && menuWrap) {
      menuToggle.addEventListener('click', toggleMenu);
    }

    // ---- WATER HORSE (hydration reminder) ----
    gsap.registerPlugin(SplitText, CustomEase);

    CustomEase.create("elastic",
      "M0,0 C0.0127,0.0956 0.0562,0.434 0.076,0.5737 C0.0958,0.7134 0.1077,0.7761 0.1187,0.8382 C0.1297,0.9003 0.1341,0.9145 0.1419,0.9463 C0.1497,0.9781 0.1574,1.0055 0.1654,1.0292 C0.1734,1.0529 0.1814,1.0725 0.1897,1.0886 C0.198,1.1047 0.2086,1.1177 0.2153,1.1258 C0.222,1.1339 0.2248,1.1342 0.2297,1.137 C0.2346,1.1398 0.2396,1.1415 0.2448,1.1424 C0.25,1.1433 0.2554,1.1433 0.261,1.1423 C0.2666,1.1413 0.2704,1.1409 0.2786,1.1366 C0.2868,1.1323 0.2922,1.1308 0.3101,1.1165 C0.328,1.1022 0.3669,1.0665 0.3862,1.0507 C0.4055,1.0349 0.4118,1.0304 0.4257,1.0219 C0.4397,1.0134 0.4548,1.0053 0.4699,0.9995 C0.485,0.9937 0.4967,0.9898 0.5163,0.9872 C0.5359,0.9846 0.5383,0.9819 0.5877,0.9842 C0.6371,0.9865 0.7439,0.9985 0.8126,1.0011 C0.8813,1.0037 0.9688,1.0002 1,1"
    );

    // ---- HYDRATION TIMER ----
    const HYDRATION_INTERVAL = 20 * 60 * 1000; // 20 min (was 30 until v1.7.83) — for testing use 20 * 1000
    let hydrationEligible = false;
    let hydrationTimer = null;

    function startHydrationTimer() {
      clearTimeout(hydrationTimer);
      hydrationEligible = false;
      hydrationTimer = setTimeout(() => {
        hydrationEligible = true;
      }, HYDRATION_INTERVAL);
    }

    startHydrationTimer();

    document.fonts.ready.then(() => {
      const wrap = document.querySelector('[data-hydration="component"]');
      if (!wrap) return;

      const horse = wrap.querySelector('[data-hydration="horse"]');
      const text = wrap.querySelector('[data-hydration="text"]');
      const reset = wrap.querySelector('[data-hydration="reset"]');

      let tlIn, tlOut, words, idle;

      function startIdle() {
        stopIdle();
        idle = gsap.timeline({ repeat: -1, yoyo: true })
          .to(horse, {
            y: -4,
            rotation: 2,
            duration: 1.8,
            ease: 'sine.inOut',
            transformOrigin: '50% 60%'
          })
          .to(horse, {
            y: 0,
            rotation: -1,
            duration: 2.2,
            ease: 'sine.inOut'
          });
      }

      function stopIdle() {
        if (idle) {
          idle.kill();
          idle = null;
        }
        gsap.set(horse, { y: 0, rotation: 0 });
      }

      SplitText.create(text, {
        type: 'lines, words',
        mask: 'lines',
        autoSplit: true,
        onSplit(instance) {
          words = instance.words;

          tlIn = gsap.timeline({ paused: true, onComplete: startIdle })
            .set(wrap, { visibility: 'visible' })
            .from(horse, {
              yPercent: 110,
              duration: 1,
              ease: 'elastic'
            })
            .from(words, {
              yPercent: 110,
              duration: 0.9,
              stagger: 0.06,
              ease: 'elastic'
            }, '-=0.7')
            .from(reset, {
              yPercent: 110,
              duration: 0.9,
              ease: 'elastic'
            }, '-=0.75');

          return tlIn;
        }
      });

      function playExit() {
        if (!words) return;
        if (tlOut && tlOut.isActive()) return;

        stopIdle();

        tlOut = gsap.timeline({
            onComplete() {
              gsap.set(wrap, { visibility: 'hidden' });
              startHydrationTimer(); // next cycle begins on dismissal
            }
          })
          .fromTo(reset, { rotation: 0 }, {
            rotation: -720,
            duration: 1,
            ease: 'power2.inOut',
            transformOrigin: '50% 50%'
          }, 0)
          .to(horse, {
            yPercent: 110,
            duration: 0.5,
            ease: 'power2.in'
          }, 0)
          .to(words, {
            yPercent: 110,
            duration: 0.4,
            stagger: 0.04,
            ease: 'power2.in'
          }, 0.25)
          .to(reset, {
            yPercent: 110,
            duration: 0.4,
            ease: 'power2.in'
          }, 1);
      }

      document.addEventListener('click', (e) => {
        if (!tlIn) return;

        // SHOW — only when the 30-min cycle has elapsed
        if (e.target.closest('[data-hydration-trigger]')) {
          if (!hydrationEligible) return;
          hydrationEligible = false;
          if (tlOut) tlOut.kill();
          stopIdle();
          gsap.set(reset, { rotation: 0 });
          gsap.set([horse, reset], { yPercent: 110 });
          if (words) gsap.set(words, { yPercent: 110 });
          tlIn.timeScale(0.5).restart();
          return;
        }

        // HIDE — click anywhere on the component
        if (e.target.closest('[data-hydration="component"]')) {
          playExit();
        }
      }, true);
    });

    // ==============================================
    // AUTO-DETECT COURSE FROM URL
    // e.g., /courses/fundamentals → "fundamentals"
    const currentCourse = window.location.pathname.split('/courses/')[1]?.split('/')[0] ||
      'fundamentals';
    // V2 (/courses/fundamentals-v2): the lesson list comes from the menu itself, so slots can be added
    // in Webflow without touching this file. data-lesson-extra marks a lesson outside the progress bar
    // (optional lessons, Why, Bonus). Progress is saved under courses['fundamentals-v2'], never under 1.0.
    const lessons = (opts && opts.lessonsFromMenu)
      ? Array.from(document.querySelectorAll('.c_item[id^="lesson-"]')).map(el => ({
          id: el.id, complete: false, extra: el.hasAttribute('data-lesson-extra')
        }))
      : [
      { id: "lesson-0.1", complete: false },
      { id: "lesson-0.2", complete: false },
      // extra: an add-on lesson (Tinko). Prev/Next pass through it, but it doesn't count towards
      // the progress bar and the course never opens on it by itself.
      { id: "lesson-0.3", complete: false, extra: true },
      { id: "lesson-1.1", complete: false },
      { id: "lesson-1.2", complete: false },
      { id: "lesson-1.3", complete: false },
      { id: "lesson-1.4", complete: false },
      { id: "lesson-2.1", complete: false },
      { id: "lesson-2.2", complete: false },
      { id: "lesson-3.1", complete: false },
      { id: "lesson-3.2", complete: false },
      { id: "lesson-3.3", complete: false },
      { id: "lesson-4.1", complete: false },
      { id: "lesson-4.2", complete: false },
      { id: "lesson-4.3", complete: false },
      { id: "lesson-4.4", complete: false },
      { id: "lesson-4.5", complete: false }, // bonus: Browser Alternatives
      { id: "lesson-5.1", complete: false },
      { id: "lesson-5.2", complete: false },
      { id: "lesson-5.3", complete: false },
      { id: "lesson-5.4", complete: false },
      { id: "lesson-5.5", complete: false },
      { id: "lesson-5.6", complete: false },
      { id: "lesson-6.1", complete: false },
      { id: "lesson-6.2", complete: false },
      { id: "lesson-6.3", complete: false },
      { id: "lesson-6.4", complete: false },
      { id: "lesson-7.1", complete: false },
      { id: "lesson-7.2", complete: false },
      { id: "lesson-7.3", complete: false },
      { id: "lesson-7.4", complete: false },
      { id: "lesson-7.5", complete: false },
      { id: "lesson-8.1", complete: false },
      { id: "lesson-8.2", complete: false },
      { id: "lesson-8.3", complete: false },
      { id: "lesson-8.4", complete: false }
    ];
    // PROGRESS FUNCTION
    const progressBar = document.querySelector(".progress_juice");
    const completeButtons = document.querySelectorAll("[data-action='complete-lesson']");
    // Initial bar state
    if (progressBar) {
      gsap.set(progressBar, { xPercent: -100 });
    }
    // COMPLETE BUTTONS (marks complete and goes to next)
    completeButtons.forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        let lessonId = btn.getAttribute('data-lesson-id');
        if (!lessonId) {
          const activeLesson = document.querySelector('.c_item.is-active');
          lessonId = activeLesson?.id;
        }
        if (lessonId) {
          markLessonComplete(lessonId);
          goToNextLesson(lessonId);
        }
      });
    });
    // TOGGLE BUTTONS (toggle complete/incomplete)
    const toggleButtons = document.querySelectorAll("[data-action='toggle-lesson']");
    toggleButtons.forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        let lessonId = btn.getAttribute('data-lesson-id');
        if (!lessonId) {
          const closestItem = btn.closest('.c_item');
          lessonId = closestItem?.id;
        }
        if (lessonId) {
          toggleLessonComplete(lessonId);
        }
      });
    });
    // PREVIOUS BUTTON (navigate to previous lesson)
    const previousButton = document.getElementById("previous");
    if (previousButton) {
      previousButton.addEventListener("click", (e) => {
        e.stopPropagation();
        const activeLesson = document.querySelector('.c_item.is-active');
        if (activeLesson) {
          goToPreviousLesson(activeLesson.id);
        }
      });
    }

    function markLessonComplete(lessonId) {
      const lesson = lessons.find(l => l.id === lessonId);
      if (!lesson) return;
      // Only mark as complete (doesn't toggle)
      if (!lesson.complete) {
        lesson.complete = true;
        updateLessonUI(lessonId, true);
        updateProgress();
      }
    }

    // A lesson that's hidden for this member (lesson 0.3 without Tinko: data-tinko-show="owned")
    // is skipped by Previous/Next.
    function isHiddenLesson(el) {
      return el.matches('[data-tinko-show="owned"]') &&
        document.documentElement.getAttribute('data-tinko') !== 'owned';
    }

    function goToNextLesson(currentLessonId) {
      let index = lessons.findIndex(l => l.id === currentLessonId);
      if (index === -1) return;
      while (++index < lessons.length) {
        const el = document.getElementById(lessons[index].id);
        if (el && !isHiddenLesson(el)) return el.click();
      }
    }

    function goToPreviousLesson(currentLessonId) {
      let index = lessons.findIndex(l => l.id === currentLessonId);
      if (index === -1) return;
      while (--index >= 0) {
        const el = document.getElementById(lessons[index].id);
        if (el && !isHiddenLesson(el)) return el.click();
      }
    }

    function toggleLessonComplete(lessonId) {
      const lesson = lessons.find(l => l.id === lessonId);
      if (!lesson) return;
      lesson.complete = !lesson.complete;
      updateLessonUI(lessonId, lesson.complete);
      updateProgress();
    }

    function updateLessonUI(lessonId, isComplete) {
      const lessonItem = document.getElementById(lessonId);
      if (!lessonItem) return;
      const checkFill = lessonItem.querySelector(".check_fill");
      if (checkFill) {
        if (isComplete) {
          checkFill.classList.add("is-complete");
        } else {
          checkFill.classList.remove("is-complete");
        }
      }
    }

    function updateProgress(isPageLoad = false) {
      const counted = lessons.filter(l => !l.extra);
      const completed = counted.filter(l => l.complete).length;
      const total = counted.length;
      const percent = Math.round((completed / total) * 100);
      // Slower animation on page load, faster on lesson complete
      const duration = isPageLoad ? 1.2 : 0.6;
      // Animate number wheels
      animateProgressNumbers(currentCourse, percent, duration);
      // Animate progress bar
      if (progressBar) {
        gsap.to(progressBar, {
          xPercent: percent - 100,
          duration: duration,
          ease: "power2.out"
        });
      }
      // Save progress to Memberstack whenever it changes (but not on page load)
      if (!isPageLoad) {
        saveMemberProgress();
      }
    }
    // INITIAL STATE - Load first incomplete lesson
    function setInitialState() {
      document.querySelectorAll('.c_item').forEach(el => el.classList.remove('is-active'));
      document.querySelectorAll('.course_module').forEach(el => el.classList.remove('is-active'));
      document.querySelectorAll('.course_content').forEach(el => el.classList.remove(
        'is-active'));
      // Find first incomplete lesson
      const firstIncompleteLesson = lessons.find(l => !l.complete && !l.extra);
      // If all complete, use last lesson; otherwise use first incomplete
      const targetLesson = firstIncompleteLesson || lessons[lessons.length - 1];
      const targetLessonElement = document.getElementById(DEMO ? (opts.lesson || 'lesson-2.1') : targetLesson.id);
      if (!targetLessonElement) return;
      // Activate the lesson
      targetLessonElement.classList.add('is-active');
      // Activate corresponding module
      const module = targetLessonElement.closest('.accordion-css__item')?.querySelector(
        '.course_module');
      if (module) module.classList.add('is-active');
      // Use existing switchLessonContent function
      switchLessonContent(targetLessonElement);
    }
    // LESSON NAVIGATION
    // V2 cards over the player: the card that leaves fades out first, the player fades under the new card
    // (styles.css), then the card's parts rise in one by one and Tinko on it gets a hello (dfsTinkoMascot).
    function stageParts(stage) {
      const parts = [...stage.querySelectorAll('.tinko-stage_tag, .tinko-stage_title, .tinko-stage_text:not([data-tinko-fallback]), ' +
        '.tinko-stage_actions, .tinko-stage_cta, .btn-icon-link, .tinko-stage_link, .v2-card_links > *')];
      return parts.filter(el => !parts.some(other => other !== el && other.contains(el)));
    }

    function switchStageSmooth(next) {
      const old = shownStage;
      shownStage = next;
      document.querySelectorAll('[data-lesson-stage]').forEach(stage => {
        if (stage === next || stage === old) return;
        gsap.killTweensOf(stage);
        gsap.set(stage, { clearProps: 'opacity' });
        stage.classList.remove('is-active');
      });
      if (old && old !== next) {
        gsap.killTweensOf(old);
        gsap.to(old, { opacity: 0, duration: 0.2, ease: 'power1.in', onComplete() {
          old.classList.remove('is-active');
          gsap.set(old, { clearProps: 'opacity' });
        } });
      }
      if (!next || next === old) return;
      const parts = stageParts(next);
      gsap.killTweensOf([next, ...parts]);
      next.classList.add('is-active');
      gsap.fromTo(next, { opacity: 0 }, { opacity: 1, duration: 0.3, delay: old ? 0.15 : 0.08, ease: 'power1.out',
        clearProps: 'opacity' });
      gsap.fromTo(parts, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.55, delay: 0.22, stagger: 0.06,
        ease: 'power3.out', clearProps: 'opacity,transform' });
      next.querySelectorAll('[data-tinko-mascot]').forEach(m => m.dispatchEvent(new CustomEvent('tinko:hello')));
    }

    function switchLessonContent(item) {
      // ---- CLOSE MENU ON MOBILE/TABLET ----
      if (isMobileView() && isOpen) {
        closeMenu();
      }

      const videoSrc = item.getAttribute('data-video-src');
      const textId = item.getAttribute('data-text-id');
      const placeholderSrc = item.getAttribute('data-placeholder');
      // ---- CLOSE FINISH LINK BLOCK ----
      if (finishLinkBlock) {
        finishLinkBlock.style.display = 'none';
      }
      // ---- RESET VIDEO PROGRESS BAR ----
      const oldPlayer = document.getElementById('video-player');
      if (oldPlayer) {
        const progressBar = oldPlayer.querySelector('[data-player-progress]');
        const handle = oldPlayer.querySelector('[data-player-timeline-handle]');
        const timeProgressEls = oldPlayer.querySelectorAll('[data-player-time-progress]');
        if (progressBar) {
          progressBar.style.transform = 'translateX(-100%)';
        }
        if (handle) {
          handle.style.left = '0%';
        }
        if (timeProgressEls.length) {
          timeProgressEls.forEach(function (el) {
            el.textContent = '00:00';
          });
        }
      }
      // ---- TEXT SWITCH ----
      document.querySelectorAll('.course_content').forEach(el => {
        el.classList.remove('is-active');
      });
      const activeText = document.getElementById(textId);
      if (activeText) {
        activeText.classList.add('is-active');
        if (SMOOTH) gsap.fromTo(activeText, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.45, delay: 0.1,
          ease: 'power2.out', clearProps: 'opacity,transform' });
      }
      // ---- STAGE SWITCH ----
      // A lesson without a video can show a panel in the video's place: a Webflow element with
      // data-lesson-stage="<lesson id>" next to the player. It covers the player while its lesson is open.
      let hasStage = false;
      let nextStage = null;
      document.querySelectorAll('[data-lesson-stage]').forEach(stage => {
        if (stage.getAttribute('data-lesson-stage') === item.id) { nextStage = stage; hasStage = true; }
      });
      if (SMOOTH) switchStageSmooth(nextStage);
      else document.querySelectorAll('[data-lesson-stage]').forEach(stage => stage.classList.toggle('is-active', stage === nextStage));
      if (hasStage) {
        const playing = oldPlayer && oldPlayer.querySelector('video');
        if (playing && !playing.paused) playing.pause();
        return;
      }
      // ---- PLACEHOLDER SWITCH ----
      const placeholder = document.getElementById('placeholder_img');
      if (placeholder) {
        if (placeholderSrc) {
          placeholder.removeAttribute('srcset'); // Remove srcset so src takes priority
          placeholder.setAttribute('src', placeholderSrc);
        } else {
          console.warn(`No data-placeholder attribute found for ${item.id}`);
        }
      }
      // ---- FULL VIDEO PLAYER RESET ----
      if (!oldPlayer || !videoSrc) return;
      const newPlayer = oldPlayer.cloneNode(true);
      // Reset required attributes
      newPlayer.setAttribute('data-player-src', videoSrc);
      newPlayer.setAttribute('data-player-activated', 'false');
      newPlayer.setAttribute('data-player-status', 'idle');
      // Shut the old player down (its video stream + page-level listeners),
      // otherwise every lesson switch leaves one running in the background
      if (oldPlayer._hls) { try { oldPlayer._hls.destroy(); } catch (_) {} oldPlayer._hls = null; }
      (oldPlayer._cleanup || []).forEach(fn => fn());
      // Replace the old player in DOM
      oldPlayer.parentNode.replaceChild(newPlayer, oldPlayer);
      // Reinitialize Bunny player
      initBunnyPlayer();
    }

    function setupCourseItemClicks() {
      document.querySelectorAll('.c_item').forEach(item => {
        item.addEventListener('click', () => {
          // Check if this lesson is already active
          if (item.classList.contains('is-active')) {
            return; // Don't reload if already active
          }
          // --- Close menu on mobile/tablet ---
          if (isMobileView() && isOpen) {
            closeMenu();
          }
          // --- Update active lesson ---
          document.querySelectorAll('.c_item').forEach(el => el.classList.remove(
            'is-active'));
          item.classList.add('is-active');
          // --- Update active module ---
          document.querySelectorAll('.course_module').forEach(mod => mod.classList.remove(
            'is-active'));
          const module = item.closest('.accordion-css__item')?.querySelector(
            '.course_module');
          if (module) module.classList.add('is-active');
          // --- Update accordion status attributes ---
          updateAccordionStatus();
          // --- Switch content + video ---
          switchLessonContent(item);
        });
      });
    }
    // Function to update accordion status based on active module
    function updateAccordionStatus() {
      // First, set all accordion items to not-active
      document.querySelectorAll('.accordion-css__item').forEach(accordionItem => {
        accordionItem.setAttribute('data-accordion-status', 'not-active');
      });
      // Then find the active module and set its parent accordion item to active
      const activeModule = document.querySelector('.course_module.is-active');
      if (activeModule) {
        const accordionItem = activeModule.closest('.accordion-css__item');
        if (accordionItem) {
          accordionItem.setAttribute('data-accordion-status', 'active');
        }
      }
    }
    // Init on page load (short pause, then wait until Memberstack is actually there)
    setTimeout(() => whenMemberstackReady(async () => {
      // Remove srcset immediately so placeholder images work correctly
      const placeholder = document.getElementById('placeholder_img');
      if (placeholder) {
        placeholder.removeAttribute('srcset');
      }
      // Load member progress first (before setting initial state)
      if (!DEMO) await loadMemberProgress();
      setInitialState();
      if (!DEMO) setupCourseItemClicks();
      updateAccordionStatus(); // Set initial accordion status
    }), 200);
    // Function to load member's progress from Memberstack
    async function loadMemberProgress() {
      try {
        const memberData = await window.$memberstackDom.getMemberJSON();
        // Check if member has saved progress for this course
        if (memberData && memberData.data && memberData.data.courses && memberData.data.courses[
            currentCourse]) {
          const savedLessons = memberData.data.courses[currentCourse].lessons;
          // Update our lessons array with saved progress
          savedLessons.forEach(savedLesson => {
            const lesson = lessons.find(l => l.id === savedLesson.id);
            if (lesson) {
              lesson.complete = savedLesson.complete;
            }
          });
          // Update UI to reflect loaded progress
          lessons.forEach(lesson => {
            updateLessonUI(lesson.id, lesson.complete);
          });
          updateProgress(true); // true = page load, slower animation
        }
        // (no saved progress yet → keep the defaults)
      } catch (error) {
        console.error('❌ Error loading member data:', error);
      }
    }
    // Function to save progress to Memberstack
    async function saveMemberProgress() {
      if (DEMO) return;
      try {
        // First get existing data to preserve other courses
        const memberData = await window.$memberstackDom.getMemberJSON();
        const existingCourses = (memberData && memberData.data && memberData.data.courses) || {};
        // Update only the current course
        const updatedCourses = {
          ...existingCourses,
          [currentCourse]: {
            lessons: lessons
          }
        };
        await window.$memberstackDom.updateMemberJSON({
          json: {
            courses: updatedCourses
          }
        });
      } catch (error) {
        console.error('❌ Error saving progress:', error);
      }
    }
    // [data-go-lesson="lesson-0.2"] (V2: "Not installed yet? Meet Tinko" on a Tinko step): opens that lesson
    // through its menu row and glides to its install block, if it has one.
    document.addEventListener('click', (e) => {
      const link = e.target.closest && e.target.closest('[data-go-lesson]');
      if (!link) return;
      e.preventDefault();
      const item = document.getElementById(link.getAttribute('data-go-lesson'));
      if (!item) return;
      item.click();
      const target = document.querySelector('[data-tinko-gate]');
      if (!target) return;
      setTimeout(() => {
        if (window.lenis && typeof window.lenis.scrollTo === 'function') window.lenis.scrollTo(target, { offset: -96 });
        else target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 80);
    });

    // ---- VIDEO PLAYER ----
    // Get the finish link block element (available globally)
    var finishLinkBlock = document.getElementById('finish_video');
    // Add click listener to close the finish link block
    if (finishLinkBlock) {
      finishLinkBlock.addEventListener('click', function () {
        finishLinkBlock.style.display = 'none';
      });
    }

    function initBunnyPlayer() {
      bunnyFetchSigned();   // signed links for every lesson on the page, usually in before the first play
      document.querySelectorAll('[data-bunny-player-init]').forEach(function (player) {
        var src = player.getAttribute('data-player-src');
        if (!src) return;
        var video = player.querySelector('video');
        if (!video) return;
        try { video.pause(); } catch (_) {}
        try {
          video.removeAttribute('src');
          video.load();
        } catch (_) {}
        // Page-level listeners are registered through listen(), so the course
        // can remove them when it swaps this player out for the next lesson
        player._cleanup = [];

        function listen(target, type, fn) {
          target.addEventListener(type, fn);
          player._cleanup.push(() => target.removeEventListener(type, fn));
        }
        // The loading spinner is an SVG animation that spins every frame, even while it's hidden, and
        // that kept the whole page relaying out 60 times a second. It only plays while loading.
        var spinner = player.querySelector('.bunny-player__loading svg');
        function spin(on) {
          if (!spinner || !spinner.pauseAnimations) return;
          if (on) spinner.unpauseAnimations(); else spinner.pauseAnimations();
        }
        spin(player.getAttribute('data-player-status') === 'loading');
        // Attribute helpers
        function setStatus(s) {
          if (player.getAttribute('data-player-status') !== s) {
            player.setAttribute('data-player-status', s);
          }
          spin(s === 'loading');
        }

        function setMutedState(v) {
          video.muted = !!v;
          player.setAttribute('data-player-muted', video.muted ? 'true' : 'false');
        }

        function setFsAttr(v) {
          player.setAttribute('data-player-fullscreen', v ? 'true' : 'false');
        }

        function setActivated(v) {
          player.setAttribute('data-player-activated', v ? 'true' : 'false');
        }
        if (!player.hasAttribute('data-player-activated')) setActivated(false);
        // Elements
        var timeline = player.querySelector('[data-player-timeline]');
        var progressBar = player.querySelector('[data-player-progress]');
        var bufferedBar = player.querySelector('[data-player-buffered]');
        var handle = player.querySelector('[data-player-timeline-handle]');
        var timeDurationEls = player.querySelectorAll('[data-player-time-duration]');
        var timeProgressEls = player.querySelectorAll('[data-player-time-progress]');
        // Flags
        var updateSize = player.getAttribute(
          'data-player-update-size'); // "true" | "cover" | null
        var lazyMode = player.getAttribute('data-player-lazy'); // "true" | "meta" | null
        var isLazyTrue = lazyMode === 'true';
        var isLazyMeta = lazyMode === 'meta';
        var autoplay = player.getAttribute('data-player-autoplay') === 'true';
        var initialMuted = player.getAttribute('data-player-muted') === 'true';
        // Used to suppress 'ready' flicker when user just pressed play in lazy modes
        var pendingPlay = false;
        // Autoplay forces muted; IO will trigger "fake click"
        if (autoplay) {
          setMutedState(true);
          video.loop = true;
        } else { setMutedState(initialMuted); }
        video.setAttribute('muted', '');
        video.setAttribute('playsinline', '');
        video.setAttribute('webkit-playsinline', '');
        video.playsInline = true;
        if (typeof video.disableRemotePlayback !== 'undefined') video.disableRemotePlayback =
          true;
        if (autoplay) video.autoplay = false;
        // Safari (and every iPhone/iPad browser) plays HLS itself and starts sharp. Chrome-based browsers
        // can play it natively now too (Chrome 141+), but their own player starts at 240p, so they get
        // hls.js with a 720p start whenever it's loaded (Rim, 29 Oct)
        var ua = navigator.userAgent;
        var isIOS = /iP(hone|ad|od)/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
        var isSafari = /Safari/.test(ua) && !/Chrome|Chromium|CriOS|Edg|OPR|Android|FxiOS/.test(ua);
        var hlsJsOk = !!(window.Hls && Hls.isSupported());
        var isSafariNative = !!video.canPlayType('application/vnd.apple.mpegurl') && (isIOS || isSafari || !hlsJsOk);
        var canUseHlsJs = hlsJsOk && !isSafariNative;
        // Minimal ratio fetch when requested (and not already handled by lazy meta)
        if (updateSize === 'true' && !isLazyMeta) {
          if (isLazyTrue) {
            // Do nothing: no fetch, no <video> touch when lazy=true
          } else {
            var prev = video.preload;
            video.preload = 'metadata';
            var onMeta2 = function () {
              setBeforeRatio(player, updateSize, video.videoWidth, video.videoHeight);
              video.removeEventListener('loadedmetadata', onMeta2);
              video.preload = prev || '';
            };
            video.addEventListener('loadedmetadata', onMeta2, { once: true });
            bunnySrc(src).then(function (s) { if (!isAttached) video.src = s; });
          }
        }
        //  Lazy meta fetch (duration + aspect) without attaching playback
        function fetchMetaOnce() {
          bunnySrc(src).then(function (metaSrc) { return getSourceMeta(metaSrc, canUseHlsJs); }).then(function (meta) {
            if (meta.width && meta.height) setBeforeRatio(player, updateSize, meta.width,
              meta
              .height);
            if (timeDurationEls.length && isFinite(meta.duration) && meta.duration > 0) {
              setText(timeDurationEls, formatTime(meta.duration));
            }
            readyIfIdle(player, pendingPlay);
          });
        }
        // Attach media only once (for actual playback)
        var isAttached = false;
        var userInteracted = false;
        var lastPauseBy = '';

        function attachMediaOnce() {
          if (isAttached) return;
          isAttached = true;
          if (player._hls) { try { player._hls.destroy(); } catch (_) {} player._hls = null; }
          // The signed link is usually in by now (asked for on page load): then this stays inside the tap,
          // which iPhones need to start sound. Else wait for it (2.5 s at most) and start the play from here.
          var now = bunnySrcNow(src);
          if (now) return attachSrc(now);
          bunnySrc(src).then(function (s) {
            if (!player.isConnected) return;
            attachSrc(s);
            if (pendingPlay) safePlay(video);
          });
        }

        // A signed link Bunny turns away. Past its 6 hours: ask for a new one. Still fresh: that library doesn't
        // take signed links (yet), so play its plain link. Either way carry on where it was.
        var renewals = 0, resumeAt = 0, playing = '';
        function signedFailed() {
          if (!playing || playing === src || !bunnyWasSigned(src)) return;
          playing = '';   // once per failure: the errors of this attempt are handled
          if (Date.now() >= bunnySigned.until && renewals < 2) {
            renewals++;
            bunnyFetchSigned(true).then(function () { switchTo(bunnySrcNow(src)); });
            return;
          }
          bunnyRefuse(src);
          switchTo(src);
        }

        function switchTo(s) {
          if (!s || !player.isConnected) return;
          var at = video.currentTime, wasPlaying = !video.paused || pendingPlay;
          if (player._hls) {
            // a fresh hls.js on the new link (loadSource on a live one re-attaches and reloads the old src)
            try { player._hls.destroy(); } catch (_) {}
            player._hls = null;
            resumeAt = at;
            attachSrc(s);
            if (wasPlaying) safePlay(video);
            return;
          }
          playing = s;
          video.src = s;
          video.addEventListener('loadedmetadata', function () {
            try { if (at) video.currentTime = at; } catch (_) {}
            if (wasPlaying) safePlay(video);
          }, { once: true });
        }

        var nativeErrors = false;
        function attachSrc(playSrc) {
          playing = playSrc;
          if (isSafariNative) {
            video.preload = (isLazyTrue || isLazyMeta) ? 'auto' : video.preload;
            video.src = playSrc;
            if (!nativeErrors) {
              nativeErrors = true;
              video.addEventListener('error', function () {
                var code = video.error && video.error.code;
                if (code === 2 || code === 4) signedFailed();   // network, or the playlist refused
              });
            }
            video.addEventListener('loadedmetadata', function () {
              readyIfIdle(player, pendingPlay);
              if (updateSize === 'true') setBeforeRatio(player, updateSize, video
                .videoWidth,
                video.videoHeight);
              if (timeDurationEls.length) setText(timeDurationEls, formatTime(video
                .duration));
            }, { once: true });
          } else if (canUseHlsJs) {
            // Loading waits for the start level below (autoStartLoad off), so the first segments aren't
            // hls.js's ~500 kbps guess (240p/360p). capLevelToPlayerSize keeps small players small.
            var hls = new Hls({ maxBufferLength: 10, capLevelToPlayerSize: true, autoStartLoad: false });
            hls.attachMedia(video);
            var sourceSet = false;
            hls.on(Hls.Events.MEDIA_ATTACHED, function () { if (sourceSet) return; sourceSet = true; hls.loadSource(playSrc); });
            hls.on(Hls.Events.ERROR, function (e, data) {
              var code = data && data.response && data.response.code;
              if (code >= 400 || (data && data.fatal && data.type === Hls.ErrorTypes.NETWORK_ERROR)) signedFailed();
            });
            hls.on(Hls.Events.MANIFEST_PARSED, function () {
              // Firefox and Zen say they play HEVC, then loop on the same two chunks and freeze on every
              // jump (Rim, 26 Nov). Bunny makes H.264 copies of every size too, so Firefox gets only those
              if (/Firefox\//.test(navigator.userAgent)) dropHevc(hls);
              // Start at 720p (Rim, 29 Oct); the bitrate logic can still climb to 1080p on big screens
              var start = startLevelIndex(hls.levels);
              if (start > -1) hls.startLevel = start;
              hls.startLoad(resumeAt > 0 ? resumeAt : -1);
              resumeAt = 0;
              readyIfIdle(player, pendingPlay);
              if (updateSize === 'true') {
                var lvls = hls.levels || [];
                var best = bestLevel(lvls);
                if (best && best.width && best.height) setBeforeRatio(player, updateSize,
                  best
                  .width, best.height);
              }
            });
            hls.on(Hls.Events.LEVEL_LOADED, function (e, data) {
              if (data && data.details && isFinite(data.details.totalduration)) {
                if (timeDurationEls.length) setText(timeDurationEls, formatTime(data
                  .details
                  .totalduration));
              }
            });
            player._hls = hls;
          } else {
            video.src = playSrc;
          }
        }
        // Initialize based on lazy mode
        if (isLazyMeta) {
          fetchMetaOnce();
          video.preload = 'none';
        } else if (isLazyTrue) {
          video.preload = 'none';
        } else {
          attachMediaOnce();
        }
        // Toggle play/pause
        function togglePlay() {
          userInteracted = true;
          if (video.paused || video.ended) {
            if ((isLazyTrue || isLazyMeta) && !isAttached) attachMediaOnce();
            pendingPlay = true;
            lastPauseBy = '';
            setStatus('loading');
            safePlay(video);
          } else {
            lastPauseBy = 'manual';
            video.pause();
          }
        }
        // Toggle mute
        function toggleMute() {
          video.muted = !video.muted;
          player.setAttribute('data-player-muted', video.muted ? 'true' : 'false');
        }

        // Playback speed
        var speeds = [1, 1.2, 1.5, 2];
        var speedIndex = Math.max(0, speeds.indexOf(preferredSpeed));

        function applySpeed() {
          video.playbackRate = speeds[speedIndex];
          var newText = speeds[speedIndex].toFixed(1) + 'x'; // toFixed(1) → "1.0x", "2.0x"
          var labels = player.querySelectorAll('[data-player-speed-label]');
          labels.forEach(function (el) {
            gsap.to(el, {
              opacity: 0,
              duration: 0.12,
              ease: 'power1.in',
              onComplete: function () {
                el.textContent = newText;
                gsap.to(el, { opacity: 1, duration: 0.12, ease: 'power1.out' });
              }
            });
          });
          player.setAttribute('data-player-speed', speeds[speedIndex]);
        }

        function cycleSpeed() {
          speedIndex = (speedIndex + 1) % speeds.length;
          preferredSpeed = speeds[speedIndex]; // remember across lessons
          applySpeed();
        }

        applySpeed();

        // Fullscreen helpers
        function isFsActive() {
          return !!(document.fullscreenElement || document.webkitFullscreenElement);
        }

        function enterFullscreen() {
          if (player.requestFullscreen) return player.requestFullscreen();
          if (video.requestFullscreen) return video.requestFullscreen();
          if (video.webkitSupportsFullscreen && typeof video.webkitEnterFullscreen ===
            'function')
            return video.webkitEnterFullscreen();
        }

        function exitFullscreen() {
          if (document.exitFullscreen) return document.exitFullscreen();
          if (document.webkitExitFullscreen) return document.webkitExitFullscreen();
          if (video.webkitDisplayingFullscreen && typeof video.webkitExitFullscreen ===
            'function')
            return video.webkitExitFullscreen();
        }

        function toggleFullscreen() {
          if (isFsActive() || video.webkitDisplayingFullscreen)
            exitFullscreen();
          else enterFullscreen();
        }
        function onFsChange() { setFsAttr(isFsActive()); }
        listen(document, 'fullscreenchange', onFsChange);
        listen(document, 'webkitfullscreenchange', onFsChange);
        video.addEventListener('webkitbeginfullscreen', function () { setFsAttr(true); });
        video.addEventListener('webkitendfullscreen', function () { setFsAttr(false); });
        // Controls (delegated)
        player.addEventListener('click', function (e) {
          var btn = e.target.closest('[data-player-control]');
          if (!btn || !player.contains(btn)) return;
          var type = btn.getAttribute('data-player-control');
          if (type === 'play' || type === 'pause' || type === 'playpause') togglePlay();
          else if (type === 'mute') toggleMute();
          else if (type === 'fullscreen') toggleFullscreen();
          else if (type === 'speed') cycleSpeed();
        });
        // Time text (not in rAF)
        function updateTimeTexts() {
          if (timeDurationEls.length) setText(timeDurationEls, formatTime(video.duration));
          if (timeProgressEls.length) setText(timeProgressEls, formatTime(video.currentTime));
        }
        video.addEventListener('timeupdate', updateTimeTexts);
        video.addEventListener('loadedmetadata', function () {
          updateTimeTexts();
          maybeSetRatioFromVideo(player, updateSize, video);
        });
        video.addEventListener('loadeddata', function () {
          maybeSetRatioFromVideo(player,
            updateSize, video);
        });
        video.addEventListener('playing', function () {
          maybeSetRatioFromVideo(player, updateSize,
            video);
        });
        video.addEventListener('durationchange', updateTimeTexts);
        // Check if video has finished and show finish link block
        function checkVideoFinished() {
          if (finishLinkBlock && video.duration > 0) {
            // Check if current time is at or very close to duration (within 0.5 seconds)
            if (video.currentTime >= video.duration - 0.5) {
              // Smooth fade in with GSAP after a small delay
              gsap.to(finishLinkBlock, {
                display: 'flex',
                opacity: 1,
                duration: 0.5,
                delay: 0.3,
                ease: 'power2.out'
              });
            }
          }
        }
        // Listen for timeupdate to check if video finished
        video.addEventListener('timeupdate', checkVideoFinished);
        // Also show on 'ended' event for reliability
        video.addEventListener('ended', function () {
          if (finishLinkBlock) {
            // Smooth fade in with GSAP after a small delay
            gsap.to(finishLinkBlock, {
              display: 'flex',
              opacity: 1,
              duration: 0.5,
              delay: 0.3,
              ease: 'power2.out'
            });
          }
        });
        // Hide finish link block when video starts playing again
        video.addEventListener('play', function () {
          if (finishLinkBlock && video.currentTime < video.duration - 0.5) {
            gsap.to(finishLinkBlock, {
              opacity: 0,
              duration: 0.3,
              ease: 'power2.in',
              onComplete: function () {
                finishLinkBlock.style.display = 'none';
              }
            });
          }
        });
        // rAF visuals (progress + handle only)
        var rafId;

        function updateProgressVisuals() {
          if (!video.duration) return;
          var playedPct = (video.currentTime / video.duration) * 100;
          if (progressBar) progressBar.style.transform = 'translateX(' + (-100 + playedPct) +
            '%)';
          if (handle) handle.style.left = playedPct + '%';
        }

        function loop() {
          updateProgressVisuals();
          if (!video.paused && !video.ended) rafId = requestAnimationFrame(loop);
        }
        // Buffered bar (not in rAF)
        function updateBufferedBar() {
          if (!bufferedBar || !video.duration || !video.buffered.length) return;
          var end = video.buffered.end(video.buffered.length - 1);
          var buffPct = (end / video.duration) * 100;
          bufferedBar.style.transform = 'translateX(' + (-100 + buffPct) + '%)';
        }
        video.addEventListener('progress', updateBufferedBar);
        video.addEventListener('loadedmetadata', updateBufferedBar);
        video.addEventListener('durationchange', updateBufferedBar);
        // Media event wiring
        video.addEventListener('play', function () {
          setActivated(true);
          cancelAnimationFrame(rafId);
          loop();
          setStatus('playing');
        });
        video.addEventListener('playing', function () {
          pendingPlay = false;
          setStatus('playing');
        });
        video.addEventListener('pause', function () {
          pendingPlay = false;
          cancelAnimationFrame(rafId);
          updateProgressVisuals();
          setStatus('paused');
        });
        video.addEventListener('waiting', function () { setStatus('loading'); });
        video.addEventListener('canplay', function () { readyIfIdle(player, pendingPlay); });
        video.addEventListener('canplay', applySpeed);
        video.addEventListener('ended', function () {
          pendingPlay = false;
          cancelAnimationFrame(rafId);
          updateProgressVisuals();
          setStatus('paused');
          setActivated(false);
        });
        // Scrubbing (pointer events)
        if (timeline) {
          var dragging = false,
            wasPlaying = false,
            targetTime = 0,
            lastSeekTs = 0,
            seekThrottle = 180,
            rect = null;
          listen(window, 'resize', function () { if (!dragging) rect = null; });

          function getFractionFromX(x) {
            if (!rect) rect = timeline.getBoundingClientRect();
            var f = (x - rect.left) / rect.width;
            if (f < 0) f = 0;
            if (f > 1) f = 1;
            return f;
          }

          function previewAtFraction(f) {
            if (!video.duration) return;
            var pct = f * 100;
            if (progressBar) progressBar.style.transform = 'translateX(' + (-100 + pct) +
              '%)';
            if (handle) handle.style.left = pct + '%';
            if (timeProgressEls.length) setText(timeProgressEls, formatTime(f * video
              .duration));
          }

          function maybeSeek(now) {
            if (!video.duration) return;
            if ((now - lastSeekTs) < seekThrottle) return;
            lastSeekTs = now;
            video.currentTime = targetTime;
          }

          function onPointerDown(e) {
            if (!video.duration) return;
            // If video has ended, auto-play on timeline click
            var videoHasEnded = video.ended;
            dragging = true;
            wasPlaying = !video.paused && !video.ended;
            if (wasPlaying) video.pause();
            player.setAttribute('data-timeline-drag', 'true');
            rect = timeline.getBoundingClientRect();
            var f = getFractionFromX(e.clientX);
            targetTime = f * video.duration;
            previewAtFraction(f);
            maybeSeek(performance.now());
            timeline.setPointerCapture && timeline.setPointerCapture(e.pointerId);
            window.addEventListener('pointermove', onPointerMove, { passive: false });
            window.addEventListener('pointerup', onPointerUp, { passive: true });
            // Store if video was ended when drag started
            timeline._videoWasEnded = videoHasEnded;
            e.preventDefault();
          }

          function onPointerMove(e) {
            if (!dragging) return;
            var f = getFractionFromX(e.clientX);
            targetTime = f * video.duration;
            previewAtFraction(f);
            maybeSeek(performance.now());
            e.preventDefault();
          }

          function onPointerUp() {
            if (!dragging) return;
            var shouldAutoPlay = timeline._videoWasEnded;
            dragging = false;
            player.setAttribute('data-timeline-drag', 'false');
            rect = null;
            video.currentTime = targetTime;
            // Auto-play if video was ended when drag started
            if (shouldAutoPlay) {
              safePlay(video);
            } else if (wasPlaying) {
              safePlay(video);
            } else {
              updateProgressVisuals();
              updateTimeTexts();
            }
            timeline._videoWasEnded = false;
            window.removeEventListener('pointermove', onPointerMove);
            window.removeEventListener('pointerup', onPointerUp);
          }
          timeline.addEventListener('pointerdown', onPointerDown, { passive: false });
          if (handle) handle.addEventListener('pointerdown',
            onPointerDown, { passive: false });
        }
        // Hover/idle detection (pointer-based)
        var hoverTimer;
        var hoverHideDelay = 3000;

        function setHover(state) {
          if (player.getAttribute('data-player-hover') !== state) {
            player.setAttribute('data-player-hover', state);
          }
        }

        function scheduleHide() {
          clearTimeout(hoverTimer);
          hoverTimer = setTimeout(function () { setHover('idle'); }, hoverHideDelay);
        }

        function wakeControls() {
          setHover('active');
          scheduleHide();
        }
        player.addEventListener('pointerdown', wakeControls);
        listen(document, 'fullscreenchange', wakeControls);
        listen(document, 'webkitfullscreenchange', wakeControls);
        // ← / → jump 5 s back / forward (Rim, 26 Nov), once this player has played and while it's on
        // screen; never while typing, never with ⌘/Ctrl/Alt held, and only one player takes the key
        listen(document, 'keydown', function (e) {
          if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
          if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
          var t = e.target;
          if (t && t.closest && t.closest('input, textarea, select, [contenteditable=""], [contenteditable="true"]')) return;
          if (player.getAttribute('data-player-activated') !== 'true' || !isFinite(video.duration)) return;
          var r = player.getBoundingClientRect();
          if (!r.width || r.bottom < 0 || r.top > window.innerHeight) return;
          e.preventDefault();
          var to = video.currentTime + (e.key === 'ArrowRight' ? 5 : -5);
          video.currentTime = Math.max(0, Math.min(to, video.duration - 0.1));
          updateProgressVisuals();
          updateTimeTexts();
          wakeControls();
        });
        var trackingMove = false;
        player._cleanup.push(() => window.removeEventListener('pointermove', onPointerMoveGlobal));

        function onPointerMoveGlobal(e) {
          var r = player.getBoundingClientRect();
          if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e
            .clientY <= r
            .bottom) wakeControls();
        }
        player.addEventListener('pointerenter', function () {
          wakeControls();
          if (!trackingMove) {
            trackingMove = true;
            window.addEventListener('pointermove',
              onPointerMoveGlobal, { passive: true });
          }
        });
        player.addEventListener('pointerleave', function () {
          setHover('idle');
          clearTimeout(hoverTimer);
          if (trackingMove) {
            trackingMove = false;
            window.removeEventListener('pointermove', onPointerMoveGlobal);
          }
        });
        // In-view auto play/pause (only when autoplay is true)
        if (autoplay) {
          var io = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
              var inView = entry.isIntersecting && entry.intersectionRatio > 0;
              if (inView) {
                if ((isLazyTrue || isLazyMeta) && !isAttached) attachMediaOnce();
                if ((lastPauseBy === 'io') || (video.paused && lastPauseBy !==
                    'manual')) {
                  setStatus('loading');
                  if (video.paused) togglePlay();
                  lastPauseBy = '';
                }
              } else {
                if (!video.paused && !video.ended) {
                  lastPauseBy = 'io';
                  video.pause();
                }
              }
            });
          }, { threshold: 0.1 });
          io.observe(player);
          player._cleanup.push(() => io.disconnect());
        }
      });
      // Helper: time/text/meta/ratio utilities
      function pad2(n) { return (n < 10 ? '0' : '') + n; }

      function formatTime(sec) {
        if (!isFinite(sec) || sec < 0) return '00:00';
        var s = Math.floor(sec),
          h = Math.floor(s / 3600),
          m = Math.floor((s % 3600) / 60),
          r = s % 60;
        return h > 0 ? (h + ':' + pad2(m) + ':' + pad2(r)) : (pad2(m) + ':' + pad2(r));
      }

      function setText(nodes, text) { nodes.forEach(function (n) { n.textContent = text; }); }
      // Helper: Choose best HLS level by resolution --- */
      function bestLevel(levels) {
        if (!levels || !levels.length) return null;
        return levels.reduce(function (a, b) {
            return ((b.width || 0) > (a.width || 0)) ? b :
              a;
          },
          levels[0]);
      }
      // Helper: remove the HEVC levels when H.264 ones exist (top index first, so the others keep theirs)
      function dropHevc(hls) {
        var isHevc = function (l) { return /^(hvc1|hev1)/.test(l.videoCodec || ''); };
        var lv = hls.levels || [];
        if (!lv.some(function (l) { return !isHevc(l); })) return;
        for (var i = lv.length - 1; i >= 0; i--) if (isHevc(lv[i])) hls.removeLevel(i);
      }
      // Helper: the level to start on: 720p, else the highest one below it (-1: none, leave it to hls.js)
      function startLevelIndex(levels) {
        var pick = -1, pickH = 0;
        (levels || []).forEach(function (l, i) {
          var h = l.height || 0;
          if (h === 720) { pick = i; pickH = 720; }
          else if (h < 720 && h > pickH) { pick = i; pickH = h; }
        });
        return pick;
      }
      // Helper: Safe programmatic play
      function safePlay(video) {
        var p = video.play();
        if (p && typeof p.then === 'function') p.catch(function () {});
      }
      // Helper: Ready status guard
      function readyIfIdle(player, pendingPlay) {
        if (!pendingPlay &&
          player.getAttribute('data-player-activated') !== 'true' &&
          player.getAttribute('data-player-status') === 'idle') {
          player.setAttribute('data-player-status', 'ready');
        }
      }
      // Helper: Ratio Setter
      function setBeforeRatio(player, updateSize, w, h) {
        if (updateSize !== 'true' || !w || !h) return;
        var before = player.querySelector('[data-player-before]');
        if (!before) return;
        before.style.paddingTop = (h / w * 100) + '%';
      }

      function maybeSetRatioFromVideo(player, updateSize, video) {
        if (updateSize !== 'true') return;
        var before = player.querySelector('[data-player-before]');
        if (!before) return;
        var hasPad = before.style.paddingTop && before.style.paddingTop !== '0%';
        if (!hasPad && video.videoWidth && video.videoHeight) {
          setBeforeRatio(player, updateSize, video.videoWidth, video.videoHeight);
        }
      }
      // Helper: simple URL resolver
      function resolveUrl(base, rel) {
        try { return new URL(rel, base).toString(); } catch (_) { return rel; }
      }
      // Helper: Unified meta fetch (hls.js or native fetch)
      function getSourceMeta(src, useHlsJs) {
        return new Promise(function (resolve) {
          if (useHlsJs && window.Hls && Hls.isSupported()) {
            try {
              var tmp = new Hls();
              var out = { width: 0, height: 0, duration: NaN };
              var haveLvls = false,
                haveDur = false;
              tmp.on(Hls.Events.MANIFEST_PARSED, function (e, data) {
                var lvls = (data && data.levels) || tmp.levels || [];
                var best = bestLevel(lvls);
                if (best && best.width && best.height) {
                  out.width = best.width;
                  out.height = best.height;
                  haveLvls = true;
                }
              });
              tmp.on(Hls.Events.LEVEL_LOADED, function (e, data) {
                if (data && data.details && isFinite(data.details.totalduration)) {
                  out.duration = data.details.totalduration;
                  haveDur = true;
                }
              });
              tmp.on(Hls.Events.ERROR, function () {
                try { tmp.destroy(); } catch (_) {}
                resolve(out);
              });
              tmp.on(Hls.Events.LEVEL_LOADED, function () {
                try { tmp.destroy(); } catch (_) {}
                resolve(out);
              });
              tmp.loadSource(src);
              return;
            } catch (_) {
              resolve({ width: 0, height: 0, duration: NaN });
              return;
            }
          }

          function parseMaster(masterText) {
            var lines = masterText.split(/\r?\n/);
            var bestW = 0,
              bestH = 0,
              firstMedia = null,
              lastInf = null;
            for (var i = 0; i < lines.length; i++) {
              var line = lines[i];
              if (line.indexOf('#EXT-X-STREAM-INF:') === 0) {
                lastInf = line;
              } else if (lastInf && line && line[0] !== '#') {
                if (!firstMedia) firstMedia = line.trim();
                var m = /RESOLUTION=(\d+)x(\d+)/.exec(lastInf);
                if (m) {
                  var w = parseInt(m[1], 10),
                    h = parseInt(m[2], 10);
                  if (w > bestW) {
                    bestW = w;
                    bestH = h;
                  }
                }
                lastInf = null;
              }
            }
            return { bestW: bestW, bestH: bestH, media: firstMedia };
          }

          function sumDuration(mediaText) {
            var dur = 0,
              re = /#EXTINF:([\d.]+)/g,
              m;
            while ((m = re.exec(mediaText))) dur += parseFloat(m[1]);
            return dur;
          }
          fetch(src, { credentials: 'omit', cache: 'no-store' }).then(function (r) {
            if (!r.ok) throw new Error('master');
            return r.text();
          }).then(function (master) {
            var info = parseMaster(master);
            if (!info.media) {
              resolve({
                width: info.bestW || 0,
                height: info.bestH || 0,
                duration: NaN
              });
              return;
            }
            var mediaUrl = resolveUrl(src, info.media);
            return fetch(mediaUrl, { credentials: 'omit', cache: 'no-store' }).then(
              function (
                r) {
                if (!r.ok) throw new Error('media');
                return r.text();
              }).then(function (mediaText) {
              resolve({
                width: info.bestW || 0,
                height: info.bestH || 0,
                duration: sumDuration(mediaText)
              });
            });
          }).catch(function () { resolve({ width: 0, height: 0, duration: NaN }); });
        });
      }
    }
    initBunnyPlayer();

    // ONBOARDING
    if (!DEMO) (function () {
      const overlay = document.querySelector(".onboarding-overlay");
      const panel = overlay?.querySelector(".transition-panel");
      const capTop = overlay?.querySelector(".panel-cap-top");
      const capBottom = overlay?.querySelector(".panel-cap-bottom");
      const form = overlay?.querySelector(".onboarding-form");
      const formEl = overlay?.querySelector("form");
      const submitBtn = formEl?.querySelector("[data-submit]");
      if (!overlay || !panel) return console.warn("onboarding: missing element");

      const DURATION = OVERLAY_DURATION;
      // Our own Cloudflare form endpoint (was Make until Oct 2026; same method, same body)
      const HOOK = "https://dfs-cart.thomas-aukema.workers.dev/forms";

      let submitting = false;

      function coverIn() {
        return overlayCoverIn({ overlay, panel, capTop, capBottom, content: form, lockScroll: true });
      }

      function coverOut() {
        return gsap.timeline({
            onComplete: () => {
              overlay.style.display = "none";
              document.body.style.overflow = "";
            }
          })
          .to(form, { autoAlpha: 0, y: -20, duration: 0.4, ease: "power2.in" }, 0)
          .to(panel, { yPercent: -200, y: "-25vw", duration: DURATION, ease: "power2.inOut" }, 0.4)
          .to(capBottom, { scaleY: 0.35, duration: DURATION, ease: "none" }, 0.4);
      }

      // Every visible question answered (the form validation marks what's missing)
      function isFormValid() {
        if (formEl.__dfsValidate) return formEl.__dfsValidate();
        const name = formEl.querySelector('[name="name"]')?.value.trim() || "";
        const picked = (n) => formEl.querySelectorAll(`[name="${n}"]:checked`).length > 0;
        return name.length >= 2 && picked("problems") && picked("planning") && picked("Nudge");
      }

      function readAnswers() {
        // Button answers send their label; the type-your-own answer sends what was typed
        const problems = [...formEl.querySelectorAll('[name="problems"]:checked')]
          .map(i => i.closest(".radiocheck-field")?.textContent.trim() || i.value);
        const getChecked = (n) => [...formEl.querySelectorAll(`[name="${n}"]:checked`)].map(i => i
          .value);
        const planning = getChecked("planning")[0] || "";
        return {
          firstName: formEl.querySelector('[name="name"]')?.value.trim() || "",
          work: getChecked("work")[0] || "",
          problems: problems.join(", "),
          problemsOther: formEl.querySelector('[name="problems-other"]')?.value.trim() || "",
          planning: planning,
          startDay: planning === "Plan" ? (getChecked("start-day")[0] || "") : "",
          nudge: getChecked("Nudge")[0] || "",
        };
      }

      async function save(data) {
        const res = await window.$memberstackDom.updateMember({
          customFields: {
            "first-name": data.firstName,
            "onboarded": "true",
            "problems": data.problems,
            "planning": data.planning,
            "nudge": data.nudge
          }
        });

        const member = res?.data || {};

        // New fields go separately: if they're not set up in Memberstack yet,
        // the answers above (and "onboarded") are still saved
        try {
          await window.$memberstackDom.updateMember({
            customFields: { "work": data.work, "start-day": data.startDay, "problems-other": data.problemsOther }
          });
        } catch (err) {
          console.warn("onboarding: work/start-day not saved in Memberstack", err);
        }

        document.querySelectorAll('[data-ms-content="first-name"], [data-ms-member="first-name"]')
          .forEach(el => { el.textContent = data.firstName; });

        try {
          await fetch(HOOK, {
            method: "POST",
            body: new URLSearchParams({
              formType: "onboarding",
              memberId: member.id || "",
              email: member.auth?.email || "",
              firstName: data.firstName,
              work: data.work,
              problems: data.problems,
              problemsOther: data.problemsOther,
              planning: data.planning,
              startDay: data.startDay,
              nudge: data.nudge
            })
          });
        } catch (err) {
          console.error("onboarding webhook failed", err);
        }
      }

      submitBtn?.addEventListener("click", async (e) => {
        e.preventDefault();
        if (submitting) return;
        submitting = true;

        await new Promise(r => setTimeout(r, 0));

        if (!isFormValid()) {
          submitting = false;
          return;
        }

        const data = readAnswers();
        coverOut();
        try {
          await save(data);
        } catch (err) {
          console.error("onboarding save failed", err);
          submitting = false;
        }
      });

      async function gate() {
        try {
          for (let i = 0; i < 50 && !window.$memberstackDom; i++) {
            await new Promise(r => setTimeout(r, 100));
          }
          if (!window.$memberstackDom) return console.warn("onboarding: memberstack never loaded");

          const member = await window.$memberstackDom.getCurrentMember();
          const fields = member?.data?.customFields || {};

          if (fields["onboarded"] !== "true") {
            setTimeout(coverIn, 200);
          }
        } catch (err) {
          console.error("onboarding gate failed", err);
        }
      }

      document.querySelector("[test-button]")?.addEventListener("click", coverIn);
      gate();
      window.dfsOnboarding = { coverIn, coverOut };
    })();
  }

  // =========================================================
  // DASHBOARD — /dashboard
  // (was Slater dash_board.js)
  // =========================================================
  function dfsDashboard() {
    // DASHBOARD - Load progress for all courses
    async function loadDashboardProgress() {
      try {
        const memberData = await window.$memberstackDom.getMemberJSON();

        if (memberData && memberData.data && memberData.data.courses) {
          const courses = memberData.data.courses;

          // Update progress for courses that have saved data
          Object.keys(courses).forEach(courseName => {
            const courseData = courses[courseName];
            if (!courseData.lessons) return;

            // Add-on lessons (lesson 0.3, Tinko) don't count, same as the progress bar in the course
            const lessons = courseData.lessons.filter(l => l.id !== 'lesson-0.3');
            const completed = lessons.filter(l => l.complete).length;
            const total = lessons.length;
            const percent = Math.round((completed / total) * 100);

            // Animate progress bar with GSAP
            const progressBar = document.querySelector(`[progress_bar="${courseName}"]`);
            if (progressBar) {
              gsap.to(progressBar, {
                width: percent + '%',
                duration: 1.5,
                ease: 'power2.out'
              });
            }

            // Animate number wheels
            animateProgressNumbers(courseName, percent, 1.5);
          });
        }
      } catch (error) {
        console.error('Error loading dashboard progress:', error);
      }
    }

    // Run when page loads (as soon as Memberstack is there)
    whenMemberstackReady(loadDashboardProgress);

    // CARD HOVER ANIMATIONS (your existing code)
    const cards = document.querySelectorAll('[course_card]');
    cards.forEach(card => {
      const topPart = card.querySelector('[top-card]');
      const button = card.querySelector('[cc_btn]');
      const arrowBox = card.querySelector('[cc_arwbox]');
      const arrowIcon = card.querySelector('.cr_arrow');
      if (!arrowBox) return;
      // Courses that aren't open yet don't light up on hover
      if (arrowBox.classList.contains('is-inactive') || card.querySelector('.coming_soon')) return;

      // Colours come from the brand variables at hover time, so they follow day/night
      // mode; after hover the inline colours are cleared again (otherwise a colour from
      // the other mode could stick to the box).
      const brand = (name, fallback) =>
        getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;
      const tl = gsap.timeline({
        paused: true,
        onReverseComplete: () => gsap.set([arrowBox, arrowIcon].filter(Boolean),
          { clearProps: 'backgroundColor,color' })
      });

      function build() {
        tl.clear();
        // 1. Animate the Box: Background
        tl.to(arrowBox, {
          backgroundColor: brand('--brand-colors--light-bleu', '#EDF5F9'),
          duration: 0.4,
          ease: "power2.out"
        }, 0);
        // 2. Animate the Arrow: Color and Juggle
        if (arrowIcon) {
          tl.to(arrowIcon, {
            color: brand('--brand-colors--blue', '#0297DB'),
            rotation: -45,
            transformOrigin: "50% 50%",
            duration: 0.4,
            ease: "back.out(2)",
          }, 0);
        }
      }

      // Hover Functions
      const playAnim = () => { if (tl.progress() === 0) build(); tl.play(); };
      const reverseAnim = () => tl.reverse();

      // Listeners
      if (topPart) {
        topPart.addEventListener('mouseenter', playAnim);
        topPart.addEventListener('mouseleave', reverseAnim);
        topPart.style.cursor = 'pointer';
      }
      if (button) {
        button.addEventListener('mouseenter', playAnim);
        button.addEventListener('mouseleave', reverseAnim);
      }
    });

    // ---- TAB SWITCHING ----
    // A menu item says which tab it opens with data-dash-tab="courses|tools|account|orders"; without it,
    // its visible text is used (the old way, which broke when a tab was renamed). Each tab has its own
    // #hash, so /dashboard#tools opens Tools straight away (links from emails, the course, Tinko).
    function initDashboardTabs() {
      const tabs = { courses: 'courses', tools: 'tools', account: 'accountd', orders: 'orders' };
      const byText = { 'courses': 'courses', 'my account': 'account', 'account': 'account', 'orders': 'orders', 'tools': 'tools' };
      const menuItems = [].slice.call(document.querySelectorAll('.menu_item'));
      const keyOf = item => item.getAttribute('data-dash-tab') ||
        byText[(item.querySelector('.menu_txt')?.textContent || '').trim().toLowerCase()];

      function open(key, fromClick) {
        if (!tabs[key]) key = 'courses';
        Object.keys(tabs).forEach(k => {
          const el = document.getElementById(tabs[k]);
          if (el) el.style.display = k === key ? 'flex' : 'none';
        });
        // On phones "Orders" lives inside "My account": its menu item is hidden there
        menuItems.forEach(mi => mi.classList.toggle('is-active', keyOf(mi) === key));
        if (key === 'courses') loadDashboardProgress();
        if (fromClick && history.replaceState) history.replaceState(null, '', key === 'courses' ? location.pathname : '#' + key);
      }

      menuItems.forEach(item => {
        item.addEventListener('click', function (e) {
          const key = keyOf(this);
          if (!tabs[key]) return;
          e.preventDefault();
          open(key, true);
        });
      });
      // The tab blocks have ids, so "#tools" also makes the browser jump past the menu: keep the page at the top
      function toTop() {
        window.scrollTo(0, 0);
        if (window.lenis && typeof window.lenis.scrollTo === 'function') window.lenis.scrollTo(0, { immediate: true });
      }
      open((location.hash || '').replace('#', ''));
      if (location.hash) {
        toTop();
        if (document.readyState === 'complete') setTimeout(toTop, 50);
        else window.addEventListener('load', () => setTimeout(toTop, 0), { once: true });
      }
      window.addEventListener('hashchange', () => { open((location.hash || '').replace('#', '')); toTop(); });
    }

    // ---- NAME ----
    // Buyers get their first name from Stripe (Make), but not everyone has one. Without a name the
    // greeting reads "Welcome back" instead of showing the placeholder, and the account row says so.
    function showName() {
      whenMemberstackReady(function () {
        window.$memberstackDom.getCurrentMember().then(function (res) {
          const f = (res && res.data && res.data.customFields) || {};
          const name = f['first-name'] ? String(f['first-name']).trim() : '';
          document.querySelectorAll('[data-ms-member="first-name"]').forEach(function (el) {
            if (name) { el.textContent = name; return; }
            if (el.closest('.toop_dash')) el.style.display = 'none';
            else el.textContent = 'Not set';
          });
          if (!name) document.querySelectorAll('.toop_dash .welcome_txt').forEach(function (el) { el.textContent = 'Welcome back'; });
        }).catch(function () {});
      });
    }
    showName();
    setTimeout(showName, 1500); // Memberstack fills these fields itself too, sometimes after us

    // Initialize tabs when DOM is ready
    initDashboardTabs();
  }

  // =========================================================
  // FEEDBACK — /feedback + course-completion form
  // (was Slater FEEDBACK.js)
  // =========================================================
  function dfsFeedback() {
    // DFS · Feedback page — NPS branching + form validation
    // Page-local copy. The global form-validation script must NOT load on this page.
    //
    // Attributes:
    //   data-form-validate      on the form wrapper (once)
    //   data-validate           on every form-field-group
    //   data-radiocheck-group   on the radio/checkbox group inside a field group
    //   data-nps-group          on the 1–10 scale's radio group
    //   data-nps-branch         "promoter" | "passive" | "detractor" (comma-separated ok)
    //   data-nps-min / -max     custom range instead of a named branch
    //   data-nps-display        override the default display mode for one element

    (function () {

      /* ---------------------------------------------------------------
         1. NPS BRANCHING
         --------------------------------------------------------------- */

      var DISPLAY_MODE = 'flex'; // default; override per element with data-nps-display
      var DURATION = 650; // ms — baseline for a ~400px tall branch
      var EASING = 'cubic-bezier(0.33, 0, 0.2, 1)';
      var SLIDE = 12; // px the content lifts from

      var RANGES = {
        promoter: [8, 10],
        passive: [6, 7],
        detractor: [1, 5]
      };

      var reduceMotion = window.matchMedia &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      // Lenis caches the document height, so it has to be told when the page
      // grows or shrinks — otherwise you can't scroll to newly revealed content.
      function refreshScroll() {
        var l = window.lenis || window.Lenis || window.smoothScroll ||
          (window.dfs && window.dfs.lenis);

        if (l && typeof l.resize === 'function') {
          l.resize();
          return;
        }

        // Fallback: a resize event makes most smooth-scroll libraries remeasure.
        window.dispatchEvent(new Event('resize'));
      }

      function initNpsBranching() {
        var group = document.querySelector('[data-nps-group]');
        if (!group) return;

        var branches = Array.prototype.slice.call(
          document.querySelectorAll('[data-nps-branch], [data-nps-min], [data-nps-max]')
        );
        if (!branches.length) return;

        branches.forEach(function (el) {
          var min = el.getAttribute('data-nps-min');
          var max = el.getAttribute('data-nps-max');

          if (min !== null || max !== null) {
            el._npsRanges = [
              [
                min !== null ? parseInt(min, 10) : 0,
                max !== null ? parseInt(max, 10) : 10
              ]
            ];
          } else {
            el._npsRanges = (el.getAttribute('data-nps-branch') || '')
              .split(',')
              .map(function (name) { return RANGES[name.trim()]; })
              .filter(Boolean);
          }

          el._npsMode = el.getAttribute('data-nps-display') || DISPLAY_MODE;
          el._npsOpen = false;
          el.style.display = 'none';
        });

        function clearTimer(el) {
          if (el._npsTimer) {
            clearTimeout(el._npsTimer);
            el._npsTimer = null;
          }
          if (el._npsEnd) {
            el.removeEventListener('transitionend', el._npsEnd);
            el._npsEnd = null;
          }
          if (el._npsTick) {
            cancelAnimationFrame(el._npsTick);
            el._npsTick = null;
          }
        }

        function resetStyles(el) {
          el.style.transition = '';
          el.style.height = '';
          el.style.opacity = '';
          el.style.transform = '';
          el.style.overflow = '';
        }

        // Duration scales with distance so tall and short branches feel the same.
        function durationFor(px) {
          var d = DURATION * Math.sqrt(px / 400);
          return Math.max(400, Math.min(1100, d));
        }

        // Keep the scroll length in sync while the height is actually changing.
        function trackWhileAnimating(el, ms) {
          var start = Date.now();

          function tick() {
            refreshScroll();
            if (Date.now() - start < ms + 100) {
              el._npsTick = requestAnimationFrame(tick);
            } else {
              el._npsTick = null;
            }
          }

          el._npsTick = requestAnimationFrame(tick);
        }

        // Cleanup runs once — on transitionend, or on the fallback timer.
        function onSettled(el, ms, fn) {
          var done = false;

          function finish(e) {
            if (e && e.target !== el) return; // ignore children
            if (e && e.propertyName !== 'height') return; // only the height tween
            if (done) return;
            done = true;
            clearTimer(el);
            fn();
            refreshScroll();
          }

          el._npsEnd = finish;
          el.addEventListener('transitionend', finish);
          el._npsTimer = setTimeout(function () { finish(null); }, ms + 80);
        }

        function openBranch(el) {
          clearTimer(el);
          el.style.display = el._npsMode;

          if (reduceMotion) {
            resetStyles(el);
            refreshScroll();
            return;
          }

          // Fade-only elements (the submit button) skip the height tween.
          if (el.hasAttribute('data-nps-fade')) {
            el.style.opacity = '0';
            el.style.transform = 'translateY(' + SLIDE + 'px)';
            void el.offsetHeight;
            el.style.transition = 'opacity 400ms ' + EASING +
              ', transform 400ms ' + EASING;
            el.style.opacity = '1';
            el.style.transform = 'translateY(0)';
            refreshScroll();
            return;
          }

          resetStyles(el);

          // Force layout before measuring, so the first open gets a real height.
          void el.offsetHeight;
          var target = el.scrollHeight;
          var ms = durationFor(target);

          el.style.overflow = 'hidden';
          el.style.height = '0px';
          el.style.opacity = '0';
          el.style.transform = 'translateY(' + SLIDE + 'px)';

          void el.offsetHeight;

          el.style.transition = 'height ' + ms + 'ms ' + EASING +
            ', opacity ' + ms + 'ms ' + EASING +
            ', transform ' + ms + 'ms ' + EASING;
          el.style.height = target + 'px';
          el.style.opacity = '1';
          el.style.transform = 'translateY(0)';

          trackWhileAnimating(el, ms);

          onSettled(el, ms, function () {
            resetStyles(el);
          });
        }

        function closeBranch(el, instant) {
          clearTimer(el);

          if (reduceMotion || instant) {
            resetStyles(el);
            el.style.display = 'none';
            refreshScroll();
            return;
          }

          if (el.hasAttribute('data-nps-fade')) {
            resetStyles(el);
            el.style.display = 'none';
            refreshScroll();
            return;
          }

          var start = el.scrollHeight;
          var ms = durationFor(start);

          el.style.overflow = 'hidden';
          el.style.height = start + 'px';
          el.style.opacity = '1';
          el.style.transform = 'translateY(0)';

          void el.offsetHeight;

          el.style.transition = 'height ' + ms + 'ms ' + EASING +
            ', opacity ' + ms + 'ms ' + EASING +
            ', transform ' + ms + 'ms ' + EASING;
          el.style.height = '0px';
          el.style.opacity = '0';
          el.style.transform = 'translateY(' + SLIDE + 'px)';

          trackWhileAnimating(el, ms);

          onSettled(el, ms, function () {
            resetStyles(el);
            el.style.display = 'none';
          });
        }

        function setBranch(el, open) {
          if (el._npsOpen === open) return;
          el._npsOpen = open;

          if (open) {
            openBranch(el);
          } else {
            closeBranch(el);

            var groups = el.querySelectorAll('[data-validate]');
            Array.prototype.forEach.call(groups, function (g) {
              g.classList.remove('is--error', 'is--success', 'is--filled');
            });
          }
        }

        function getScore() {
          var checked = group.querySelector('input[type="radio"]:checked');
          if (!checked) return null;

          var raw = checked.value || '';
          var n = parseInt(String(raw).replace(/[^0-9-]/g, ''), 10);
          return isNaN(n) ? null : n;
        }

        function update() {
          var score = getScore();

          branches.forEach(function (el) {
            var hit = score !== null && el._npsRanges.some(function (r) {
              return score >= r[0] && score <= r[1];
            });

            setBranch(el, hit);
          });
        }

        group.addEventListener('change', update);
        group.addEventListener('click', function () { setTimeout(update, 0); });

        update();
      }

      /* ---------------------------------------------------------------
         2. FORM VALIDATION
         Local copy. Changes from the global version:
           · hidden field groups are skipped, so closed branches don't block submit
           · validateAll is exposed on the form element as __dfsValidate, so the
             overlay script can call it directly instead of firing a submit event
         --------------------------------------------------------------- */

      var SPAM_THRESHOLD = 3000; // ms since load before a submit is accepted

      function initFormValidation() {
        var forms = document.querySelectorAll('[data-form-validate]');

        Array.prototype.forEach.call(forms, function (formContainer) {
          if (formContainer.__validationInitialized) return;
          formContainer.__validationInitialized = true;

          var form = formContainer.querySelector('form');
          if (!form) return;

          var startTime = new Date().getTime();
          var validateFields = form.querySelectorAll('[data-validate]');
          var realSubmitInput = form.querySelector('input[type="submit"]');
          if (!realSubmitInput) return;

          function isSpam() {
            return (new Date().getTime() - startTime) < SPAM_THRESHOLD;
          }

          // Skip anything inside a closed branch.
          function isHidden(el) {
            return !el.offsetParent && getComputedStyle(el).position !== 'fixed';
          }

          // Disable select options with invalid values on page load.
          Array.prototype.forEach.call(validateFields, function (fieldGroup) {
            var select = fieldGroup.querySelector('select');
            if (!select) return;

            Array.prototype.forEach.call(select.querySelectorAll('option'), function (
              option) {
              if (option.value === '' || option.value === 'disabled' ||
                option.value === 'null' || option.value === 'false') {
                option.setAttribute('disabled', 'disabled');
              }
            });
          });

          function isValid(fieldGroup) {
            var radioCheckGroup = fieldGroup.querySelector('[data-radiocheck-group]');

            if (radioCheckGroup) {
              var inputs = radioCheckGroup.querySelectorAll(
                'input[type="radio"], input[type="checkbox"]');
              var checkedInputs = radioCheckGroup.querySelectorAll('input:checked');
              var gMin = parseInt(radioCheckGroup.getAttribute('min'), 10) || 1;
              var gMax = parseInt(radioCheckGroup.getAttribute('max'), 10) || inputs.length;

              if (!inputs.length) return true;

              if (inputs[0].type === 'radio') {
                return checkedInputs.length >= 1;
              }
              if (inputs.length === 1) {
                return inputs[0].checked;
              }
              return checkedInputs.length >= gMin && checkedInputs.length <= gMax;
            }

            var input = fieldGroup.querySelector('input, textarea, select');
            if (!input) return false;

            var value = input.value.trim();
            var length = value.length;
            var min = parseInt(input.getAttribute('min'), 10) || 0;
            var max = parseInt(input.getAttribute('max'), 10) || Infinity;
            var valid = true;

            if (input.tagName.toLowerCase() === 'select') {
              if (value === '' || value === 'disabled' ||
                value === 'null' || value === 'false') {
                valid = false;
              }
            } else if (input.type === 'email') {
              valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
            } else {
              if (input.hasAttribute('min') && length < min) valid = false;
              if (input.hasAttribute('max') && length > max) valid = false;
            }

            return valid;
          }

          function updateFieldStatus(fieldGroup) {
            if (isHidden(fieldGroup)) {
              fieldGroup.classList.remove('is--error', 'is--success', 'is--filled');
              return;
            }

            var radioCheckGroup = fieldGroup.querySelector('[data-radiocheck-group]');
            var valid = isValid(fieldGroup);

            if (radioCheckGroup) {
              var inputs = radioCheckGroup.querySelectorAll(
                'input[type="radio"], input[type="checkbox"]');
              var checkedInputs = radioCheckGroup.querySelectorAll('input:checked');

              fieldGroup.classList.toggle('is--filled', checkedInputs.length > 0);

              if (valid) {
                fieldGroup.classList.add('is--success');
                fieldGroup.classList.remove('is--error');
              } else {
                fieldGroup.classList.remove('is--success');
                var started = Array.prototype.some.call(inputs, function (i) {
                  return i.__validationStarted;
                });
                fieldGroup.classList.toggle('is--error', started);
              }
              return;
            }

            var input = fieldGroup.querySelector('input, textarea, select');
            if (!input) return;

            fieldGroup.classList.toggle('is--filled', !!input.value.trim());

            if (valid) {
              fieldGroup.classList.add('is--success');
              fieldGroup.classList.remove('is--error');
            } else {
              fieldGroup.classList.remove('is--success');
              fieldGroup.classList.toggle('is--error', !!input.__validationStarted);
            }
          }

          function validateAll() {
            var allValid = true;
            var firstInvalid = null;

            Array.prototype.forEach.call(validateFields, function (fieldGroup) {
              if (isHidden(fieldGroup)) {
                fieldGroup.classList.remove('is--error', 'is--success', 'is--filled');
                return;
              }

              var input = fieldGroup.querySelector('input, textarea, select');
              var radioCheckGroup = fieldGroup.querySelector('[data-radiocheck-group]');
              if (!input && !radioCheckGroup) return;

              if (input) input.__validationStarted = true;

              if (radioCheckGroup) {
                radioCheckGroup.__validationStarted = true;
                Array.prototype.forEach.call(
                  radioCheckGroup.querySelectorAll(
                    'input[type="radio"], input[type="checkbox"]'),
                  function (i) { i.__validationStarted = true; }
                );
              }

              updateFieldStatus(fieldGroup);

              if (!isValid(fieldGroup)) {
                allValid = false;
                if (!firstInvalid) {
                  firstInvalid = input || radioCheckGroup.querySelector('input');
                }
              }
            });

            if (!allValid && firstInvalid) firstInvalid.focus();
            return allValid;
          }

          // Exposed so the overlay script can validate without firing an event.
          form.__dfsValidate = validateAll;
          form.__dfsIsSpam = isSpam;

          // Live validation listeners.
          Array.prototype.forEach.call(validateFields, function (fieldGroup) {
            var input = fieldGroup.querySelector('input, textarea, select');
            var radioCheckGroup = fieldGroup.querySelector('[data-radiocheck-group]');

            if (radioCheckGroup) {
              var inputs = radioCheckGroup.querySelectorAll(
                'input[type="radio"], input[type="checkbox"]');

              Array.prototype.forEach.call(inputs, function (i) {
                i.__validationStarted = false;

                i.addEventListener('change', function () {
                  requestAnimationFrame(function () {
                    if (!i.__validationStarted) {
                      var checkedCount = radioCheckGroup.querySelectorAll(
                        'input:checked').length;
                      var gMin = parseInt(radioCheckGroup.getAttribute('min'),
                        10) || 1;
                      if (checkedCount >= gMin) i.__validationStarted = true;
                    }
                    if (i.__validationStarted) updateFieldStatus(fieldGroup);
                  });
                });

                i.addEventListener('blur', function () {
                  i.__validationStarted = true;
                  updateFieldStatus(fieldGroup);
                });
              });

              return;
            }

            if (!input) return;

            input.__validationStarted = false;

            if (input.tagName.toLowerCase() === 'select') {
              input.addEventListener('change', function () {
                input.__validationStarted = true;
                updateFieldStatus(fieldGroup);
              });
            } else {
              input.addEventListener('input', function () {
                var length = input.value.trim().length;
                var min = parseInt(input.getAttribute('min'), 10) || 0;
                var max = parseInt(input.getAttribute('max'), 10) || Infinity;

                if (!input.__validationStarted) {
                  if (input.type === 'email') {
                    if (isValid(fieldGroup)) input.__validationStarted = true;
                  } else if ((input.hasAttribute('min') && length >= min) ||
                    (input.hasAttribute('max') && length <= max)) {
                    input.__validationStarted = true;
                  }
                }

                if (input.__validationStarted) updateFieldStatus(fieldGroup);
              });

              input.addEventListener('blur', function () {
                input.__validationStarted = true;
                updateFieldStatus(fieldGroup);
              });
            }
          });

          // Belt and braces: block any native submit that gets this far.
          form.addEventListener('submit', function (e) {
            e.preventDefault();
            e.stopImmediatePropagation();
          }, true);

          form.addEventListener('keydown', function (e) {
            if (e.key === 'Enter' && e.target.tagName !== 'TEXTAREA') {
              e.preventDefault();
            }
          });
        });
      }

      /* ---------------------------------------------------------------
         3. BOOT
         --------------------------------------------------------------- */

      initNpsBranching();
      initFormValidation();

    })();

    // DFS · Feedback page — submit overlay + save
    // Intercepts the submit, validates, slides the panel up, then posts to Make
    // and flags the member as having given feedback.

    (function () {

      var overlay = document.querySelector('.onboarding-overlay');
      var panel = overlay && overlay.querySelector('.transition-panel');
      var capTop = overlay && overlay.querySelector('.panel-cap-top');
      var capBottom = overlay && overlay.querySelector('.panel-cap-bottom');
      var content = overlay && overlay.querySelector('.feedback_success');

      var formEl = document.querySelector('[data-form-validate] form');
      var submitBtn = formEl && formEl.querySelector('input[type="submit"]');

      if (!overlay || !panel || !formEl || !submitBtn) {
        return console.warn('feedback overlay: missing element');
      }

      // Our own Cloudflare form endpoint (was Make until Oct 2026; same method, same body)
      var HOOK = "https://dfs-cart.thomas-aukema.workers.dev/forms";

      var submitting = false;

      function coverIn() {
        return overlayCoverIn({ overlay, panel, capTop, capBottom, content });
      }

      function readAnswers() {
        var data = {};

        Array.prototype.forEach.call(
          formEl.querySelectorAll('input, textarea, select'),
          function (f) {
            if (!f.name || f.type === 'submit') return;

            if (f.type === 'checkbox' || f.type === 'radio') {
              if (!f.checked) return;
              var label = f.closest('.radiocheck-field');
              // Day picker: send the date itself (2026-10-12), not "Mon 12"
              var val = label && !f.closest('[data-choice-dates]') ? label.textContent.trim() : f.value;
              data[f.name] = data[f.name] ? data[f.name] + ', ' + val : val;
              return;
            }

            var v = f.value.trim();
            if (v) data[f.name] = v;
          }
        );

        return data;
      }

      // promoter / passive / detractor, derived from the score.
      function segmentFor(score) {
        var n = parseInt(score, 10);
        if (isNaN(n)) return '';
        if (n >= 8) return 'Promoters 8-10';
        if (n >= 6) return 'Passives 6-7';
        return 'Detractors 1-5';
      }

      // Other feedback pages (like the Rhythms app) put data-feedback-type="rhythms"
      // on the form wrapper: they post as formType "feedback-rhythms" and don't
      // touch the member's course flag.
      var typeEl = formEl.closest('[data-feedback-type]');
      var feedbackType = typeEl ? typeEl.getAttribute('data-feedback-type') : '';

      // What the app puts in the link: ?v=1.4&from=settings (nothing personal)
      function linkInfo() {
        var p = new URLSearchParams(location.search);
        var info = {};
        [['v', 'appVersion'], ['from', 'appScreen']].forEach(function (k) {
          var v = p.get(k[0]);
          if (v) info[k[1]] = v.slice(0, 40);
        });
        return info;
      }

      async function save(data) {
        var member = {};

        try {
          if (window.$memberstackDom) {
            var res = feedbackType ?
              await window.$memberstackDom.getCurrentMember() :
              await window.$memberstackDom.updateMember({
                customFields: { "feedback-given": "true" }
              });
            member = res?.data || {};
          }
        } catch (err) {
          console.error('feedback: memberstack update failed', err);
        }

        var payload = Object.assign({
          formType: feedbackType ? 'feedback-' + feedbackType : 'feedback',
          memberId: member.id || "",
          email: member.auth?.email || "",
          firstName: member.customFields?.["first-name"] || "",
          segment: segmentFor(data.scale)
        }, feedbackType ? linkInfo() : {}, data);

        try {
          await fetch(HOOK, {
            method: "POST",
            body: new URLSearchParams(payload)
          });
        } catch (err) {
          console.error('feedback webhook failed', err);
        }
      }

      submitBtn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopImmediatePropagation();

        if (submitting) return;

        // Call the validator directly — no synthetic submit event, so
        // Webflow's own handler never hears about this.
        if (formEl.__dfsValidate && !formEl.__dfsValidate()) return;
        if (formEl.__dfsIsSpam && formEl.__dfsIsSpam()) return;

        submitting = true;

        var data = readAnswers();
        coverIn();
        save(data);
      }, true);

    })();
  }

  // =========================================================
  // FORM VALIDATION — auth pages + course
  // (was Slater FORM_CODE.js)
  // =========================================================
  function dfsFormValidation() {
    // Advanced form validation — global
    // Attributes:
    //   data-form-validate      on the form wrapper
    //   data-validate           on every field group
    //   data-radiocheck-group   on the radio/checkbox group inside a field group
    //   data-submit             on a custom submit trigger (optional)

    function initAdvancedFormValidation() {
      const SPAM_THRESHOLD = 2000; // ms since load before a submit is accepted

      const forms = document.querySelectorAll('[data-form-validate]');

      forms.forEach((formContainer) => {
        if (formContainer.__validationInitialized) return;
        formContainer.__validationInitialized = true;

        const form = formContainer.querySelector('form');
        if (!form) return;

        const startTime = new Date().getTime();
        const validateFields = form.querySelectorAll('[data-validate]');
        const dataSubmit = form.querySelector('[data-submit]');
        const realSubmitInput = form.querySelector('input[type="submit"]');
        if (!realSubmitInput) return;

        function isSpam() {
          const currentTime = new Date().getTime();
          return currentTime - startTime < SPAM_THRESHOLD;
        }

        // Disable select options with invalid values on page load
        validateFields.forEach(function (fieldGroup) {
          const select = fieldGroup.querySelector('select');
          if (select) {
            const options = select.querySelectorAll('option');
            options.forEach(function (option) {
              if (
                option.value === '' ||
                option.value === 'disabled' ||
                option.value === 'null' ||
                option.value === 'false'
              ) {
                option.setAttribute('disabled', 'disabled');
              }
            });
          }
        });

        // Skip fields that are hidden (e.g. the day picker while "Right now" is picked)
        function isHidden(el) {
          return !el.offsetParent && getComputedStyle(el).position !== 'fixed';
        }

        function validateAndStartLiveValidationForAll() {
          let allValid = true;
          let firstInvalidField = null;

          validateFields.forEach(function (fieldGroup) {
            if (isHidden(fieldGroup)) {
              fieldGroup.classList.remove('is--error', 'is--success', 'is--filled');
              return;
            }
            const input = fieldGroup.querySelector('input, textarea, select');
            const radioCheckGroup = fieldGroup.querySelector('[data-radiocheck-group]');
            if (!input && !radioCheckGroup) return;

            if (input) input.__validationStarted = true;

            if (radioCheckGroup) {
              radioCheckGroup.__validationStarted = true;
              const inputs = radioCheckGroup.querySelectorAll(
                'input[type="radio"], input[type="checkbox"]'
              );
              inputs.forEach(function (input) {
                input.__validationStarted = true;
              });
            }

            updateFieldStatus(fieldGroup);

            if (!isValid(fieldGroup)) {
              allValid = false;
              if (!firstInvalidField) {
                firstInvalidField = input || radioCheckGroup.querySelector('input');
              }
            }
          });

          if (!allValid && firstInvalidField) {
            firstInvalidField.focus();
          }

          return allValid;
        }

        function isValid(fieldGroup) {
          const radioCheckGroup = fieldGroup.querySelector('[data-radiocheck-group]');

          if (radioCheckGroup) {
            const inputs = radioCheckGroup.querySelectorAll(
              'input[type="radio"], input[type="checkbox"]'
            );
            const checkedInputs = radioCheckGroup.querySelectorAll('input:checked');
            const min = parseInt(radioCheckGroup.getAttribute('min')) || 1;
            const max = parseInt(radioCheckGroup.getAttribute('max')) || inputs.length;
            const checkedCount = checkedInputs.length;

            if (!inputs.length) return true;

            if (inputs[0].type === 'radio') {
              return checkedCount >= 1;
            } else {
              if (inputs.length === 1) {
                return inputs[0].checked;
              } else {
                return checkedCount >= min && checkedCount <= max;
              }
            }
          } else {
            const input = fieldGroup.querySelector('input, textarea, select');
            if (!input) return false;

            let valid = true;
            const min = parseInt(input.getAttribute('min')) || 0;
            const max = parseInt(input.getAttribute('max')) || Infinity;
            const value = input.value.trim();
            const length = value.length;

            if (input.tagName.toLowerCase() === 'select') {
              if (
                value === '' ||
                value === 'disabled' ||
                value === 'null' ||
                value === 'false'
              ) {
                valid = false;
              }
            } else if (input.type === 'email') {
              const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
              valid = emailPattern.test(value);
            } else {
              if (input.hasAttribute('min') && length < min) valid = false;
              if (input.hasAttribute('max') && length > max) valid = false;
            }

            return valid;
          }
        }

        function updateFieldStatus(fieldGroup) {
          if (isHidden(fieldGroup)) {
            fieldGroup.classList.remove('is--error', 'is--success', 'is--filled');
            return;
          }
          const radioCheckGroup = fieldGroup.querySelector('[data-radiocheck-group]');

          if (radioCheckGroup) {
            const inputs = radioCheckGroup.querySelectorAll(
              'input[type="radio"], input[type="checkbox"]'
            );
            const checkedInputs = radioCheckGroup.querySelectorAll('input:checked');

            if (checkedInputs.length > 0) {
              fieldGroup.classList.add('is--filled');
            } else {
              fieldGroup.classList.remove('is--filled');
            }

            const valid = isValid(fieldGroup);

            if (valid) {
              fieldGroup.classList.add('is--success');
              fieldGroup.classList.remove('is--error');
            } else {
              fieldGroup.classList.remove('is--success');
              const anyInputValidationStarted = Array.from(inputs).some(
                (input) => input.__validationStarted
              );
              if (anyInputValidationStarted) {
                fieldGroup.classList.add('is--error');
              } else {
                fieldGroup.classList.remove('is--error');
              }
            }
          } else {
            const input = fieldGroup.querySelector('input, textarea, select');
            if (!input) return;

            const value = input.value.trim();

            if (value) {
              fieldGroup.classList.add('is--filled');
            } else {
              fieldGroup.classList.remove('is--filled');
            }

            const valid = isValid(fieldGroup);

            if (valid) {
              fieldGroup.classList.add('is--success');
              fieldGroup.classList.remove('is--error');
            } else {
              fieldGroup.classList.remove('is--success');
              if (input.__validationStarted) {
                fieldGroup.classList.add('is--error');
              } else {
                fieldGroup.classList.remove('is--error');
              }
            }
          }
        }

        validateFields.forEach(function (fieldGroup) {
          const input = fieldGroup.querySelector('input, textarea, select');
          const radioCheckGroup = fieldGroup.querySelector('[data-radiocheck-group]');

          if (radioCheckGroup) {
            const inputs = radioCheckGroup.querySelectorAll(
              'input[type="radio"], input[type="checkbox"]'
            );

            inputs.forEach(function (input) {
              input.__validationStarted = false;

              input.addEventListener('change', function () {
                requestAnimationFrame(function () {
                  if (!input.__validationStarted) {
                    const checkedCount = radioCheckGroup.querySelectorAll(
                      'input:checked'
                    ).length;
                    const min = parseInt(radioCheckGroup.getAttribute('min')) || 1;
                    if (checkedCount >= min) {
                      input.__validationStarted = true;
                    }
                  }
                  if (input.__validationStarted) {
                    updateFieldStatus(fieldGroup);
                  }
                });
              });

              input.addEventListener('blur', function () {
                input.__validationStarted = true;
                updateFieldStatus(fieldGroup);
              });
            });
          } else if (input) {
            input.__validationStarted = false;

            if (input.tagName.toLowerCase() === 'select') {
              input.addEventListener('change', function () {
                input.__validationStarted = true;
                updateFieldStatus(fieldGroup);
              });
            } else {
              input.addEventListener('input', function () {
                const value = input.value.trim();
                const length = value.length;
                const min = parseInt(input.getAttribute('min')) || 0;
                const max = parseInt(input.getAttribute('max')) || Infinity;

                if (!input.__validationStarted) {
                  if (input.type === 'email') {
                    if (isValid(fieldGroup)) input.__validationStarted = true;
                  } else {
                    if (
                      (input.hasAttribute('min') && length >= min) ||
                      (input.hasAttribute('max') && length <= max)
                    ) {
                      input.__validationStarted = true;
                    }
                  }
                }

                if (input.__validationStarted) {
                  updateFieldStatus(fieldGroup);
                }
              });

              input.addEventListener('blur', function () {
                input.__validationStarted = true;
                updateFieldStatus(fieldGroup);
              });
            }
          }
        });

        // Exposed so page scripts (course onboarding) can check the whole form
        form.__dfsValidate = validateAndStartLiveValidationForAll;

        if (dataSubmit) {
          dataSubmit.addEventListener('click', function (e) {
            e.preventDefault();
            if (validateAndStartLiveValidationForAll()) {
              if (isSpam()) return;
              realSubmitInput.click();
            }
          });
        }

        form.addEventListener('submit', function (e) {
          if (!validateAndStartLiveValidationForAll()) {
            e.preventDefault();
            return;
          }
          if (isSpam()) {
            e.preventDefault();
            return;
          }
        });

        form.addEventListener('keydown', function (event) {
          if (event.key === 'Enter' && event.target.tagName !== 'TEXTAREA') {
            event.preventDefault();
            if (validateAndStartLiveValidationForAll()) {
              if (isSpam()) return;
              realSubmitInput.click();
            }
          }
        });
      });
    }

    // Run on initial page load
    initAdvancedFormValidation();

    // Run again when DOM changes (for dynamically loaded content) — at most once
    // per frame, however many elements animations add or remove in between
    let recheckQueued = false;
    const observer = new MutationObserver(function (mutations) {
      if (recheckQueued) return;
      if (!mutations.some(m => m.addedNodes.length > 0)) return;
      recheckQueued = true;
      requestAnimationFrame(function () {
        recheckQueued = false;
        initAdvancedFormValidation();
      });
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
    });

    // Make the function globally available
    window.initAdvancedFormValidation = initAdvancedFormValidation;
  }

  // =========================================================
  // SIGN-IN spin button — auth pages
  // (was Slater SIGN-IN.js)
  // =========================================================
  function dfsSignIn() {
    //spin effect + refresh
    const spinBtn = document.querySelector('[data-spin="btn"]');
    const spinIcon = document.getElementById("spin_this");
    if (spinBtn && spinIcon) {
      spinBtn.style.cursor = "pointer";
      spinBtn.addEventListener("click", () => {
        gsap.fromTo(spinIcon, { rotation: 0 },
        {
          rotation: -720,
          duration: 1,
          ease: "power2.inOut",
          transformOrigin: "50% 50%"
        });
        setTimeout(() => location.reload(), 1000);
      });
    }
  }

  // =========================================================
  // ONE-SHOT RACE BARS — /one-shot-setup hero
  // The blue "one-shot" bar snaps full, the grey "by hand" bar crawls after it.
  // Finds the bars by their Webflow classes: .oneshot-race > .oneshot-race_bar
  // (.is-macro = the fast one). Rename those classes and this stops running.
  // =========================================================
  function dfsRaceBars() {
    if (typeof gsap === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    document.querySelectorAll('.oneshot-race').forEach(function (race) {
      var fast = race.querySelectorAll('.oneshot-race_bar.is-macro');
      var slow = race.querySelectorAll('.oneshot-race_bar:not(.is-macro)');

      gsap.timeline({
        delay: 0.3,
        scrollTrigger: { trigger: race, start: 'top 90%' }
      })
        .from(fast, { width: 0, duration: 0.35, ease: 'power4.out' })
        .from(slow, { width: 0, duration: 2.6, ease: 'power1.inOut' }, '<');
    });
  }

  // =========================================================
  // RHYTHMS APP DEMO — /rhythms hero
  // The app window is real HTML in Webflow ([data-rhythms-app]); this makes it behave like the
  // Mac app (dfs-focus: RhythmsView.swift, RhythmEditor.swift, TargetPicker.swift), detail for detail:
  // - the list: lock tile, day letters + hours, switch; with the panel closed, what each one closes
  // - the panel edits a copy: Save keeps it, ✕ drops it, another card opens that one instead
  // - Type to unlock opens greyed out ("Add only" / "Unlock…"); "Unlock…" and switching one off ask
  //   for the typed text right in the panel, the app's own texts; Sealed is shut while it runs;
  //   switching on and adding are always free. One website extra: in add-only mode, what you just
  //   added can go again (it was never part of the saved rhythm).
  // - "All day, every day" folds the times away; Sealed can't be all day, every day
  // Icons come from the marquee chips further down the page; names, domains and the "all at once"
  // groups from the app's Catalog. Exposes window.dfsRhythms.sitesOf(name) and warn() for the note (dfsRhythmsToast).
  // =========================================================
  // =========================================================
  // RHYTHMS KIT — the two controls Type to unlock got on 1 Dec (Rhythms 4eb4be8), shared by the Rhythms
  // page's own section and the app window:
  //  · the effort slider (EffortSlider.swift): 1 to 10 minutes of typing at 150 characters a minute, in
  //    steps of 25. The clock, the strength (four bars and its name), a ruler whose ticks stand tall
  //    behind the needle, blue through amber to red, and "See demo".
  //  · typing over the text (Unlock.swift): one strip, grey until typed, ink once it is, a wrong letter
  //    red at once. No key goes past the word that holds a mistake; Enter presses Unlock; no pasting.
  //    The count sits beside the question, a ring and words a minute in the footer.
  // =========================================================
  var dfsRhythmsKitMade = null;
  function dfsRhythmsKit() {
    if (dfsRhythmsKitMade) return dfsRhythmsKitMade;
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var OPENERS = [
      'You made this rhythm on a clear day, for a moment exactly like this one. The version of you that set it knew this feeling would come, and decided in advance.',
      'This urge to open it again is a reflex, not a decision. You trained it one empty moment at a time. Typing this slowly is the first time it gets to be a choice.',
      'Notice what happened just before you came here. A gap, a doubt, a small discomfort. The reach for something to fill it is old wiring. It isn\'t part of you.',
      'Every badge and feed behind this block was placed there by someone paid to take your attention. You closed the door on purpose. Ask who wants it open now.',
      'Distraction rarely arrives as a big event. It\'s a slow drift: one quick look, then another. This text is here to make the drift visible before it carries you off.',
      'You are not lazy and you are not broken. You designed your space to protect what matters, and right now that design is doing exactly what you asked of it.',
      'Most of the pull you feel right now doesn\'t come from you. It comes from an environment built to keep you consuming. You redesigned yours. This is it working.',
      'If you\'re typing this, part of you already knows the answer. This rhythm was never about willpower. It was about not having to decide in the moment.'
    ];
    var MIDDLES = [
      'Attention is water and your space is the channel. When the channel is clear, attention moves in one direction. Open this, and it splits into every direction at once.',
      'An interruption doesn\'t end when you close the tab. Part of your mind stays behind, and coming fully back can take up to twenty minutes. That is the real price of a quick look.',
      'Depth is momentum, and momentum takes time to build. A few minutes somewhere else and you start again from cold, loading everything back in, one piece at a time.',
      'The empty moment you\'re trying to fill is where your mind does its best connecting. Leave it empty for a while. The idea you\'re missing might be waiting on the other side.',
      'Boredom feels like a problem to solve. It\'s usually the door to something better. Everything worth having in this space sits on the other side of the discomfort.',
      'You don\'t have to earn the empty moment. It was always yours. Rest isn\'t stepping away from the work. It\'s part of it.',
      'Focus problems are design problems. You already did the design. The only thing left is to let it work, even when it feels a little uncomfortable.',
      'Small friction compounds. So does small freedom. Each time you let this block stand, the next empty moment gets a little easier to sit with.',
      'A Default runs on settings they never chose. A Flow Architect decides in advance where their attention goes. This block is one of those decisions.',
      'Your attention is already flowing somewhere. The only question is whether you chose where. When you set this rhythm, you did.',
      'A mind that can\'t sit still can\'t go deep. Every quiet moment you let be makes the next one easier. The discomfort only means the old reflex is letting go.',
      'Stillness is where unrelated ideas collide and connect. Fill the space with a feed and that process stays off. The silence has to be real for it to work.',
      'Pushing harder inside a broken system only feeds the loop. You fixed the system instead. Trust it a little longer than feels comfortable.',
      'What\'s behind this block will still be there later. The focus you have right now won\'t wait the same way. Only one of them needs protecting.',
      'The depth you\'re after doesn\'t come from more effort. It opens up in a mind with room to spare. This block is how you keep that room.'
    ];
    var CLOSERS = [
      'So take a breath and look at what you\'re about to undo. If it still feels right, keep typing. If not, close this and go back to what you came here to do.',
      'You can finish this text and open it again. Or you can stop here, close this panel, and give the version of you who set this rhythm the benefit of the doubt.',
      'Nothing bad happens if you keep going. Nothing bad happens if you stop. But only one of those is the choice you designed.',
      'The block will end on its own, right on schedule. Until then, the most useful thing you can do might be nothing at all.',
      'Read it back once. If you still want this, finish the text. If something shifted while you typed, that shift is worth listening to.',
      'This isn\'t a punishment. It\'s a pause between the reflex and the action. Whatever you decide now, decide it on purpose.'
    ];
    var pick = function (list) { return list[Math.floor(Math.random() * list.length)]; };
    // A fresh piece as close to `length` characters as whole passages allow (UnlockTexts.make)
    function text(length) {
      if (length <= 200) {
        var fit = OPENERS.concat(MIDDLES).filter(function (t) { return t.length >= length * 3 / 4; });
        return pick(fit.length ? fit : OPENERS);
      }
      var best = null, nearest = Infinity;
      for (var n = 0; n < 300 && nearest > 2; n++) {
        var tried = [pick(OPENERS)], closer = pick(CLOSERS), pool = MIDDLES.slice();
        for (var i = pool.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = pool[i]; pool[i] = pool[j]; pool[j] = t; }
        var total = tried[0].length + 1 + closer.length;
        pool.forEach(function (next) {
          if (Math.abs(total + next.length + 1 - length) < Math.abs(total - length)) { tried.push(next); total += next.length + 1; }
        });
        tried.push(closer);
        if (Math.abs(total - length) < nearest) { best = tried; nearest = Math.abs(total - length); }
      }
      return best.join(' ');
    }

    // ---------- the effort slider ----------
    var MIN = 150, MAX = 1500, STEP = 25, MINUTE = 150;
    var STARTS = [150, 300, 500, 800], NAMES = ['Easy', 'Medium', 'Hard', 'Intense'], TONES = ['calm', 'calm', 'warning', 'danger'];
    var TIPS = ['Just enough to break the autopilot, while you’re still shaping this rhythm.',
      'Long enough to notice the reflex before you act on it. Our pick.',
      'Long enough for the urge to fade before you reach the last line.',
      'For the rhythms that guard your deepest work. Finish this, and you really meant it.'];
    var LONG = 1050, LONG_TIP = 'That’s a long text. See the demo first, so you know what you’re asking of yourself.';
    var band = function (len) { var b = 0; STARTS.forEach(function (s, i) { if (s <= len) b = i; }); return b; };
    var frac = function (len) { return (Math.min(MAX, Math.max(MIN, len)) - MIN) / (MAX - MIN); };
    var clockOf = function (len) { var s = Math.round(len * 60 / MINUTE); return Math.floor(s / 60) + ':' + (s % 60 < 10 ? '0' : '') + s % 60; };
    // The ruler's colour at a place on it: blue up to Medium, amber where Hard begins, red from Intense on
    function heat(at) {
      var stops = [[0, 'calm'], [frac(STARTS[1]), 'calm'], [frac(STARTS[2]), 'warning'], [frac(STARTS[3]), 'danger'], [1, 'danger']];
      for (var i = 1; i < stops.length; i++) {
        if (at <= stops[i][0] + 1e-6) {
          var a = stops[i - 1], b = stops[i], part = Math.round((at - a[0]) / Math.max(0.0001, b[0] - a[0]) * 100);
          return a[1] === b[1] ? 'var(--rk-' + a[1] + ')' : 'color-mix(in srgb,var(--rk-' + b[1] + ') ' + part + '%,var(--rk-' + a[1] + '))';
        }
      }
      return 'var(--rk-danger)';
    }
    // Digits that changed roll in from below (going up) or above (going down), like the app's numericText
    function rollText(el, text, up) {
      var old = el.getAttribute('data-shown') || '';
      if (old === text) return;
      el.setAttribute('data-shown', text);
      if (reduce || old.length !== text.length) { el.textContent = text; return; }
      el.innerHTML = text.split('').map(function (c, i) {
        return '<span' + (c !== old.charAt(i) ? ' class="rhythms-rk_roll' + (up ? '' : ' is-down') + '"' : '') + '>' + c + '</span>';
      }).join('');
    }
    // Where on a ruler's well the pointer is, 0…1 between its first and last tick (the well may sit in a scaled window)
    function spotIn(well, e) {
      var r = well.getBoundingClientRect(), scale = r.width / Math.max(1, well.offsetWidth);
      var inset = (parseFloat(getComputedStyle(well).fontSize) || 16) * scale;
      return Math.min(1, Math.max(0, (e.clientX - r.left - inset) / Math.max(1, r.width - inset * 2)));
    }
    // A ruler taken with the pointer shows no focus ring, one reached or moved with the keyboard does. (The browser
    // can't tell: after typing in the text, a click on a ruler counts as keyboard focus in Chrome)
    document.addEventListener('pointerdown', function (e) { var r = e.target.closest && e.target.closest('.rhythms-es_ruler'); if (r) r.classList.add('is-pointed'); }, true);
    ['keydown', 'focusout'].forEach(function (type) {
      document.addEventListener(type, function (e) { if (e.target.classList && e.target.classList.contains('rhythms-es_ruler')) e.target.classList.remove('is-pointed'); }, true);
    });
    var pad2 = function (n) { return (n < 10 ? '0' : '') + n; };
    var wrapDay = function (m) { return ((m % 1440) + 1440) % 1440; };
    var hhmm = function (m) { m = wrapDay(m); return pad2(Math.floor(m / 60)) + ':' + pad2(m % 60); };
    var spanOf = function (m) { var h = Math.floor(m / 60), r = m % 60; return !h ? r + 'm' : r ? h + 'h ' + r + 'm' : h + 'h'; };

    // ---------- Set hours' ruler (HoursRuler.swift, 3 Dec) ----------
    // The whole day in a well, the closed time a soft blue stretch with two knobs. Drag a knob to move one end,
    // drag the stretch to move the whole time, click beside it and the nearer end comes. 15-minute steps; the
    // arrow keys move the end last touched (Shift: an hour). Past midnight it shows in two pieces. `fixed` is a
    // locked time (add only): it can grow at either end, never lose what it had.
    function hours(host, opts) {
      opts = opts || {};
      var DAY = 1440, STEP = 15, SHORT = 15, ticks = '';
      for (var i = 0; i <= 48; i++) ticks += '<i class="rhythms-es_tick' + (i % 2 === 0 ? ' is-minute' : '') + '" style="--at:' + (i / 48).toFixed(4) + '"></i>';
      host.classList.add('rhythms-rk', 'rhythms-es', 'rhythms-hr');
      host.innerHTML = '<div class="rhythms-es_top"><span class="rhythms-es_clock"></span><span class="rhythms-es_unit"></span><span class="rhythms-es_side"></span></div>' +
        '<div class="rhythms-es_ruler" role="group" tabindex="0"><i class="rhythms-es_band"></i><i class="rhythms-es_band"></i>' + ticks +
        '<i class="rhythms-es_knob"></i><i class="rhythms-es_knob"></i></div>' +
        '<div class="rhythms-es_axis">' + [0, 6, 12, 18, 24].map(function (h) { return '<span style="--at:' + (h / 24) + '">' + pad2(h) + '</span>'; }).join('') + '</div>';
      var q = function (sel) { return host.querySelector(sel); };
      var ruler = q('.rhythms-es_ruler'), clock = q('.rhythms-es_clock'), unit = q('.rhythms-es_unit');
      var bands = host.querySelectorAll('.rhythms-es_band'), tickEls = host.querySelectorAll('.rhythms-es_tick'), knobs = host.querySelectorAll('.rhythms-es_knob');
      var start = 540, length = 480, fixed = null, grip = null, last = 0, keyEnd = 'end', pieces = [];
      var endAt = function () { var f = wrapDay(start + length) / DAY; return f === 0 && length > 0 ? 1 : f; };
      function paint() {
        var a = start / DAY, b = a + length / DAY;
        pieces = b <= 1.0001 ? [[a, Math.min(1, b)]] : [[a, 1], [0, b - 1]];
        for (var p = 0; p < bands.length; p++) {
          bands[p].style.display = pieces[p] ? '' : 'none';
          if (pieces[p]) { bands[p].style.setProperty('--at', pieces[p][0].toFixed(4)); bands[p].style.setProperty('--to', pieces[p][1].toFixed(4)); }
        }
        for (var t = 0; t < tickEls.length; t++) {
          var minute = t * 30, inside = length === DAY || wrapDay(minute - start) <= length;
          tickEls[t].classList.toggle('is-on', inside);
          tickEls[t].classList.toggle('is-locked', inside && !!fixed && wrapDay(minute - fixed.start) <= fixed.length);
        }
        knobs[0].style.setProperty('--at', a.toFixed(4));
        knobs[1].style.setProperty('--at', endAt().toFixed(4));
        var focused = document.activeElement === ruler;
        knobs[0].classList.toggle('is-active', grip === 'start' || (focused && !grip && keyEnd === 'start'));
        knobs[1].classList.toggle('is-active', grip === 'end' || (focused && !grip && keyEnd === 'end'));
        clock.textContent = length === DAY ? '00:00 – 24:00' : hhmm(start) + ' – ' + hhmm(start + length);
        unit.textContent = spanOf(length);
        host.classList.toggle('is-fixed', !!fixed);
        ruler.setAttribute('aria-label', 'Closed from ' + hhmm(start) + ' to ' + hhmm(start + length));
      }
      var emit = function (settled) { if (opts.onChange) opts.onChange(length === DAY ? 0 : start, length === DAY ? 0 : wrapDay(start + length), settled); };
      // Moves one end, or the whole time: never shorter than 15 minutes; stretched to the whole day it is all day
      function move(which, delta) {
        var s = length === DAY ? 0 : start, len = length, before = wrapDay((fixed ? fixed.start : 0) - s);
        if (which === 'band') { if (fixed || len >= DAY) return; s = wrapDay(s + delta); }
        else if (which === 'start') {
          var d = Math.max(len - DAY, Math.min(len - SHORT, delta));
          if (fixed) d = Math.min(d, before);
          s = wrapDay(s + d); len -= d;
        } else {
          var next = Math.max(SHORT, Math.min(DAY, len + delta));
          if (fixed) next = Math.max(next, before + fixed.length);
          len = next;
        }
        if (len >= DAY) { s = 0; len = DAY; }
        if (s === start && len === length) return;
        start = s; length = len;
        paint(); emit(false);
      }
      var minuteAt = function (f) { return Math.round(f * DAY / STEP) * STEP; };
      // The first touch: a knob within reach, else the stretch (not while locked), else the nearer end jumps there
      function take(f, minute) {
        var reach = 0.625 * (parseFloat(getComputedStyle(ruler).fontSize) || 16) / Math.max(1, ruler.offsetWidth - 2 * (parseFloat(getComputedStyle(ruler).fontSize) || 16));
        var toStart = Math.abs(f - start / DAY), toEnd = Math.abs(f - endAt()), half = DAY / 2, taken;
        if (Math.min(toStart, toEnd) <= reach) taken = toStart < toEnd ? 'start' : 'end';
        else if (!fixed && length < DAY && pieces.some(function (p) { return f >= p[0] && f <= p[1]; })) taken = 'band';
        else if (length >= DAY) { taken = toStart <= toEnd ? 'start' : 'end'; move(taken, taken === 'start' ? minute : minute - DAY); }
        else {
          var ds = wrapDay(minute - start), de = wrapDay(minute - (start + length));
          if (ds > half) ds -= DAY;
          if (de > half) de -= DAY;
          taken = Math.abs(ds) <= Math.abs(de) ? 'start' : 'end';
          move(taken, taken === 'start' ? ds : de);
        }
        grip = taken;
        paint();
      }
      ruler.addEventListener('pointerdown', function (e) {
        if (e.button) return;
        e.preventDefault();
        try { ruler.setPointerCapture(e.pointerId); } catch (x) {}
        ruler.focus({ preventScroll: true });
        var f = spotIn(ruler, e);
        last = minuteAt(f);
        take(f, last);
        requestAnimationFrame(function () { if (grip) ruler.classList.add('is-held'); });
      });
      ruler.addEventListener('pointermove', function (e) {
        if (!grip) return;
        var minute = minuteAt(spotIn(ruler, e)), delta = minute - last;
        if (!delta) return;
        if (delta > DAY / 2) delta -= DAY;
        if (delta < -DAY / 2) delta += DAY;
        move(grip, delta);
        last = minute;
      });
      var release = function () {
        if (!grip) return;
        if (grip !== 'band') keyEnd = grip;
        grip = null;
        ruler.classList.remove('is-held');
        paint(); emit(true);
      };
      ruler.addEventListener('pointerup', release);
      ruler.addEventListener('pointercancel', release);
      ruler.addEventListener('keydown', function (e) {
        var d = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0;
        if (!d) return;
        e.preventDefault(); e.stopPropagation();
        move(keyEnd, d * (e.shiftKey ? 60 : STEP));
        emit(true);
      });
      ruler.addEventListener('focus', paint);
      ruler.addEventListener('blur', paint);
      var api = {
        el: host, side: q('.rhythms-es_side'),
        // from === to is all day; `lock` is the time as it's locked, or nothing
        set: function (from, to, lock) {
          start = from === to ? 0 : from; length = from === to ? DAY : wrapDay(to - from);
          fixed = lock ? { start: lock.from === lock.to ? 0 : lock.from, length: lock.from === lock.to ? DAY : wrapDay(lock.to - lock.from) } : null;
          paint();
        }
      };
      api.set(opts.from == null ? 540 : opts.from, opts.to == null ? 1020 : opts.to, opts.fixed);
      return api;
    }

    // ---------- the Hourglass's ruler (HourglassSlider, 2 Dec) ----------
    // 5 minutes to 4 hours a day in 5-minute ticks, the hours marked under it. Blue where it's tight, turning
    // sand as it gets looser. `ceiling` (add only): it can go down, not up.
    function glass(host, opts) {
      opts = opts || {};
      var LOW = 5, HIGH = 240, GSTEP = 5, n = (HIGH - LOW) / GSTEP, ticks = '';
      var fracOf = function (v) { return (Math.min(HIGH, Math.max(LOW, v)) - LOW) / (HIGH - LOW); };
      for (var i = 0; i <= n; i++) {
        var at = i / n;
        ticks += '<i class="rhythms-es_tick' + ((LOW + i * GSTEP) % 60 === 0 ? ' is-minute' : '') + '" style="--at:' + at.toFixed(4) +
          ';--heat:color-mix(in srgb,var(--rk-warning) ' + Math.round(Math.min(1, at / 0.5) * 100) + '%,var(--rk-calm))"></i>';
      }
      host.classList.add('rhythms-rk', 'rhythms-es', 'rhythms-hg');
      host.innerHTML = '<div class="rhythms-es_top"><span class="rhythms-es_clock"></span><span class="rhythms-es_unit">A day</span><span class="rhythms-es_side"></span></div>' +
        '<div class="rhythms-es_ruler" role="slider" tabindex="0" aria-label="Time a day" aria-valuemin="' + LOW + '" aria-valuemax="' + HIGH + '">' + ticks +
        '<i class="rhythms-es_knob is-active"></i></div>' +
        '<div class="rhythms-es_axis">' + [60, 120, 180, 240].map(function (v) { return '<span style="--at:' + fracOf(v).toFixed(4) + '">' + (v / 60) + 'h</span>'; }).join('') + '</div>';
      var q = function (sel) { return host.querySelector(sel); };
      var ruler = q('.rhythms-es_ruler'), clock = q('.rhythms-es_clock'), knob = q('.rhythms-es_knob'), tickEls = host.querySelectorAll('.rhythms-es_tick');
      var minutes = opts.value || 60, ceiling = opts.ceiling || null, held = null;
      var most = function () { return Math.min(HIGH, ceiling || HIGH); };
      function paint(up) {
        var place = held == null ? fracOf(minutes) : held;
        rollText(clock, spanOf(minutes), up);
        for (var t = 0; t < tickEls.length; t++) {
          tickEls[t].classList.toggle('is-on', t / n <= place + 0.0001);
          tickEls[t].classList.toggle('is-over', !!ceiling && LOW + t * GSTEP > ceiling);
        }
        knob.style.setProperty('--at', place.toFixed(4));
        ruler.setAttribute('aria-valuenow', minutes);
        ruler.setAttribute('aria-valuetext', spanOf(minutes) + ' a day');
      }
      function set(next, settled) {
        next = Math.min(most(), Math.max(LOW, Math.round(next / GSTEP) * GSTEP));
        var changed = next !== minutes, up = next > minutes;
        minutes = next;
        paint(up);
        if ((changed || settled) && opts.onChange) opts.onChange(minutes, !!settled);
      }
      var hold = function (e) { held = Math.min(fracOf(most()), spotIn(ruler, e)); set(LOW + held * (HIGH - LOW), false); paint(true); };
      ruler.addEventListener('pointerdown', function (e) {
        if (e.button) return;
        e.preventDefault();
        try { ruler.setPointerCapture(e.pointerId); } catch (x) {}
        ruler.focus({ preventScroll: true });
        hold(e);
        requestAnimationFrame(function () { if (held != null) ruler.classList.add('is-held'); });
      });
      ruler.addEventListener('pointermove', function (e) { if (held != null) hold(e); });
      var release = function () { if (held == null) return; held = null; ruler.classList.remove('is-held'); set(minutes, true); };
      ruler.addEventListener('pointerup', release);
      ruler.addEventListener('pointercancel', release);
      ruler.addEventListener('keydown', function (e) {
        var d = dfsSliderKey(e);   // arrows one step, Page Up and Down five, Home and End the ends
        if (!d) return;
        e.preventDefault(); e.stopPropagation();
        set(isFinite(d) ? minutes + d * GSTEP : d < 0 ? LOW : HIGH, true);
      });
      paint(true);
      return { el: host, side: q('.rhythms-es_side'), get: function () { return minutes; },
        set: function (v, top) { minutes = v; ceiling = top || null; paint(true); } };
    }

    function slider(host, opts) {
      opts = opts || {};
      var count = (MAX - MIN) / STEP, ticks = '';
      for (var i = 0; i <= count; i++) {
        var at = i / count;
        ticks += '<i class="rhythms-es_tick' + ((i * STEP) % MINUTE === 0 ? ' is-minute' : '') + '" style="--at:' + at.toFixed(4) + ';--heat:' + heat(at) + '"></i>';
      }
      host.classList.add('rhythms-rk', 'rhythms-es');
      host.innerHTML = '<div class="rhythms-es_top"><span class="rhythms-es_clock"></span><span class="rhythms-es_unit">Min of typing</span>' +
        '<span class="rhythms-es_bars"><i></i><i></i><i></i><i></i></span><span class="rhythms-es_name"></span></div>' +
        '<div class="rhythms-es_ruler" role="slider" tabindex="0" aria-label="Minutes of typing" aria-valuemin="' + MIN + '" aria-valuemax="' + MAX + '">' +
        ticks + '<i class="rhythms-es_knob is-active"></i></div>' +
        '<div class="rhythms-es_bottom"><span class="rhythms-es_count"></span>' + (opts.onDemo ? '<button type="button" class="rhythms-es_demo">' +
        '<svg viewBox="0 0 8 8" aria-hidden="true"><path d="M1 .5l6.5 3.5L1 7.5z" fill="currentColor"/></svg>' + (opts.demoLabel || 'See demo') + '</button>' : '') + '</div>';
      var q = function (s) { return host.querySelector(s); };
      var clock = q('.rhythms-es_clock'), name = q('.rhythms-es_name'), bars = host.querySelectorAll('.rhythms-es_bars i');
      var ruler = q('.rhythms-es_ruler'), needle = q('.rhythms-es_knob'), countEl = q('.rhythms-es_count');
      var tickEls = host.querySelectorAll('.rhythms-es_tick');
      var length = Math.min(MAX, Math.max(MIN, opts.value || 300)), held = null;
      function paint(up) {
        var b = band(length), place = held == null ? frac(length) : held;
        host.setAttribute('data-tone', TONES[b]);
        rollText(clock, clockOf(length), up);
        name.textContent = NAMES[b];
        for (var i = 0; i < bars.length; i++) bars[i].classList.toggle('is-on', i <= b);
        for (var t = 0; t < tickEls.length; t++) tickEls[t].classList.toggle('is-on', t / count <= place + 0.0001);
        needle.style.setProperty('--at', place.toFixed(4));
        countEl.textContent = 'About ' + length + ' characters';
        ruler.setAttribute('aria-valuenow', length);
        ruler.setAttribute('aria-valuetext', 'About ' + length + ' characters, ' + NAMES[b]);
      }
      function set(next, settled) {
        next = Math.min(MAX, Math.max(MIN, Math.round(next / STEP) * STEP));
        var changed = next !== length, up = next > length;
        length = next;
        paint(up);
        if ((changed || settled) && opts.onChange) opts.onChange(length, !!settled);
      }
      var spotOf = function (e) { return spotIn(ruler, e); };
      ruler.addEventListener('pointerdown', function (e) {
        if (e.button) return;
        e.preventDefault();
        try { ruler.setPointerCapture(e.pointerId); } catch (x) {}
        ruler.focus({ preventScroll: true });
        held = spotOf(e);
        ruler.classList.add('is-held');
        set(MIN + held * (MAX - MIN), false);
      });
      ruler.addEventListener('pointermove', function (e) { if (held == null) return; held = spotOf(e); set(MIN + held * (MAX - MIN), false); paint(true); });
      var release = function () { if (held == null) return; held = null; ruler.classList.remove('is-held'); set(length, true); };
      ruler.addEventListener('pointerup', release);
      ruler.addEventListener('pointercancel', release);
      ruler.addEventListener('keydown', function (e) {
        var d = dfsSliderKey(e);
        if (!d) return;
        e.preventDefault(); e.stopPropagation();
        set(isFinite(d) ? length + d * STEP : d < 0 ? MIN : MAX, true);
      });
      if (opts.onDemo) q('.rhythms-es_demo').addEventListener('click', function () { opts.onDemo(length); });
      paint(true);
      return { el: host, get: function () { return length; }, set: function (v) { length = Math.min(MAX, Math.max(MIN, v)); paint(true); } };
    }
    // What the tip under the lock says for a length: the strength's own line, or past 7 minutes a warning
    function tipFor(len) { return len >= LONG ? { text: LONG_TIP, warns: true } : { text: TIPS[band(len)], warns: false }; }

    // ---------- typing over the text ----------
    var esc = function (s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;'); };
    function typeOver(host, opts) {
      opts = opts || {};
      host.classList.add('rhythms-rk', 'rhythms-to');
      host.innerHTML = '<div class="rhythms-to_ask"><span>A moment to ask: do I really want this?</span><span class="rhythms-to_count"></span></div>' +
        '<div class="rhythms-to_strip"><div class="rhythms-to_text"></div><div class="rhythms-to_skel" aria-hidden="true"></div>' +
        '<textarea class="rhythms-to_input" aria-label="Type the text shown" spellcheck="false" autocomplete="off" autocorrect="off" autocapitalize="off" data-gramm="false" rows="1"></textarea></div>';
      // The foot (ring, words a minute, what's wrong, the two buttons) sits under the text, or where opts.foot says
      var footEl = document.createElement('div');
      footEl.className = 'rhythms-to_foot';
      footEl.innerHTML = '<span class="rhythms-to_meter"><svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.5"/><circle class="is-fill" cx="8" cy="8" r="6.5" pathLength="100"/></svg>' +
        '<span class="rhythms-to_wpm">0 WPM</span></span><span class="rhythms-to_error" role="status"></span>' +
        '<span class="rhythms-to_buttons">' + (opts.onCancel ? '<button type="button" class="rhythms-to_btn is-light" data-to="cancel">' + (opts.cancelLabel || 'Never mind') + '</button>' : '') +
        '<button type="button" class="rhythms-to_btn" data-to="unlock" title="Or press Enter">Unlock</button></span>';
      if (opts.foot) { opts.foot.classList.add('rhythms-rk'); opts.foot.appendChild(footEl); } else host.appendChild(footEl);
      var q = function (s) { return host.querySelector(s) || footEl.querySelector(s); };
      var strip = q('.rhythms-to_strip'), textEl = q('.rhythms-to_text'), input = q('.rhythms-to_input');
      var countEl = q('.rhythms-to_count'), wpmEl = q('.rhythms-to_wpm'), ring = q('.is-fill'), errorEl = q('.rhythms-to_error');
      var target = '', typed = '', wrong = [], started = 0, wpm = 0, scrolled = 0;
      var skel = q('.rhythms-to_skel');
      // A new text is on its way (the slider is moving): one soft bar per line it will have, pulsing
      function loading(len) {
        if (reduce) return;
        var cs = getComputedStyle(textEl), lh = parseFloat(cs.lineHeight) || 30, size = parseFloat(cs.fontSize) || 17;
        var padTop = parseFloat(cs.paddingTop) || 0, padBottom = parseFloat(cs.paddingBottom) || 0;
        var perLine = Math.max(10, Math.floor((textEl.clientWidth - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0)) / (size * 0.6)));
        var most = parseFloat(getComputedStyle(strip).maxHeight) || 320;
        var lines = Math.max(1, Math.ceil((len || target.length || 300) / (perLine * 0.9)));
        var shown = Math.min(lines, Math.ceil((most - padTop) / lh));
        if (skel.children.length !== shown) {
          var bars = '';
          for (var b = 0; b < shown; b++) {
            bars += '<i style="width:' + (b === lines - 1 ? 46 : 100 - (b * 37) % 15) + '%;animation-delay:' + (b * 0.06).toFixed(2) + 's"></i>';
          }
          skel.innerHTML = bars;
        }
        strip.style.height = Math.min(most, lines * lh + padTop + padBottom) + 'px';
        strip.classList.add('is-loading');
      }
      function allowed(v) {
        if (v.length > target.length) return false;
        if (v.indexOf(typed) !== 0 && typed.indexOf(v) !== 0) return false;   // only at the end
        var first = -1;
        for (var i = 0; i < v.length; i++) if (v.charAt(i) !== target.charAt(i)) { first = i; break; }
        if (first < 0) return true;
        // A mistake: the rest of its word may still be typed, but not the space after it
        var end = first + 1;
        if (target.charAt(first) !== ' ') while (end < target.length && target.charAt(end) !== ' ') end++;
        return v.length <= end;
      }
      function paint(first) {
        var html = '', run = '', n = typed.length;
        for (var i = 0; i < n; i++) {
          if (wrong.indexOf(i) > -1) { if (run) { html += '<span class="is-done">' + esc(run) + '</span>'; run = ''; } html += '<span class="is-wrong">' + esc(target.charAt(i)) + '</span>'; }
          else run += target.charAt(i);
        }
        if (run) html += '<span class="is-done">' + esc(run) + '</span>';
        textEl.innerHTML = html + '<i class="rhythms-to_caret' + (wrong.length ? ' is-wrong' : '') + (n ? '' : ' is-waiting') + '"></i>' + esc(target.slice(n));
        var done = wrong.length ? wrong[0] : n;
        countEl.textContent = n + ' / ' + target.length;
        ring.style.strokeDashoffset = 100 - Math.min(100, done / Math.max(1, target.length) * 100);
        wpmEl.textContent = wpm + ' WPM';
        // The line you're on stays one line from the top; the strip is as tall as the text when that's short
        var caret = textEl.querySelector('.rhythms-to_caret'), lh = parseFloat(getComputedStyle(textEl).lineHeight) || 30;
        var most = parseFloat(getComputedStyle(strip).maxHeight) || 320, full = textEl.offsetHeight;
        strip.style.height = Math.min(most, full) + 'px';
        var top = full > most ? Math.max(0, Math.min(caret.offsetTop - lh, full - most)) : 0;
        if (first) { textEl.style.transition = 'none'; }
        textEl.style.transform = 'translateY(' + (-top) + 'px)';
        if (first) { textEl.offsetHeight; textEl.style.transition = ''; }
        scrolled = top;
      }
      function changed() {
        errorEl.textContent = '';
        wrong = [];
        for (var i = 0; i < typed.length; i++) if (typed.charAt(i) !== target.charAt(i)) wrong.push(i);
        if (!typed.length) { started = 0; wpm = 0; }
        else if (!started) started = Date.now();
        else { var minutes = (Date.now() - started) / 60000; if (minutes > 1 / 60) wpm = Math.round((wrong.length ? wrong[0] : typed.length) / 5 / minutes); }
        paint();
      }
      function attempt() {
        if (typed === target && target) { if (opts.onUnlock) opts.onUnlock(started ? Date.now() - started : 0); return; }
        errorEl.textContent = wrong.length ? 'Go back and fix the red letters first.' : 'Not finished yet. Carry on.';
      }
      input.addEventListener('input', function () {
        var v = input.value.replace(/[\r\n]/g, '').replace(/[‘’]/g, '\'').replace(/[“”]/g, '"');
        if (!allowed(v)) v = typed;
        input.value = typed = v;
        changed();
      });
      var toEnd = function () { try { input.setSelectionRange(input.value.length, input.value.length); } catch (x) {} };
      ['select', 'keyup', 'click', 'focus'].forEach(function (t) { input.addEventListener(t, toEnd); });
      ['paste', 'drop', 'cut'].forEach(function (t) { input.addEventListener(t, function (e) { e.preventDefault(); }); });
      input.addEventListener('keydown', function (e) {
        e.stopPropagation();   // the page's own keys (the video's arrows, Esc) stay out of the typing
        if (e.key === 'Enter') { e.preventDefault(); attempt(); }
        else if (e.key === 'Escape' && opts.onEscape) opts.onEscape();
        else if (/^(Arrow|Home|End|Page)/.test(e.key) || e.key === 'Tab' && false) e.preventDefault();
      });
      // Reached with Tab, the text shows a ring (is-keyed); after a click or a tap the caret is sign enough.
      var pointed = -1e4;
      document.addEventListener('pointerdown', function () { pointed = performance.now(); }, true);
      input.addEventListener('focus', function () { strip.classList.add('is-typing'); host.classList.toggle('is-keyed', performance.now() - pointed > 600); });
      input.addEventListener('blur', function () { strip.classList.remove('is-typing'); host.classList.remove('is-keyed'); });
      // A finger that lands on the text may be starting a scroll: there the focus waits for a finished tap.
      strip.addEventListener('pointerdown', function (e) { if (e.pointerType === 'touch') return; e.preventDefault(); input.focus({ preventScroll: true }); });
      strip.addEventListener('click', function () { input.focus({ preventScroll: true }); });
      strip.addEventListener('wheel', function (e) {   // a look further down by hand; the next key brings the line back
        // Only while you're typing in it does the wheel belong to the text. Otherwise, and once the text is at its
        // end, the page scrolls on over it (it used to hold the page for anyone just scrolling past)
        if (!strip.classList.contains('is-typing')) return;
        var most = parseFloat(getComputedStyle(strip).maxHeight) || 320, full = textEl.offsetHeight;
        if (full <= most) return;
        var next = Math.max(0, Math.min(full - most, scrolled + e.deltaY));
        if (next === scrolled) return;
        e.preventDefault();
        e.stopPropagation();   // the page's smooth scroll stays out of it
        scrolled = next;
        textEl.style.transition = 'none'; textEl.style.transform = 'translateY(' + (-next) + 'px)'; textEl.offsetHeight; textEl.style.transition = '';
      }, { passive: false });
      footEl.addEventListener('click', function (e) {
        var b = e.target.closest('[data-to]');
        if (!b) return;
        if (b.getAttribute('data-to') === 'unlock') attempt();
        else if (opts.onCancel) opts.onCancel();
      });
      if ('ResizeObserver' in window) new ResizeObserver(function () { if (target) paint(true); }).observe(strip);
      var api = {
        el: host,
        start: function (lengthOrText) {
          target = typeof lengthOrText === 'string' ? lengthOrText : text(lengthOrText);
          typed = input.value = ''; wrong = []; started = 0; wpm = 0; errorEl.textContent = '';
          strip.classList.remove('is-loading');
          paint(true);
          return target;
        },
        focus: function () { input.focus({ preventScroll: true }); },
        blur: function () { input.blur(); },
        target: function () { return target; },
        loading: loading,
        strip: strip
      };
      return api;
    }
    dfsRhythmsKitMade = { text: text, slider: slider, hours: hours, glass: glass, typeOver: typeOver, tipFor: tipFor, band: band, span: spanOf,
      MIN: MIN, MAX: MAX, STARTS: STARTS, NAMES: NAMES };
    return dfsRhythmsKitMade;
  }

  // What a key does to a slider that has the focus: arrows one step (-1 / 1), Page Down and Page Up five,
  // Home and End the two ends (-Infinity / Infinity), anything else 0. Without this, Home and End
  // scrolled the whole page from under the slider.
  function dfsSliderKey(e) {
    var k = e.key;
    return k === 'ArrowLeft' || k === 'ArrowDown' ? -1 : k === 'ArrowRight' || k === 'ArrowUp' ? 1 :
      k === 'PageDown' ? -5 : k === 'PageUp' ? 5 : k === 'Home' ? -Infinity : k === 'End' ? Infinity : 0;
  }

  // =========================================================
  // RHYTHMS TYPE TO UNLOCK SECTION — the Rhythms page's own try-out: the slider on the left sets how long
  // the text is, the card on the right is the real thing to type. "See demo" hands you a fresh text.
  // =========================================================
  function dfsRhythmsUnlockSection() {
    var sliderHost = document.querySelector('[data-rhythms-slider]'), typeHost = document.querySelector('[data-rhythms-typeover]');
    if (!sliderHost || !typeHost) return;
    var kit = dfsRhythmsKit(), gs = window.gsap;
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var card = typeHost.parentNode, done = card.querySelector('[data-to-done]');
    // The section's tag gets the lock's own keyboard icon
    var tag = (sliderHost.closest('section') || document).querySelector('.hero_tag');
    if (tag && !tag.querySelector('svg')) {
      tag.classList.add('has-icon');
      tag.insertAdjacentHTML('afterbegin', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        '<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M7 10h.01M10.5 10h.01M14 10h.01M17 10h.01M8 14h8"/></svg>');
    }
    // A click anywhere on the card goes to the text
    card.addEventListener('click', function (e) { if (!e.target.closest('button,a,[data-to-done]')) typing.focus(); });
    var tipText = document.querySelector('[data-rhythms-tip]'), tipBox = tipText && tipText.closest('.rhythms-tip');
    var tipLabel = tipBox && tipBox.querySelector('.rhythms-tip_label');
    function showDone(on) {
      if (!done) return;
      if (gs) gs.to(done, { autoAlpha: on ? 1 : 0, y: 0, duration: on ? 0.6 : 0.3, ease: on ? 'expo.out' : 'power2.out' });
      else { done.style.opacity = on ? 1 : 0; done.style.visibility = on ? 'visible' : 'hidden'; }
    }
    function tip(len) {
      if (!tipText) return;
      var t = kit.tipFor(len);
      // The app's warning points at its See demo button. Here the demo is the card beside it (Rim, 12 Dec: "should say, Try the demo first")
      tipText.textContent = t.warns ? 'That’s a long text. Try the demo first, so you know what you’re asking of yourself.' : t.text;
      if (tipLabel) tipLabel.textContent = t.warns ? 'Digital Feng Shui warning' : 'Digital Feng Shui tip';
      if (tipBox) tipBox.classList.toggle('is-warning', t.warns);
    }
    // "Unlocked." says how long the typing took, from the first key to Unlock: the pause the lock asked for
    var doneText = done && done.querySelector('.rhythms-unlock_done-text'), took = done && done.querySelector('[data-to-took]');
    if (!took && doneText) { took = document.createElement('span'); took.setAttribute('data-to-took', ''); doneText.insertBefore(took, doneText.firstChild); }
    function showTook(ms) {
      if (!took) return;
      var s = Math.round(ms / 1000), m = Math.floor(s / 60), parts = [];
      if (m) parts.push(m + (m === 1 ? ' minute' : ' minutes'));
      if (s % 60 || !m) parts.push(s % 60 + (s % 60 === 1 ? ' second' : ' seconds'));
      took.textContent = s > 0 ? 'That took you ' + parts.join(' ') + '. ' : '';
    }
    var typing = kit.typeOver(typeHost, {
      onUnlock: function (ms) { typing.blur(); showTook(ms); showDone(true); }
    });
    // While the slider moves the text is "loading": soft bars for as many lines as it will have. A second after
    // it's let go, the new text is there (Rim, 3 Dec)
    var fresh = null;
    var control = kit.slider(sliderHost, {
      value: 300,
      onChange: function (len, settled) {
        tip(len);
        showDone(false);
        clearTimeout(fresh);
        typing.loading(len);
        if (settled) fresh = setTimeout(function () { typing.start(len); }, reduce ? 0 : 1000);
      }
    });
    tip(control.get());
    typing.start(control.get());
    var again = card.querySelector('[data-to-again]');
    if (again) again.addEventListener('click', function (e) { e.preventDefault(); showDone(false); typing.start(control.get()); typing.focus(); });
  }

  // =========================================================
  // RHYTHMS AMBER — the Amber section on the Rhythms page: a working copy of Amber's menu bar panel as the
  // app has it since 2 Dec (Light/LightPanel.swift), hanging under its icon in a piece of menu bar (Rim, 3 Dec:
  // "a real preview of the newly styled Amber"). The part of the day big with the next part under it, today's
  // light as a pixel curve (Light.Timeline) with sunrise and sunset worked out for where the visitor is
  // (NOAA's equations, Light.Sun; the place guessed from the time zone, as the app does before you set one),
  // the ruler for the light you're in (drag it and it's kept for that part of the day), and Full settings:
  // wake up, bedtime, the place. While the section's middle stays put, scrolling runs the evening, from a
  // little before the first evening light to a while after bedtime, and the whole screen warms with it: a fixed layer multiplies
  // the page by Amber's own channel factors (Light.Temperature: Kim et al. 2002, relative to 6500 K,
  // sRGB-encoded), which is what Amber's gamma table does to a Mac. Past the section the morning comes back.
  // =========================================================
  function dfsRhythmsAmber() {
    var sec = document.querySelector('[data-rhythms-amber]');
    if (!sec) return;
    var demo = sec.querySelector('[data-amber-demo]');
    if (!demo) return;
    var head = sec.querySelector('.rhythms-section_head');
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // ---------- the light: kelvin to what it does to red, green and blue ----------
    function linear(t) {
      var t2 = t * t, t3 = t2 * t, x, y;
      x = t <= 4000 ? -0.2661239e9 / t3 - 0.2343589e6 / t2 + 0.8776956e3 / t + 0.179910
                    : -3.0258469e9 / t3 + 2.1070379e6 / t2 + 0.2226347e3 / t + 0.240390;
      var x2 = x * x, x3 = x2 * x;
      if (t <= 2222) y = -1.1063814 * x3 - 1.34811020 * x2 + 2.18555832 * x - 0.20219683;
      else if (t <= 4000) y = -0.9549476 * x3 - 1.37418593 * x2 + 2.09137015 * x - 0.16748867;
      else y = 3.0817580 * x3 - 5.87338670 * x2 + 3.75112997 * x - 0.37001483;
      var X = x / y, Z = (1 - x - y) / y;
      return [Math.max(0, 3.2404542 * X - 1.5371385 - 0.4985314 * Z), Math.max(0, -0.9692660 * X + 1.8760108 + 0.0415560 * Z),
        Math.max(0, 0.0556434 * X - 0.2040259 + 1.0572252 * Z)];
    }
    var REF = linear(6500);
    var enc = function (c) { return c >= 1 ? 1 : c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055; };
    function encoded(k) {
      var raw = linear(k), rgb = [raw[0] / REF[0], raw[1] / REF[1], raw[2] / REF[2]], peak = Math.max.apply(null, rgb);
      return rgb.map(function (c) { return enc(c / peak); });
    }
    // Below 1667 K the locus formula stops; the curve carries on in a straight line (Temperature.multipliers)
    function mult(k) {
      if (k >= 6500) return [1, 1, 1];
      k = Math.max(1000, k);
      if (k >= 1667) return encoded(k);
      var a = encoded(1667), b = encoded(1900);
      return [1, Math.max(0, a[1] + (b[1] - a[1]) / (1900 - 1667) * (k - 1667)), 0];
    }
    var KMIN = 1200, KMAX = 6500;
    var LAMPS = [[1200, 'Ember'], [1900, 'Candle'], [2300, 'Dim bulb'], [2700, 'Warm bulb'], [3400, 'Halogen'], [4200, 'Fluorescent'],
      [5000, 'Morning sun'], [5500, 'Sunlight'], [6500, 'Daylight']];
    var lampName = function (k) { var best = LAMPS[0]; LAMPS.forEach(function (l) { if (Math.abs(l[0] - k) < Math.abs(best[0] - k)) best = l; }); return best[1]; };
    // The ruler's own colours, for paper and for the dark (BrandSlider.stops)
    var STOPS = [[1200, 0xC2551F, 0xE36A2E], [1900, 0xCF7A2A, 0xEF8F3E], [2700, 0xD49A3D, 0xF3B259], [3400, 0xCDAD5E, 0xF3CD85], [4200, 0xD3B566, 0xF1E2BB],
      [4600, 0xD9CBA4, 0xF3EDDD], [5000, 0xA3C9E6, 0xD6E8F6], [5500, 0x76B3DF, 0xADD6F3], [6500, 0x3F98D6, 0x5DB4F0]];
    function tint(k, dark) {
      var i = 1;
      while (i < STOPS.length - 1 && STOPS[i][0] < k) i++;
      var a = STOPS[i - 1], b = STOPS[i], t = Math.min(1, Math.max(0, (k - a[0]) / Math.max(1, b[0] - a[0]))), ca = a[dark ? 2 : 1], cb = b[dark ? 2 : 1];
      var ch = function (s) { var x = (ca >> s) & 255, y = (cb >> s) & 255; return Math.round(x + (y - x) * t); };
      return 'rgb(' + ch(16) + ',' + ch(8) + ',' + ch(0) + ')';
    }

    // ---------- where you are: guessed from the time zone, like the app before a place is set ----------
    var PLACES = { 'Europe/Amsterdam': ['Amsterdam', 52.37, 4.90], 'Europe/London': ['London', 51.51, -0.13], 'Europe/Berlin': ['Berlin', 52.52, 13.40],
      'Europe/Paris': ['Paris', 48.86, 2.35], 'Europe/Madrid': ['Madrid', 40.42, -3.70], 'Europe/Rome': ['Rome', 41.90, 12.50], 'Europe/Brussels': ['Brussels', 50.85, 4.35],
      'Europe/Stockholm': ['Stockholm', 59.33, 18.07], 'Europe/Oslo': ['Oslo', 59.91, 10.75], 'Europe/Copenhagen': ['Copenhagen', 55.68, 12.57],
      'Europe/Dublin': ['Dublin', 53.35, -6.26], 'Europe/Lisbon': ['Lisbon', 38.72, -9.14], 'Europe/Zurich': ['Zurich', 47.37, 8.54], 'Europe/Vienna': ['Vienna', 48.21, 16.37],
      'Europe/Warsaw': ['Warsaw', 52.23, 21.01], 'Europe/Helsinki': ['Helsinki', 60.17, 24.94], 'Europe/Athens': ['Athens', 37.98, 23.73], 'Europe/Istanbul': ['Istanbul', 41.01, 28.98],
      'America/New_York': ['New York', 40.71, -74.01], 'America/Chicago': ['Chicago', 41.88, -87.63], 'America/Denver': ['Denver', 39.74, -104.99],
      'America/Los_Angeles': ['Los Angeles', 34.05, -118.24], 'America/Toronto': ['Toronto', 43.65, -79.38], 'America/Vancouver': ['Vancouver', 49.28, -123.12],
      'America/Mexico_City': ['Mexico City', 19.43, -99.13], 'America/Sao_Paulo': ['São Paulo', -23.55, -46.63], 'Asia/Dubai': ['Dubai', 25.20, 55.27],
      'Asia/Kolkata': ['Mumbai', 19.08, 72.88], 'Asia/Calcutta': ['Mumbai', 19.08, 72.88], 'Asia/Singapore': ['Singapore', 1.35, 103.82], 'Asia/Tokyo': ['Tokyo', 35.68, 139.69],
      'Asia/Hong_Kong': ['Hong Kong', 22.32, 114.17], 'Asia/Shanghai': ['Shanghai', 31.23, 121.47], 'Asia/Seoul': ['Seoul', 37.57, 126.98],
      'Australia/Sydney': ['Sydney', -33.87, 151.21], 'Australia/Melbourne': ['Melbourne', -37.81, 144.96], 'Pacific/Auckland': ['Auckland', -36.85, 174.76],
      'Africa/Johannesburg': ['Johannesburg', -26.20, 28.05] };
    var TOUR = ['Europe/Amsterdam', 'America/New_York', 'Asia/Tokyo', 'Australia/Sydney', 'Europe/Stockholm', 'America/Los_Angeles'];
    var homeZone = 'Europe/Amsterdam';
    try { var z = Intl.DateTimeFormat().resolvedOptions().timeZone; if (PLACES[z]) homeZone = z; } catch (e) {}
    var today = new Date();
    // Minutes east of UTC in a zone, today
    function offsetOf(zone) {
      try {
        var o = {};
        new Intl.DateTimeFormat('en-US', { timeZone: zone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' })
          .formatToParts(today).forEach(function (x) { o[x.type] = +x.value; });
        var whole = Math.floor(today.getTime() / 60000) * 60000;
        return Math.round((Date.UTC(o.year, o.month - 1, o.day, o.hour % 24, o.minute) - whole) / 60000);
      } catch (e) { return -today.getTimezoneOffset(); }
    }
    // Sunrise and sunset in minutes after the place's own midnight (Light.Sun: NOAA, good to about a minute)
    function sunTimes(lat, lon, offset) {
      var rad = function (d) { return d * Math.PI / 180; }, deg = function (r) { return r * 180 / Math.PI; };
      var local = new Date(today.getTime() + offset * 60000);
      var midnight = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate());
      var jc = (2440587.5 + midnight / 86400000 + 0.5 - 2451545) / 36525;
      var meanLong = (280.46646 + jc * (36000.76983 + jc * 0.0003032)) % 360;
      var meanAnom = 357.52911 + jc * (35999.05029 - 0.0001537 * jc);
      var eccent = 0.016708634 - jc * (0.000042037 + 0.0000001267 * jc);
      var trueLong = meanLong + Math.sin(rad(meanAnom)) * (1.914602 - jc * (0.004817 + 0.000014 * jc)) +
        Math.sin(rad(2 * meanAnom)) * (0.019993 - 0.000101 * jc) + Math.sin(rad(3 * meanAnom)) * 0.000289;
      var omega = 125.04 - 1934.136 * jc;
      var appLong = trueLong - 0.00569 - 0.00478 * Math.sin(rad(omega));
      var obliq = 23 + (26 + (21.448 - jc * (46.815 + jc * (0.00059 - jc * 0.001813))) / 60) / 60 + 0.00256 * Math.cos(rad(omega));
      var decl = deg(Math.asin(Math.sin(rad(obliq)) * Math.sin(rad(appLong))));
      var varY = Math.pow(Math.tan(rad(obliq / 2)), 2);
      var eqTime = 4 * deg(varY * Math.sin(2 * rad(meanLong)) - 2 * eccent * Math.sin(rad(meanAnom)) +
        4 * eccent * varY * Math.sin(rad(meanAnom)) * Math.cos(2 * rad(meanLong)) - 0.5 * varY * varY * Math.sin(4 * rad(meanLong)) -
        1.25 * eccent * eccent * Math.sin(2 * rad(meanAnom)));
      var noon = 720 - 4 * lon - eqTime + offset;
      var cosHA = Math.cos(rad(90.833)) / (Math.cos(rad(lat)) * Math.cos(rad(decl))) - Math.tan(rad(lat)) * Math.tan(rad(decl));
      if (cosHA <= -1 || cosHA >= 1) return { rise: null, set: null, polarDay: cosHA <= -1 };
      var half = deg(Math.acos(cosHA)) * 4;
      return { rise: noon - half, set: noon + half };
    }

    // ---------- the day (Light.Schedule) ----------
    // Daytime starts at sunrise or when you wake, whichever comes first; sunset light at sunset; bedtime light
    // a number of hours before you wake. Each change is spread over an hour, centred on its moment.
    var S = { day: 6500, sunset: 3400, bedtime: 1900, wake: 7 * 60, hours: 9, on: true, zone: homeZone, guess: true };
    var sun = null, moments = [], firstEvening = 0;
    var smooth = function (t) { return t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t); };
    function plan() {
      var p = PLACES[S.zone];
      sun = sunTimes(p[1], p[2], offsetOf(S.zone));
      var rise = sun.rise == null ? 7 * 60 : sun.rise, set = sun.set == null ? 19 * 60 : sun.set;
      var dayStart = Math.min(rise, S.wake), bed = 1440 + S.wake - S.hours * 60;
      firstEvening = set > dayStart && set < bed ? set : bed;
      moments = [];
      [-1, 0, 1].forEach(function (d) {
        moments.push([d * 1440 + dayStart, 'day']);
        if (set > dayStart && set < bed) moments.push([d * 1440 + set, 'sunset']);
        moments.push([d * 1440 + bed, 'bedtime']);
      });
      moments.sort(function (a, b) { return a[0] - b[0]; });
    }
    function kelvinAt(min) {
      var v = S.bedtime;
      moments.forEach(function (m) { v += (S[m[1]] - v) * smooth((min - m[0] + 30) / 60); });
      return v;
    }
    function phaseAt(min) { var p = 'day'; moments.forEach(function (m) { if (m[0] <= min) p = m[1]; }); return p; }
    var nextAfter = function (min) { return moments.filter(function (m) { return m[0] > min; })[0]; };
    var pad = function (n) { return (n < 10 ? '0' : '') + n; };
    var clock = function (min) { min = Math.round(min); min = ((min % 1440) + 1440) % 1440; return pad(Math.floor(min / 60)) + ':' + pad(min % 60); };
    // One short line about the next part of the day (Schedule.status)
    function status(min) {
      var p = phaseAt(min), n = nextAfter(min);
      if (p === 'day') return sun.set != null && sun.set > min ? 'Sunset at ' + clock(sun.set) : sun.rise != null && sun.rise > min ? 'Sunrise at ' + clock(sun.rise) : 'Daytime';
      if (p === 'sunset') return n ? 'Bedtime at ' + clock(n[0]) : 'Sunset';
      return n ? 'Daytime at ' + clock(n[0]) : 'Bedtime';
    }
    // The evening the scrolling runs through, the time for a place in the scroll (0…1). Whatever the season: from
    // the first evening light coming in (sunset, or bedtime when the sun sets after it; the app leaves sunset out
    // then) until the bedtime light is in. Before it about an eighth of the scroll is still daytime, after it about
    // a sixth stays in the night. The hours between the two changes, when the light stands still, pass quicker: in
    // 45 minutes' worth of scroll at most (7 Dec: it ran from noon at one pace; in June most of the scroll was
    // daytime with nothing to see, in December half of it was one unchanging sunset)
    function evening(p) {
      var bed = 1440 + S.wake - S.hours * 60, from = firstEvening - 30, still = firstEvening + 30;
      var gap = Math.max(0, bed - 30 - still), shown = Math.min(gap, 45), whole = (bed + 30 - from - (gap - shown)) / (1 - 0.12 - 0.16);
      var t = from - whole * 0.12 + p * whole;
      return t <= still || !gap ? t : t < still + shown ? still + (t - still) * gap / shown : t + gap - shown;
    }

    // ---------- the pieces ----------
    var cells = function (list) { return list.map(function (c) { return '<rect x="' + c[0] + '" y="' + c[1] + '" width="' + c[2] + '" height="' + c[3] + '"/>'; }).join(''); };
    var RAYS = [[4, 0, 1, 1], [1, 1, 1, 1], [7, 1, 1, 1], [0, 4, 1, 1], [8, 4, 1, 1], [1, 7, 1, 1], [7, 7, 1, 1], [4, 8, 1, 1]];
    var GLYPH = {
      sun: RAYS.concat([[3, 2, 3, 1], [2, 3, 5, 3], [3, 6, 3, 1]]),
      sunset: [[4, 0, 1, 1], [1, 1, 1, 1], [7, 1, 1, 1], [0, 4, 1, 1], [8, 4, 1, 1], [3, 2, 3, 1], [2, 3, 5, 2], [0, 6, 9, 1]],
      moon: [[3, 0, 4, 1], [1, 1, 4, 1], [1, 2, 3, 1], [0, 3, 3, 3], [1, 6, 3, 1], [1, 7, 4, 1], [3, 8, 4, 1]],
      hollow: RAYS.concat([[3, 2, 3, 1], [2, 3, 1, 3], [6, 3, 1, 3], [3, 6, 3, 1]]),
      pin: [[3, 0, 3, 1], [2, 1, 5, 1], [1, 2, 3, 1], [5, 2, 3, 1], [1, 3, 2, 1], [6, 3, 2, 1], [1, 4, 3, 1], [5, 4, 3, 1], [2, 5, 5, 1], [3, 6, 3, 1], [4, 7, 1, 2]]
    };
    var glyphSvg = function (name) { return '<svg viewBox="0 0 9 9" fill="currentColor" shape-rendering="crispEdges" aria-hidden="true">' + cells(GLYPH[name]) + '</svg>'; };
    var P = {
      wifi: 'M244.35,92.8l-104,125.43A15.93,15.93,0,0,1,128,224h0a15.93,15.93,0,0,1-12.31-5.77L11.65,92.8A15.65,15.65,0,0,1,8.11,80.91,15.93,15.93,0,0,1,14.28,70.1,186.67,186.67,0,0,1,128,32,186.67,186.67,0,0,1,241.72,70.1a15.93,15.93,0,0,1,6.17,10.81A15.65,15.65,0,0,1,244.35,92.8Z',
      batt: 'M152,96v64a8,8,0,0,1-8,8H48a8,8,0,0,1-8-8V96a8,8,0,0,1,8-8h96A8,8,0,0,1,152,96Zm72-16v96a24,24,0,0,1-24,24H32A24,24,0,0,1,8,176V80A24,24,0,0,1,32,56H200A24,24,0,0,1,224,80Zm-16,0a8,8,0,0,0-8-8H32a8,8,0,0,0-8,8v96a8,8,0,0,0,8,8H200a8,8,0,0,0,8-8Zm40,8a8,8,0,0,0-8,8v64a8,8,0,0,0,16,0V96A8,8,0,0,0,248,88Z',
      cc: 'M176,56H80a72,72,0,0,0,0,144h96a72,72,0,0,0,0-144Zm0,112a40,40,0,1,1,40-40A40,40,0,0,1,176,168Z'
    };
    var sys = function (n) { return '<span class="rhythms-amber_item"><svg viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"><path d="' + P[n] + '"/></svg></span>'; };
    var rollWord = function (text) {
      return '<span class="rhythms-roll" aria-hidden="true">' + text.split('').map(function (c, i) {
        return '<b style="transition-delay:' + (i / 100).toFixed(2) + 's">' + (c === ' ' ? '&nbsp;' : c) + '</b>';
      }).join('') + '</span>';
    };
    var STEPS = (KMAX - KMIN) / 100, ticks = '';
    for (var i = 0; i <= STEPS; i++) {
      ticks += '<i style="--at:' + (i / STEPS).toFixed(4) + ';--c:' + tint(KMIN + i * 100, false) + ';--cn:' + tint(KMIN + i * 100, true) + '"></i>';
    }
    var step = function (key, label) {
      return '<div class="rhythms-ap_step" data-step="' + key + '"><span class="rhythms-ap_label">' + label + '</span><b></b><em></em>' +
        '<button type="button" data-by="-1" aria-label="' + label + ' earlier"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 6h8" fill="none" stroke="currentColor" stroke-width="1.6"/></svg></button>' +
        '<button type="button" data-by="1" aria-label="' + label + ' later"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 6h8M6 2v8" fill="none" stroke="currentColor" stroke-width="1.6"/></svg></button></div>';
    };
    demo.innerHTML = '<div class="rhythms-amber_desk"><div class="rhythms-amber_menubar">' + sys('wifi') + sys('batt') + sys('cc') +
      '<span class="rhythms-amber_item is-amber" data-amber-icon></span><span class="rhythms-amber_clock" data-amber-clock></span></div>' +
      '<div class="rhythms-ap">' +
      '<div class="rhythms-ap_head"><div class="rhythms-ap_title" data-ap="title"></div>' +
      '<button type="button" class="rhythms-ap_toggle" role="switch" aria-label="Amber" data-ap="toggle"><i></i></button></div>' +
      '<div class="rhythms-ap_label rhythms-ap_sub" data-ap="sub"></div>' +
      '<canvas class="rhythms-ap_day" data-ap="day" aria-hidden="true"></canvas>' +
      '<div class="rhythms-ap_light"><span class="rhythms-ap_label" data-ap="lamp"></span><span class="rhythms-ap_label" data-ap="kelvin"></span></div>' +
      '<div class="rhythms-ap_ruler" role="slider" tabindex="0" aria-label="How warm the light is" aria-valuemin="' + KMIN + '" aria-valuemax="' + KMAX + '" data-ap="ruler">' +
      ticks + '<b class="rhythms-ap_pin"></b></div>' +
      '<div class="rhythms-ap_fold" data-ap="fold"><div><div class="rhythms-ap_section">' + step('wake', 'Wake up') + step('bed', 'Bedtime') + '</div>' +
      '<div class="rhythms-ap_section"><div class="rhythms-ap_place"><span class="rhythms-ap_glyph">' + glyphSvg('pin') + '</span><span class="rhythms-ap_name" data-ap="place"></span>' +
      '<span class="rhythms-ap_tag" data-ap="guess">Guess</span>' +
      '<button type="button" class="rhythms-ap_square" data-ap="home" aria-label="Use my location" title="Use my location">' +
      '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M10.5 1.5 1.5 5.4l3.7 1.4 1.4 3.7z" fill="currentColor"/></svg></button>' +
      '<button type="button" class="rhythms-ap_small has-roll" data-ap="change" aria-label="Change place">' + rollWord('Change') + '</button></div>' +
      '<div class="rhythms-ap_label" data-ap="sun"></div></div></div></div>' +
      '<button type="button" class="rhythms-ap_button has-roll" data-ap="full" aria-label="Full settings" aria-expanded="false"></button>' +
      '</div></div><div class="rhythms-amber_hint" data-amber-hint>Scroll into the evening</div>';
    var q = function (name) { return demo.querySelector('[data-ap="' + name + '"]'); };
    var panel = demo.querySelector('.rhythms-ap'), titleEl = q('title'), subEl = q('sub'), toggle = q('toggle'), canvas = q('day');
    var lampEl = q('lamp'), kelvinEl = q('kelvin'), ruler = q('ruler'), pin = demo.querySelector('.rhythms-ap_pin'), fold = q('fold'), full = q('full');
    var iconEl = demo.querySelector('[data-amber-icon]'), clockEl = demo.querySelector('[data-amber-clock]'), hint = demo.querySelector('[data-amber-hint]');
    var TITLE = { day: 'Daytime', sunset: 'Sunset', bedtime: 'Bedtime' }, MARK = { day: 'sun', sunset: 'sunset', bedtime: 'moon' };
    var now = 0, held = null, open = false, shownIcon = null;

    // Today's light as a pixel curve (Light.Timeline): cool at the top, warm at the bottom, two points a pixel.
    // Dashed hairlines mark sunrise and sunset, a blue one marks now, and a pixel sun or moon rides the curve.
    function draw(kNow) {
      var w = canvas.clientWidth, h = canvas.clientHeight, dpr = Math.min(3, window.devicePixelRatio || 1);
      if (!w || !h) return;
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
      var c = canvas.getContext('2d'), cs = getComputedStyle(panel);
      var ink = cs.getPropertyValue('--ap-ink').trim(), soft = cs.getPropertyValue('--ap-soft').trim(), line = cs.getPropertyValue('--ap-line').trim(), calm = cs.getPropertyValue('--ap-calm').trim();
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.clearRect(0, 0, w, h);
      var cell = 2, inset = 8, top = 8, base = h - 22, span = w - inset * 2;
      var X = function (min) { return inset + (((min % 1440) + 1440) % 1440) / 1440 * span; };
      var Y = function (k) { return top + (1 - (k - KMIN) / (KMAX - KMIN)) * (base - top - cell); };
      var hair = function (px, colour, alpha) {
        c.save(); c.globalAlpha = alpha; c.strokeStyle = colour; c.lineWidth = 1; c.setLineDash([2, 3]);
        c.beginPath(); c.moveTo(Math.round(px) + 0.5, top - 4); c.lineTo(Math.round(px) + 0.5, base); c.stroke(); c.restore();
      };
      [sun.rise, sun.set].forEach(function (m) { if (m != null) hair(X(m), soft, 0.7); });
      c.fillStyle = line;
      c.fillRect(inset, base, span, 1);
      c.font = '9px ' + getComputedStyle(subEl).fontFamily;
      c.textBaseline = 'middle';
      for (var hour = 0; hour <= 24; hour += 6) {
        var px = Math.round(inset + hour / 24 * span);
        c.fillStyle = line;
        c.fillRect(px - 0.5, base, 1, 4);
        c.fillStyle = soft;
        c.textAlign = hour === 0 ? 'left' : hour === 24 ? 'right' : 'center';
        c.fillText(pad(hour), px, base + 13);
      }
      c.save(); c.globalAlpha = 0.85; c.fillStyle = ink;
      var columns = Math.floor(span / cell), last = null;
      for (var col = 0; col <= columns; col++) {
        var row = Math.round(Y(kelvinAt(1440 * col / columns)) / cell), from = last == null ? row : Math.min(last, row), to = last == null ? row : Math.max(last, row);
        c.fillRect(inset + col * cell, from * cell, cell, (to - from + 1) * cell);
        last = row;
      }
      c.restore();
      var nx = X(now), g = 13.5, gx = Math.round(nx - g / 2), gy = Math.round(Y(kNow) + cell / 2 - g / 2), unit = g / 9;
      hair(nx, calm, 1);
      c.clearRect(gx - 2, gy - 2, g + 4, g + 4);   // the curve and the now-line are cut away around it
      c.fillStyle = calm;
      GLYPH[S.on ? MARK[phaseAt(now)] : 'hollow'].forEach(function (r) { c.fillRect(gx + r[0] * unit, gy + r[1] * unit, r[2] * unit, r[3] * unit); });
    }
    var frac = function (k) { return (Math.min(KMAX, Math.max(KMIN, k)) - KMIN) / (KMAX - KMIN); };
    // What the screen has right now: the day's curve, or while the ruler is held the light it's on
    var applied = function () { return held != null ? S[phaseAt(now)] : kelvinAt(now); };
    function paint() {
      var phase = phaseAt(now), k = held != null || !S.on ? S[phase] : kelvinAt(now);
      titleEl.textContent = S.on ? TITLE[phase] : 'Off';
      subEl.textContent = status(now);
      toggle.classList.toggle('is-off', !S.on);
      toggle.setAttribute('aria-checked', S.on ? 'true' : 'false');
      lampEl.textContent = lampName(k);
      kelvinEl.textContent = Math.round(k / 50) * 50 + ' K';
      pin.style.setProperty('--at', (held != null ? held : frac(k)).toFixed(4));
      ruler.setAttribute('aria-valuenow', Math.round(k));
      ruler.setAttribute('aria-valuetext', lampName(k) + ', ' + Math.round(k) + ' K');
      var icon = S.on ? MARK[phase] : 'hollow';
      if (icon !== shownIcon) { shownIcon = icon; iconEl.innerHTML = glyphSvg(icon); }
      clockEl.textContent = clock(now);
      draw(applied());
      var p = PLACES[S.zone];
      q('place').textContent = p[0];
      q('guess').style.display = S.guess ? '' : 'none';
      q('sun').textContent = sun.rise == null ? (sun.polarDay ? 'The sun does not set today' : 'The sun does not rise today') : 'Sunrise ' + clock(sun.rise) + ' · Sunset ' + clock(sun.set);
      var wake = demo.querySelector('[data-step="wake"]'), bed = demo.querySelector('[data-step="bed"]');
      wake.querySelector('b').textContent = clock(S.wake);
      bed.querySelector('b').textContent = clock(S.wake - S.hours * 60);
      bed.querySelector('em').textContent = S.hours + ' h before';
      full.innerHTML = rollWord(open ? 'Hide settings' : 'Full settings');
      full.setAttribute('aria-expanded', open ? 'true' : 'false');
    }

    // ---------- the screen: one fixed layer that multiplies the page ----------
    var veil = null, lastK = null, inView = 0, away = 0;
    function warm() {
      if (!veil) return;
      var k = S.on ? applied() : 6500;
      k = Math.round(k + (6500 - k) * Math.max(away, 1 - inView));
      if (k === lastK) return;
      lastK = k;
      if (k >= 6490) { veil.style.display = 'none'; return; }
      var f = mult(k);
      veil.style.display = 'block';
      veil.style.backgroundColor = 'rgb(255,' + Math.round(255 * f[1]) + ',' + Math.round(255 * f[2]) + ')';
    }

    // ---------- the ruler: drag it and the screen follows; it's kept for that part of the day ----------
    function spot(e) {
      var r = ruler.getBoundingClientRect(), inset = 14;
      return Math.min(1, Math.max(0, (e.clientX - r.left - inset) / Math.max(1, r.width - inset * 2)));
    }
    function setLight(k) { S[phaseAt(now)] = Math.min(KMAX, Math.max(KMIN, Math.round(k / 100) * 100)); paint(); warm(); }
    ruler.addEventListener('pointerdown', function (e) {
      if (e.button) return;
      e.preventDefault();
      try { ruler.setPointerCapture(e.pointerId); } catch (x) {}
      ruler.classList.add('is-pointed');   // taken with the pointer: no focus ring
      ruler.focus({ preventScroll: true });
      held = spot(e);
      setLight(KMIN + held * (KMAX - KMIN));
      requestAnimationFrame(function () { if (held != null) ruler.classList.add('is-held'); });
    });
    ruler.addEventListener('pointermove', function (e) { if (held == null) return; held = spot(e); setLight(KMIN + held * (KMAX - KMIN)); });
    var release = function () { if (held == null) return; held = null; ruler.classList.remove('is-held'); paint(); warm(); };
    ruler.addEventListener('pointerup', release);
    ruler.addEventListener('pointercancel', release);
    ruler.addEventListener('keydown', function (e) {
      var d = dfsSliderKey(e);
      if (!d) return;
      e.preventDefault(); e.stopPropagation();
      ruler.classList.remove('is-pointed');
      setLight(isFinite(d) ? S[phaseAt(now)] + d * 100 : d < 0 ? KMIN : KMAX);
    });
    ruler.addEventListener('blur', function () { ruler.classList.remove('is-pointed'); });
    toggle.addEventListener('click', function () { S.on = !S.on; paint(); warm(); });
    fold.inert = true;   // folded away, its buttons are out of the Tab order too
    full.addEventListener('click', function () { open = !open; fold.classList.toggle('is-open', open); fold.inert = !open; paint(); });
    demo.addEventListener('click', function (e) {
      var by = e.target.closest('[data-by]');
      if (by) {
        var d = +by.getAttribute('data-by');
        if (by.parentNode.getAttribute('data-step') === 'wake') S.wake = (S.wake + 1440 + d * 15) % 1440;
        else S.hours = Math.min(12, Math.max(5, S.hours - d));   // minus makes bedtime earlier, plus later
        plan(); follow(); return;
      }
      // Change steps through a few places, to show the sun doing the work; the arrow goes back to yours
      if (e.target.closest('[data-ap="change"]')) { S.zone = TOUR[(TOUR.indexOf(S.zone) + 1) % TOUR.length]; S.guess = false; plan(); follow(); }
      else if (e.target.closest('[data-ap="home"]')) { S.zone = homeZone; S.guess = true; plan(); follow(); }
    });

    // ---------- scrolling runs the evening ----------
    // The scroll sets where the evening should be; the clock glides there, a little behind, frame by frame
    var want = 0, glide = 0, lastFrame = 0;
    function glideStep(t) {
      var dt = lastFrame ? Math.min(64, t - lastFrame) : 16;
      lastFrame = t;
      now += (want - now) * (1 - Math.pow(0.88, dt / 16.7));
      if (Math.abs(want - now) < 0.4) { now = want; glide = 0; lastFrame = 0; }
      else glide = requestAnimationFrame(glideStep);
      paint();
      warm();
    }
    function follow(jump) {
      var r = sec.getBoundingClientRect(), vh = window.innerHeight, lead = 0, rest = vh;
      // Stacked (tablet, phone) the words scroll away first and only the desktop stays put: the evening runs from
      // the moment it stops until the moment it moves on, or on a tall screen until the next section starts to show
      if (head && getComputedStyle(demo).position === 'sticky') {
        var pinTop = parseFloat(getComputedStyle(demo).top) || 0;
        lead = Math.max(0, head.getBoundingClientRect().bottom - r.top - pinTop);
        rest = Math.min(vh, Math.max(pinTop + demo.offsetHeight, vh * 0.85));
      }
      var p = Math.min(1, Math.max(0, (-r.top - lead) / Math.max(1, r.height - rest - lead)));
      want = reduce ? 1440 + S.wake - S.hours * 60 + 30 : evening(p);
      away = r.bottom < rest ? smooth((rest - r.bottom) / (vh * 0.35)) : 0;   // morning, as you move on: back before the next section is well in view
      inView = r.top > vh || r.bottom < 0 ? 0 : 1;
      hint.style.opacity = p > 0.04 || reduce ? 0 : 1;
      if (jump === true || reduce || !inView) { cancelAnimationFrame(glide); glide = 0; lastFrame = 0; now = want; paint(); warm(); return; }
      if (!glide) glide = requestAnimationFrame(glideStep);
    }
    plan();
    if (!reduce) {
      veil = document.createElement('div');
      veil.className = 'rhythms-amber_veil';
      document.body.appendChild(veil);
    }
    var ticking = false;
    var ask = function () { if (!ticking) { ticking = true; requestAnimationFrame(function () { ticking = false; follow(); }); } };
    window.addEventListener('scroll', ask, { passive: true });
    window.addEventListener('resize', ask);
    new MutationObserver(ask).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });   // night and day: the curve's colours
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(ask);
    follow(true);
  }

  // =========================================================
  // RHYTHMS TIDY MENU BAR — a working copy of Tidy menu bar on the Rhythms page (Rim, 1 Dec: "a true
  // prototype"; 7 Dec: "looks a lot different than the real thing"). A piece of desktop: up top the right side
  // of a Mac menu bar, close up; under it the app's window on its Tidy menu bar page, drawn as MenuBarView
  // draws it (title, ✕, Activate, then Visible, Hidden and Always hidden as three pieces of menu bar, each
  // with its ⓘ). Drag an icon to another row, or to another place in its row, and the bar follows. Point at
  // the ··· (tap on a phone) and Hidden comes back until the pointer leaves; hold ⌥ as well for Always
  // hidden. Rhythms' own star can hide, but not in Always hidden: the app's note says why.
  // Icons: Phosphor, fill weight (MIT).
  // =========================================================
  function dfsRhythmsTidy() {
    var demo = document.querySelector('[data-rhythms-tidy]');
    if (!demo) return;
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var P = {
      cloud: 'M247.93,124.52C246.11,77.54,207.07,40,160.06,40A88.1,88.1,0,0,0,81.29,88.67h0A87.48,87.48,0,0,0,72,127.73,8.18,8.18,0,0,1,64.57,136,8,8,0,0,1,56,128a103.66,103.66,0,0,1,5.34-32.92,4,4,0,0,0-4.75-5.18A64.09,64.09,0,0,0,8,152c0,35.19,29.75,64,65,64H160A88.09,88.09,0,0,0,247.93,124.52Zm-50.27,9.14a8,8,0,0,1-11.32,0L168,115.31V176a8,8,0,0,1-16,0V115.31l-18.34,18.35a8,8,0,0,1-11.32-11.32l32-32a8,8,0,0,1,11.32,0l32,32A8,8,0,0,1,197.66,133.66Z',
      clip: 'M200,32H163.74a47.92,47.92,0,0,0-71.48,0H56A16,16,0,0,0,40,48V216a16,16,0,0,0,16,16H200a16,16,0,0,0,16-16V48A16,16,0,0,0,200,32Zm-72,0a32,32,0,0,1,32,32H96A32,32,0,0,1,128,32Zm32,128H96a8,8,0,0,1,0-16h64a8,8,0,0,1,0,16Zm0-32H96a8,8,0,0,1,0-16h64a8,8,0,0,1,0,16Z',
      timer: 'M128,40a96,96,0,1,0,96,96A96.11,96.11,0,0,0,128,40Zm45.66,61.66-40,40a8,8,0,0,1-11.32-11.32l40-40a8,8,0,0,1,11.32,11.32ZM96,16a8,8,0,0,1,8-8h48a8,8,0,0,1,0,16H104A8,8,0,0,1,96,16Z',
      music: 'M212.92,17.71a7.89,7.89,0,0,0-6.86-1.46l-128,32A8,8,0,0,0,72,56V166.1A36,36,0,1,0,88,196V102.25l112-28V134.1A36,36,0,1,0,216,164V24A8,8,0,0,0,212.92,17.71Z',
      shield: 'M208,40H48A16,16,0,0,0,32,56v56c0,52.72,25.52,84.67,46.93,102.19,23.06,18.86,46,25.26,47,25.53a8,8,0,0,0,4.2,0c1-.27,23.91-6.67,47-25.53C198.48,196.67,224,164.72,224,112V56A16,16,0,0,0,208,40Zm-34.32,69.66-56,56a8,8,0,0,1-11.32,0l-24-24a8,8,0,0,1,11.32-11.32L112,148.69l50.34-50.35a8,8,0,0,1,11.32,11.32Z',
      chat: 'M128,24A104,104,0,0,0,36.18,176.88L24.83,210.93a16,16,0,0,0,20.24,20.24l34.05-11.35A104,104,0,1,0,128,24ZM84,140a12,12,0,1,1,12-12A12,12,0,0,1,84,140Zm44,0a12,12,0,1,1,12-12A12,12,0,0,1,128,140Zm44,0a12,12,0,1,1,12-12A12,12,0,0,1,172,140Z',
      mic: 'M80,128V64a48,48,0,0,1,96,0v64a48,48,0,0,1-96,0Zm128,0a8,8,0,0,0-16,0,64,64,0,0,1-128,0,8,8,0,0,0-16,0,80.11,80.11,0,0,0,72,79.6V240a8,8,0,0,0,16,0V207.6A80.11,80.11,0,0,0,208,128Z',
      drop: 'M174,47.75a254.19,254.19,0,0,0-41.45-38.3,8,8,0,0,0-9.18,0A254.19,254.19,0,0,0,82,47.75C54.51,79.32,40,112.6,40,144a88,88,0,0,0,176,0C216,112.6,201.49,79.32,174,47.75Zm9.85,105.59a57.6,57.6,0,0,1-46.56,46.55A8.75,8.75,0,0,1,136,200a8,8,0,0,1-1.32-15.89c16.57-2.79,30.63-16.85,33.44-33.45a8,8,0,0,1,15.78,2.68Z',
      bt: 'M200,176a8,8,0,0,1-3.2,6.4l-64,48A8,8,0,0,1,128,232a8,8,0,0,1-8-8V144L68.8,182.4a8,8,0,0,1-9.6-12.8L114.67,128,59.2,86.4a8,8,0,0,1,9.6-12.8L120,112V32a8,8,0,0,1,12.8-6.4l64,48a8,8,0,0,1,0,12.8L141.33,128l55.47,41.6A8,8,0,0,1,200,176Z',
      head: 'M232,128v56a24,24,0,0,1-24,24H192a24,24,0,0,1-24-24V144a24,24,0,0,1,24-24h23.65a87.71,87.71,0,0,0-87-80H128a88,88,0,0,0-87.64,80H64a24,24,0,0,1,24,24v40a24,24,0,0,1-24,24H48a24,24,0,0,1-24-24V128A104.11,104.11,0,0,1,201.89,54.66,103.41,103.41,0,0,1,232,128Z',
      search: 'M168,112a56,56,0,1,1-56-56A56,56,0,0,1,168,112Zm61.66,117.66a8,8,0,0,1-11.32,0l-50.06-50.07a88,88,0,1,1,11.32-11.31l50.06,50.06A8,8,0,0,1,229.66,229.66ZM112,184a72,72,0,1,0-72-72A72.08,72.08,0,0,0,112,184Z',
      wifi: 'M244.35,92.8l-104,125.43A15.93,15.93,0,0,1,128,224h0a15.93,15.93,0,0,1-12.31-5.77L11.65,92.8A15.65,15.65,0,0,1,8.11,80.91,15.93,15.93,0,0,1,14.28,70.1,186.67,186.67,0,0,1,128,32,186.67,186.67,0,0,1,241.72,70.1a15.93,15.93,0,0,1,6.17,10.81A15.65,15.65,0,0,1,244.35,92.8Z',
      batt: 'M152,96v64a8,8,0,0,1-8,8H48a8,8,0,0,1-8-8V96a8,8,0,0,1,8-8h96A8,8,0,0,1,152,96Zm72-16v96a24,24,0,0,1-24,24H32A24,24,0,0,1,8,176V80A24,24,0,0,1,32,56H200A24,24,0,0,1,224,80Zm-16,0a8,8,0,0,0-8-8H32a8,8,0,0,0-8,8v96a8,8,0,0,0,8,8H200a8,8,0,0,0,8-8Zm40,8a8,8,0,0,0-8,8v64a8,8,0,0,0,16,0V96A8,8,0,0,0,248,88Z',
      cc: 'M176,56H80a72,72,0,0,0,0,144h96a72,72,0,0,0,0-144Zm0,112a40,40,0,1,1,40-40A40,40,0,0,1,176,168Z'
    };
    var icon = function (n) {
      if (n === 'star') return '<svg viewBox="0 0 32 32" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M21.127 5.125H26.873V10.876L26.874 10.875L32 16.001L26.874 21.126L26.873 21.125V26.8691H21.126L21.127 26.8701L16.001 31.9961L10.875 26.8701L10.876 26.8691H5.12598V21.126L0 16.001L5.12598 10.875V5.125H10.875L16.001 0L21.127 5.125ZM12.375 12.374H6.625L10.252 16.001L6.63184 19.6201H12.375V25.3701L16.001 21.7451L19.624 25.3672V19.6201H25.3682L21.748 16.001L25.375 12.374H19.624V6.62793L16.001 10.251L12.375 6.625V12.374Z"/></svg>';
      return '<svg viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"><path d="' + P[n] + '"/></svg>';
    };
    var NAMES = { cloud: 'Cloud sync', clip: 'Clipboard', timer: 'Timer', music: 'Music', shield: 'VPN', chat: 'Chat', mic: 'Microphone', drop: 'Colour picker',
      bt: 'Bluetooth', head: 'Headphones', search: 'Search', wifi: 'Wi-Fi', batt: 'Battery', cc: 'Control Centre', star: 'Rhythms' };
    // The rows and their ⓘ lines, word for word from the app (MenuBarSection)
    var ROWS = [['visible', 'Visible', 'Always in your menu bar.'],
      ['hidden', 'Hidden', 'Out of sight. Point at ··· in the menu bar and they’re back, until you move away.'],
      ['never', 'Always hidden', 'Tucked away deeper. Hold ⌥ (Option) while pointing at ··· to see them.']];
    // Nothing points or holds Option on a phone or tablet: there the two lines say what a finger can do here
    if (window.matchMedia('(hover: none)').matches) {
      ROWS[1][2] = 'Out of sight. Tap the menu bar and they’re back.';
      ROWS[2][2] = 'Tucked away deeper. On a Mac, hold ⌥ (Option) while pointing at ··· to see them.';
    }
    var LABEL = { visible: 'Visible', hidden: 'Hidden', never: 'Always hidden' };
    // Control Centre and the clock close Visible and stay put, as on a Mac: they're not in these lists
    var place = { visible: ['star', 'wifi', 'batt'], hidden: ['cloud', 'music', 'shield', 'chat', 'bt', 'head'], never: ['clip', 'timer', 'mic', 'drop', 'search'] };
    var ALL = ['clip', 'timer', 'mic', 'drop', 'search', 'cloud', 'music', 'shield', 'chat', 'bt', 'head', 'star', 'wifi', 'batt'];
    var on = false, reveal = 0, pinned = false;   // reveal: 0 none, 1 Hidden, 2 Hidden + Always hidden; pinned: clicked open
    var pad = function (n) { return (n < 10 ? '0' : '') + n; };
    var clock = function () {
      var d = new Date();
      return '<span>' + ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d.getDay()] + ' ' + d.getDate() + ' ' +
        ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][d.getMonth()] + '</span>' + pad(d.getHours()) + ':' + pad(d.getMinutes());
    };
    var CROSS = '<svg viewBox="0 0 12 12" fill="none" aria-hidden="true"><path d="M1.75 1.75l8.5 8.5M10.25 1.75l-8.5 8.5" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/></svg>';
    var INFO = '<svg viewBox="0 0 12 12" fill="none" aria-hidden="true"><circle cx="6" cy="6" r="5.4" stroke="currentColor" stroke-width=".9"/><path d="M6 5.5v3.1" stroke="currentColor" stroke-width="1.1" stroke-linecap="round"/><circle cx="6" cy="3.5" r=".75" fill="currentColor"/></svg>';
    var STAYS = ' stays here: macOS doesn’t let it move';
    var REFUSED = 'Rhythms’ icon can’t go in Always hidden: you’d lose your way back in. Hidden works.';
    // A piece of desktop: the menu bar close up, and under it the app's window on the Tidy menu bar page (MenuBarView)
    demo.innerHTML = '<div class="rhythms-tidy_card">' +
      '<div class="rhythms-tidy_bar"><div class="rhythms-tidy_items"></div>' +
      '<div class="rhythms-tidy_item is-fixed" aria-hidden="true" title="' + NAMES.cc + '">' + icon('cc') + '</div>' +
      '<div class="rhythms-tidy_clock" aria-hidden="true">' + clock() + '</div></div>' +
      '<div class="rhythms-tidy_win"><div class="rhythms-tidy_lights" aria-hidden="true"><i></i><i></i><i></i></div>' +
      '<div class="rhythms-tidy_page"><div class="rhythms-tidy_head"><div><div class="rhythms-tidy_title">Tidy menu bar</div><div class="rhythms-tidy_sub">Drag to arrange</div></div>' +
      '<span class="rhythms-tidy_close" aria-hidden="true">' + CROSS + '</span></div><div class="rhythms-tidy_band"></div>' +
      '<div class="rhythms-tidy_body"><button type="button" class="rhythms-tidy_switch" role="switch" aria-checked="false"><span class="rhythms-tidy_toggle"></span>Activate</button>' +
      '<div class="rhythms-tidy_rows">' + ROWS.map(function (r, i) {
        return '<div class="rhythms-tidy_row" data-row="' + r[0] + '"><div class="rhythms-tidy_label"><span>' + r[1] + '</span>' +
          '<button type="button" class="rhythms-tidy_info" aria-label="About ' + r[1] + '" aria-describedby="rhythms-tidy-tip-' + i + '">' + INFO + '</button>' +
          '<span class="rhythms-tidy_tip" role="tooltip" id="rhythms-tidy-tip-' + i + '">' + r[2] + '</span></div>' +
          '<div class="rhythms-tidy_strip" role="group" aria-label="' + r[1] + '">' + (i ? '' :
            '<span class="rhythms-tidy_fixed" title="' + NAMES.cc + STAYS + '">' + icon('cc') + '</span>' +
            '<span class="rhythms-tidy_fixed is-clock" title="Clock' + STAYS + '">' + clock() + '</span>') + '</div></div>';
      }).join('') + '<i class="rhythms-tidy_line"></i></div>' +
      '<span class="rhythms-tidy_sr" id="rhythms-tidy-keys">Space picks it up, the arrow keys move it, Space drops it.</span>' +
      '<span class="rhythms-tidy_sr" aria-live="polite"></span></div></div></div>' +
      '<div class="rhythms-tidy_toast" aria-hidden="true">' + icon('star') + '<div><b>Tidy menu bar</b><span>' + REFUSED + '</span></div>' +
      '<button type="button" tabindex="-1">' + CROSS + '</button><i></i></div></div>' +
      '<div class="rhythms-tidy_hint">Hold an icon to move it</div>';
    var card = demo.querySelector('.rhythms-tidy_card'), win = demo.querySelector('.rhythms-tidy_win');
    var itemsEl = demo.querySelector('.rhythms-tidy_items'), sw = demo.querySelector('.rhythms-tidy_switch');
    var rowsEl = demo.querySelector('.rhythms-tidy_rows'), line = demo.querySelector('.rhythms-tidy_line');
    var live = demo.querySelector('[aria-live]'), toast = demo.querySelector('.rhythms-tidy_toast');
    var rowEls = {}, strips = {};
    ROWS.forEach(function (r) { rowEls[r[0]] = rowsEl.querySelector('[data-row="' + r[0] + '"]'); strips[r[0]] = rowEls[r[0]].querySelector('.rhythms-tidy_strip'); });
    var rowOf = function (n) { return place.visible.indexOf(n) > -1 ? 'visible' : place.hidden.indexOf(n) > -1 ? 'hidden' : 'never'; };
    var say = function (text) { live.textContent = text; };
    // An icon slides to its new place from where it was (the app's Motion.out(0.45))
    function glide(el, dx, dy) {
      if (reduce || !el.animate || (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5)) return;
      el._glide = el.animate([{ transform: 'translate(' + dx + 'px,' + dy + 'px)' }, { transform: 'translate(0,0)' }], { duration: 450, easing: 'cubic-bezier(.33,1,.68,1)' });
    }
    // One node per icon in the bar, kept, so a move slides instead of jumping. The ··· is Rhythms' own: three small
    // squares, filled while icons are tucked away, open while they show
    var nodes = {};
    ALL.concat(['dots']).forEach(function (n) {
      var el = document.createElement(n === 'dots' ? 'button' : 'div');
      el.className = 'rhythms-tidy_item' + (n === 'star' ? ' is-star' : '') + (n === 'dots' ? ' is-dots' : '');
      el.innerHTML = n === 'dots' ? '<svg viewBox="0 0 15.5 3.5" fill="currentColor" stroke="currentColor" aria-hidden="true"><rect x=".5" y=".5" width="2.5" height="2.5"/><rect x="6.5" y=".5" width="2.5" height="2.5"/><rect x="12.5" y=".5" width="2.5" height="2.5"/></svg>' : icon(n);
      if (n === 'dots') { el.type = 'button'; el.setAttribute('aria-label', 'Show the hidden icons'); el.setAttribute('aria-pressed', 'false'); }
      else { el.title = NAMES[n]; el.setAttribute('aria-hidden', 'true'); }
      nodes[n] = el;
    });
    var dots = nodes.dots;
    place.never.concat(place.hidden, ['dots'], place.visible).forEach(function (n) { itemsEl.appendChild(nodes[n]); });
    // The same icons in the rows: buttons you can pick up
    var chips = {};
    ALL.forEach(function (n) {
      var el = document.createElement('button');
      el.type = 'button';
      el.className = 'rhythms-tidy_chip';
      el.setAttribute('data-chip', n);
      el.setAttribute('aria-label', NAMES[n]);
      el.setAttribute('aria-describedby', 'rhythms-tidy-keys');
      el.title = NAMES[n];
      el.tabIndex = n === 'star' ? 0 : -1;
      el.innerHTML = icon(n);
      chips[n] = el;
    });
    var movers = [], settle = 0;   // icons whose place in the bar has yet to follow their row
    function paintBar() {
      // Left to right like the real bar: Always hidden, Hidden, the ···, Visible. The same order on and off: only
      // a move between the rows moves an icon
      var order = place.never.concat(place.hidden, ['dots'], place.visible), shown = {};
      order.forEach(function (n) {
        shown[n] = n === 'dots' ? on : !on || place.visible.indexOf(n) > -1 || (reveal >= 1 && place.hidden.indexOf(n) > -1) || (reveal >= 2 && place.never.indexOf(n) > -1);
      });
      // An icon that changed rows takes its new place in the bar: unseen while it's folded away, gliding when it shows
      // before and after. One on its way out folds away where it is first and changes place after.
      if (movers.length) {
        var wait = movers.filter(function (n) { return nodes[n].offsetWidth > 0 && !shown[n]; });
        var go = movers.filter(function (n) { return wait.indexOf(n) < 0; });
        if (go.length) {
          var first = {};
          order.forEach(function (n) { first[n] = nodes[n].getBoundingClientRect().left; });
          go.forEach(function (n) {
            var i = order.indexOf(n) + 1;
            while (i < order.length && wait.indexOf(order[i]) > -1) i++;
            var before = i < order.length ? nodes[order[i]] : null;
            if (nodes[n].nextSibling !== before) itemsEl.insertBefore(nodes[n], before);
          });
          order.forEach(function (n) {
            var el = nodes[n];
            if (el._glide) el._glide.cancel();
            if (el.offsetWidth) glide(el, first[n] - el.getBoundingClientRect().left, 0);
          });
        }
        movers = wait;
        clearTimeout(settle);
        if (wait.length) settle = setTimeout(paintBar, 700);
      }
      var changing = [];
      order.forEach(function (n) {
        if (nodes[n].classList.contains('is-gone') === shown[n]) changing.push(n);
        nodes[n].classList.toggle('is-gone', !shown[n]);
      });
      // One after another, starting next to the ··· (folding away) or at the far end (coming back)
      var gap = reduce ? 0 : 0.045;
      changing.slice().reverse().forEach(function (n, i) {
        var el = nodes[n], k = el.classList.contains('is-gone') ? i : changing.length - 1 - i;
        el.style.transitionDelay = (k * gap).toFixed(3) + 's';
      });
      dots.classList.toggle('is-open', reveal > 0);
      dots.setAttribute('aria-pressed', reveal > 0 ? 'true' : 'false');
      dots.tabIndex = on ? 0 : -1;
    }
    // The rows follow `place`. Icons glide to where they now belong; `held` is the one just let go, which starts
    // where the hand left it
    function paintRows(held) {
      var first = {};
      ALL.forEach(function (n) { if (chips[n].parentNode) first[n] = chips[n].getBoundingClientRect(); });
      if (held) first[held.name] = held.rect;
      ROWS.forEach(function (r) {
        var strip = strips[r[0]];
        place[r[0]].forEach(function (n, i) { if (strip.children[i] !== chips[n]) strip.insertBefore(chips[n], strip.children[i] || null); });
      });
      ALL.forEach(function (n) {
        var el = chips[n], a = first[n];
        if (el._glide) el._glide.cancel();
        if (!a) return;
        var b = el.getBoundingClientRect();
        glide(el, a.left - b.left, a.top - b.top);
      });
    }
    // Rhythms' own star may hide, but not in Always hidden: the app says no with a note (MenuBarLayout.move)
    var noteTimer = 0;
    function refuse() {
      toast.classList.remove('is-on');
      void toast.offsetWidth;
      toast.classList.add('is-on');
      clearTimeout(noteTimer);
      noteTimer = setTimeout(function () { toast.classList.remove('is-on'); }, 10000);
      say(REFUSED);
    }
    toast.querySelector('button').addEventListener('click', function () { toast.classList.remove('is-on'); });
    // Puts the icon in a row, before the icon now at `index` (counted from the left); the bar follows
    function moveTo(name, to, index, held) {
      var row = place[to].filter(function (n) { return n !== name; });
      index = Math.max(0, Math.min(index, row.length));
      var stays = name === 'star' && to === 'never';
      if (stays) refuse();
      if (stays || (rowOf(name) === to && place[to].indexOf(name) === index)) { paintRows(held); return false; }
      ROWS.forEach(function (r) { place[r[0]] = place[r[0]].filter(function (n) { return n !== name; }); });
      row.splice(index, 0, name);
      place[to] = row;
      if (movers.indexOf(name) < 0) movers.push(name);
      paintRows(held);
      paintBar();
      return true;
    }
    // The ⓘ beside each row's name: its line shows right away on hover, on focus, or on a tap
    var openTip = null, lastPointer = 'mouse';
    function tip(btn, show) {
      [openTip, btn].forEach(function (el) {
        if (!el) return;
        el.classList.toggle('is-open', el === btn && show);
        el.closest('.rhythms-tidy_row').classList.toggle('is-tipped', el === btn && show);   // its line opens over the row below
      });
      openTip = show ? btn : null;
    }
    [].forEach.call(rowsEl.querySelectorAll('.rhythms-tidy_info'), function (btn) {
      btn.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse' && !drag) tip(btn, true); });
      btn.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') tip(btn, false); });
      btn.addEventListener('focus', function () { var keys = false; try { keys = btn.matches(':focus-visible'); } catch (err) {} if (keys) tip(btn, true); });
      btn.addEventListener('blur', function () { tip(btn, false); });
      btn.addEventListener('keydown', function (e) { if (e.key === 'Escape') tip(btn, false); });
      btn.addEventListener('click', function (e) { tip(btn, lastPointer === 'mouse' || !e.detail ? true : !btn.classList.contains('is-open')); });
    });
    document.addEventListener('pointerdown', function (e) {
      lastPointer = e.pointerType || 'mouse';
      if (openTip && !openTip.contains(e.target)) tip(openTip, false);
    });
    function setOn(v) {
      on = v; reveal = 0; pinned = false;
      sw.setAttribute('aria-checked', v ? 'true' : 'false');
      rowsEl.classList.toggle('is-off', !on);
      if (on) rowsEl.removeAttribute('inert'); else rowsEl.setAttribute('inert', '');
      if (!on) { release(null, true); endCarry(); tip(null, false); toast.classList.remove('is-on'); }
      paintBar();
    }
    sw.addEventListener('click', function () { setOn(!on); });
    // Reveal, as the app does it: pointing at the ··· or where the hidden icons show brings them out (⌥ adds Always
    // hidden) until the pointer moves away; a click keeps them out until the next click
    var leave = 0, inZone = false, hushed = false;
    var bar = demo.querySelector('.rhythms-tidy_bar');
    function show(level) { if (reveal !== level) { reveal = level; paintBar(); } }
    function away() {
      inZone = false; hushed = false;
      if (!reveal || leave) return;
      leave = setTimeout(function () { leave = 0; pinned = false; show(0); }, pinned ? 15000 : 300);
    }
    bar.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse' || !on) return;
      var d = dots.getBoundingClientRect(), left = d.left - place.hidden.length * d.width;
      if (reveal) place.hidden.concat(reveal > 1 ? place.never : []).forEach(function (n) { var r = nodes[n].getBoundingClientRect(); if (r.width) left = Math.min(left, r.left); });
      if (e.clientX < left - 4 || e.clientX > d.right + 2) return away();
      inZone = true;
      clearTimeout(leave); leave = 0;
      if (!hushed && (e.altKey ? 2 : 1) > reveal) show(e.altKey ? 2 : 1);
    });
    bar.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') away(); });
    window.addEventListener('keydown', function (e) { if (e.key === 'Alt' && inZone && on && !hushed && reveal < 2) show(2); });
    dots.addEventListener('click', function (e) {
      if (!on) return;
      clearTimeout(leave); leave = 0;
      if (reveal && (pinned || lastPointer === 'mouse') && e.altKey === (reveal === 2)) { pinned = false; hushed = true; show(0); }
      else { pinned = true; show(e.altKey ? 2 : 1); }
    });
    // On a phone there's no pointing: a tap anywhere on the piece of desktop above the window does what the ··· does
    card.addEventListener('click', function (e) {
      if (lastPointer === 'mouse' || !on || win.contains(e.target) || toast.contains(e.target) || dots.contains(e.target)) return;
      dots.click();
    });
    // Dragging between the rows, as in the app (MenuBarDrag): the icon rides on a small card just above the hand, its
    // own place fades, the row under the hand draws a ring and a line shows where it will land. A mouse picks up after
    // a few pixels. A finger picks up after a short hold, or by dragging sideways: a swipe up or down that starts on an
    // icon scrolls the page as anywhere else.
    var drag = null, raf = 0, html = document.documentElement;
    function target(x, y) {
      var hit = null;
      ROWS.forEach(function (r) { var b = strips[r[0]].getBoundingClientRect(); if (x >= b.left - 12 && x <= b.right + 12 && y >= b.top - 14 && y <= b.bottom + 14) hit = r[0]; });
      return hit;
    }
    function follow() {
      raf = 0;
      if (!drag || !drag.lifted) return;
      drag.ghost.style.transform = 'translate(' + (drag.x + 4) + 'px,' + (drag.y - (drag.touch ? 40 : 14)) + 'px)';
      var to = target(drag.x, drag.y);
      if (to !== drag.to) { drag.to = to; ROWS.forEach(function (r) { rowEls[r[0]].classList.toggle('is-over', r[0] === to); }); }
      if (!to) { line.classList.remove('is-on'); return; }
      // It lands before the first other icon whose middle is right of the hand
      var others = place[to].filter(function (n) { return n !== drag.name; }), index = 0, s = strips[to].getBoundingClientRect(), at = s.right - 14, mid = s.top + s.height / 2, b;
      others.forEach(function (n) { var c = chips[n].getBoundingClientRect(); if (c.left + c.width / 2 < drag.x) index++; });
      if (index < others.length) { b = chips[others[index]].getBoundingClientRect(); at = b.left - 1; mid = b.top + b.height / 2; }
      else if (others.length) { b = chips[others[others.length - 1]].getBoundingClientRect(); at = b.right + 1; mid = b.top + b.height / 2; }
      drag.index = index;
      var base = rowsEl.getBoundingClientRect();
      line.style.transform = 'translate(' + (at - base.left - 1) + 'px,' + (mid - base.top - 12) + 'px)';
      line.className = 'rhythms-tidy_line is-on' + (to === 'visible' ? ' is-white' : '');
    }
    function lift() {
      clearTimeout(drag.timer);
      drag.lifted = true;
      drag.ghost = document.createElement('div');
      drag.ghost.className = 'rhythms-tidy_ghost';
      drag.ghost.innerHTML = drag.chip.innerHTML;
      document.body.appendChild(drag.ghost);
      drag.chip.classList.add('is-lifted');
      html.classList.add('rhythms-tidy-grab');
      try { drag.chip.setPointerCapture(drag.id); } catch (err) {}
      tip(null, false);
      endCarry();
      follow();
    }
    function release(e, cancelled) {
      if (!drag || (e && e.pointerId !== drag.id)) return;
      var d = drag;
      drag = null;
      clearTimeout(d.timer);
      if (!d.lifted) return;
      var rect = d.ghost.getBoundingClientRect(), ghost = d.ghost;
      ghost.classList.add('is-gone');
      setTimeout(function () { ghost.remove(); }, 220);
      d.chip.classList.remove('is-lifted');
      html.classList.remove('rhythms-tidy-grab');
      ROWS.forEach(function (r) { rowEls[r[0]].classList.remove('is-over'); });
      line.classList.remove('is-on');
      if (cancelled || !d.to) paintRows({ name: d.name, rect: rect });
      else moveTo(d.name, d.to, d.index, { name: d.name, rect: rect });
    }
    rowsEl.addEventListener('pointerdown', function (e) {
      var chip = e.target.closest('[data-chip]');
      if (!chip || !on || drag || (e.pointerType === 'mouse' && e.button !== 0)) return;
      drag = { name: chip.getAttribute('data-chip'), chip: chip, id: e.pointerId, touch: e.pointerType !== 'mouse', x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, lifted: false, to: null, index: 0 };
      if (drag.touch) drag.timer = setTimeout(function () { if (drag && !drag.lifted) lift(); }, 250);
      else e.preventDefault();   // no text selection while the mouse drags
    });
    window.addEventListener('pointermove', function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      drag.x = e.clientX; drag.y = e.clientY;
      if (!drag.lifted) {
        var dx = Math.abs(e.clientX - drag.x0), dy = Math.abs(e.clientY - drag.y0);
        if (!drag.touch) { if (dx + dy <= 2) return; lift(); }
        else if (dx > 8 && dx > dy * 1.5) lift();
        else if (dx > 8 || dy > 8) { clearTimeout(drag.timer); drag = null; }   // a swipe: the page scrolls
        return;
      }
      if (!raf) raf = requestAnimationFrame(follow);
    });
    window.addEventListener('pointerup', function (e) { release(e); });
    window.addEventListener('pointercancel', function (e) { release(e, true); });
    window.addEventListener('blur', function () { release(null, true); });
    // Once a finger carries an icon the page stays put; before that, the swipe is the page's
    rowsEl.addEventListener('touchmove', function (e) { if (drag && drag.lifted && e.cancelable) e.preventDefault(); }, { passive: false });
    rowsEl.addEventListener('contextmenu', function (e) { if (drag) e.preventDefault(); });
    // By keyboard: the arrows walk the icons (one tab stop for all of them); Space or Enter picks one up, the arrows
    // then move it, Space or Enter drops it and Escape puts it back
    var carry = null, busy = false;
    function endCarry() {
      if (!carry) return;
      chips[carry.name].classList.remove('is-carried');
      ROWS.forEach(function (r) { rowEls[r[0]].classList.remove('is-over'); });
      carry = null;
    }
    function point(n) {
      ALL.forEach(function (m) { chips[m].tabIndex = m === n ? 0 : -1; });
      busy = true;
      chips[n].focus({ preventScroll: true });
      busy = false;
    }
    // The place in a row nearest to where the icon is now: before the first icon whose middle is right of its own
    function near(name, to) {
      var c = chips[name].getBoundingClientRect(), x = c.left + c.width / 2, index = 0;
      place[to].forEach(function (n) { var b = chips[n].getBoundingClientRect(); if (n !== name && b.left + b.width / 2 < x) index++; });
      return index;
    }
    rowsEl.addEventListener('focusin', function (e) {
      var chip = e.target.closest('[data-chip]');
      if (chip) ALL.forEach(function (m) { chips[m].tabIndex = chips[m] === chip ? 0 : -1; });
    });
    rowsEl.addEventListener('focusout', function (e) { if (carry && !busy && e.target === chips[carry.name]) endCarry(); });
    rowsEl.addEventListener('keydown', function (e) {
      var chip = e.target.closest('[data-chip]');
      if (!chip || !on || drag) return;
      var name = chip.getAttribute('data-chip'), row = rowOf(name), i = place[row].indexOf(name), k = e.key;
      var at = row === 'visible' ? 0 : row === 'hidden' ? 1 : 2;
      if (k === ' ' || k === 'Enter') {
        e.preventDefault();
        if (carry) { endCarry(); say(NAMES[name] + ' dropped in ' + LABEL[row] + '.'); return; }
        carry = { name: name, row: row, index: i };
        chip.classList.add('is-carried');
        rowEls[row].classList.add('is-over');
        say(NAMES[name] + ' picked up. Arrow keys move it, Space drops it, Escape puts it back.');
        return;
      }
      if (k === 'Escape') {
        if (!carry) return;
        e.preventDefault();
        var back = carry;
        endCarry();
        busy = true; moveTo(name, back.row, back.index); busy = false;
        point(name);
        say(NAMES[name] + ' back in ' + LABEL[back.row] + '.');
        return;
      }
      var dx = k === 'ArrowLeft' ? -1 : k === 'ArrowRight' ? 1 : 0, dy = k === 'ArrowUp' ? -1 : k === 'ArrowDown' ? 1 : 0;
      if (!dx && !dy) return;
      e.preventDefault();
      if (!carry) {
        // Walk: along the row, or to the nearest icon in the next row that has any
        var next = dx ? place[row][i + dx] : null;
        for (var j = at + dy; !dx && !next && ROWS[j]; j += dy) { var r = place[ROWS[j][0]]; if (r.length) next = r[Math.min(near(name, ROWS[j][0]), r.length - 1)]; }
        if (next) point(next);
        return;
      }
      var to = dx ? row : ROWS[at + dy] && ROWS[at + dy][0];
      if (!to || (dx && (i + dx < 0 || i + dx >= place[row].length))) return;
      busy = true;
      var moved = moveTo(name, to, dx ? i + dx : near(name, to));
      busy = false;
      point(name);
      if (!moved) return;
      ROWS.forEach(function (r) { rowEls[r[0]].classList.toggle('is-over', r[0] === to); });
      say(NAMES[name] + ': ' + LABEL[to] + ', ' + (place[to].indexOf(name) + 1) + ' of ' + place[to].length + '.');
    });
    // Off at first: the full, busy bar. Each time it comes into view, Activate turns on by itself and the bar
    // tidies up; out of view it's off again, so coming back plays it again (Rim, 4 Dec). The rows keep how
    // they were arranged.
    paintRows();
    setOn(false);
    if ('IntersectionObserver' in window && !reduce) {
      var auto = 0;
      new IntersectionObserver(function (es) {
        clearTimeout(auto);
        if (es[0].intersectionRatio >= 0.45) auto = setTimeout(function () { if (!on) setOn(true); }, 1100);
        else if (!es[0].isIntersecting) {
          if (on && !drag) setOn(false);
          [].forEach.call(demo.querySelectorAll('.rhythms-tidy_clock,.rhythms-tidy_fixed.is-clock'), function (el) { el.innerHTML = clock(); });
        }
      }, { threshold: [0, 0.45] }).observe(demo);
    } else setOn(true);
  }

  // =========================================================
  // RHYTHMS BLOCK PAGE — the page a closed site turns into, as the app serves it (BlockServer), on the
  // Rhythms sales page (Rim, 30 Nov: the fake browser around it looked worse than the real thing). The
  // Keeper turns an eighth every 6 s (the ring one way, the star back), the closed site changes now and
  // then, and Close page "closes the tab": the page goes and the next closed site comes in.
  // =========================================================
  function dfsRhythmsBlockPage() {
    var bp = document.querySelector('[data-rhythms-blockpage]');
    if (!bp) return;
    var q = function (s) { return bp.querySelector(s); };
    var gs = window.gsap, reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var mark = q('[data-bp-mark]'), main = q('[data-bp-main]'), msg = q('[data-bp-message]'), tag = q('[data-bp-tag]');
    mark.innerHTML = '<svg viewBox="0 0 32 32" aria-hidden="true">' +
      '<path class="rhythms-bp_outer" d="M21.127 5.125H26.873V10.876L26.874 10.875L32 16.001L26.874 21.126L26.873 21.125V26.8691H21.126L21.127 26.8701L16.001 31.9961L10.875 26.8701L10.876 26.8691H5.12598V21.126L0 16.001L5.12598 10.875V5.125H10.875L16.001 0L21.127 5.125Z"/>' +
      '<path class="rhythms-bp_inner" d="M12.375 12.374H6.625L10.252 16.001L6.63184 19.6201H12.375V25.3701L16.001 21.7451L19.624 25.3672V19.6201H25.3682L21.748 16.001L25.375 12.374H19.624V6.62793L16.001 10.251L12.375 6.625V12.374Z"/></svg>';
    var icons = q('[data-bp-icons]');
    if (icons) {
      var x = '<svg xmlns="http://www.w3.org/2000/svg" width="100%" viewBox="0 0 10 10" fill="none" aria-hidden="true" data-button-anim-target class="btn-icon-icon__arrow"><path d="M2 2L8 8M8 2L2 8" stroke="currentColor" stroke-width="1.4" stroke-linecap="square"></path></svg>';
      icons.innerHTML = x + x + x;
    }
    // The sites of the rhythm that runs at the hour the app window at the top of the page shows (Wed 21:47:
    // Evenings, 21:30–07:00), read from that window like the toast does, so a change made there carries through
    var SITES = ['YouTube', 'Instagram', 'Netflix', 'Reddit', 'TikTok'];
    var index = 0, seen = false, busy = false, timer = null;
    function paint() {
      var list = (window.dfsRhythms && window.dfsRhythms.sitesOf('Evenings')) || [];
      if (!list.length) list = SITES;
      msg.textContent = list[index % list.length] + ' is resting until tomorrow 07:00.';
      tag.textContent = 'Blocked by your “Evenings” rhythm';
    }
    paint();
    // Close page is a link in Webflow (href="#") that does a button's job: announced as one, Space works too,
    // and it never jumps to the top of the page. Without motion the next closed site simply shows.
    var closeLink = q('[data-bp-close]');
    closeLink.setAttribute('role', 'button');
    closeLink.addEventListener('keydown', function (e) { if (e.key === ' ') { e.preventDefault(); closeLink.click(); } });
    closeLink.addEventListener('click', function (e) { e.preventDefault(); if (reduce || !gs) { index++; paint(); } });
    if (reduce || !gs) return;
    // The Keeper (BlockPage's script): 4 s in, then every 6 s
    var outer = q('.rhythms-bp_outer'), inner = q('.rhythms-bp_inner'), turn = 0;
    setTimeout(function tick() {
      if (seen && !document.hidden) { turn += 45; outer.style.transform = 'rotate(' + turn + 'deg)'; inner.style.transform = 'rotate(' + (-turn) + 'deg)'; }
      setTimeout(tick, 6000);
    }, 4000);
    function next() {
      if (busy) return;
      busy = true;
      index++;
      gs.timeline({ onComplete: function () { busy = false; } })
        .to([msg, tag], { autoAlpha: 0, y: -6, filter: 'blur(4px)', duration: 0.35, ease: 'power2.in', stagger: 0.05 })
        .add(paint)
        .fromTo([msg, tag], { autoAlpha: 0, y: 6, filter: 'blur(4px)' }, { autoAlpha: 1, y: 0, filter: 'blur(0px)', duration: 0.6, ease: 'expo.out', stagger: 0.06, clearProps: 'filter,transform', immediateRender: false }); // not rendered up front, or the words vanish before they can fade out
    }
    function schedule() { clearTimeout(timer); if (seen) timer = setTimeout(function () { next(); schedule(); }, 5000); }
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { seen = es[0].isIntersecting; schedule(); }, { threshold: 0.3 }).observe(bp);
    // Close page: the tab goes; a moment later the next closed site, as if you'd tried it
    q('[data-bp-close]').addEventListener('click', function (e) {
      e.preventDefault();
      if (busy) return;
      busy = true;
      clearTimeout(timer);
      gs.timeline({ onComplete: function () { busy = false; schedule(); } })
        .to(main, { autoAlpha: 0, scale: 0.98, duration: 0.4, ease: 'power2.in' })
        .add(function () { index++; paint(); }, '+=0.35')
        .fromTo(main, { autoAlpha: 0, y: 14, scale: 1 }, { autoAlpha: 1, y: 0, duration: 0.7, ease: 'power2.out', clearProps: 'transform', immediateRender: false });
    });
  }

  function dfsRhythmsApp() {
    var app = document.querySelector('[data-rhythms-app]');
    if (!app) return;
    // A screen reader hears one picture with a description. The window is a mouse demo: none of its
    // controls can be reached by keyboard, and read out one by one they were a run of loose words.
    var shell = app.closest('.rhythms-window');
    if (shell && !shell.querySelector('a[href], button, input, textarea, [tabindex]:not([tabindex="-1"])')) {
      shell.setAttribute('role', 'img');
      app.addEventListener('pointerdown', function () { if (shell.getAttribute('role') === 'img') shell.setAttribute('role', 'group'); }, { once: true });   // opened by mouse, its editor has controls a keyboard reaches
      shell.setAttribute('aria-label', 'The Rhythms app, as a live demo: a list of rhythms, such as Deep work on weekdays from 09:00 to 12:30 and Evenings every day from 21:30 to 07:00, each with the sites and apps it closes.');
    }
    var $ = function (s, el) { return (el || app).querySelector(s); };
    var $$ = function (s, el) { return [].slice.call((el || app).querySelectorAll(s)); };
    var gs = window.gsap;
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var W = 928;
    function make(tag, cls, html) {
      var el = document.createElement(tag);
      if (cls) el.className = cls;
      if (html != null) el.innerHTML = html;
      return el;
    }
    function shake(el) {
      if (!gs || reduce || !el) return;
      gs.fromTo(el, { x: 0 }, { x: 0, duration: 0.4, keyframes: { x: [-5, 5, -3, 3, 0] }, ease: 'power2.out' });
    }
    var copy = function (o) { return JSON.parse(JSON.stringify(o)); };
    var changed = function () { window.dispatchEvent(new Event('dfs-rhythms-change')); };

    // Scale the 928px-wide window to whatever width it gets. On a phone the frame shows only the window's left
    // part, at a size you can read: styles.css says how many of the 928 px go across it (--rhythms-app-fit)
    var frame = app.parentNode;
    function fit() { app.style.transform = 'scale(' + (frame.clientWidth / (parseFloat(getComputedStyle(frame).getPropertyValue('--rhythms-app-fit')) || W)) + ')'; }
    fit();
    if ('ResizeObserver' in window) new ResizeObserver(fit).observe(frame);
    var shot = document.querySelector('.rhythms-window_image');
    if (shot) shot.classList.add('is-replaced');

    // ---------- icons ----------
    var svg = function (w, inner, extra) {
      return '<svg viewBox="0 0 24 24" width="' + w + '" height="' + w + '" fill="none" stroke="currentColor" stroke-width="1.6" ' +
        'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"' + (extra || '') + '>' + inner + '</svg>';
    };
    var pixels = function (rects) {
      return '<svg viewBox="0 0 9 9" width="11.25" height="11.25" fill="currentColor" shape-rendering="crispEdges" aria-hidden="true">' +
        rects.map(function (r) { return '<rect x="' + r[0] + '" y="' + r[1] + '" width="' + r[2] + '" height="' + r[3] + '"/>'; }).join('') + '</svg>';
    };
    var lockIcon = function (lock) { var el = $('[data-app-lock="' + lock + '"] .rhythms-app_lock-icon'); return el ? el.innerHTML : ''; };
    var ICON = {
      none: lockIcon('none'), type: lockIcon('type'), sealed: lockIcon('sealed'),
      x: svg(11, '<path d="M6 6l12 12M18 6 6 18"/>'),
      back: svg(12, '<path d="M19 12H5M11 6l-6 6 6 6"/>'),
      plus: svg(14, '<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>'),
      added: '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="currentColor"/>' +
        '<path d="M7.5 12.5l3 3 6-6.5" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
      check: svg(10, '<path d="M5 12.5l4.5 4.5L19 7.5"/>', ' stroke-width="3.2"'),
      // Settings: eight teeth and a ring, drawn after the app's gearshape symbol
      gear: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" aria-hidden="true">' +
        '<path d="M10.57 1.14A10.95 10.95 0 0 1 13.43 1.14L14.62 4.18A8.25 8.25 0 0 1 15.68 4.62L18.67 3.31A10.95 10.95 0 0 1 20.69 5.33L19.38 8.32A8.25 8.25 0 0 1 19.82 9.38L22.86 10.57A10.95 10.95 0 0 1 22.86 13.43L19.82 14.62A8.25 8.25 0 0 1 19.38 15.68L20.69 18.67A10.95 10.95 0 0 1 18.67 20.69L15.68 19.38A8.25 8.25 0 0 1 14.62 19.82L13.43 22.86A10.95 10.95 0 0 1 10.57 22.86L9.38 19.82A8.25 8.25 0 0 1 8.32 19.38L5.33 20.69A10.95 10.95 0 0 1 3.31 18.67L4.62 15.68A8.25 8.25 0 0 1 4.18 14.62L1.14 13.43A10.95 10.95 0 0 1 1.14 10.57L4.18 9.38A8.25 8.25 0 0 1 4.62 8.32L3.31 5.33A10.95 10.95 0 0 1 5.33 3.31L8.32 4.62A8.25 8.25 0 0 1 9.38 4.18Z"/>' +
        '<circle cx="12" cy="12" r="3.4"/></svg>',
      // Light and dark mode: the app's pixel moon and sun (PixelIcon, a 9 × 9 grid, same as the site's switch)
      moon: pixels([[3, 0, 4, 1], [1, 1, 4, 1], [1, 2, 3, 1], [0, 3, 3, 3], [1, 6, 3, 1], [1, 7, 4, 1], [3, 8, 4, 1]]),
      sun: pixels([[4, 0, 1, 1], [1, 1, 1, 1], [7, 1, 1, 1], [3, 2, 3, 1], [2, 3, 5, 3], [0, 4, 1, 1], [8, 4, 1, 1],
        [3, 6, 3, 1], [1, 7, 1, 1], [7, 7, 1, 1], [4, 8, 1, 1]]),
      chat: svg(12, '<path d="M4 4.5h10a2 2 0 0 1 2 2V12a2 2 0 0 1-2 2H9l-3.5 3v-3H4a2 2 0 0 1-2-2V6.5a2 2 0 0 1 2-2z"/><path d="M19 9h1a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-1.5v3L15 18h-3a2 2 0 0 1-2-1.6"/>'),
      // The two kinds, after the app's calendar and hourglass symbols
      calendar: svg(13, '<rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 9.5h17M8 3v4M16 3v4"/><path d="M8 13h.01M12 13h.01M16 13h.01M8 16.5h.01M12 16.5h.01M16 16.5h.01" stroke-width="2.2"/>'),
      hourglass: svg(13, '<path d="M6.5 3h11M6.5 21h11M7.5 3v2.5a4.5 4.5 0 0 0 2 3.7L12 11l2.5-1.8a4.5 4.5 0 0 0 2-3.7V3M7.5 21v-2.5a4.5 4.5 0 0 1 2-3.7L12 13l2.5 1.8a4.5 4.5 0 0 1 2 3.7V21"/><path d="M9.5 18.5h5" stroke-width="2"/>'),
      minus: svg(12, '<path d="M6 12h12"/>'),
      add: svg(12, '<path d="M12 6v12M6 12h12"/>'),
      // Start over: the pixel ↺, a ring with its arrow in the top-left corner (PixelIcon.startOver)
      startOver: pixels([[0, 0, 1, 4], [3, 0, 3, 1], [2, 1, 1, 1], [6, 1, 1, 1], [1, 2, 1, 1], [7, 2, 1, 1], [1, 3, 3, 1],
        [8, 3, 1, 3], [0, 5, 1, 1], [1, 6, 1, 1], [7, 6, 1, 1], [2, 7, 1, 1], [6, 7, 1, 1], [3, 8, 3, 1]]),
      // Rim's pixel heart (BetaCorner), 7 × 6
      heart: '<svg viewBox="0 0 7 6" width="10.5" height="9" fill="currentColor" shape-rendering="crispEdges" aria-hidden="true">' +
        '<path d="M1 0h2v1H1zM4 0h2v1H4zM0 1h7v2H0zM1 3h5v1H1zM2 4h3v1H2zM3 5h1v1H3z"/></svg>'
    };
    // Button words whose letters roll up one by one on hover, like the app's RollingText (and the site's buttons)
    function roll(el, text) {
      if (el.getAttribute('data-roll') === text) return;
      el.setAttribute('data-roll', text);
      el.classList.add('has-roll');
      el.innerHTML = '<span class="rhythms-roll" aria-hidden="true">' + text.split('').map(function (c, i) {
        return '<b style="transition-delay:' + (i / 100).toFixed(2) + 's">' + (c === ' ' ? '&nbsp;' : c) + '</b>';
      }).join('') + '</span>';
      // its words for screen readers: a label where the element may carry one (a button), hidden text otherwise
      if (el.matches('button, a[href], [role]')) el.setAttribute('aria-label', text);
      else el.insertAdjacentHTML('beforeend', '<span class="rhythms-sr">' + text + '</span>');
    }

    // ---------- what can be closed ----------
    var ICONS = {};
    $$('.rhythms-chip', document.querySelector('.rhythms-marquee_list') || document).forEach(function (chip) {
      var name = (chip.querySelector('.rhythms-chip_name') || {}).textContent, img = chip.querySelector('img');
      if (name && img) ICONS[name.trim()] = img.getAttribute('src');
    });
    // The app's Catalog: each name and the domain shown under it ('' = only a Mac app)
    var DOMAIN = {
      'Instagram': 'instagram.com', 'Facebook': 'facebook.com', 'TikTok': 'tiktok.com', 'X (Twitter)': 'x.com',
      'Reddit': 'reddit.com', 'LinkedIn': 'linkedin.com', 'Pinterest': 'pinterest.com', 'Snapchat': 'snapchat.com',
      'Threads': 'threads.net', 'Bluesky': 'bsky.app', 'Tumblr': 'tumblr.com',
      'YouTube': 'youtube.com', 'Netflix': 'netflix.com', 'Hulu': 'hulu.com', 'Max': 'max.com', 'Disney+': 'disneyplus.com',
      'Prime Video': 'primevideo.com', 'Peacock': 'peacocktv.com', 'Paramount+': 'paramountplus.com', 'Twitch': 'twitch.tv',
      'CNN': 'cnn.com', 'Fox News': 'foxnews.com', 'The New York Times': 'nytimes.com', 'The Washington Post': 'washingtonpost.com',
      'The Wall Street Journal': 'wsj.com', 'NBC News': 'nbcnews.com', 'CBS News': 'cbsnews.com', 'ABC News': 'abcnews.go.com',
      'NPR': 'npr.org', 'USA Today': 'usatoday.com', 'Yahoo News': 'news.yahoo.com', 'ESPN': 'espn.com',
      'Amazon': 'amazon.com', 'eBay': 'ebay.com', 'Etsy': 'etsy.com', 'Walmart': 'walmart.com', 'Target': 'target.com',
      'Temu': 'temu.com', 'Shein': 'shein.com', 'AliExpress': 'aliexpress.com', 'Best Buy': 'bestbuy.com',
      'WhatsApp': 'web.whatsapp.com', 'Discord': 'discord.com', 'Telegram': 'web.telegram.org', 'Slack': 'app.slack.com',
      'Messenger': 'messenger.com', 'Messages': ''
    };
    var MAC_APP = { 'WhatsApp': 1, 'Discord': 1, 'Telegram': 1, 'Slack': 1, 'Messenger': 1, 'Messages': 1 };
    var GROUPS = {
      social: ['Instagram', 'Facebook', 'TikTok', 'X (Twitter)', 'Reddit', 'LinkedIn', 'Pinterest', 'Snapchat', 'Threads', 'Bluesky', 'Tumblr'],
      video: ['YouTube', 'Netflix', 'Hulu', 'Max', 'Disney+', 'Prime Video', 'Peacock', 'Paramount+', 'Twitch'],
      news: ['CNN', 'Fox News', 'The New York Times', 'The Washington Post', 'The Wall Street Journal', 'NBC News', 'CBS News', 'ABC News', 'NPR', 'USA Today', 'Yahoo News', 'ESPN'],
      shopping: ['Amazon', 'eBay', 'Etsy', 'Walmart', 'Target', 'Temu', 'Shein', 'AliExpress', 'Best Buy'],
      chat: ['WhatsApp', 'Discord', 'Telegram', 'Slack', 'Messenger', 'Messages']
    };
    // "https://www.example.com/page" → "example.com", like Catalog.customDomain
    function customDomain(q) {
      var t = q.toLowerCase().trim().replace(/^https?:\/\//, '').split('/')[0].replace(/^www\./, '');
      return /^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(t) ? t : null;
    }

    // ---------- the rhythms ----------
    // Days run Monday … Sunday. A time with the same start and end is all day.
    var EVERY = [1, 1, 1, 1, 1, 1, 1], WEEKDAYS = [1, 1, 1, 1, 1, 0, 0];
    var H = function (h, m) { return h * 60 + (m || 0); };
    var uid = 0;
    var win = function (days, from, to) { return { id: 'w' + (++uid), days: days.slice(), from: from, to: to }; };
    var blankTimes = function () { return [win(WEEKDAYS, H(9), H(17))]; };
    var saved = {
      deep: { name: 'Deep work', on: true, always: false, windows: [win(WEEKDAYS, H(9), H(12, 30))],
        sites: ['Instagram', 'YouTube', 'X (Twitter)', 'Reddit', 'CNN', 'The New York Times'], adult: false, lock: 'type', len: 300 },
      evenings: { name: 'Evenings', on: true, always: false, windows: [win(EVERY, H(21, 30), H(7))],
        sites: ['TikTok', 'YouTube', 'Instagram', 'Netflix', 'Reddit'], adult: false, lock: 'sealed', len: 0 },
      sundays: { name: 'Slow Sundays', on: true, always: false, windows: [win([0, 0, 0, 0, 0, 0, 1], 0, 0)],
        sites: ['Slack', 'Amazon', 'Temu'], adult: false, lock: 'none', len: 300 },
      // All day, every day can't be Sealed (it would never open again), so this one asks for a text
      peace: { name: 'Peace of mind', on: true, always: true, windows: blankTimes(),
        sites: [], adult: true, lock: 'type', len: 500 }
    };
    // An Hourglass: open until its time a day is used, then it rests until midnight (Hourglass.swift)
    // It stands at five minutes: the moment the app's heads-up comes, which is the note the hero opens with (Rim, 14 Dec)
    saved.shows = { name: 'Shows', on: true, always: false, windows: blankTimes(), limit: 45, days: EVERY.slice(), left: 5 * 60,
      sites: ['Netflix'], adult: false, lock: 'none', len: 300 };
    var order = ['deep', 'evenings', 'sundays', 'peace', 'shows'];
    var isLimit = function (r) { return r.limit != null; };
    // "45m", "1h", "1h 30m" (Format.duration); a countdown "32:10"
    function duration(m) { var h = Math.floor(m / 60), r = m % 60; return !h ? r + 'm' : r ? h + 'h ' + r + 'm' : h + 'h'; }
    function countdown(sec) { sec = Math.max(0, Math.ceil(sec)); var h = Math.floor(sec / 3600), m = Math.floor(sec / 60) % 60, r = sec % 60;
      return h ? h + ':' + pad(m) + ':' + pad(r) : m + ':' + pad(r); }

    // `len` is how many characters the text to type has (the app's unlockLength, 150 = a minute); 0 on a
    // Sealed rhythm means it's open around its hours
    var LOCK = {
      none: { title: 'No lock', note: 'Change it whenever you like.', len: 300,
        tip: 'Start open. Live with this rhythm for a week and you’ll know how firm it needs to be.' },
      type: { title: 'Type to unlock', note: 'Removing anything or switching it off takes a typed text first. Adding stays free.', len: 300 },
      sealed: { title: 'Sealed', note: 'Nothing can be loosened while it runs. Around it, you type first.', len: 0,
        open: 'Nothing can be loosened while it runs. Around it, it’s open.',
        tip: 'For the hours you know you’ll bargain with yourself. Decide once, on a clear day.' }
    };
    var kit = dfsRhythmsKit();   // the effort slider and typing over the text, shared with the page's own section

    var allDay = function (w) { return w.from === w.to; };
    var isAlways = function (r) { return r.always || r.windows.some(function (w) { return allDay(w) && w.days.every(Boolean); }); };
    var schedule = function (r) { return isLimit(r) ? [] : r.always ? [{ id: 'always', days: EVERY, from: 0, to: 0 }] : r.windows; };
    var closes = function (r) { return r.sites.length > 0 || r.adult; };
    var asksForText = function (r) { return r.lock === 'type' || (r.lock === 'sealed' && r.len > 0); };

    // ---------- the clock: minutes since Monday 00:00; the menu bar says Wed 21:47 ----------
    var NOW = 2 * 1440 + H(21, 47);
    var LONG = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
    var pad = function (n) { return (n < 10 ? '0' : '') + n; };
    var clock = function (m) { m = ((m % 1440) + 1440) % 1440; return pad(Math.floor(m / 60)) + ':' + pad(m % 60); };
    var dayOf = function (t) { return Math.floor(t / 1440); };
    // Day by day (the app since 3 Dec): each chosen day closes exactly what its ruler shows, so 21:30–07:00 on a
    // day is that day's evening and that day's early morning
    function winActive(w, t) {
      var d = dayOf(t) % 7, m = t % 1440;
      if (!w.days[d]) return false;
      if (allDay(w)) return true;
      return w.to > w.from ? m >= w.from && m < w.to : m >= w.from || m < w.to;
    }
    function winEnd(w, t) {
      var day0 = t - t % 1440, m = t % 1440;
      if (allDay(w) || (w.to < w.from && m >= w.from)) return day0 + 1440;
      return day0 + w.to;
    }
    var isActive = function (r) { return r.on && closes(r) && schedule(r).some(function (w) { return winActive(w, NOW); }); };
    // Sealed: shut while it runs; a Sealed Hourglass shuts once today's time is used, until 04:00
    var spent = function (r) { return isLimit(r) && r.on && !!r.days[dayOf(NOW) % 7] && r.left <= 0; };
    var frozen = function (r) { return r.lock === 'sealed' && (isLimit(r) ? spent(r) : isActive(r)); };
    // When it opens again; times that follow on from each other count as one stretch
    function endOf(r) {
      if (!isActive(r) || isAlways(r)) return null;
      var end = NOW;
      for (var i = 0; i < 14; i++) {
        var next = schedule(r).filter(function (w) { return winActive(w, end); })
          .reduce(function (a, w) { return Math.max(a, winEnd(w, end)); }, 0);
        if (next <= end) break;
        end = next;
      }
      return end;
    }
    function moment(t) {
      var gap = dayOf(t) - dayOf(NOW), c = clock(t);
      if (gap === 0) return c;
      if (gap === 1) return c === '00:00' ? 'midnight' : 'tomorrow ' + c;
      return LONG[dayOf(t) % 7] + ' ' + c;
    }
    function at(t) {
      var gap = dayOf(t) - dayOf(NOW), c = clock(t);
      if (gap === 0) return 'at ' + c;
      if (gap === 1) return 'tomorrow at ' + c;
      return LONG[dayOf(t) % 7] + ' at ' + c;
    }
    var until = function (r) { var e = endOf(r); return e == null ? 'all day, every day' : 'until ' + moment(e); };
    function nextStart(r) {
      if (!r.on || !closes(r)) return null;
      var best = null, today = NOW - NOW % 1440;
      schedule(r).forEach(function (w) {
        for (var off = 0; off <= 7; off++) {
          var d0 = today + off * 1440;
          if (!w.days[dayOf(d0) % 7]) continue;
          var start = allDay(w) ? d0 : d0 + w.from;
          if (start > NOW) { if (best == null || start < best) best = start; break; }
        }
      });
      return best;
    }

    // ---------- the panel's parts, found once ----------
    var body = $('.rhythms-app_body');
    var edit = $('.rhythms-app_edit');
    // The panel slides in and out on the app's Motion.panel (easeOutCubic, 0.55 s): the list narrows as the
    // panel comes in from the window's right edge, and widens again as it leaves (Rim, 30 Nov: it flashed)
    var listPane = $('.rhythms-app_list'), sliding = null;
    function settle() {
      if (sliding) { sliding.kill(); sliding = null; }
      if (gs) gs.set(listPane, { clearProps: 'width,paddingLeft,paddingRight' });
      edit.style.flex = '';
      body.style.overflow = '';
    }
    function slide(opening, instant, done) {
      settle();
      var wasOpen = !body.classList.contains('is-closed');
      if (wasOpen === opening) { if (done) done(); return; }
      if (instant || !gs || reduce || !ready) { body.classList.toggle('is-closed', !opening); if (done) done(); return; }
      var measure = function () {
        var c = getComputedStyle(listPane);
        return { width: listPane.offsetWidth, paddingLeft: parseFloat(c.paddingLeft), paddingRight: parseFloat(c.paddingRight) };
      };
      body.classList.remove('is-closed');
      var openState = measure(), editW = edit.offsetWidth;
      body.classList.add('is-closed');
      var closedState = measure();
      body.classList.remove('is-closed');   // the panel stays in the layout while it moves
      edit.style.flex = '0 0 ' + editW + 'px';
      body.style.overflow = 'hidden';
      gs.set(listPane, opening ? closedState : openState);
      sliding = gs.to(listPane, Object.assign({}, opening ? openState : closedState, {
        duration: 0.55, ease: 'power2.out',
        onComplete: function () { sliding = null; settle(); if (!opening) body.classList.add('is-closed'); if (done) done(); }
      }));
    }
    var scroll = $('.rhythms-app_edit-scroll');
    var nameEl = $('[data-app-name]');
    var statusEl = $('[data-app-status]');
    // Group what follows each section label (When, What closes, Lock), so a section can lock as one
    var sec = {}, cur = null;
    [].slice.call(scroll.children).forEach(function (el) {
      if (el.classList.contains('rhythms-app_label')) {
        var t = el.textContent.trim().toLowerCase();
        var key = t.indexOf('when') === 0 ? 'when' : t.indexOf('what') === 0 ? 'what' : 'lock';
        cur = make('div', 'rhythms-app_sec');
        scroll.insertBefore(cur, el);
        sec[key] = cur;
        el.appendChild(make('span', 'rhythms-app_sec-lock', ICON.sealed));
      }
      if (cur) cur.appendChild(el);
    });
    // The lock banner, between the title and the sections
    // Sealed while it runs: a box that says until when
    var banner = make('div', 'rhythms-app_banner',
      '<div class="rhythms-app_banner-icon">' + ICON.sealed + '</div><div class="rhythms-app_banner-body">' +
      '<div class="rhythms-app_banner-title">Sealed</div><div class="rhythms-app_banner-text"></div></div>');
    scroll.insertBefore(banner, sec.when);
    // A rhythm behind Type to unlock: the lock band between dashed lines across the whole panel (the app since
    // 2 Dec): the lock, what it is, Add only and Unlock; one line under it. It sticks at the top when scrolled.
    // Unlocked, it offers Switch off; a rhythm that's off has no lock at all, and says so.
    var bandBar = make('div', 'rhythms-app_band',
      '<div class="rhythms-app_band-icon"></div><div class="rhythms-app_band-title"></div><div class="rhythms-app_band-actions">' +
      '<div class="rhythms-app_add-time" data-banner="add" role="button">ADD ONLY</div>' +
      '<div class="rhythms-app_save" data-banner="unlock" role="button">UNLOCK</div>' +
      '<div class="rhythms-app_add-time" data-banner="off" role="button">SWITCH OFF</div></div>');
    var bandText = make('div', 'rhythms-app_band-text');
    scroll.insertBefore(bandBar, sec.when);
    scroll.insertBefore(bandText, sec.when);
    // Typing to unlock happens right here in the panel, like the app's UnlockView: the two labels under
    // the title, a dashed line, then the text you type over (one strip, wrong letters red at once); the
    // footer becomes the ring, the words a minute, what's off, "Never mind" and "Unlock"
    var tags = make('div', 'rhythms-app_tags', '<span class="rhythms-app_tag"></span><span class="rhythms-app_tag is-sand"></span>');
    statusEl.parentNode.insertBefore(tags, statusEl.nextSibling);
    var unlockView = make('div', 'rhythms-app_unlock', '<div class="rhythms-app_unlock-line"></div><div class="rhythms-app_typing"></div>');
    scroll.insertBefore(unlockView, sec.when);
    var foot = $('.rhythms-app_foot');
    var unlockFoot = make('div', 'rhythms-app_foot rhythms-app_unlock-foot');
    foot.parentNode.insertBefore(unlockFoot, foot.nextSibling);
    var typing = kit.typeOver($('.rhythms-app_typing', unlockView), { foot: unlockFoot,
      onUnlock: function () { finishUnlock(); }, onCancel: function () { stopUnlock(); }, onEscape: function () { stopUnlock(); } });
    // The panel's ✕
    var closeBtn = make('div', 'rhythms-app_icon-btn rhythms-app_close', ICON.x);
    closeBtn.setAttribute('role', 'button');
    closeBtn.setAttribute('aria-label', 'Close');
    edit.appendChild(closeBtn);
    // ↺ beside it: a new rhythm you left half-made comes back as it was, and this starts it over
    var startBtn = make('div', 'rhythms-app_icon-btn rhythms-app_startover', ICON.startOver);
    startBtn.setAttribute('role', 'button');
    startBtn.setAttribute('aria-label', 'Start over');
    startBtn.title = 'Start over (⌘Z brings it back)';
    edit.appendChild(startBtn);

    // Kind (a new rhythm only): Set hours or Hourglass, as tiles like the lock tiles
    var infoSvg = ($('.rhythms-app_label > svg', sec.when) || {}).outerHTML || '';
    var kindSec = make('div', 'rhythms-app_sec rhythms-app_kind-sec',
      '<div class="rhythms-app_label">KIND</div><div class="rhythms-app_kinds">' +
      [['hours', ICON.calendar, 'Set hours', 'Closed at the times you choose'],
        ['limit', ICON.hourglass, 'Hourglass', 'Max time a day, then closed']].map(function (k) {
        return '<div class="rhythms-app_lock rhythms-app_kind" data-kind="' + k[0] + '" role="button"><div class="rhythms-app_lock-icon">' + k[1] + '</div>' +
          '<div><div class="rhythms-app_kind-title">' + k[2] + '</div><div class="rhythms-app_kind-detail">' + k[3] + '</div></div></div>';
      }).join('') + '</div>');
    scroll.insertBefore(kindSec, sec.when);
    // Hourglass: how much a day on a ruler (5 minutes to 4 hours), what that is in a week, and the days
    var DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    var limitSec = make('div', 'rhythms-app_sec rhythms-app_limit-sec',
      '<div class="rhythms-app_label" title="Time counts while one of these apps is in front, or one of these sites is the tab you’re looking at. A site playing sound counts behind other windows too. A new day starts at 04:00.">HOURGLASS' + infoSvg + '</div>' +
      '<div class="rhythms-app_limits"></div><div class="rhythms-app_add-row"><div class="rhythms-app_add-time" data-limit-add role="button">' +
      svg(12, '<path d="M12 5v14M5 12h14"/>', ' stroke-width="1.8"') + '<span></span></div></div>');
    scroll.insertBefore(limitSec, sec.when);
    var limitsEl = $('.rhythms-app_limits', limitSec), limitAdd = $('[data-limit-add]', limitSec);
    // One Hourglass can hold several limits (an hour on weekdays, an hour and a half at the weekend): `days` is
    // every day it counts on, `others` the limits some of those days have of their own; the rest follow `limit`
    var othersOf = function (r) { return r.others || []; };
    var limitOn = function (r, i) {
      if (!r.days[i]) return null;
      var o = othersOf(r).filter(function (x) { return x.days[i]; })[0];
      return o ? o.minutes : r.limit;
    };
    var mainDays = function (r) { return r.days.map(function (d, i) { return d && !othersOf(r).some(function (o) { return o.days[i]; }) ? 1 : 0; }); };
    var glassWeek = function (r) { var t = 0; for (var i = 0; i < 7; i++) t += limitOn(r, i) || 0; return t; };
    // "Sun", "Sat and Sun", "Mon, Wed and Fri"
    var dayList = function (days) {
      var n = DAYS.filter(function (d, i) { return days[i]; });
      return n.length > 1 ? n.slice(0, -1).join(', ') + ' and ' + n[n.length - 1] : n[0] || '';
    };
    [kindSec, limitSec].forEach(function (el) { $('.rhythms-app_label', el).appendChild(make('span', 'rhythms-app_sec-lock', ICON.sealed)); });
    var whatLabel = $('.rhythms-app_label', sec.what);
    var locksEl = $('.rhythms-app_locks');

    // When: the switch, then the times folded underneath it
    var alldayRow = $('.rhythms-app_allday');
    var alldayToggle = $('[data-app-allday]');
    var chartEl = $('[data-app-chart]');
    var winTpl = $('[data-app-when]');
    var addTime = $('.rhythms-app_add-time', sec.when);
    var fold = make('div', 'rhythms-app_fold');
    sec.when.insertBefore(fold, chartEl);
    var winsEl = make('div', 'rhythms-app_windows');
    var addRow = make('div', 'rhythms-app_add-row');
    var undoHint = make('div', 'rhythms-app_undo', '⌘+Z TO UNDO');
    undoHint.setAttribute('role', 'button');
    var alwaysHintRow = make('div', 'rhythms-app_add-row is-end');
    var weekEl = make('div', 'rhythms-app_week');
    fold.appendChild(chartEl);
    fold.appendChild(weekEl);
    fold.appendChild(winsEl);
    fold.appendChild(addRow);
    addRow.appendChild(addTime);
    sec.when.appendChild(alwaysHintRow);
    if (winTpl) winTpl.remove();   // the old days-and-times box: each time is a ruler now
    var segTpl = $('[data-app-template="seg"]');

    // What closes: chips, search with results, the groups, adult sites
    var chipsEl = $('[data-app-chips]');
    var chipTpl = $('[data-app-template="chip"]');
    var nameOf = function (el) { return $('.rhythms-app_chip-name', el) || $('span:not([data-app-remove])', el); };
    var searchWrap = $('.rhythms-app_search');
    var suggestEl = $('[data-app-suggest]');
    if (suggestEl) suggestEl.style.display = 'none';
    var resultsEl = make('div', 'rhythms-app_results');
    searchWrap.parentNode.insertBefore(resultsEl, searchWrap.nextSibling);
    var orEl = $('.rhythms-app_or');
    var groupsEl = $('.rhythms-app_groups');
    var shopping = $('[data-app-group="shopping"]');
    if (shopping && !$('[data-app-group="chat"]')) {
      var chatGroup = shopping.cloneNode(true);
      chatGroup.setAttribute('data-app-group', 'chat');
      chatGroup.innerHTML = ICON.chat + '<span>Chat</span>';
      groupsEl.appendChild(chatGroup);
    }
    var adultBox = make('div', 'rhythms-app_adult',
      '<div class="rhythms-app_check">' + ICON.check + '</div><div><div class="rhythms-app_adult-title">Block adult sites</div>' +
      '<div class="rhythms-app_adult-sub"></div></div>');
    adultBox.setAttribute('role', 'checkbox');
    sec.what.appendChild(adultBox);

    // Lock: the tiles in the app's order (No lock, Sealed, Type to unlock), the line under them, then the
    // effort slider, 1 to 10 minutes of typing (EffortSlider.swift); Sealed first asks about the hours
    // around it. Under all of it the tip, which turns into a warning past 7 minutes
    var sealedTile = $('[data-app-lock="sealed"]'), typeTile = $('[data-app-lock="type"]');
    if (typeTile && typeTile.nextElementSibling === sealedTile) locksEl.insertBefore(sealedTile, typeTile);
    var oldEfforts = $('[data-app-efforts]');   // the four chips the slider replaced
    if (oldEfforts) oldEfforts.remove();
    var noteEl = $('[data-app-lock-note]');
    var tipEl = $('[data-app-tip]'), tipBox = tipEl.closest('.rhythms-app_tip'), tipLabel = $('.rhythms-app_tip-label', tipBox);
    var effortBox = make('div', 'rhythms-app_effort-box',
      '<div class="rhythms-app_around" role="switch"><div><div class="rhythms-app_around-title">Also a lock outside its hours?</div>' +
      '<div class="rhythms-app_around-sub"></div></div><div class="rhythms-app_toggle"><div class="rhythms-app_toggle-knob"></div></div></div>' +
      '<div class="rhythms-app_slider"></div>');
    noteEl.parentNode.insertBefore(effortBox, noteEl.nextSibling);
    var aroundRow = $('.rhythms-app_around', effortBox), sliderHost = $('.rhythms-app_slider', effortBox);
    var control = kit.slider(sliderHost, {
      value: 300,
      // One step back for ⌘Z per drag, however far it went; the words under it follow along the way
      onChange: function (len, settled) {
        if (!draft) return;
        live(function () { draft.len = len; }, len !== draft.len, settled, paintLockWords);
      },
      onDemo: function (len) { startUnlock('demo', len); }
    });

    // The list: a short "what it closes" on each card, shown while the panel is closed
    var cardsEl = $('[data-app-cards]');
    var cardTpl = $('[data-app-card]').cloneNode(true);
    var cardFor = function (key) { return $('[data-app-card="' + key + '"]'); };
    function addStack(card) {
      if ($('.rhythms-app_card-stack', card)) return;
      card.insertBefore(make('div', 'rhythms-app_card-stack'), $('[data-app-toggle]', card));
    }
    $$('[data-app-card]').forEach(addStack);

    // The top of the list, as in the app since 24 Nov: the small DFS star and "Rhythms" on the mountains, no by line
    var headEl = $('.rhythms-app_head'), titleEl = $('.rhythms-app_title'), byEl = $('.rhythms-app_by');
    if (byEl) byEl.remove();
    if (headEl && titleEl) {
      headEl.classList.add('is-lockup');
      titleEl.parentNode.classList.add('rhythms-app_lockup');
      titleEl.parentNode.insertBefore(make('span', 'rhythms-app_lockup-star', ($('[data-app-star] svg') || {}).outerHTML || ''), titleEl);
      listPane.insertBefore(make('div', 'rhythms-app_peaks', '<i></i><i></i><i></i>'), listPane.firstChild);
    }
    // The header, like the app: the pixel moon is a sun at night (the app moved it into Settings, the
    // site keeps it here: it switches the whole page, Rim 30 Nov). Settings is the app's CogCross: the
    // cog spins a quarter away, shrinking, as the ✕ turns in out of it; a second click closes Settings
    var nightBtn = $('[data-app-night]');
    var settingsBtn = $$('.rhythms-app_icon-btn', $('.rhythms-app_tools'))[1];
    if (settingsBtn) {
      settingsBtn.innerHTML = '<span class="rhythms-app_cogx"><span class="rhythms-app_cogx-gear">' + ICON.gear + '</span><span class="rhythms-app_cogx-x">' + ICON.x + '</span></span>';
      settingsBtn.setAttribute('role', 'button');
    }
    function paintCog() {
      if (!settingsBtn) return;
      settingsBtn.classList.toggle('is-cross', inSettings);
      settingsBtn.setAttribute('aria-label', inSettings ? 'Close settings' : 'Settings');
    }
    closeBtn.classList.add('is-turning');
    // The moon and sun morph like the site's switch (night/night.js, "gather and burst", Rim 1 Dec):
    // the pixels pull together in the centre, then burst out as the other shape
    var paintNight = (function () {
      if (!nightBtn) return function () {};
      var cells = function (rows) { var out = []; rows.forEach(function (r, y) { for (var x = 0; x < 9; x++) if (r[x] === 'X') out.push([x, y]); }); return out; };
      var ang = function (p) { return Math.atan2(p[1] - 4, p[0] - 4); };
      var byAngle = function (l) { return l.slice().sort(function (a, b) { return ang(a) - ang(b); }); };
      var mc = byAngle(cells(['...XXXX..', '.XXXX....', '.XXX.....', 'XXX......', 'XXX......', 'XXX......', '.XXX.....', '.XXXX....', '...XXXX..'])),
        sc = byAngle(cells(['....X....', '.X.....X.', '...XXX...', '..XXXXX..', 'X.XXXXX.X', '..XXXXX..', '...XXX...', '.X.....X.', '....X....'])), n = Math.max(mc.length, sc.length);
      var C9 = [[3, 3], [4, 3], [5, 3], [3, 4], [4, 4], [5, 4], [3, 5], [4, 5], [5, 5]];
      var pick = function (l, i) { return l[Math.round(i * (l.length - 1) / (n - 1))]; };
      var pairs = []; for (var i = 0; i < n; i++) pairs.push([pick(mc, i), pick(sc, i), C9[i % 9]]);
      nightBtn.innerHTML = '<svg viewBox="0 0 9 9" width="11.25" height="11.25" fill="currentColor" shape-rendering="crispEdges" aria-hidden="true" style="overflow:visible">' +
        pairs.map(function () { return '<rect width="1" height="1"/>'; }).join('') + '</svg>';
      var rects = nightBtn.querySelectorAll('rect'), raf = 0, shown = null, waits = 0;
      var place = function (toSun, fromSun, t) {
        pairs.forEach(function (p, i) {
          var a = fromSun ? p[1] : p[0], b = toSun ? p[1] : p[0], c = p[2], x, y;
          if (t < .42) { var e = t / .42; e = e * e * e; x = a[0] + (c[0] - a[0]) * e; y = a[1] + (c[1] - a[1]) * e; }
          else { var f = 1 - Math.pow(1 - (t - .42) / .58, 4); x = c[0] + (b[0] - c[0]) * f; y = c[1] + (b[1] - c[1]) * f; }
          rects[i].setAttribute('x', x.toFixed(3)); rects[i].setAttribute('y', y.toFixed(3));
        });
      };
      return function () {
        var night = document.documentElement.classList.contains('dfs-night');
        if (night === shown) return;
        cancelAnimationFrame(raf);
        clearTimeout(waits);
        if (shown === null || reduce) { shown = night; place(night, night, 1); return; }
        shown = night;
        // The page changes in a wipe (night.js): the button morphs as the wipe's edge reaches it, a moment before,
        // like the site's own switch. Started at once it was over before the wipe uncovered it (Rim, 3 Dec)
        var N = window.dfsNight, wait = document.startViewTransition && N && N.reachedAt ? Math.max(0, N.reachedAt(nightBtn, night) - 200) : 0;
        waits = setTimeout(function () {
          var start = performance.now();
          (function step(now) { var t = Math.min(1, (now - start) / 760); place(night, !night, t); if (t < 1) raf = requestAnimationFrame(step); })(start);
        }, wait);
      };
    })();
    paintNight();
    new MutationObserver(paintNight).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    if (nightBtn) nightBtn.addEventListener('click', function () {
      var real = document.querySelector('.dfs-night-toggle');
      if (real) real.click(); // same as the site's own switch, so the choice is remembered
    });

    // ---------- state ----------
    var open = null;          // the rhythm in the panel: a key, 'new', or null when the panel is closed
    var draft = null;         // what the panel edits
    var addOnly = false;      // "Add only" was clicked, for this visit to the panel
    var unlocked = false;     // the text was typed, for this visit to the panel
    var unlocking = null;     // typing to unlock: { mode: 'edit' | 'switch' | 'demo', key }
    var history = [];         // ⌘Z
    var fresh = [];           // chips that should pop in
    var newCount = 0;
    var ready = false;        // the first panel shows without sliding in
    var inSettings = false;   // Settings is open in the panel
    var keptNew = null;       // a new rhythm that was left half-made (the app's KeptDraft)
    var restored = false;     // the panel shows that kept rhythm
    var blankNew = function (lim) {
      return { name: '', on: true, always: false, windows: blankTimes(), limit: lim ? 60 : null, days: EVERY.slice(), others: [], left: 0, sites: [], adult: false, lock: 'none', len: 300 };
    };
    // A new rhythm with something in it
    function touched() {
      if (open !== 'new' || !draft) return false;
      var plain = function (r) { var c = copy(r); c.windows.forEach(function (w) { delete w.id; }); return JSON.stringify(c); };
      return plain(draft) !== plain(blankNew(isLimit(draft)));
    }
    var paintStart = function () { startBtn.classList.toggle('is-shown', restored && !unlocking && touched()); };

    var original = function () { return open && open !== 'new' ? saved[open] : null; };
    function modes() {
      var s = original();
      var isFrozen = !!s && frozen(s);
      var restricted = !!s && s.on && asksForText(s) && !unlocked;   // off means no lock (the app since 3 Dec)
      return { s: s, isNew: !s, isFrozen: isFrozen, restricted: restricted,
        lockedView: isFrozen || (restricted && !addOnly) };
    }
    // True if the change only makes the rhythm stricter (Rhythm.allowsWithoutUnlock)
    function stricter(o, c) {
      // An Hourglass is stricter with less time, the same days or more, and nothing taken out
      if (isLimit(o)) return o.sites.every(function (n) { return c.sites.indexOf(n) > -1; }) &&
        o.days.every(function (d, i) { return !d || (limitOn(c, i) != null && limitOn(c, i) <= limitOn(o, i)); }) &&
        c.lock === o.lock && c.len >= o.len && (c.on || !o.on);
      // A locked time may grow at either end and gain days; it never loses what it had
      var span = function (w) { return allDay(w) ? 1440 : ((w.to - w.from) % 1440 + 1440) % 1440; };
      var same = function (a, b) {
        var lead = allDay(a) ? 0 : (((b.from - a.from) % 1440) + 1440) % 1440;
        return b.days.every(function (d, i) { return !d || a.days[i]; }) && (allDay(a) || (!allDay(b) && lead + span(b) <= span(a)));
      };
      return o.sites.every(function (n) { return c.sites.indexOf(n) > -1; }) &&
        (isAlways(c) || (!isAlways(o) && o.windows.every(function (w) {
          return c.windows.some(function (x) { return x.id === w.id && same(x, w); });
        }))) &&
        c.lock === o.lock && c.len >= o.len &&
        (c.on || !o.on) && (c.adult || !o.adult);
    }
    function canSave(m) {
      if (isLimit(draft)) return !m.lockedView && !!draft.name.trim() && draft.sites.length > 0 && draft.days.some(Boolean) && (!m.restricted || stricter(m.s, draft));
      var valid = draft.name.trim() && closes(draft) &&
        (draft.always || (draft.windows.length && draft.windows.every(function (w) { return w.days.some(Boolean); })));
      return !m.lockedView && !!valid && (!m.restricted || stricter(m.s, draft));
    }
    // Every change in the panel goes through here, so ⌘Z can step back
    function change(fn) {
      history.push(copy(draft));
      fn();
      paintEditor();
    }

    // ---------- the list ----------
    function meta(r) {
      if (isLimit(r)) {
        var d = duration(r.limit).toUpperCase(), more = othersOf(r);
        if (more.length) return 'MTWTFSS'.split('').map(function (l, i) { return r.days[i] ? '<b>' + l + '</b>' : l; }).join('') + '&nbsp;&nbsp;<i>' +
          [d].concat(more.map(function (o) { return duration(o.minutes).toUpperCase(); })).join(' / ') + '</i>';
        return r.days.every(Boolean) ? '<i>' + d + ', EVERY DAY</i>'
          : 'MTWTFSS'.split('').map(function (l, i) { return r.days[i] ? '<b>' + l + '</b>' : l; }).join('') + '&nbsp;&nbsp;<i>' + d + ' A DAY</i>';
      }
      if (isAlways(r)) return '<i>ALL DAY, EVERY DAY</i>';
      var w = r.windows[0];
      return 'MTWTFSS'.split('').map(function (l, i) { return w.days[i] ? '<b>' + l + '</b>' : l; }).join('') +
        '&nbsp;&nbsp;<i>' + (allDay(w) ? 'All day' : clock(w.from) + ' – ' + clock(w.to)) + '</i>';
    }
    function stack(r) {
      var apps = r.sites.filter(function (n) { return DOMAIN[n] === ''; }).length, sites = r.sites.length - apps, parts = [];
      if (sites) parts.push(sites + (sites === 1 ? ' site' : ' sites'));
      if (apps) parts.push(apps + (apps === 1 ? ' app' : ' apps'));
      if (r.adult) parts.push('adult sites');
      return parts.join(' · ').toUpperCase();
    }
    function paintCard(key) {
      var r = saved[key], card = cardFor(key);
      if (!card) return;
      var icon = $('.rhythms-app_card-icon', card);
      if (icon.getAttribute('data-lock') !== r.lock) { icon.innerHTML = ICON[r.lock]; icon.setAttribute('data-lock', r.lock); }
      icon.classList.toggle('is-open', r.lock === 'none' || !r.on);
      icon.title = LOCK[r.lock].title;
      $('.rhythms-app_card-name', card).textContent = r.name;
      $('[data-app-meta]', card).innerHTML = meta(r);
      $('.rhythms-app_card-stack', card).textContent = stack(r);
      // An Hourglass: the time left today (TimeLeft), "–" on a day it doesn't count
      var left = $('.rhythms-app_left', card);
      if (isLimit(r) && !left) { left = make('div', 'rhythms-app_left', '<b></b><span></span>'); card.insertBefore(left, $('[data-app-toggle]', card)); }
      if (!isLimit(r) && left) left.remove();
      if (left) {
        var counts = r.on && !!r.days[dayOf(NOW) % 7], spent = counts && r.left <= 0;
        $('b', left).textContent = counts ? countdown(r.left) : '–';
        $('span', left).textContent = spent ? 'RESTING' : counts ? 'LEFT TODAY' : r.on ? 'NOT TODAY' : 'PAUSED';
        left.classList.toggle('is-quiet', !counts || spent);
      }
      var toggle = $('[data-app-toggle]', card);
      toggle.classList.toggle('is-off', !r.on);
      toggle.classList.toggle('is-frozen', frozen(r));
      toggle.title = frozen(r) ? 'Fixed while this rhythm runs' : '';
      card.classList.toggle('is-off', !r.on);
      // Typing to switch one off is a panel of its own: no card is selected for it
      card.classList.toggle('is-selected', key === open && !(unlocking && unlocking.mode === 'switch'));
    }
    function paintMenu() {
      var items = document.querySelector('.rhythms-menu_items');
      if (!items) return;
      var on = order.filter(function (k) { return isActive(saved[k]); });
      items.innerHTML = '';
      var line = function (text) { var el = make('div', 'rhythms-menu_item'); el.textContent = text; items.appendChild(el); };
      on.forEach(function (k) { line(saved[k].name + ' · ' + until(saved[k])); });
      if (on.length) return;
      line('Everything is open');
      var next = null;
      order.forEach(function (k) {
        var t = nextStart(saved[k]);
        if (t != null && (!next || t < next.t)) next = { k: k, t: t };
      });
      if (next) line('Up next: ' + saved[next.k].name + ' ' + at(next.t));
    }
    // With both kinds on the list they sit apart, Set hours first, each under a small blue heading
    var kindLabels = { hours: make('div', 'rhythms-app_kind-label', 'SET HOURS'), limit: make('div', 'rhythms-app_kind-label is-limit', 'HOURGLASS') };
    function paintGroups() {
      var both = order.some(function (k) { return isLimit(saved[k]); }) && order.some(function (k) { return !isLimit(saved[k]); });
      [false, true].forEach(function (limits) {
        var keys = order.filter(function (k) { return isLimit(saved[k]) === limits; });
        var label = kindLabels[limits ? 'limit' : 'hours'];
        if (both && keys.length) cardsEl.appendChild(label); else if (label.parentNode) label.remove();
        keys.forEach(function (k) { var c = cardFor(k); if (c) cardsEl.appendChild(c); });
      });
    }
    function paintList() {
      order.forEach(paintCard);
      paintGroups();
      paintMenu();
    }

    // ---------- the panel ----------
    function chip(name, removable) {
      var c = chipTpl.cloneNode(true);
      c.removeAttribute('data-app-template');
      c.setAttribute('data-app-site', name);
      nameOf(c).textContent = name;
      setIcon($('.rhythms-app_chip-icon', c), name);
      c.classList.toggle('is-fixed', !removable);
      c.title = removable ? 'Remove ' + name : '';
      if (fresh.indexOf(name) > -1) c.classList.add('is-new');
      return c;
    }
    function setIcon(icon, name) {
      if (ICONS[name]) { icon.style.backgroundImage = 'url("' + ICONS[name] + '")'; icon.textContent = ''; icon.classList.remove('is-letter'); }
      else { icon.style.backgroundImage = 'none'; icon.textContent = name.charAt(0).toUpperCase(); icon.classList.add('is-letter'); }
    }
    var removable = function (m, name) { return !m.restricted || (addOnly && m.s.sites.indexOf(name) < 0); };
    function paintChips(m) {
      $$('[data-app-site]', chipsEl).forEach(function (c) { c.remove(); });
      draft.sites.forEach(function (n) { chipsEl.appendChild(chip(n, removable(m, n))); });
      fresh = [];
    }
    function paintChart() {
      $$('[data-app-track]').forEach(function (t) {
        $$('.rhythms-app_chart-seg', t).forEach(function (s) { if (!s.hasAttribute('data-app-template')) s.remove(); });
      });
      var trackW = ($('[data-app-track]') || {}).clientWidth || 0;
      function seg(day, a, b) {
        var t = $('[data-app-track="' + day + '"]');
        var s = segTpl.cloneNode(true);
        s.removeAttribute('data-app-template');
        s.style.left = (a / 1440 * 100) + '%';
        s.style.width = ((b - a) / 1440 * 100) + '%';
        s.style.setProperty('--x', (a / 1440 * trackW) + 'px'); // so the blue flows as one layer across the week
        t.appendChild(s);
      }
      schedule(draft).forEach(function (w) {
        w.days.forEach(function (on, d) {
          if (!on) return;
          if (allDay(w)) return seg(d, 0, 1440);
          if (w.to > w.from) return seg(d, w.from, w.to);
          seg(d, w.from, 1440);   // past midnight: this day's evening and this day's early morning
          seg(d, 0, w.to);
        });
      });
    }
    // The closed time in a week, counted once where times overlap
    function weekTotal(r) {
      var total = 0;
      for (var d = 0; d < 7; d++) {
        for (var q = 0; q < 96; q++) {
          var mm = q * 15;
          if (schedule(r).some(function (w) { return w.days[d] && (allDay(w) || (w.to > w.from ? mm >= w.from && mm < w.to : mm >= w.from || mm < w.to)); })) total += 15;
        }
      }
      return total;
    }
    var paintSave = function () { if (draft) $('[data-app-save]').classList.toggle('is-disabled', !canSave(modes())); };
    // What follows a ruler while it's dragged: the week's picture and its total
    function paintWeek() {
      paintChart();
      weekEl.textContent = duration(weekTotal(draft)).toUpperCase() + ' A WEEK';
      paintSave();
    }
    function paintGlassWords() {
      if (glasses.main) glasses.main.ctl.side.textContent = duration(glassWeek(draft)) + ' a week';
      paintSave();
    }
    // Each limit: its time, the ruler, its days (HourglassBox). The first says what the week adds up to; the
    // others can be removed. While a day is left out, "Another limit for Sun" offers it one of its own.
    var glasses = {};
    function paintLimits(m) {
      var groups = [{ id: 'main', minutes: draft.limit, days: mainDays(draft) }].concat(othersOf(draft));
      var ids = groups.map(function (g) { return g.id; });
      Object.keys(glasses).forEach(function (id) { if (ids.indexOf(id) < 0) { glasses[id].box.remove(); delete glasses[id]; } });
      var locked = m.restricted && isLimit(m.s) ? m.s : null;   // add only: less time, not more, and no day stops counting
      groups.forEach(function (g, n) {
        var G = glasses[g.id];
        if (!G) {
          var box = make('div', 'rhythms-app_hours', '<div class="rhythms-app_glass"></div><div class="rhythms-app_days is-wide">' +
            DAYS.map(function (d, i) { return '<div class="rhythms-app_day" data-limit-day="' + i + '">' + d + '</div>'; }).join('') + '</div>' +
            '<div class="rhythms-app_ruler-note"></div>');
          box.setAttribute('data-limit', g.id);
          var id = g.id;
          G = glasses[id] = { box: box, side: null, ctl: kit.glass($('.rhythms-app_glass', box), { value: g.minutes, onChange: function (min, settled) {
            if (!draft) return;
            var o = othersOf(draft).filter(function (x) { return x.id === id; })[0];
            if (id !== 'main' && !o) return;
            live(function () { if (o) o.minutes = min; else draft.limit = min; }, min !== (o ? o.minutes : draft.limit), settled, paintGlassWords);
          } }) };
        }
        if (limitsEl.children[n] !== G.box) limitsEl.insertBefore(G.box, limitsEl.children[n] || null);
        var tops = [];
        g.days.forEach(function (d, i) { if (d && locked && locked.days[i]) tops.push(limitOn(locked, i)); });
        var top = tops.length ? Math.min.apply(null, tops) : null;
        G.ctl.set(g.minutes, top);
        $$('[data-limit-day]', G.box).forEach(function (d) {
          var i = +d.getAttribute('data-limit-day');
          d.classList.toggle('is-on', !!g.days[i]);
          d.classList.toggle('is-fixed', !!g.days[i] && !!locked && !!locked.days[i]);
        });
        var side = g.id === 'main' ? 'week' : tops.length ? 'lock' : 'remove';
        if (G.side !== side) {
          G.side = side;
          G.ctl.side.innerHTML = side === 'lock' ? '<span class="rhythms-app_win-lock" title="This limit is locked: unlock to remove it">' + ICON.sealed + '</span>'
            : side === 'remove' ? '<span class="rhythms-app_add-time rhythms-app_remove" data-limit-remove role="button">REMOVE</span>' : '';
          var rm = $('[data-limit-remove]', G.box);
          if (rm) roll(rm, 'REMOVE');
        }
        $('.rhythms-app_ruler-note', G.box).textContent = top != null ? 'Not over ' + duration(top) + ' without unlocking' : '';
      });
      var rest = draft.days.map(function (d) { return d ? 0 : 1; });
      limitAdd.parentNode.style.display = rest.some(Boolean) && draft.days.some(Boolean) ? '' : 'none';
      roll($('span', limitAdd), ('Another limit for ' + dayList(rest)).toUpperCase());
      paintGlassWords();
    }
    // A ruler being dragged: one ⌘Z step for the whole drag; the panel repaints in full once it's let go
    var liveHeld = false;
    function live(apply, changes, settled, light) {
      if (changes) { if (!liveHeld) { history.push(copy(draft)); liveHeld = true; } apply(); }
      if (settled) { liveHeld = false; paintEditor(); } else if (light) light();
    }
    // Each time: from and until in big mono with its length, the ruler, the days in a row (HoursBlock). A time's
    // ruler is kept while the time is there, so a drag or the arrow keys carry on through a repaint.
    var rulers = {};
    function paintWindows(m) {
      var ids = draft.windows.map(function (w) { return w.id; });
      Object.keys(rulers).forEach(function (id) { if (ids.indexOf(id) < 0) { rulers[id].box.remove(); delete rulers[id]; } });
      draft.windows.forEach(function (w) {
        var r = rulers[w.id];
        if (!r) {
          var box = make('div', 'rhythms-app_hours', '<div class="rhythms-app_hours-ruler"></div><div class="rhythms-app_days is-wide">' +
            DAYS.map(function (d, i) { return '<div class="rhythms-app_day" data-app-day="' + i + '">' + d + '</div>'; }).join('') + '</div>' +
            '<div class="rhythms-app_ruler-note"></div>');
          box.setAttribute('data-win', w.id);
          var id = w.id;
          r = rulers[id] = { box: box, side: null, ctl: kit.hours($('.rhythms-app_hours-ruler', box), { from: w.from, to: w.to, onChange: function (from, to, settled) {
            var cur = draft && draft.windows.filter(function (x) { return x.id === id; })[0];
            if (cur) live(function () { cur.from = from; cur.to = to; }, from !== cur.from || to !== cur.to, settled, paintWeek);
          } }) };
        }
        if (winsEl.children[ids.indexOf(w.id)] !== r.box) winsEl.insertBefore(r.box, winsEl.children[ids.indexOf(w.id)] || null);   // only when out of place: moving it would take the keys' focus
        // Add only: a time that was already there can grow, not shrink, and keeps its days
        var lock = m.restricted && !isAlways(m.s) ? m.s.windows.filter(function (o) { return o.id === w.id; })[0] : null;
        r.ctl.set(w.from, w.to, lock);
        $$('[data-app-day]', r.box).forEach(function (d) {
          var i = +d.getAttribute('data-app-day');
          d.classList.toggle('is-on', !!w.days[i]);
          d.classList.toggle('is-fixed', !!lock && !!lock.days[i]);
        });
        var side = lock ? 'lock' : draft.windows.length > 1 ? 'remove' : '';
        if (r.side !== side) {
          r.side = side;
          r.ctl.side.innerHTML = side === 'lock' ? '<span class="rhythms-app_win-lock" title="This time is locked: it can grow, not shrink">' + ICON.sealed + '</span>'
            : side === 'remove' ? '<span class="rhythms-app_add-time rhythms-app_remove" data-win-remove role="button">REMOVE</span>' : '';
          var rm = $('[data-win-remove]', r.box);
          if (rm) roll(rm, 'REMOVE');
        }
        $('.rhythms-app_ruler-note', r.box).textContent = lock ? 'Not less than ' + (allDay(lock) ? '00:00 – 24:00' : clock(lock.from) + ' – ' + clock(lock.to)) + ' without unlocking' : '';
      });
    }
    var foldOpen = null;
    function paintFold(instant) {
      var want = !draft.always;
      if (foldOpen === want) return;
      foldOpen = want;
      if (instant || !gs || reduce) {
        if (gs) gs.killTweensOf(fold);
        fold.style.height = want ? '' : '0px';
        fold.style.opacity = want ? '' : '0';
        fold.style.visibility = want ? '' : 'hidden';
        return;
      }
      if (want) gs.fromTo(fold, { height: 0, autoAlpha: 0 }, { height: 'auto', autoAlpha: 1, duration: 0.5, ease: 'power3.inOut', clearProps: 'height,opacity,visibility' });
      else gs.to(fold, { height: 0, autoAlpha: 0, duration: 0.5, ease: 'power3.inOut' });
    }
    var query = '';
    function paintResults(m) {
      var q = query.trim().toLowerCase();
      orEl.style.display = groupsEl.style.display = q ? 'none' : '';
      resultsEl.innerHTML = '';
      resultsEl.style.display = q ? '' : 'none';
      if (!q) return;
      var names = Object.keys(DOMAIN).filter(function (n) {
        return n.toLowerCase().indexOf(q) > -1 || (DOMAIN[n] && DOMAIN[n].indexOf(q) > -1);
      });
      var custom = customDomain(q);
      if (custom && !names.some(function (n) { return DOMAIN[n] === custom; })) names.unshift(custom);
      names = names.slice(0, 8);
      if (!names.length) {
        resultsEl.classList.add('is-empty');
        resultsEl.textContent = 'Nothing found. Type a web address, e.g. example.com';
        return;
      }
      resultsEl.classList.remove('is-empty');
      names.forEach(function (n) {
        var has = draft.sites.indexOf(n) > -1;
        var domain = DOMAIN[n] != null ? DOMAIN[n] : n;
        var row = make('div', 'rhythms-app_result' + (has ? ' is-added' : ''),
          '<div class="rhythms-app_chip-icon"></div><div class="rhythms-app_result-text"><div class="rhythms-app_result-name"></div>' +
          '<div class="rhythms-app_result-sub"></div></div><div class="rhythms-app_result-mark">' + (has ? ICON.added : ICON.plus) + '</div>');
        row.setAttribute('data-result', n);
        $('.rhythms-app_result-name', row).textContent = n;
        $('.rhythms-app_result-sub', row).textContent = domain ? domain + (MAC_APP[n] ? ' + app' : '') : 'App';
        setIcon($('.rhythms-app_chip-icon', row), n);
        resultsEl.appendChild(row);
      });
    }
    // The words that follow the slider while it's dragged: the line under the tiles and the tip
    function paintLockWords() {
      var lim = isLimit(draft), sealed = draft.lock === 'sealed';
      noteEl.textContent = !sealed ? LOCK[draft.lock].note
        : (lim ? 'Once its time is used, nothing can be loosened until 04:00. Before that, ' : 'Nothing can be loosened while it runs. Around it, ') + (draft.len ? 'you type first.' : 'it’s open.');
      $('.rhythms-app_around-title', aroundRow).textContent = lim ? 'Also a lock until its time is used?' : 'Also a lock outside its hours?';
      $('.rhythms-app_around-sub', aroundRow).textContent = draft.len ? 'Type to unlock around it' : 'Open around it';
      var t = asksForText(draft) ? kit.tipFor(draft.len)
        : { text: sealed && lim ? 'It may shut you down for a day. The next day you know the hourglass is real.' : LOCK[draft.lock].tip, warns: false };
      tipEl.textContent = t.text;
      tipLabel.textContent = t.warns ? 'DIGITAL FENG SHUI WARNING' : 'DIGITAL FENG SHUI TIP';
      tipBox.classList.toggle('is-warning', t.warns);
      paintSave();
    }
    function paintLock(m) {
      $$('[data-app-lock]').forEach(function (l) { l.classList.toggle('is-on', l.getAttribute('data-app-lock') === draft.lock); });
      sealedTile.classList.toggle('is-unavailable', !!draft.always);
      sealedTile.title = draft.always ? 'Sealed needs hours to end. Pick times, or type to unlock.' : '';
      var asks = asksForText(draft);
      effortBox.style.display = draft.lock === 'none' ? 'none' : '';
      aroundRow.style.display = draft.lock === 'sealed' ? '' : 'none';
      $('.rhythms-app_toggle', aroundRow).classList.toggle('is-off', !draft.len);
      aroundRow.setAttribute('aria-checked', draft.len ? 'true' : 'false');
      sliderHost.style.display = asks ? '' : 'none';
      if (asks && control.get() !== draft.len) control.set(draft.len);
      paintLockWords();
    }
    // Typing to unlock, or the demo from the slider: the two labels, the text and its own footer
    function paintUnlock() {
      var u = unlocking;
      unlockView.style.display = tags.style.display = unlockFoot.style.display = u ? '' : 'none';
      foot.style.display = u ? 'none' : '';
      edit.classList.toggle('is-unlocking', !!u);
      var back = !!u && u.mode !== 'switch';
      if (closeBtn.classList.contains('is-back') !== back) {
        closeBtn.classList.toggle('is-back', back);
        closeBtn.classList.toggle('is-turning', !back);
        closeBtn.innerHTML = back ? ICON.back : ICON.x;
        closeBtn.setAttribute('aria-label', back ? 'Back' : 'Close');
      }
      if (!u) return;
      tags.children[0].textContent = u.mode === 'demo' ? 'TYPE TO UNLOCK' : 'LOCKED';
      tags.children[1].textContent = u.mode === 'demo' ? 'PRACTICE ONLY' : 'TYPE TO UNLOCK';
    }
    function paintEditor(instant) {
      var m = modes();
      // Switching off behind a lock: the title says what you're about to do
      // (the demo has its own: over an unnamed rhythm it would say "Give it a name")
      var title = !unlocking ? draft.name : unlocking.mode === 'switch' ? 'Switch off ' + draft.name : unlocking.mode === 'demo' ? 'Demo' : draft.name;
      if (nameEl.textContent !== title) nameEl.textContent = title;
      nameEl.contentEditable = m.lockedView || unlocking ? 'false' : 'true';
      var lim = isLimit(draft);
      statusEl.textContent = m.isNew ? (lim ? 'NEW HOURGLASS' : 'NEW RHYTHM') : '';
      kindSec.style.display = m.isNew && !unlocking ? '' : 'none';
      $$('[data-kind]', kindSec).forEach(function (t) { t.classList.toggle('is-on', (t.getAttribute('data-kind') === 'limit') === lim); });
      limitSec.style.display = lim ? '' : 'none';
      sec.when.style.display = lim ? 'none' : '';
      limitSec.classList.toggle('is-locked', m.lockedView);
      if (lim) paintLimits(m);
      // An Hourglass counts its sites down instead of closing them; adult sites aren't something to ration
      whatLabel.firstChild.nodeValue = lim ? 'WHAT COUNTS' : 'WHAT CLOSES';
      adultBox.style.display = lim ? 'none' : '';
      statusEl.classList.toggle('is-hidden', !m.isNew || !!unlocking);
      paintUnlock();

      // Sealed while it runs: the box. Behind Type to unlock: the band (while typing, the typing takes its place)
      banner.style.display = m.isFrozen && !unlocking ? '' : 'none';
      if (m.isFrozen) $('.rhythms-app_banner-text', banner).textContent = isLimit(m.s) ? 'Today’s time is used. Nothing changes until 04:00.' : 'Nothing changes ' + until(m.s) + '.';
      var band = !m.s || m.isFrozen || !asksForText(m.s) ? null : !m.s.on ? 'off' : m.restricted ? 'locked' : 'unlocked';
      bandBar.style.display = bandText.style.display = band && !unlocking ? '' : 'none';
      if (band) {
        var shut = band === 'locked', bandIcon = $('.rhythms-app_band-icon', bandBar);
        if (bandIcon.getAttribute('data-shut') !== String(shut)) { bandIcon.setAttribute('data-shut', String(shut)); bandIcon.innerHTML = shut ? ICON.sealed : ICON.none; }
        bandBar.classList.toggle('is-open', !shut);
        $('.rhythms-app_band-title', bandBar).textContent = band === 'unlocked' ? 'Unlocked' : band === 'off' ? 'Off' : addOnly ? 'Add-only mode' : LOCK[m.s.lock].title;
        bandText.textContent = band === 'unlocked' ? 'Change what you like, or switch it off here. It locks again when you close this.'
          : band === 'off' ? 'Nothing is locked while it’s off. Switching it on puts the lock back.'
          : !addOnly ? 'Adding is free. Changing it means typing to unlock.'
          : isLimit(m.s) ? 'Add sites, apps or days, or take time off. What’s here stays.' : 'Add sites, apps and times. What’s here stays.';
        $('[data-banner="add"]', bandBar).style.display = shut && !addOnly ? '' : 'none';
        var unlockBtn = $('[data-banner="unlock"]', bandBar);
        unlockBtn.style.display = shut ? '' : 'none';
        unlockBtn.classList.toggle('rhythms-app_add-time', addOnly);
        unlockBtn.classList.toggle('rhythms-app_save', !addOnly);
        $('[data-banner="off"]', bandBar).style.display = band === 'unlocked' ? '' : 'none';
      }

      sec.when.classList.toggle('is-locked', m.lockedView);
      sec.what.classList.toggle('is-locked', m.lockedView);
      sec.lock.classList.toggle('is-locked', m.restricted || m.isFrozen);

      // When
      alldayToggle.classList.toggle('is-off', !draft.always);
      alldayRow.classList.toggle('is-disabled', m.restricted && (isAlways(m.s) || draft.lock === 'sealed'));
      paintFold(instant);
      paintChart();
      paintWindows(m);
      weekEl.textContent = duration(weekTotal(draft)).toUpperCase() + ' A WEEK';
      (draft.always ? alwaysHintRow : addRow).appendChild(undoHint);
      undoHint.style.display = history.length ? '' : 'none';
      alwaysHintRow.style.display = draft.always && history.length ? '' : 'none';

      // What closes
      paintChips(m);
      paintResults(m);
      var lockedAdult = draft.adult && m.restricted && m.s.adult;
      adultBox.classList.toggle('is-on', !!draft.adult);
      adultBox.classList.toggle('is-locked', !!lockedAdult);
      adultBox.setAttribute('aria-checked', draft.adult ? 'true' : 'false');
      $('.rhythms-app_adult-sub', adultBox).textContent = lockedAdult ? 'Unlock to switch this off.' : 'About 30,000 sites, kept out of sight.';

      paintLock(m);

      // Footer
      var del = $('[data-app-delete]'), save = $('[data-app-save]');
      // A locked rhythm has no Delete at all; it comes back once unlocked
      del.style.visibility = m.isNew || m.lockedView || m.restricted ? 'hidden' : '';
      roll(save, m.isNew ? 'ADD RHYTHM' : 'SAVE');
      save.classList.toggle('is-disabled', !canSave(m));
      paintStart();
    }

    // ---------- opening and closing the panel ----------
    function show(key) {
      var fromClosed = open === null && !inSettings;
      inSettings = false;
      edit.classList.remove('is-settings');
      open = key;
      restored = key === 'new' && !!keptNew;
      draft = key === 'new' ? (keptNew ? copy(keptNew) : blankNew(false)) : copy(saved[key]);
      addOnly = false; unlocked = false; unlocking = null; history = []; query = ''; input.value = ''; fresh = [];
      paintCog();
      paintList();
      foldOpen = null;
      paintEditor(true);
      scroll.scrollTop = 0;
      slide(true);
      if (gs && !reduce && ready && !fromClosed) gs.fromTo(scroll, { autoAlpha: 0.2, y: 8 }, { autoAlpha: 1, y: 0, duration: 0.45, ease: 'expo.out' });
      if (key === 'new') setTimeout(function () { nameEl.focus({ preventScroll: true }); }, 60);
    }
    function close(instant) {
      if (open === 'new' && draft) keptNew = touched() ? copy(draft) : null;   // left half-made: it comes back as it was
      open = null; draft = null; unlocking = null; restored = false;
      inSettings = false;
      paintCog();
      typing.blur();
      paintList();
      // Settings stays in the panel while it slides out; it goes once the panel is gone
      slide(false, instant === true, function () { if (!inSettings) edit.classList.remove('is-settings'); });
    }

    // ---------- Settings (SettingsView): the menu bar and Light, website blocking, updates, about ----------
    var settingsEl = make('div', 'rhythms-app_settings');
    settingsEl.setAttribute('data-lenis-prevent', '');
    var setRow = function (title, detail, control, cls) {
      return '<div class="rhythms-app_set-row"><div><div class="rhythms-app_set-title">' + title + '</div>' +
        (detail ? '<div class="rhythms-app_set-detail' + (cls ? ' ' + cls : '') + '">' + detail + '</div>' : '') + '</div>' + (control || '') + '</div>';
    };
    var setToggle = function (key, on) { return '<div class="rhythms-app_toggle' + (on ? '' : ' is-off') + '" data-set-toggle="' + key + '" role="switch"><div class="rhythms-app_toggle-knob"></div></div>'; };
    var setButton = function (key, text) { return '<div class="rhythms-app_add-time" data-set="' + key + '" role="button">' + text + '</div>'; };
    var rule = '<div class="rhythms-app_set-rule"></div>';
    var group = function (title, rows, info) {
      return '<div class="rhythms-app_label"' + (info ? ' title="' + info + '"' : '') + '>' + title + (info ? infoSvg : '') + '</div><div class="rhythms-app_box rhythms-app_set-group">' + rows.join(rule) + '</div>';
    };
    // As the app has it (SettingsView, 0.77) for someone with Pro and website blocking on, so the Websites
    // group (only there while it needs you) and the Pro card are left out. Appearance switches the page.
    var looks = [['light', ICON.sun + 'Light'], ['dark', ICON.moon + 'Dark'], ['system', 'System']];
    settingsEl.innerHTML = '<div class="rhythms-app_edit-name rhythms-app_set-name">Settings</div>' +
      group('LOOK', [setRow('Appearance', '', '<div class="rhythms-app_set-chips">' + looks.map(function (l) {
        return '<div class="rhythms-app_day rhythms-app_set-chip" data-set-look="' + l[0] + '" role="button">' + l[1] + '</div>';
      }).join('') + '</div>')]) +
      group('EXTRA TOOLS', [setRow('Tidy menu bar', '', setButton('arrange', 'ARRANGE')),
        setRow('Amber', 'Warms your screen as the day goes', setToggle('amber', false))]) +
      group('UPDATES', [setRow('Rhythms v0.77', 'Up to date, checked ' + clock(NOW), setButton('check', 'CHECK'), 'is-good')]) +
      group('ABOUT RHYTHMS', [setRow('Made by', '', '<span class="rhythms-app_set-link">digital-fengshui.com</span>'),
        setRow('Feedback', 'Ideas, bugs, anything', setButton('send', 'SEND')),
        setRow('Pro', 'Licence enabled', '', 'is-good'),
        setRow('Cheat protection', 'Keeps your blocks on at all times. Rhythms opens at login and comes back when closed.', setButton('cheat', 'TURN OFF'))]);
    edit.appendChild(settingsEl);
    $$('[data-set]', settingsEl).forEach(function (b) { roll(b, b.textContent); });
    function paintLooks() {
      var stored = null;
      try { stored = localStorage.getItem('dfs-theme'); } catch (e) {}
      var mode = stored === 'night' ? 'dark' : stored === 'day' ? 'light' : 'system';
      $$('[data-set-look]', settingsEl).forEach(function (c) { c.classList.toggle('is-on', c.getAttribute('data-set-look') === mode); });
    }
    paintLooks();
    new MutationObserver(paintLooks).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    function openSettings() {
      var fromClosed = open === null && !inSettings;
      typing.blur();
      open = null; draft = null; unlocking = null; inSettings = true;
      paintCog();
      edit.classList.add('is-settings');
      paintList();
      paintLooks();
      settingsEl.scrollTop = 0;
      slide(true);
      if (gs && !reduce && !fromClosed) gs.fromTo(settingsEl, { autoAlpha: 0.2, y: 8 }, { autoAlpha: 1, y: 0, duration: 0.45, ease: 'expo.out', clearProps: 'transform,opacity,visibility' });
    }
    if (settingsBtn) settingsBtn.addEventListener('click', function () { if (inSettings) close(); else openSettings(); });
    settingsEl.addEventListener('click', function (e) {
      var t = e.target.closest('[data-set-toggle]'), b = e.target.closest('[data-set]'), look = e.target.closest('[data-set-look]');
      if (look) {
        var mode = look.getAttribute('data-set-look'), N = window.dfsNight;
        if (!N) return;
        if (mode === 'system') {
          N.set(window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
          try { localStorage.removeItem('dfs-theme'); } catch (x) {}   // no choice kept: the page follows the Mac again
        } else {
          try { localStorage.setItem('dfs-theme', mode === 'dark' ? 'night' : 'day'); } catch (x) {}   // kept, like the night button
          N.set(mode === 'dark');
        }
        paintLooks();
        return;
      }
      if (t) {
        if (t.classList.contains('is-disabled')) { shake(t); return; }
        t.classList.toggle('is-off');
        if (t.getAttribute('data-set-toggle') === 'amber') {
          t.parentNode.querySelector('.rhythms-app_set-detail').textContent = t.classList.contains('is-off')
            ? 'Warms your screen as the day goes' : 'Warms your screen as the day goes. Its controls live in the menu bar.';
        }
        return;
      }
      if (b && b.getAttribute('data-set') === 'cheat') {   // the way out isn't free: ten minutes of typing in the app
        shake(b);
        b.parentNode.querySelector('.rhythms-app_set-detail').textContent = 'Ten minutes of typing first. It comes back the next time Rhythms opens.';
        return;
      }
      if (b && b.getAttribute('data-set') === 'check') {
        var detail = b.parentNode.querySelector('.rhythms-app_set-detail');
        detail.textContent = 'Looking for updates…';
        detail.classList.remove('is-good');
        setTimeout(function () { detail.textContent = 'Up to date, checked ' + clock(NOW); detail.classList.add('is-good'); }, 1100);
      }
    });

    // ---------- the list: open a card, or switch it ----------
    function bindCard(card) {
      var key = card.getAttribute('data-app-card');
      card.addEventListener('click', function (e) {
        var toggle = e.target.closest('[data-app-toggle]');
        if (!toggle) { if (open !== key) show(key); return; }
        var r = saved[key];
        if (frozen(r)) { shake(toggle); return; }
        // Switching on is always free; switching off a Type to unlock rhythm costs the text, typed in the panel
        if (r.on && asksForText(r)) {
          if (unlocking && unlocking.mode === 'switch' && open === key) { shake(typing.strip); return; }
          show(key);
          startUnlock('switch');
          return;
        }
        r.on = !r.on;
        if (open === key && draft) draft.on = r.on;
        paintList();
        if (open) paintEditor();
        changed();
      });
    }
    $$('[data-app-card]').forEach(bindCard);
    order.forEach(function (k) {
      if (cardFor(k)) return;
      var c = cardTpl.cloneNode(true);
      c.setAttribute('data-app-card', k);
      c.classList.remove('is-selected');
      addStack(c);
      cardsEl.appendChild(c);
      bindCard(c);
    });
    // Under the list: the version and a way to tell us anything (BetaCorner)
    var listEl = $('.rhythms-app_list');
    // The grid's zips (GridZips): a new one every 2 to 4 s, at most three, 40% strong, only while the app is in view
    if (listEl && gs && !reduce) {
      var zips = make('div', 'rhythms-app_zips'), zipLive = 0, zipSeen = false;
      listEl.insertBefore(zips, listEl.firstChild);
      if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { zipSeen = es[0].isIntersecting; }).observe(app);
      (function zip() {
        setTimeout(zip, 2000 + Math.random() * 2000);
        var w = zips.clientWidth, h = zips.clientHeight;
        if (!zipSeen || document.hidden || zipLive >= 3 || w < 60 || h < 200) return;
        var len = 38 + Math.random() * 58, travel = 96 + Math.random() * 160;
        var line = make('span', 'rhythms-app_zip');
        line.style.left = (26 * (1 + Math.floor(Math.random() * Math.max(1, Math.floor(w / 26) - 1)))) + 'px';
        line.style.top = (Math.random() * Math.max(0, h - len - travel)) + 'px';
        line.style.height = len + 'px';
        zips.appendChild(line); zipLive++;
        gs.fromTo(line, { y: 0, autoAlpha: 0 }, { y: travel, duration: 1.8 + Math.random() * 1.2, ease: 'power1.inOut',
          keyframes: { autoAlpha: [0, 0.4, 0.4, 0] }, onComplete: function () { line.remove(); zipLive--; } });
      })();
    }
    // The app's corner line. Its "Beta v0.77" is left out here (Rim, 12 Dec: "that beta label can be removed"); the feedback link stays.
    if (listEl) listEl.appendChild(make('div', 'rhythms-app_beta', '<span class="rhythms-app_beta-link">GIVE FEEDBACK' + ICON.heart + '</span>'));
    // Buttons with words roll their letters on hover, like the app
    var newWord = $('[data-app-new] span');
    if (newWord) roll(newWord, newWord.textContent.trim().toUpperCase());
    var addWord = $('span', addTime);
    if (addWord) roll(addWord, addWord.textContent.trim().toUpperCase());
    [$('[data-app-delete]')].concat($$('[data-banner]', bandBar)).forEach(function (b) { if (b) roll(b, b.textContent.trim()); });

    // ---------- the panel's controls ----------
    // While a text shows (unlocking, or the demo), the ✕ only leaves the text, like the app's PanelGuard
    closeBtn.addEventListener('click', function () { if (unlocking && unlocking.mode !== 'switch') stopUnlock(); else close(); });
    nameEl.setAttribute('data-placeholder', 'Give it a name');
    nameEl.setAttribute('spellcheck', 'false');
    nameEl.addEventListener('input', function () {
      draft.name = nameEl.textContent.replace(/\n/g, '');
      paintSave();
      paintStart();
    });
    startBtn.addEventListener('click', function () {
      if (!draft || open !== 'new') return;
      history.push(copy(draft));
      draft = blankNew(isLimit(draft));   // the kind stays
      keptNew = null;
      if (gs && !reduce) gs.fromTo($('svg', startBtn), { rotation: 0 }, { rotation: -360, duration: 0.9, ease: 'power2.inOut' });
      foldOpen = null;
      paintEditor(true);
      startBtn.classList.add('is-shown');
      setTimeout(paintStart, 950);
      if (gs && !reduce) gs.to(scroll, { scrollTop: 0, duration: 0.5, ease: 'power2.inOut' }); else scroll.scrollTop = 0;
      nameEl.focus({ preventScroll: true });
    });
    nameEl.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); nameEl.blur(); } });
    nameEl.addEventListener('paste', function (e) {
      e.preventDefault();
      var text = (e.clipboardData || window.clipboardData).getData('text').replace(/\s+/g, ' ');
      document.execCommand('insertText', false, text);
    });

    bandBar.addEventListener('click', function (e) {
      var b = e.target.closest('[data-banner]');
      if (!b) return;
      var what = b.getAttribute('data-banner');
      if (what === 'add') { addOnly = true; paintEditor(); return; }
      if (what === 'off') {   // unlocked: just off, at once, as the switch in the list does
        saved[open].on = false; draft.on = false;
        paintList(); paintEditor(); changed();
        return;
      }
      startUnlock('edit');
    });

    // ---------- typing to unlock ----------
    // 'edit': "Unlock…" in the banner; once typed, the whole rhythm can change until the panel closes.
    // 'switch': the switch on a card; once typed, the rhythm is off and the panel closes.
    // 'demo': "See demo" under the slider; a text of that length with nothing behind it.
    function startUnlock(mode, len) {
      var r = mode === 'demo' ? draft : saved[open];
      if (!r) return;
      unlocking = { mode: mode, key: open };
      query = ''; input.value = '';
      paintList();
      paintEditor();
      scroll.scrollTop = 0;
      typing.start(len || r.len || LOCK.type.len);
      // A step deeper: it pushes in from the right (the app's Motion.panel)
      if (gs && !reduce) gs.fromTo(unlockView, { autoAlpha: 0, x: 36 }, { autoAlpha: 1, x: 0, duration: 0.55, ease: 'power2.out', clearProps: 'transform,opacity,visibility' });
      setTimeout(function () { if (unlocking) typing.focus(); }, 80);
    }
    function stopUnlock() {
      var u = unlocking;
      if (!u) return;
      if (u.mode === 'switch') { close(); return; }
      unlocking = null;
      typing.blur();
      paintEditor();
      if (u.mode === 'demo') scroll.scrollTop = scroll.scrollHeight;   // back where the slider is
    }
    function finishUnlock() {
      var u = unlocking;
      if (!u) return;
      if (u.mode === 'demo') { stopUnlock(); return; }
      unlocking = null;
      typing.blur();
      if (u.mode === 'switch') {
        saved[u.key].on = false;
        close();
        changed();
        return;
      }
      unlocked = true;
      paintEditor();
    }

    kindSec.addEventListener('click', function (e) {
      var t = e.target.closest('[data-kind]');
      if (!t) return;
      var lim = t.getAttribute('data-kind') === 'limit';
      if (lim === isLimit(draft)) return;
      change(function () {
        draft.always = false;
        if (lim) { draft.limit = 60; draft.days = EVERY.slice(); draft.others = []; draft.adult = false; }
        else { draft.limit = null; draft.windows = blankTimes(); }
      });
    });
    limitSec.addEventListener('click', function (e) {
      if (e.target.closest('[data-limit-add]')) {   // the days left out get a limit of their own, starting at the last one's time
        change(function () {
          var list = othersOf(draft), rest = draft.days.map(function (d) { return d ? 0 : 1; });
          draft.others = list.concat([{ id: 'l' + (++uid), days: rest, minutes: list.length ? list[list.length - 1].minutes : draft.limit }]);
          draft.days = EVERY.slice();
        });
        return;
      }
      var box = e.target.closest('[data-limit]');
      if (!box) return;
      var id = box.getAttribute('data-limit');
      if (e.target.closest('[data-limit-remove]')) {   // gone with its days: they're left out again
        change(function () {
          var gone = othersOf(draft).filter(function (o) { return o.id === id; })[0];
          draft.others = othersOf(draft).filter(function (o) { return o.id !== id; });
          if (gone) draft.days = draft.days.map(function (d, i) { return d && !gone.days[i] ? 1 : 0; });
        });
        return;
      }
      var day = e.target.closest('[data-limit-day]');
      if (!day) return;
      if (day.classList.contains('is-fixed')) { shake(day); return; }
      // A day picked in one limit leaves every other; a limit left without days goes
      change(function () {
        var i = +day.getAttribute('data-limit-day'), list = othersOf(draft);
        var mine = id === 'main' ? mainDays(draft) : (list.filter(function (o) { return o.id === id; })[0] || { days: [] }).days;
        if (mine[i]) {
          if (id !== 'main') list.forEach(function (o) { if (o.id === id) o.days[i] = 0; });
          draft.days[i] = 0;
        } else {
          list.forEach(function (o) { o.days[i] = o.id === id ? 1 : 0; });
          draft.days[i] = 1;
        }
        draft.others = list.filter(function (o) { return o.days.some(Boolean); });
      });
    });
    alldayRow.addEventListener('click', function () {
      var m = modes();
      if (m.lockedView || alldayRow.classList.contains('is-disabled')) { shake(alldayToggle); return; }
      change(function () {
        draft.always = !draft.always;
        // A rhythm that never ends could never be opened again: Sealed becomes Type to unlock
        if (draft.always && draft.lock === 'sealed') { draft.lock = 'type'; draft.len = LOCK.type.len; }
      });
    });
    winsEl.addEventListener('click', function (e) {
      var box = e.target.closest('[data-win]');
      if (!box) return;
      var w = draft.windows.filter(function (x) { return x.id === box.getAttribute('data-win'); })[0];
      if (!w) return;
      if (e.target.closest('[data-win-remove]')) {
        change(function () { draft.windows = draft.windows.filter(function (x) { return x !== w; }); });
        return;
      }
      var day = e.target.closest('[data-app-day]');
      if (!day) return;
      if (day.classList.contains('is-fixed')) { shake(day); return; }
      change(function () { var i = +day.getAttribute('data-app-day'); w.days[i] = w.days[i] ? 0 : 1; });
    });
    addTime.addEventListener('click', function () {
      change(function () { draft.windows.push(win(EVERY, H(22), H(7))); });
    });
    undoHint.addEventListener('click', function () {
      if (!history.length) return;
      draft = history.pop();
      paintEditor();
    });

    // Chips: a removable chip is one button, like the app
    chipsEl.addEventListener('click', function (e) {
      var c = e.target.closest('[data-app-site]');
      if (!c || c.classList.contains('is-fixed')) return;
      var name = c.getAttribute('data-app-site');
      c.classList.add('is-leaving');
      setTimeout(function () { change(function () { draft.sites = draft.sites.filter(function (n) { return n !== name; }); }); }, 200);
    });
    function add(name) {
      if (!draft || draft.sites.indexOf(name) > -1) return;
      draft.sites.push(name);
      fresh.push(name);
      paintEditor();
    }
    $$('[data-app-group]').forEach(function (g) {
      g.addEventListener('click', function () {
        var list = (GROUPS[g.getAttribute('data-app-group')] || []).filter(function (n) { return draft.sites.indexOf(n) < 0; });
        if (!list.length) return;
        history.push(copy(draft));
        var keep = open;
        list.forEach(function (n, i) { setTimeout(function () { if (open === keep) add(n); }, i * 90); });
      });
    });
    // Search: type "insta" and Instagram is there
    var slot = $('[data-app-search]');
    var input = document.createElement('input');
    input.className = 'rhythms-app_search-input';
    input.type = 'text';
    input.placeholder = slot.getAttribute('data-placeholder') || 'Search a website or app, e.g. insta';
    input.setAttribute('aria-label', 'Search a website or app');
    input.autocomplete = 'off';
    input.spellcheck = false;
    slot.appendChild(input);
    input.addEventListener('input', function () { query = input.value; paintResults(modes()); });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { input.value = ''; query = ''; paintResults(modes()); input.blur(); }
      if (e.key === 'Enter') { var first = $('[data-result]', resultsEl); if (first) first.click(); }
    });
    resultsEl.addEventListener('click', function (e) {
      var row = e.target.closest('[data-result]');
      if (!row) return;
      var n = row.getAttribute('data-result'), m = modes();
      if (DOMAIN[n] == null) DOMAIN[n] = n; // a web address of its own
      if (draft.sites.indexOf(n) > -1) {
        if (!removable(m, n)) { shake(row); return; }
        change(function () { draft.sites = draft.sites.filter(function (x) { return x !== n; }); });
      } else {
        history.push(copy(draft));
        add(n);
      }
    });
    adultBox.addEventListener('click', function () {
      if (adultBox.classList.contains('is-locked')) { shake(adultBox); return; }
      change(function () { draft.adult = !draft.adult; });
    });
    $$('[data-app-lock]').forEach(function (l) {
      l.addEventListener('click', function () {
        var next = l.getAttribute('data-app-lock');
        if (l.classList.contains('is-unavailable')) { shake(l); return; }
        if (next === draft.lock) return;
        change(function () { draft.lock = next; draft.len = LOCK[next].len; });
      });
    });
    aroundRow.addEventListener('click', function () {
      change(function () { draft.len = draft.len ? 0 : LOCK.type.len; });
      if (draft.len && gs && !reduce) gs.fromTo(sliderHost, { autoAlpha: 0, y: 6 }, { autoAlpha: 1, y: 0, duration: 0.45, ease: 'expo.out', clearProps: 'transform,opacity,visibility' });
    });

    // New rhythm: an empty one with one time to shape; it joins the list when added
    $('[data-app-new]').addEventListener('click', function (e) {
      if (order.length >= 6) { shake(e.currentTarget); return; }
      show('new');
    });
    $('[data-app-save]').addEventListener('click', function (e) {
      var m = modes();
      if (!canSave(m)) { shake(e.currentTarget); return; }
      var key = open;
      if (m.isNew) {
        key = 'new' + (++newCount);
        var card = cardTpl.cloneNode(true);
        card.setAttribute('data-app-card', key);
        card.classList.remove('is-selected');
        addStack(card);
        cardsEl.appendChild(card);
        bindCard(card);
        order.push(key);
      }
      var kept = copy(draft);
      var today = dayOf(NOW) % 7;
      if (isLimit(kept)) kept.left = m.isNew ? (limitOn(kept, today) || 0) * 60 : Math.max(0, saved[key].left + ((limitOn(kept, today) || 0) - (limitOn(saved[key], today) || 0)) * 60);
      if (kept.always) kept.windows = blankTimes();
      saved[key] = kept;
      if (m.isNew) { draft = null; keptNew = null; }
      close();
      changed();
      if (gs && !reduce) gs.fromTo(cardFor(key), { backgroundColor: 'rgba(2,151,219,0.08)' }, { backgroundColor: '', duration: 1.2, ease: 'power2.out', clearProps: 'backgroundColor' });
    });
    $('[data-app-delete]').addEventListener('click', function (e) {
      var m = modes();
      if (m.isNew || e.currentTarget.classList.contains('is-disabled')) return;
      var key = open, card = cardFor(key);
      delete saved[key];
      order = order.filter(function (k) { return k !== key; });
      close();
      changed();
      var gone = function () { card.remove(); };
      if (gs && !reduce) gs.to(card, { autoAlpha: 0, height: 0, paddingTop: 0, paddingBottom: 0, marginTop: -9, duration: 0.35, ease: 'power2.in', onComplete: gone });
      else gone();
    });

    // The week's blue flows slowly, like the app's LivingBlue (one layer across all the bars)
    if (gs && !reduce) {
      var flow = { v: 0 }, flowing = null;
      var startFlow = function () {
        var w = ($('[data-app-track]') || {}).clientWidth || 0;
        if (!w || flowing) return;
        chartEl.style.setProperty('--strip', (w * 2) + 'px');
        flowing = gs.to(flow, { v: -w, duration: 9, ease: 'none', repeat: -1,
          onUpdate: function () { chartEl.style.setProperty('--flow', flow.v + 'px'); } });
      };
      if ('IntersectionObserver' in window) new IntersectionObserver(function (entries) {
        if (entries[0].isIntersecting) { startFlow(); if (flowing) flowing.play(); }
        else if (flowing) flowing.pause();
      }).observe(app);
      else startFlow();
    }

    window.dfsRhythms = {
      close: close, show: show, settings: openSettings,
      sitesOf: function (name) {
        var k = order.filter(function (k) { return saved[k].name === name; })[0];
        return k && saved[k].on ? saved[k].sites.slice() : [];
      },
      // The heads-up an Hourglass gives (Hourglass.swift: "5 minutes left today.", only for caps over ten
      // minutes). The first Hourglass that counts today is put at five minutes, so its card and the note
      // agree; its name comes back for the note's tag. Null when no Hourglass is counting.
      warn: function () {
        var k = order.filter(function (k) { var r = saved[k]; return isLimit(r) && r.on && r.limit > 10 && r.left > 0 && !!r.days[dayOf(NOW) % 7]; })[0];
        if (!k) return null;
        saved[k].left = 5 * 60;
        paintCard(k);
        return saved[k].name;
      }
    };
    // Starts closed, on the list, like the app when you open it (Rim, 30 Nov)
    close(true);
    ready = true;
    window.dispatchEvent(new Event('dfs-rhythms-ready'));
  }

  // =========================================================
  // RHYTHMS MARQUEE — /rhythms "Closes what pulls you away"
  // What it has to say: these are the things that pull you away (their logos, in colour), Rhythms is the
  // line they cross, and past it they are closed (grey, with a blue lock that arrives as they cross).
  // The row is Osmo's Wavy Marquee: square logo tiles on a wave, pushed along by scrolling, draggable.
  // Two copies run in step, the open one right of the dashed line and a closed one left of it, so a tile
  // is wiped grey as it crosses. Under the line stands the name of what is crossing it. The tiles are
  // built from the Webflow chips (name + icon), which stay in the page as the source. Designed in
  // DFS/ideas/rhythms-strip-lab (Rim, 14 Dec: wipe only, no ✕, logos only, square, name under the line).
  // Without JS or GSAP the plain Webflow row stays.
  // =========================================================
  // Rhythms page: pricing (Rim, 4 Dec; this shape since 9 Dec, designed in DFS/ideas/rhythms-pricing-lab, round 5).
  // Two plans on one tray: Free, and Pro lifted out of it. How you pay for Pro is one switch inside the Pro card:
  // Yearly (first, and chosen), Monthly, Lifetime. The price is one column per digit and each rolls to its number.
  // The three numbers below are the prices; everything else follows them.
  function dfsRhythmsPricing() {
    var root = document.querySelector('[data-rhythms-pricing]');
    if (!root || root.dataset.built) return;
    root.dataset.built = '1';
    var MONTH = 15, YEAR = 96, LIFE = 199;
    var eur = function (n) { return '€' + (n % 1 === 0 ? n : n.toFixed(2)); };
    var off = Math.round((1 - YEAR / (MONTH * 12)) * 100);   // what a year saves against twelve months
    var yearsOfYearly = Math.round(LIFE / YEAR);   // lifetime, counted in years of yearly
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var line = function (d) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>'; };
    var pix = function (cells) { return '<svg viewBox="0 0 9 9" fill="currentColor" shape-rendering="crispEdges" aria-hidden="true">' + cells.map(function (c) { return '<rect x="' + c[0] + '" y="' + c[1] + '" width="' + c[2] + '" height="' + c[3] + '"/>'; }).join('') + '</svg>'; };
    var I = {
      clock: line('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>'),
      glass: line('<path d="M6.5 3h11M6.5 21h11M7.5 3c0 5 9 6 9 9s-9 4-9 9M16.5 3c0 5-9 6-9 9s9 4 9 9"/>'),
      sites: line('<rect x="3" y="4.5" width="18" height="15" rx="2"/><path d="M3 9h18M6.5 6.8h.01M9 6.8h.01"/>'),
      adult: line('<circle cx="12" cy="12" r="8.5"/><path d="m6 6 12 12"/>'),
      page: line('<rect x="4" y="3.5" width="16" height="17" rx="2"/><path d="M8.5 9h7M8.5 12.5h7M8.5 16h4"/>'),
      type: line('<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M7 10h.01M10.5 10h.01M14 10h.01M17 10h.01M8 14h8"/>'),
      sealed: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2" fill="currentColor"/><path d="M8 11V8a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" stroke-width="2.2"/></svg>',
      shield: line('<path d="M12 3 4.5 6v6c0 4.5 3.2 7.6 7.5 9 4.3-1.4 7.5-4.5 7.5-9V6z"/><path d="m9 12 2 2 4-4"/>'),
      amber: pix([[4, 0, 1, 1], [1, 1, 1, 1], [7, 1, 1, 1], [0, 4, 1, 1], [8, 4, 1, 1], [3, 2, 3, 1], [2, 3, 5, 2], [0, 6, 9, 1]]),
      tidy: pix([[0, 3.5, 2, 2], [3.5, 3.5, 2, 2], [7, 3.5, 2, 2]]),
      apple: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12.15 6.9c-.95 0-2.42-1.08-3.96-1.04-2.04.03-3.91 1.18-4.96 3.01-2.12 3.68-.55 9.1 1.52 12.09 1.01 1.45 2.2 3.09 3.79 3.04 1.52-.07 2.09-.99 3.94-.99 1.83 0 2.35.99 3.96.95 1.64-.03 2.68-1.48 3.68-2.95 1.16-1.69 1.64-3.33 1.66-3.42-.04-.01-3.18-1.22-3.22-4.86-.03-3.04 2.48-4.49 2.6-4.56-1.43-2.09-3.62-2.32-4.39-2.38-2-.16-3.68 1.09-4.61 1.09zM15.53 3.83c.84-1.01 1.4-2.43 1.25-3.83-1.21.05-2.66.8-3.53 1.82-.78.9-1.46 2.34-1.27 3.71 1.34.1 2.71-.69 3.55-1.7"/></svg>'
    };
    var roll = function (text) {
      return '<span class="rhythms-roll" aria-hidden="true">' + text.split('').map(function (c, i) {
        return '<b style="transition-delay:' + (i / 90).toFixed(3) + 's">' + (c === ' ' ? '&nbsp;' : c) + '</b>';
      }).join('') + '</span>';
    };
    var PLANS = [
      { key: 'free', name: 'Free', line: 'Rhythms you keep on your own.', head: 'What you get', cta: 'Download for Mac', icon: 'apple',
        list: [['clock', 'Set hours'], ['glass', 'Hourglass: a daily time cap'], ['sites', 'Websites and apps'], ['adult', 'Adult sites, in one tick'], ['page', 'A calm block page']] },
      { key: 'pro', name: 'Pro', line: 'Locks that hold you to your rhythms.', head: 'Everything in Free, plus', cta: 'Get Pro', paid: true,
        // Each name says what it does: every Download button lands here, so many people read this list before the sections above (12 Dec)
        list: [['type', 'Type to unlock: no easy way out'], ['sealed', 'Sealed: no way out at all'], ['shield', 'Cheat protection: no Quit'], ['amber', 'Amber: a warmer screen at night'], ['tidy', 'Tidy menu bar: hide the clutter']] }
    ];
    // The ways to pay, in the order of the switch. n is the big number, say is what a screen reader hears.
    var ORDER = ['year', 'month', 'life'];
    var BILL = {
      year: { label: 'Yearly', n: YEAR / 12, unit: ['<span class="rhythms-pr_was">' + eur(MONTH) + '</span>', 'a month'], line: eur(YEAR) + ' billed yearly', chip: 'Save ' + off + '%',
        cta: eur(YEAR) + ' a year', say: eur(YEAR / 12) + ' a month instead of ' + eur(MONTH) + ', ' + eur(YEAR) + ' billed yearly' },
      month: { label: 'Monthly', n: MONTH, unit: ['a month'], line: 'Billed monthly', chip: '', cta: eur(MONTH) + ' a month', say: eur(MONTH) + ' a month, billed monthly' },
      life: { label: 'Lifetime', n: LIFE, unit: ['once'], line: '<em>About ' + yearsOfYearly + ' years of yearly</em>', chip: 'Best value', cta: eur(LIFE) + ' once', say: eur(LIFE) + ' once, about ' + yearsOfYearly + ' years of yearly' }
    };
    root.innerHTML = '<div class="rhythms-pr_tray">' + PLANS.map(function (p) {
        return '<article class="rhythms-pr_plan' + (p.paid ? ' is-lifted is-paid' : '') + '" data-plan="' + p.key + '">' +
          '<div class="rhythms-pr_top"><div class="rhythms-pr_name">' + p.name + '</div>' + (p.paid ? '<span class="rhythms-pr_chip is-save" aria-hidden="true"></span>' : '') + '</div>' +
          '<div class="rhythms-pr_line">' + p.line + '</div>' +
          (p.paid ? '<div class="rhythms-pr_seg" role="radiogroup" aria-label="How you pay for Pro"><span class="rhythms-pr_pill"></span>' +
            ORDER.map(function (k) { return '<button type="button" role="radio" data-bill="' + k + '">' + BILL[k].label + '</button>'; }).join('') + '</div>' : '') +
          '<div class="rhythms-pr_price"><div class="rhythms-pr_amount">' + (p.paid
            ? '<span class="rhythms-pr_num" aria-hidden="true"><span class="rhythms-pr_cur">€</span></span><span class="rhythms-pr_unit" aria-hidden="true"></span><span class="rhythms-sr" aria-live="polite"></span>'
            : '<b>€0</b><span class="rhythms-pr_unit"><span>Forever</span></span>') + '</div></div>' +
          '<div class="rhythms-pr_bill"><span' + (p.paid ? ' aria-hidden="true"' : '') + '>' + (p.paid ? '' : 'No account, no card') + '</span></div>' +
          '<div class="rhythms-pr_list"><h4>' + p.head + '</h4><ul>' + p.list.map(function (r, i) { return '<li style="--i:' + i + '"><span class="rhythms-pr_ic">' + I[r[0]] + '</span>' + r[1] + '</li>'; }).join('') + '</ul></div>' +
          '<div class="rhythms-pr_foot"><a href="' + (p.paid ? RHYTHMS_CODE_MAIL : RHYTHMS_FILE) + '" class="rhythms-pr_cta has-roll"' + (p.paid ? ' data-rhythms-pro="pro" aria-haspopup="dialog"' : ' data-rhythms-download=""') + ' aria-label="' + p.cta + '">' +
            (p.icon ? I[p.icon] : '') + (p.paid ? '<span class="rhythms-pr_lab">' + roll(p.cta) + '</span>' : roll(p.cta)) + '</a></div>' +
          '</article>';
      }).join('') + '</div>' +
      '<div class="rhythms-pr_fine"><span>Pro works on 2 Macs</span><span>Activate Pro in the app</span><span>macOS 14 or later</span><span>Prices in euro</span></div>';
    var q = function (s) { return root.querySelector(s); };
    // The compare table higher up names the same prices: its Rhythms cell is filled from these numbers, so
    // there is one place to change them.
    var cell = document.querySelector('[data-rhythms-table] .rhythms-table_cell.is-rhythms .rhythms-table_sub');
    if (cell) cell.textContent = 'Pro ' + eur(YEAR) + ' a year or ' + eur(LIFE) + ' once';
    var tray = q('.rhythms-pr_tray'), seg = q('.rhythms-pr_seg'), pill = q('.rhythms-pr_pill'), radios = [].slice.call(seg.querySelectorAll('[role="radio"]'));
    var save = q('.rhythms-pr_chip.is-save'), num = q('.rhythms-pr_num'), unit = q('[data-plan="pro"] .rhythms-pr_unit'), say = q('[data-plan="pro"] .rhythms-sr');
    var billLine = q('[data-plan="pro"] .rhythms-pr_bill span'), buy = q('[data-plan="pro"] .rhythms-pr_cta'), lab = q('.rhythms-pr_lab');
    var bill = null, timers = [], chipTimer = 0;
    // For screen readers: each plan's name is a heading (h2 > h3 > the lists' h4) and names its card
    [].forEach.call(root.querySelectorAll('.rhythms-pr_plan'), function (plan) {
      var name = plan.querySelector('.rhythms-pr_name');
      name.id = 'rhythms-plan-' + plan.dataset.plan;
      name.setAttribute('role', 'heading'); name.setAttribute('aria-level', '3');
      plan.setAttribute('aria-labelledby', name.id);
    });

    // The price. Digits in this face are not all as wide as each other, so a column also takes its digit's width.
    var W = {}, cols = [], shown = 0;   // cols[0] is the ones, cols[1] the tens, and so on
    var measure = function () {
      var probe = document.createElement('span');
      probe.style.cssText = 'position:absolute;visibility:hidden;white-space:pre';
      num.appendChild(probe);
      var size = parseFloat(getComputedStyle(num).fontSize) || 66;
      '0123456789'.split('').forEach(function (c) { probe.textContent = c; W[c] = probe.getBoundingClientRect().width / size; });
      num.removeChild(probe);
    };
    var setNum = function (n, still) {
      n = shown = Math.round(n);
      var digits = String(n).split('').reverse();
      if (still) num.classList.add('is-still');
      // a longer number gets a new column on the left, which opens up; a shorter one closes its left column
      while (cols.length < digits.length) {
        var c = document.createElement('span');
        c.className = 'rhythms-pr_col'; c.style.width = 0; c.style.opacity = 0;
        c.innerHTML = '<i>' + '0123456789'.split('').map(function (d) { return '<span>' + d + '</span>'; }).join('') + '</i>';
        num.insertBefore(c, cols.length ? cols[cols.length - 1] : null);
        cols.push(c);
      }
      while (cols.length > digits.length) {
        (function (gone) {
          gone.style.width = 0; gone.style.opacity = 0; gone.firstChild.style.transform = 'translateY(0)';
          setTimeout(function () { if (gone.parentNode) gone.parentNode.removeChild(gone); }, still ? 0 : 1000);
        })(cols.pop());
      }
      void num.offsetHeight;
      digits.forEach(function (d, i) {
        var col = cols[i], to = 'translateY(' + -d + 'em)';
        // a touch of blur while a digit is on its way
        if (!still && col.firstChild.style.transform !== to && col.firstChild.animate)
          col.firstChild.animate([{ filter: 'blur(0)' }, { filter: 'blur(2px)', offset: .3 }, { filter: 'blur(0)' }], { duration: 650, delay: i * 70 });
        col.style.setProperty('--p', i); col.style.width = W[d] + 'em'; col.style.opacity = 1;
        col.firstChild.style.transform = to;
      });
      if (still) { void num.offsetHeight; num.classList.remove('is-still'); }
    };
    measure();
    // the first measuring can happen before the face has loaded: measure again once it has
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { measure(); setNum(shown, true); });

    // small text: the old line steps up and out, the new one comes up from below
    var swap = function (el, html, first) {
      if (first || reduce) { el.innerHTML = html; return; }
      el.classList.add('is-out');
      timers.push(setTimeout(function () {
        el.innerHTML = html;
        el.classList.remove('is-out'); el.classList.add('is-in');
        void el.offsetHeight;
        el.classList.remove('is-in');
      }, 180));
    };
    // the pill squashes a little while it travels, and takes its shape back when it lands
    var slide = function (to, first) {
      if (!first && !reduce && pill.animate && window.DOMMatrixReadOnly) {
        var from = new DOMMatrixReadOnly(getComputedStyle(pill).transform).m41, w = pill.offsetWidth;
        if (pill.getAnimations) pill.getAnimations().forEach(function (a) { a.cancel(); });
        pill.animate([
          { transform: 'translateX(' + from + 'px) scale(1)' },
          { transform: 'translateX(' + (from + (to * w - from) * .6) + 'px) scale(1.07,.88)', offset: .38 },
          { transform: 'translateX(' + to * w + 'px) scale(1)' }
        ], { duration: 620, easing: 'cubic-bezier(.3,.7,.25,1)' });
      }
      pill.style.transform = 'translateX(' + to * 100 + '%)';
    };
    var pick = function (key, first) {
      if (key === bill) return;
      var b = BILL[key];
      bill = key;
      timers.forEach(clearTimeout); timers = [];
      radios.forEach(function (r) { var on = r.dataset.bill === key; r.setAttribute('aria-checked', on); r.tabIndex = on ? 0 : -1; });
      slide(ORDER.indexOf(key), first);
      // the chip leaves, takes its new words, and pops back (or stays away on Monthly)
      clearTimeout(chipTimer);
      var chip = function () { if (b.chip) save.textContent = b.chip; save.classList.toggle('is-on', !!b.chip); };
      if (first || reduce || !save.classList.contains('is-on')) chip();
      else { save.classList.remove('is-on'); chipTimer = setTimeout(chip, 220); }
      setNum(b.n, first);
      swap(unit, b.unit.map(function (u) { return '<span>' + u + '</span>'; }).join(''), first);
      swap(billLine, b.line, first);
      say.textContent = b.say;
      // the button says what you pay when you press it, and the numbers get told which plan was pressed
      swap(lab, roll('Get Pro · ' + b.cta), first);
      buy.setAttribute('aria-label', 'Get Pro, ' + b.cta);
      buy.setAttribute('data-rhythms-pro', key === 'life' ? 'lifetime' : 'pro');
    };
    root.addEventListener('click', function (e) { var b = e.target.closest('[data-bill]'); if (b) pick(b.dataset.bill); });
    root.addEventListener('keydown', function (e) {
      var on = e.target.closest('.rhythms-pr_seg');
      if (!on || (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft')) return;
      e.preventDefault();
      var next = ORDER[(ORDER.indexOf(bill) + (e.key === 'ArrowRight' ? 1 : 2)) % 3];
      pick(next); on.querySelector('[data-bill="' + next + '"]').focus();
    });
    pick('year', true);

    // Arriving: the tray comes up, Pro lifts out of it, the lists fill in line by line and the price counts up from
    // zero. Until then the real price is in the page, so whatever reads it without scrolling gets the right number.
    if (!reduce && window.IntersectionObserver) {
      root.classList.add('is-arriving');
      var io = new IntersectionObserver(function (entries) {
        if (!entries[0].isIntersecting) return;
        io.disconnect();
        setNum(0, true); root.classList.add('is-seen'); setNum(BILL[bill].n);
        setTimeout(function () { root.classList.remove('is-arriving', 'is-seen'); }, 2600);   // back to the plain styles
      }, { threshold: .15 });
      io.observe(tray);
    }
  }

  // =========================================================
  // Rhythms page: the download and buy buttons (7 Dec; this order since 9 Dec).
  // A Download button anywhere on the page first shows the plans: the page goes to the pricing section (Rim,
  // 9 Dec: no download and scroll at once). The Free plan's own button is the download: it gives the disk
  // image, and a small card shows the three steps of installing it, with a small copy of the window the disk
  // image opens. A phone or tablet can't run a Mac app, so there the same buttons send the page to your Mac:
  // the share sheet, or else the link on the clipboard. Get Pro opens the card in its Pro
  // state until there is a checkout. Every click goes to the Meta Pixel and GA4 when those are there.
  //   [data-rhythms-download]      a free download button. On a page that has one, the nav's a.rhythms-nav_download
  //                                counts too (other pages use that class for their own button, e.g. /cadence).
  //                                Its value names the spot for the numbers, e.g. "closing"; left empty,
  //                                the spot is read from where the button sits.
  //   [data-rhythms-plans]         "pro": a Get Pro button outside the plans. It scrolls to the plans and focuses Pro's button.
  //   [data-rhythms-pro]           "pro" or "lifetime": the buy button (the pricing switch sets which). Its own link is the
  //                                mail for a code, so it still leads somewhere if this script doesn't run.
  // Buying Pro (12 Dec): the button asks the licence server (RHYTHMS_SHOP, the rhythms repo's licence-server) for a
  // Stripe payment page for the plan the switch shows, and goes there. While the server's checkout isn't switched
  // on it answers nothing useful, and the "isn't open yet" card shows as before. After paying, Stripe sends people
  // back to this page with ?pro=cs_… and the card shows their code.
  // The download is the disk image, under one plain name that every release overwrites (Rim, 9 Dec: "Can it be
  // called rhythms.dmg?"; the Rhythms release script puts it there, the window itself shows the version). Not a
  // zip: that lets people run the app straight from Downloads, where macOS runs a hidden copy and updates can't
  // land (Rim, 7 Dec).
  var RHYTHMS_FILE = 'https://updates.digital-fengshui.com/Rhythms.dmg';
  var RHYTHMS_SHOP = 'https://rhythms-licence.dfs-helper-worker.workers.dev';
  var RHYTHMS_CODE_MAIL = 'mailto:info@digital-fengshui.com?subject=A%20code%20for%20Rhythms';   // the same mail the app's code screen writes
  function dfsRhythmsDownload() {
    var html = document.documentElement;
    if (html.hasAttribute('data-rhythms-get')) return;
    html.setAttribute('data-rhythms-get', '');
    var FREE = '[data-rhythms-download], a.rhythms-nav_download', PRO = '[data-rhythms-pro]';
    var url = RHYTHMS_FILE;
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // Touch is the main way in and nothing hovers: a phone or a tablet. An iPad that says it's a Mac counts too.
    var send = window.matchMedia('(hover: none) and (pointer: coarse)').matches ||
      (/^Mac/.test(navigator.platform || '') && navigator.maxTouchPoints > 1);
    var all = function (sel) { return [].slice.call(document.querySelectorAll(sel)); };
    var logo = document.querySelector('.rhythms-download svg, .rhythms-nav_download svg');
    var APPLE = logo ? '<svg viewBox="0 0 24 24" aria-hidden="true">' + logo.innerHTML + '</svg>' : '';
    var SEND = 'Send this to my Mac';
    // The link a phone sends. Its tag (nothing personal) lets the numbers tell a visit that came from a phone's share.
    var sendLink = location.origin + location.pathname + '?utm_source=send-to-mac&utm_medium=share';

    // Where a button sits, for the numbers: nav, hero, pricing-free, closing, or the name it carries.
    var place = function (el) {
      var plan = el.closest('[data-plan]');
      return el.getAttribute('data-rhythms-download') || (el.classList.contains('rhythms-nav_download') ? 'nav' :
        plan ? 'pricing-' + plan.getAttribute('data-plan') : el.closest('.section_rhythms-hero') ? 'hero' : 'closing');
    };
    // A click only goes to the Pixel or to GA when the visitor allows it (dfsConsent). A button that
    // carries data-fb-event itself is counted by that attribute (the footer's META TRIGGER, or
    // dfsPixelEvents below), so the Pixel doesn't get it twice.
    var track = function (el, pixel, ga, data, custom) {
      try { if (pixel && dfsConsent('marketing') && typeof window.fbq === 'function' && (!el || el.getAttribute('data-fb-event') !== pixel)) window.fbq(custom ? 'trackCustom' : 'track', pixel, data); } catch (e) {}
      try { if (dfsConsent('analytics') && typeof window.gtag === 'function') window.gtag('event', ga, data); } catch (e) {}
    };
    // A Lead is a person, not a click: the Pixel gets one per page view, and only from a Mac (the app is
    // no use anywhere else), when the download really starts. GA hears every click.
    var onMac = /Mac/.test(navigator.platform || navigator.userAgent || ''), led = false;

    // The card: built at the first click.
    var dialog, body;
    // Only the install: the app's own first screens take it from there. The file's name is the one being
    // downloaded, so it's the one to look for.
    var steps = function () {
      return ['Open <span>' + url.split('/').pop() + '</span> in Downloads.', 'Drag Rhythms into Applications.', 'Open Rhythms from Applications.'];
    };
    // What opening the disk image shows, drawn small: the same window as rhythms/scripts/dmg-background.swift
    // draws (660 x 400 under Finder's title bar; frame, 32 pt grid, the pixel arrow, the slot around Applications),
    // so keep the two in step. The app's icon is the one the compare table uses. A copy of it travels to the
    // slot, the way a drag in Finder looks. The folder is our own drawing, not Apple's artwork.
    var ICON = 'https://cdn.prod.website-files.com/67f2341f69b4c6d58de38b9d/6acf6c1b927d6afbe83bf0ff_compare-rhythms.png';
    var picture = function () {
      var app = '<image href="' + ICON + '" x="118" y="98" width="104" height="104" clip-path="url(#rhythms-get-tile)" preserveAspectRatio="xMidYMid slice"/>';
      return '<div class="rhythms-get_win" aria-hidden="true"><svg viewBox="0 0 660 428" focusable="false">' +
        '<defs><clipPath id="rhythms-get-tile"><rect x="118" y="98" width="104" height="104" rx="23.5"/></clipPath>' +
        '<pattern id="rhythms-get-grid" x="26" y="16" width="32" height="32" patternUnits="userSpaceOnUse"><path d="M.5 0v32M0 .5h32" fill="none" stroke="#3D3A36" stroke-opacity=".05"/></pattern></defs>' +
        '<rect class="rhythms-get_bar" width="660" height="28"/><circle cx="20" cy="14" r="6" fill="#FF5F57"/><circle cx="40" cy="14" r="6" fill="#FEBC2E"/><circle cx="60" cy="14" r="6" fill="#28C840"/>' +
        '<text class="rhythms-get_name" x="84" y="14.5" dominant-baseline="middle">Rhythms</text>' +
        '<g transform="translate(0 28)"><rect width="660" height="400" fill="#F1EDE3"/><rect x="26" width="608" height="336" fill="url(#rhythms-get-grid)"/>' +
        '<rect class="rhythms-get_slot" x="410.5" y="80.5" width="159" height="191" rx="8" fill="#FBF7EF" stroke="#3D3A36" stroke-opacity=".3" stroke-dasharray="3 3"/>' +
        '<path fill="#3D3A36" d="M283 147h66v6h-66zM325 129h6v6h-6zM331 135h6v6h-6zM337 141h6v6h-6zM337 153h6v6h-6zM331 159h6v6h-6zM325 165h6v6h-6z"/>' +
        '<path fill="none" stroke="#DFD5CA" stroke-dasharray="3 3" d="M0 .5h660M0 336.5h660M26.5 0v400M633.5 0v400"/>' +
        '<text class="rhythms-get_note" x="58" y="371.5">Drag Rhythms into Applications</text>' +
        '<path fill="#0A86CB" d="M431 115a8 8 0 0 1 8-8h31a8 8 0 0 1 5.7 2.3l5.6 5.7H541a8 8 0 0 1 8 8v66a8 8 0 0 1-8 8H439a8 8 0 0 1-8-8z"/><rect x="431" y="127" width="118" height="70" rx="8" fill="#35A8EE"/>' +
        app + '<text class="rhythms-get_label" x="170" y="233.5" dominant-baseline="middle" text-anchor="middle">Rhythms</text>' +
        '<text class="rhythms-get_label" x="490" y="233.5" dominant-baseline="middle" text-anchor="middle">Applications</text>' +
        '<g class="rhythms-get_drag">' + app + '</g></g></svg></div>';
    };
    var esc = function (text) { return String(text == null ? '' : text).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
    var title = function (text) { return '<h2 class="rhythms-get_title" id="rhythms-get-title" tabindex="-1">' + text + '</h2>'; };
    var VIEW = {
      download: function () {
        return title('Rhythms is on its way.') + picture() +
          '<ol class="rhythms-get_steps" role="list">' + steps().map(function (s, i) {
            return '<li><span class="rhythms-get_n" aria-hidden="true">' + (i + 1) + '</span><strong>' + s + '</strong></li>';
          }).join('') + '</ol>' +
          '<p class="rhythms-get_foot">Nothing downloading? <a href="' + url + '">Try again</a></p>';
      },
      pro: function () {
        return title('Pro checkout isn’t open yet.') +
          '<p class="rhythms-get_text">Start with the free version. It blocks sites and apps at the hours you choose. Pro switches on inside the app with a code, under Settings › Activate Pro, so there’s nothing to install twice.</p>' +
          '<a class="rhythms-get_btn" href="' + (send ? sendLink : url) + '" data-rhythms-download="pro-panel">' + APPLE + '<span>' + (send ? SEND : 'Download for Mac') + '</span></a>' +
          '<p class="rhythms-get_foot">Want a code now? <a href="' + RHYTHMS_CODE_MAIL + '">Mail <span>info@digital-fengshui.com</span></a></p>';
      },
      // DRAFT COPY (Claude's words, 12 Dec): Rim hasn't read these two cards yet.
      bought: function (it) {
        return title('This is your Pro code.') +
          '<p class="rhythms-get_text">Thank you. It works on 2 Macs.</p>' +
          '<div class="rhythms-get_code"><output>' + esc(it.code) + '</output><button type="button" class="rhythms-get_copy" data-code="' + esc(it.code) + '">Copy</button></div>' +
          '<ol class="rhythms-get_steps" role="list">' + ['Open Rhythms on your Mac', 'Go to Settings › Activate Pro', 'Paste the code'].map(function (s, i) {
            return '<li><span class="rhythms-get_n" aria-hidden="true">' + (i + 1) + '</span><strong>' + s + '</strong></li>';
          }).join('') + '</ol>' +
          '<p class="rhythms-get_foot">' + (it.mailed && it.email ? 'It’s in your mail too, at <span>' + esc(it.email) + '</span>.' : 'Keep it somewhere safe.') +
          (send ? '' : ' No Rhythms yet? <a href="' + url + '">Download it</a>') + '</p>';
      },
      waiting: function () {
        return title('Your payment is on its way.') +
          '<p class="rhythms-get_text">It isn’t through yet. Come back to this page in a minute: your code shows here.</p>' +
          '<p class="rhythms-get_foot">Still nothing? <a href="mailto:info@digital-fengshui.com?subject=My%20Rhythms%20Pro%20code">Mail <span>info@digital-fengshui.com</span></a></p>';
      },
      copied: function () {
        return title('The link is copied.') +
          '<p class="rhythms-get_text">Paste it in a note or a mail to yourself, then open it on your Mac. Rhythms is a Mac app, so that’s where the download is.</p>';
      }
    };
    var hide = function () {
      if (!dialog || !dialog.open || dialog.classList.contains('is-closing')) return;
      if (reduce) { dialog.close(); return; }
      dialog.classList.add('is-closing');
      setTimeout(function () { if (dialog.open) dialog.close(); }, 180);
    };
    var build = function () {
      dialog = document.createElement('dialog');
      dialog.className = 'rhythms-get';
      dialog.setAttribute('aria-labelledby', 'rhythms-get-title');
      dialog.setAttribute('data-lenis-prevent', '');
      dialog.innerHTML = '<div class="rhythms-get_card"><button type="button" class="rhythms-get_close" aria-label="Close">' +
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.4" d="M6 6l12 12M18 6 6 18"/></svg></button>' +
        '<div class="rhythms-get_body"></div></div>';
      body = dialog.querySelector('.rhythms-get_body');
      // Outside the card is the dialog itself (its backdrop); Esc arrives as "cancel".
      dialog.addEventListener('click', function (e) {
        if (e.target === dialog || e.target.closest('.rhythms-get_close')) hide();
        var copy = e.target.closest('.rhythms-get_copy');
        if (copy && navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(copy.getAttribute('data-code')).then(function () { copy.textContent = 'Copied'; }, function () {});
      });
      dialog.addEventListener('cancel', function (e) { e.preventDefault(); hide(); });
      // The page holds still under the card: Lenis leaves the wheel alone here (data-lenis-prevent), and the
      // card only scrolls itself, when it's taller than the screen. Safari would also scroll the page on Space.
      var fits = function () { return dialog.scrollHeight <= dialog.clientHeight; };
      var hold = function (e) { if (e.target === dialog || fits()) e.preventDefault(); };
      dialog.addEventListener('wheel', hold, { passive: false });
      dialog.addEventListener('touchmove', hold, { passive: false });
      dialog.addEventListener('keydown', function (e) {
        if (/^(PageUp|PageDown|Home|End|ArrowUp|ArrowDown| )$/.test(e.key) && e.target.tagName !== 'BUTTON' && fits()) e.preventDefault();
      });
      dialog.addEventListener('close', function () { dialog.classList.remove('is-closing'); });   // the browser hands the focus back to the button
      document.body.appendChild(dialog);
    };
    var show = function (view, it) {
      if (!window.HTMLDialogElement) return;   // a very old browser: the download itself still starts
      if (!dialog) build();
      body.innerHTML = VIEW[view](it);
      dialog.classList.remove('is-closing');
      if (!dialog.open) dialog.showModal();
      dialog.scrollTop = 0;
      body.querySelector('.rhythms-get_title').focus({ preventScroll: true });
    };

    // The Free plan: where every other Download button leads, and the one that gets a mark once its download ran.
    var freePlan = function () { return document.querySelector('[data-rhythms-pricing] [data-plan="free"]'); };
    var mark = function () {
      var plan = freePlan(), top = plan && plan.querySelector('.rhythms-pr_top');
      if (!top || top.querySelector('.rhythms-pr_chip')) return;
      var chip = document.createElement('span');
      chip.className = 'rhythms-pr_chip is-yours'; chip.textContent = 'Your download';
      top.appendChild(chip); void chip.offsetHeight; chip.classList.add('is-on');
    };
    // The plans come to the middle of the screen under the top bar; where they're stacked, the Free one does.
    // The Free plan's button takes the focus, so Enter goes on from there.
    // which: "pro" when a Get Pro button higher up sent them (its plan gets the focus, and the screen where they're stacked).
    var toPlans = function (which) {
      var plan = (which === 'pro' && document.querySelector('[data-rhythms-pricing] [data-plan="pro"]')) || freePlan();
      var tray = plan.parentNode, box = tray.getBoundingClientRect(), cta = plan.querySelector('.rhythms-pr_cta');
      var bar = document.querySelector('.navbar_component'), under = bar ? bar.offsetHeight : 0;   // the top bar stays on screen
      if (box.height > window.innerHeight - under - 48) box = plan.getBoundingClientRect();
      var y = Math.round(box.top + window.pageYOffset - under - Math.max(24, (window.innerHeight - under - box.height) / 2));
      if (window.lenis && typeof window.lenis.scrollTo === 'function') window.lenis.scrollTo(y, reduce ? { immediate: true } : { duration: 1.6 });
      else window.scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
      if (cta) try { cta.focus({ preventScroll: true }); } catch (e) {}
    };

    // The licence server, with a limit on the wait. Gives the answer's status and body, or null when it can't be reached.
    var shop = function (path, body) {
      if (!window.fetch) return Promise.resolve(null);
      var stop = window.AbortController ? new AbortController() : null, timer = setTimeout(function () { if (stop) stop.abort(); }, 8000);
      return fetch(RHYTHMS_SHOP + path, { method: body ? 'POST' : 'GET', headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined, signal: stop ? stop.signal : undefined })
        .then(function (r) { return r.json().then(function (j) { return { status: r.status, body: j || {} }; }); })
        .catch(function () { return null; })
        .then(function (answer) { clearTimeout(timer); return answer; });
    };
    // Back from Stripe (?pro=cs_…): the code for that payment. A payment can be a moment behind, so it asks a few times.
    var bought = function (session, tries) {
      shop('/checkout/code?session=' + encodeURIComponent(session)).then(function (a) {
        if (a && a.status === 200 && a.body.code) {
          show('bought', a.body);
          track(null, '', 'rhythms_pro_bought', { plan: a.body.plan });
        }
        else if (a && (a.status === 400 || a.status === 404)) return;   // not a payment of ours: nothing to show
        else if (tries < 5) setTimeout(function () { bought(session, tries + 1); }, 2000);
        else show('waiting');
      });
    };

    // On a phone or tablet: the share sheet (AirDrop, Mail, Notes), else the link on the clipboard, else a mail to yourself.
    var sendToMac = function (el, at) {
      var link = sendLink, data = { content_name: 'Rhythms for Mac', position: at };
      var done = function (method) { data.method = method; track(el, 'SendToMac', 'rhythms_send_to_mac', data, true); };
      var mail = function () { done('mail'); location.href = 'mailto:?subject=' + encodeURIComponent('Rhythms for Mac') + '&body=' + encodeURIComponent(link); };
      var copy = function () {
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(link).then(function () { done('copy'); show('copied'); }, mail);
        else mail();
      };
      if (navigator.share) navigator.share({ title: 'Rhythms for Mac', url: link }).then(function () { done('share'); }, function (err) { if (!err || err.name !== 'AbortError') copy(); });
      else copy();
    };

    document.addEventListener('click', function (e) {
      if (!e.target.closest) return;
      // A Get Pro button outside the plans (under the lock tiles): it shows the plans, with Pro in focus. The choice
      // between monthly, yearly and once is made there, so it never goes straight to paying.
      var plans = e.target.closest('[data-rhythms-plans]');
      if (plans && freePlan()) {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;   // its own link, #pricing, in a new tab or window
        e.preventDefault(); e.stopPropagation();
        track(plans, '', 'rhythms_to_plans', { position: 'locks-pro' });
        toPlans(plans.getAttribute('data-rhythms-plans'));
        return;
      }
      var pro = e.target.closest(PRO), free = !pro && e.target.closest(FREE);
      if (pro) {
        if (!window.HTMLDialogElement) return;   // a very old browser: the button's own link (the mail for a code) does the work
        e.preventDefault();
        var life = pro.getAttribute('data-rhythms-pro') === 'lifetime';
        var bill = document.querySelector('[data-rhythms-pricing] [data-bill][aria-checked="true"]');
        var plan = life ? 'life' : bill && bill.getAttribute('data-bill') === 'month' ? 'month' : 'year';
        var data = { content_name: life ? 'Rhythms Lifetime' : 'Rhythms Pro', position: life ? 'pricing-lifetime' : 'pricing-pro', plan: { life: 'lifetime', month: 'monthly', year: 'yearly' }[plan] };
        track(pro, 'ProInterest', 'rhythms_pro_click', data, true);
        if (pro.getAttribute('aria-busy') === 'true') return;   // a second press while the first is asking
        pro.setAttribute('aria-busy', 'true');
        shop('/checkout', { plan: plan }).then(function (a) {
          pro.removeAttribute('aria-busy');
          var to = a && a.status === 200 && String(a.body.url || '');
          // Only ever on to Stripe's own payment page. Anything else (the checkout isn't switched on, no network): the card.
          if (!to || to.indexOf('https://checkout.stripe.com/') !== 0) { show('pro'); return; }
          // InitiateCheckout only now: there is a checkout to start, and the Pixel shouldn't learn from ones that never were.
          track(pro, 'InitiateCheckout', 'begin_checkout', data);
          location.href = to;
        });
        return;
      }
      if (!free) return;
      if (send) { e.preventDefault(); sendToMac(free, place(free)); return; }
      var mod = e.metaKey || e.ctrlKey || e.shiftKey || e.altKey;
      // Anywhere but on the plans or in the card, Download first shows the plans. Webflow's own handler for a
      // "#pricing" link would scroll to the section's top instead, so the click stops here (this listens first).
      if (freePlan() && !free.closest('[data-rhythms-pricing], .rhythms-get')) {
        if (mod) return;   // its own link, #pricing, in a new tab or window
        e.preventDefault(); e.stopPropagation();
        track(free, '', 'rhythms_to_plans', { position: place(free) });
        toPlans();
        return;
      }
      var lead = onMac && !led && dfsConsent('marketing') && typeof window.fbq === 'function';   // a press before the cookie answer doesn't use it up
      track(free, lead ? 'Lead' : '', 'rhythms_download', { content_name: 'Rhythms for Mac', position: place(free) });
      if (lead) led = true;
      if (free.tagName === 'A') free.href = url; else location.href = url;
      if (!mod) { mark(); setTimeout(function () { show('download'); }, 0); }   // after the click has run its course: show() rebuilds the card, and the press may have been in it
    }, true);

    var paid = (location.search.match(/[?&]pro=(cs_[A-Za-z0-9_]{10,})/) || [])[1];
    if (paid && window.HTMLDialogElement) bought(paid, 0);

    if (send) {
      // The buttons say what they do here, and one line under the hero button says why.
      html.classList.add('rhythms-send');
      all(FREE).forEach(function (a) {
        if (a.tagName === 'A') a.href = sendLink;   // the link that gets sent; a "#pricing" would still scroll (Webflow's own handler)
        var text = a.classList.contains('rhythms-nav_download') || a.closest('[data-plan]') ? 'Send to Mac' : SEND;   // the nav and the Free card are narrow
        var holder = a.querySelector('.rhythms-roll, .rhythms-download_text, .rhythms-nav_download-text');
        if (holder) holder.innerHTML = holder.classList.contains('rhythms-roll') ? '<b>' + text + '</b>' : text;
        else if (!a.children.length) a.textContent = text;
        a.setAttribute('aria-label', text);
      });
      all('.rhythms-download_note').forEach(function (note) { note.innerHTML = '<span>Rhythms is a free Mac app.</span> <span>Send yourself the link.</span>'; });
      return;
    }
    // On a computer: the Free plan's button is the download; the others lead to the plans (their own link says so
    // too, for a new tab). With no plans on the page, every button downloads.
    all(FREE).forEach(function (a) { if (a.tagName === 'A') a.href = !freePlan() || a.closest('[data-rhythms-pricing]') ? url : '#pricing'; });
  }

  // Meta Pixel: the site's footer script (META TRIGGER) binds the [data-fb-event] elements that exist while
  // the page loads, so a button a script builds later was never counted. Those are caught here, on the
  // document. The ones the footer script already has are left to it, so nothing is counted twice.
  function dfsPixelEvents() {
    if (!window.WeakSet) return;
    var bound = new WeakSet();
    [].forEach.call(document.querySelectorAll('[data-fb-event]'), function (el) { bound.add(el); });
    document.addEventListener('click', function (e) {
      var el = e.target.closest && e.target.closest('[data-fb-event]');
      var name = el && !bound.has(el) && el.getAttribute('data-fb-event');
      try { if (name && dfsConsent('marketing') && typeof window.fbq === 'function') window.fbq('track', name); } catch (err) {}
    });
  }

  // May this visitor's clicks be counted? kind is "marketing" (the Meta Pixel) or "analytics" (GA).
  // The cookie banner (Consent Pro) keeps the answer in its fs-consent cookie. With no answer yet it is
  // a no wherever the banner asks first (opt-in: the EU and UK), and a yes where no banner is shown.
  function dfsConsent(kind) {
    try {
      var m = document.cookie.match(/(?:^|;\s*)fs-consent=([^;]+)/);
      if (m) { var c = JSON.parse(decodeURIComponent(m[1])); return !!(c && c.choices && c.choices[kind]); }
      var cp = window.FinsweetConsentPro, inst = cp && cp.instanceConfig;
      if (inst) return inst.mode !== 'opt-in';
      return window.fs_consent_pro_detected_region_is_eu !== true;
    } catch (e) { return false; }
  }

  function dfsRhythmsMarquee() {
    var source = document.querySelector('[data-rhythms-marquee]');
    var component = source.parentNode;
    var label = component.querySelector('.rhythms-marquee_label');
    var gs = window.gsap;
    if (!gs || !label) return;   // without GSAP the plain Webflow row stays
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var LOCK = 'M7 10V8a5 5 0 0 1 10 0v2h1.5A1.5 1.5 0 0 1 20 11.5v8a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19.5v-8A1.5 1.5 0 0 1 5.5 10zm2.5 0h5V8a2.5 2.5 0 0 0-5 0z';
    // Rim's settings from the lab (14 Dec): logos only, square tiles, the name under the line
    var WAVE = reduce ? 0 : 0.55, SPEED = 70, GAP = 12;
    // Osmo's Wavy Marquee, its numbers kept
    var scrollSpeed = 0.0075, dragSpeed = 0.5, maxDragSpeed = 75, dragEase = 0.1;
    var waveBoost = 0.01, itemsPerWave = 10, waveTravel = 0.25, fullCircle = Math.PI * 2;

    // What the row shows comes from the Webflow chips: a name, and its icon (or the 18+ badge)
    var CHIPS = [].map.call((source.querySelector('.rhythms-marquee_list') || source).querySelectorAll('.rhythms-chip'), function (chip) {
      var name = chip.querySelector('.rhythms-chip_name'), img = chip.querySelector('img'), badge = chip.querySelector('.rhythms-chip_badge');
      return { name: name ? name.textContent.trim() : '', src: img ? img.getAttribute('src') : '', badge: badge ? badge.textContent.trim() : '' };
    }).filter(function (c) { return c.name && (c.src || c.badge); });
    if (!CHIPS.length) return;
    var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
    var batch = CHIPS.map(function (c) {
      var logo = c.src ? '<img class="rhythms-strip_icon" src="' + esc(c.src) + '" alt="" draggable="false" decoding="async">' : '<span class="rhythms-strip_badge">' + esc(c.badge) + '</span>';
      return '<div class="rhythms-strip_item"><div class="rhythms-strip_tile" title="' + esc(c.name) + '"><span class="rhythms-strip_mark">' + logo +
        '<span class="rhythms-strip_lock"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="' + LOCK + '"/></svg></span></span></div></div>';
    }).join('');

    var strip = document.createElement('div');
    strip.className = 'rhythms-strip';
    strip.setAttribute('role', 'img');
    strip.setAttribute('aria-label', CHIPS.map(function (c) { return c.name; }).join(', '));
    strip.innerHTML = '<div class="rhythms-strip_layer is-open"><div class="rhythms-strip_list"></div></div>' +
      '<div class="rhythms-strip_layer is-shut" aria-hidden="true"><div class="rhythms-strip_list"></div></div>';
    var said = document.createElement('div');
    said.className = 'rhythms-strip_said';
    said.setAttribute('aria-hidden', 'true');
    // The dashed line can be a Webflow element (so the Designer shows it); otherwise it's made here
    var gate = component.querySelector('.rhythms-marquee_gate');
    if (!gate) { gate = document.createElement('div'); gate.className = 'rhythms-marquee_gate'; gate.setAttribute('aria-hidden', 'true'); component.appendChild(gate); }
    source.parentNode.insertBefore(strip, source.nextSibling);
    strip.parentNode.insertBefore(said, strip.nextSibling);
    component.classList.add('is-strip');
    var openList = strip.querySelector('.is-open .rhythms-strip_list'), shutList = strip.querySelector('.is-shut .rhythms-strip_list');
    var setOpenX = gs.quickSetter(openList, 'x', 'px'), setShutX = gs.quickSetter(shutList, 'x', 'px');

    var items = [], loopWidth = 0, waveLength = 0, averageWidth = 1, travel = 0, width = 0, gateX = 0;
    var speed = 1, targetSpeed = 1, direction = -1, dragging = false, quiet = false;

    // Measured here (and again when the width changes), so a frame never reads the layout
    function build() {
      openList.innerHTML = batch + batch;
      var first = openList.children;
      loopWidth = first[CHIPS.length].offsetLeft - first[0].offsetLeft;
      width = strip.offsetWidth;
      if (!loopWidth || !width) return;
      gateX = width / 2;
      var html = '', batches = Math.max(2, Math.ceil(width / loopWidth) + 1);
      for (var b = 0; b < batches; b++) html += batch;
      openList.innerHTML = html;
      shutList.innerHTML = html;
      var open = [].slice.call(openList.children), shut = [].slice.call(shutList.children), sum = 0, tall = 0;
      shut.forEach(function (s) { s.firstChild.classList.add('is-closed'); });
      items = open.map(function (el, i) {
        var box = el.getBoundingClientRect(), spot = el.querySelector('.rhythms-strip_lock').getBoundingClientRect();
        if (i < CHIPS.length) sum += el.offsetWidth;
        tall = Math.max(tall, el.offsetHeight);
        return { name: CHIPS[i % CHIPS.length].name, x: el.offsetLeft, w: el.offsetWidth, h: el.offsetHeight, spotRight: spot.right - box.left,
          shut: shut[i], lock: shut[i].querySelector('.rhythms-strip_lock'),
          setOpenY: gs.quickSetter(el, 'y', 'px'), setShutY: gs.quickSetter(shut[i], 'y', 'px'), closed: null, lastX: null };
      });
      averageWidth = sum / CHIPS.length;
      waveLength = Math.max(width, averageWidth * itemsPerWave);
      // The row is as tall as its tallest wave, plus room for the lock's pop
      strip.style.height = Math.ceil(tall * (1 + 2 * (WAVE + 0.05)) + 24) + 'px';
      // The line runs from under the label, through the row, down to the name
      var top = label.offsetTop + label.offsetHeight + 4;
      gate.style.top = top + 'px';
      gate.style.bottom = 'auto';
      gate.style.height = (strip.offsetTop + strip.offsetHeight - 2 - top) + 'px';
      quiet = true; render(); quiet = false;
    }

    // The name at the line. It stays in its place; the word changes the way the row moves: out to the side the
    // chips leave on, in from the side they come from. Names that come too fast to read (a hard drag) just switch.
    var saying = null, saidAt = 0;
    function say(text) {
      if (saying === text && said.firstChild) return;
      var now = Date.now(), fast = now - saidAt < 320;
      saying = text; saidAt = now;
      var old = [].slice.call(said.children);
      var span = document.createElement('span');
      span.textContent = text;
      said.appendChild(span);
      old.forEach(function (o) { gs.killTweensOf(o); });
      if (quiet || fast || reduce) { old.forEach(function (o) { o.remove(); }); return; }
      // One after the other, so two words are never readable on top of each other
      old.forEach(function (o) { gs.to(o, { x: direction * 10, opacity: 0, duration: 0.14, ease: 'power1.in', onComplete: function () { o.remove(); } }); });
      gs.fromTo(span, { x: -direction * 10, opacity: 0 }, { x: 0, opacity: 1, duration: 0.26, ease: 'power2.out', delay: 0.13 });
    }

    var lastPulse = 0;
    function pulse() {
      var now = Date.now();
      if (now - lastPulse < 400) return;
      lastPulse = now;
      gs.fromTo(gate, { opacity: 0.9 }, { opacity: 0.35, duration: 0.8, ease: 'power2.out', overwrite: true });
    }
    // The blue lock pops onto the greyed logo; dragged back over the line it leaves again
    function setClosed(it, closed, animate) {
      it.closed = closed;
      gs.killTweensOf(it.lock);
      if (!animate || reduce) gs.set(it.lock, { scale: closed ? 1 : 0 });
      else if (closed) gs.fromTo(it.lock, { scale: 0 }, { scale: 1, duration: 0.5, ease: 'back.out(2.6)' });
      else gs.to(it.lock, { scale: 0, duration: 0.25, ease: 'power2.in' });
      if (closed && animate && !reduce) pulse();
    }

    function render() {
      if (!loopWidth) return;
      var x = gs.utils.wrap(-loopWidth, 0, travel);
      var waveY = WAVE ? WAVE + (speed - 1) * waveBoost : 0;
      var phase = travel / waveLength * fullCircle * waveTravel;
      setOpenX(x); setShutX(x);
      var atGate = null;
      for (var i = 0; i < items.length; i++) {
        var it = items[i], itemX = it.x + x;
        if (itemX + it.w < -40 || itemX > width + 40) { it.lastX = null; continue; }
        var y = Math.sin(itemX / waveLength * fullCircle + phase) * it.h * waveY;
        it.setOpenY(y); it.setShutY(y);
        // The lock comes once all of it is past the line, so it never shows cut in half
        var closed = itemX + it.spotRight < gateX;
        // A tile that jumped (the loop wrapping, a new width) takes its state without a show
        var jumped = it.lastX === null || Math.abs(itemX - it.lastX) > 80;
        if (closed !== it.closed) setClosed(it, closed, !jumped);
        it.lastX = itemX;
        if (itemX - GAP / 2 <= gateX && gateX < itemX + it.w + GAP / 2) atGate = it;
      }
      if (atGate) say(atGate.name);
    }

    function tick(time, deltaTime) {
      if (!loopWidth) return;
      speed += ((targetSpeed !== 1 ? targetSpeed : 1) - speed) * dragEase;
      if (targetSpeed !== 1) targetSpeed += (1 - targetSpeed) * dragEase;
      travel += SPEED * speed * direction * Math.min(deltaTime, 100) / 1000;
      render();
    }

    build();
    // A new width (a resize, a turned phone) measures again; the row's own height change doesn't
    var resizing = 0;
    if ('ResizeObserver' in window) new ResizeObserver(function () {
      if (strip.offsetWidth === width) return;
      clearTimeout(resizing);
      resizing = setTimeout(build, 150);
    }).observe(component);
    if (reduce) return;   // a still row: closed left of the line, open right of it

    // Only moves while it's on screen
    if ('IntersectionObserver' in window) new IntersectionObserver(function (entries) {
      if (entries[0].isIntersecting) gs.ticker.add(tick); else gs.ticker.remove(tick);
    }).observe(component);
    else gs.ticker.add(tick);

    var ST = window.ScrollTrigger;
    if (!ST) return;
    // Drag the row either way: it follows, then finds its own pace and direction again
    if (ST.observe) ST.observe({
      target: strip, type: 'touch,pointer', lockAxis: true,
      onChangeX: function (self) {
        if (!self.deltaX) return;
        dragging = true; strip.classList.add('is-dragging');
        direction = self.deltaX > 0 ? 1 : -1;
        targetSpeed = Math.min(1 + Math.abs(self.deltaX) / averageWidth * 100 * dragSpeed, maxDragSpeed);
      },
      onRelease: function () { dragging = false; strip.classList.remove('is-dragging'); direction = -1; }
    });
    // Scrolling the page pushes it along
    ST.create({
      trigger: strip, start: 'top bottom', end: 'bottom top',
      onUpdate: function (self) { if (!dragging) speed = 1 + Math.abs(self.getVelocity()) * scrollSpeed; }
    });
  }

  // =========================================================
  // RHYTHMS NOTE — the app's note on the Rhythms window (/rhythms hero, the Fundamentals V2 page's Rhythms section)
  // Like Toast.swift: centred, low, ten seconds with a draining bar, hover holds it, ✕ closes it; it rises in a
  // little and fades when it goes. The app has two notes (Engine.swift, Hourglass.swift): an Hourglass has five
  // minutes left, and something is resting. The Hourglass's comes first and then every other time (Rim, 14 Dec:
  // "I find these hourglass pop-ups a lot more useful"); the Webflow text of the note is that one too. What rests
  // is read from the app demo on the page (dfsRhythms), which also keeps the Hourglass's card at five minutes.
  // Without motion the note just stands.
  // =========================================================
  function dfsRhythmsToast() {
    var gs = window.gsap;
    if (!gs || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    [].forEach.call(document.querySelectorAll('[data-rhythms-toast]'), function (toast) {
      var tagEl = toast.querySelector('[data-rhythms-toast-tag]'), message = toast.querySelector('[data-rhythms-toast-message]');
      var bar = toast.querySelector('.rhythms-toast_bar'), close = toast.querySelector('[data-rhythms-toast-close]');
      if (!tagEl || !message || !bar) return;
      var CLOSED = ['TikTok', 'YouTube', 'Instagram', 'Netflix', 'Reddit'];   // fallback; the live list comes from the app demo
      var SECONDS = 10, index = 0, site = 0, drain = null, open = true, seen = true, waiting = false;
      bar.style.animation = 'none';
      function run() { if (drain) drain.kill(); drain = gs.to(bar, { scaleX: 0, duration: SECONDS * gs.getProperty(bar, 'scaleX'), ease: 'none', onComplete: hide, paused: !seen }); }
      function show() {
        if (!seen) { waiting = true; return; }   // off screen: the next one waits until the window is back
        waiting = false;
        open = true;
        var glass = index % 2 === 0 && window.dfsRhythms && window.dfsRhythms.warn ? window.dfsRhythms.warn() : null;
        if (glass) {
          tagEl.textContent = glass;   // like the app: the note is tagged with the rhythm's name
          message.textContent = '5 minutes left today.';
        } else {
          tagEl.textContent = 'Evenings';
          var list = (window.dfsRhythms && window.dfsRhythms.sitesOf('Evenings')) || [];
          if (!list.length) list = CLOSED;
          message.textContent = list[site++ % list.length] + ' is resting until tomorrow 07:00.';
        }
        gs.set(bar, { scaleX: 1 });
        gs.fromTo(toast, { autoAlpha: 0, yPercent: 16 }, { autoAlpha: 1, yPercent: 0, duration: 0.45, ease: 'power3.out' });
        run();
      }
      function hide() {
        if (!open) return;
        open = false;
        if (drain) drain.kill();
        gs.to(toast, { autoAlpha: 0, duration: 0.4, ease: 'power1.inOut', onComplete: function () { index++; setTimeout(show, 2400); } });
      }
      toast.addEventListener('mouseenter', function () { if (!open) return; if (drain) { drain.kill(); drain = null; } gs.to(bar, { scaleX: 1, duration: 0.4, ease: 'power2.out' }); });
      toast.addEventListener('mouseleave', function () { if (open) run(); });
      if (close) close.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); hide(); });
      run();
      // Nothing ticks while the window is off screen
      if ('IntersectionObserver' in window) new IntersectionObserver(function (entries) {
        seen = entries[0].isIntersecting;
        if (!seen) { if (drain) drain.pause(); }
        else if (waiting) show();
        else if (open && drain) drain.resume();
        else if (open && !toast.matches(':hover')) run();
      }).observe(toast.closest('section') || toast);
    });
  }

  // =========================================================
  // HELP MAIL — a mailto link with data-help-mail="<subject>" opens a ready-made email: the subject,
  // a short message, and the email address the visitor already typed on the page (Memberstack's
  // email field), so we know which account it is. Used for "Trouble logging in?" on /login.
  // =========================================================
  function dfsHelpMail() {
    document.querySelectorAll('a[data-help-mail]').forEach(function (link) {
      var to = (link.getAttribute('href') || '').replace(/^mailto:/i, '').split('?')[0] || 'info@digital-fengshui.com';
      function build() {
        var field = document.querySelector('[data-ms-member="email"]') || document.querySelector('input[type="email"]');
        var email = field ? (field.value !== undefined ? field.value : field.textContent).trim() : '';
        var body = link.getAttribute('data-help-body') === 'account'
          ? 'Hi Digital Feng Shui,\n\nMy account email: ' + email + '\nMy question: \n\nThanks!'
          : 'Hi Digital Feng Shui,\n\nI\'m having trouble logging in.\n\nMy account email: ' + email +
            '\nWhat happens: \n\nThanks!';
        link.setAttribute('href', 'mailto:' + to + '?subject=' + encodeURIComponent(link.getAttribute('data-help-mail') || 'Trouble logging in') +
          '&body=' + encodeURIComponent(body));
      }
      build();
      ['mousedown', 'touchstart', 'focus', 'click'].forEach(function (type) { link.addEventListener(type, build, { passive: true }); });
    });
  }

  // =========================================================
  // LOGIN HELP — /login: "Trouble logging in?" ([data-login-help-toggle]) opens a second blue box
  // ([data-login-help]) under the Resend row. It shows the address the code went to
  // ([data-login-help-email]), so a typo is easy to spot, and a "Send us a message" link
  // (data-help-mail, see above). Click again to close. styles.css hides the box until it opens.
  // =========================================================
  function dfsLoginHelp() {
    var box = document.querySelector('[data-login-help]');
    var toggle = document.querySelector('[data-login-help-toggle]');
    if (!box || !toggle) return;
    var gs = window.gsap;
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var emailEl = box.querySelector('[data-login-help-email]');
    toggle.setAttribute('role', 'button');
    toggle.setAttribute('aria-expanded', 'false');
    // Opening: the box makes room first, then the text and the link fade in together (nothing is
    // uncovered line by line, so the link doesn't pop in last). Closing goes the other way.
    var inner = box.firstElementChild || box;
    var CLEAR = 'height,padding,margin,opacity,visibility,transform';
    function setOpen(on) {
      toggle.setAttribute('aria-expanded', on ? 'true' : 'false');
      if (gs) gs.killTweensOf([box, inner]);
      if (on) {
        var field = document.querySelector('[data-ms-member="email"]');
        if (emailEl) emailEl.textContent = (field && field.value.trim()) || 'your email';
        box.classList.add('is-open');
        if (!gs || reduce) return;
        var cs = getComputedStyle(box);
        gs.timeline()
          .fromTo(box, { height: 0, paddingTop: 0, paddingBottom: 0, marginBottom: 0, autoAlpha: 0 },
            { height: 'auto', paddingTop: cs.paddingTop, paddingBottom: cs.paddingBottom, marginBottom: cs.marginBottom, autoAlpha: 1,
              duration: 0.45, ease: 'power3.inOut', clearProps: CLEAR }, 0)
          .fromTo(inner, { autoAlpha: 0, y: 6 }, { autoAlpha: 1, y: 0, duration: 0.35, ease: 'power2.out', clearProps: CLEAR }, 0.3);
        return;
      }
      var shut = function () { box.classList.remove('is-open'); if (gs) gs.set([box, inner], { clearProps: CLEAR }); };
      if (!gs || reduce) { shut(); return; }
      gs.timeline({ onComplete: shut })
        .to(inner, { autoAlpha: 0, duration: 0.15, ease: 'power1.out' }, 0)
        .to(box, { height: 0, paddingTop: 0, paddingBottom: 0, marginBottom: 0, autoAlpha: 0, duration: 0.35, ease: 'power3.inOut' }, 0.1);
    }
    toggle.addEventListener('click', function (e) {
      e.preventDefault();
      setOpen(!box.classList.contains('is-open'));
    });
  }

  // =========================================================
  // SQUARE FIELD ICONS — the success / error icons in form fields (.form-field-icon, a Webflow embed)
  // beside the pick-one groups (.radiocheck-field-icon, Rim 25 Nov), in the form notices (.form-notification-icon) and the
  // Memberstack toast (.toast-icon-c, e.g. "We've sent you a code", Rim 26 Nov) were circles; the outline becomes a square with barely rounded corners, more on-brand. The tick
  // and the exclamation mark inside stay as they are.
  // =========================================================
  function dfsSquareFieldIcons() {
    var SQUARE = 'M4.5 3.5h15a1 1 0 0 1 1 1v15a1 1 0 0 1-1 1h-15a1 1 0 0 1-1-1v-15a1 1 0 0 1 1-1Z';
    var SQUARE_BIG = 'M3.5 2.5h17a1 1 0 0 1 1 1v17a1 1 0 0 1-1 1h-17a1 1 0 0 1-1-1v-17a1 1 0 0 1 1-1Z';   // the toast's 2–22 circle
    document.querySelectorAll('.form-field-icon svg path, .radiocheck-field-icon svg path, .form-notification-icon svg path, .toast-icon-c svg path').forEach(function (path) {
      var d = path.getAttribute('d') || '';
      if (/^M3 12C3 /.test(d) || /^M12 3C16\.971 3 21 7\.029/.test(d)) path.setAttribute('d', SQUARE);
      else if (/^M12 22C17\.5228 22 22 17\.5228/.test(d)) path.setAttribute('d', SQUARE_BIG);
    });
  }

  // =========================================================
  // GREETING — "Hi Rim 👋" when we know the member's first name, otherwise just "Hi 👋".
  // Put data-greet-name on the name span. styles.css hides it until a name is found,
  // so a placeholder like {firstName} never shows.
  // =========================================================
  function dfsGreeting() {
    var els = document.querySelectorAll('[data-greet-name]');
    var tries = 0;
    function show(name) {
      els.forEach(function (el) {
        if (!name) return;
        el.textContent = name;
        el.classList.add('is-known');
      });
    }
    (function check() {
      var ms = window.$memberstackDom;
      if (ms && ms.getCurrentMember) {
        ms.getCurrentMember().then(function (res) {
          var f = res && res.data && res.data.customFields;
          show(f && f['first-name'] ? String(f['first-name']).trim() : '');
        }).catch(function () {});
        return;
      }
      if (++tries < 20) setTimeout(check, 250); // Memberstack loads with defer
    })();
  }

  // =========================================================
  // GRID ZIPS — now and then a thin blue line glides down a grid background
  // (same effect as the Rhythms page hero, which has its own copy).
  // Put data-grid-zips on a .grid-background. Give it a selector, e.g.
  // data-grid-zips=".feedback_form", to keep the lines out from behind that element.
  // The line style (.dfs-grid-zip) lives in styles.css.
  // =========================================================
  function dfsGridZips() {
    if (typeof gsap === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var STEP = 32; // the grid's line spacing (2rem)

    document.querySelectorAll('[data-grid-zips]').forEach(function (grid) {
      var sel = grid.getAttribute('data-grid-zips');
      var avoid = sel ? document.querySelector(sel) : null;
      var visible = false, live = 0;
      new IntersectionObserver(function (entries) { visible = entries[0].isIntersecting; }).observe(grid);

      function zip() {
        setTimeout(zip, 300 + Math.random() * 700);
        if (!visible || document.hidden || live > 6) return;
        var box = grid.getBoundingClientRect(), cols = Math.floor(box.width / STEP);
        var top = Math.max(0, -box.top), bottom = Math.min(box.height, window.innerHeight - box.top);
        var length = 56 + Math.random() * 120, travel = 140 + Math.random() * 300;
        if (cols < 2 || bottom - top < length + travel) return;
        var x = (1 + Math.floor(Math.random() * (cols - 1))) * STEP;
        var y = top + Math.random() * (bottom - top - length - travel);
        if (avoid) {
          var a = avoid.getBoundingClientRect();
          if (x > a.left - box.left && x < a.right - box.left &&
            y + length + travel > a.top - box.top && y < a.bottom - box.top) return;
        }
        var line = document.createElement('span');
        line.className = 'dfs-grid-zip';
        line.style.left = x + 'px';
        line.style.top = y + 'px';
        line.style.height = length + 'px';
        grid.appendChild(line); live++;
        gsap.fromTo(line, { y: 0, autoAlpha: 0 }, {
          y: travel, duration: 1.4 + Math.random() * 1.2, ease: 'power1.inOut',
          keyframes: { autoAlpha: [0, 1, 1, 0] },
          onComplete: function () { line.remove(); live--; }
        });
      }
      setTimeout(zip, 400);
    });
  }

  // =========================================================
  // ONE-SHOT TIME BARS — /one-shot-setup table
  // Each "by hand" cell has a bar: .oneshot-compare_bar > .oneshot-compare_bar-fill.
  // Its length comes from the minutes in the cell's text (~15 min = the longest = full),
  // so changing a time in Webflow changes the bar too. The bars grow in on scroll.
  // =========================================================
  function dfsTimeBars() {
    document.querySelectorAll('.oneshot-compare_table').forEach(function (table) {
      var rows = [].slice.call(table.querySelectorAll('.oneshot-compare_bar')).map(function (bar) {
        var m = (bar.parentNode.textContent || '').match(/(\d+(?:[.,]\d+)?)/);
        return { fill: bar.querySelector('.oneshot-compare_bar-fill'), min: m ? parseFloat(m[1].replace(',', '.')) : 0 };
      }).filter(function (r) { return r.fill; });
      var max = Math.max.apply(null, rows.map(function (r) { return r.min; }).concat(1));
      rows.forEach(function (r) { r.fill.style.width = (r.min / max * 100) + '%'; });

      if (typeof gsap === 'undefined' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      gsap.from(rows.map(function (r) { return r.fill; }), {
        width: 0,
        duration: 1.1,
        ease: 'power2.out',
        stagger: 0.08,
        scrollTrigger: typeof ScrollTrigger !== 'undefined' ? { trigger: table, start: 'top 80%' } : undefined
      });
    });
  }

  // =========================================================
  // PIXEL REVEAL — an image "loads" like pixel art: coarse blocks first, then sharp.
  // Put data-pixel-reveal on the wrapper of an <img>. Anything inside it marked
  // data-pixel-reveal-after (like a label) pops in once the image is sharp.
  // styles.css hides the image until this runs (and shows it anyway after 3s).
  // =========================================================
  function dfsPixelReveal() {
    document.querySelectorAll('[data-pixel-reveal]').forEach(function (wrap) {
      var img = wrap.querySelector('img');
      var after = wrap.querySelectorAll('[data-pixel-reveal-after]');
      if (!img) return;

      function show() {
        if (typeof gsap === 'undefined') return wrap.classList.add('is-sharp', 'is-revealed');
        gsap.set(after, { autoAlpha: 0, y: 12 });
        wrap.classList.add('is-sharp', 'is-revealed');
        gsap.to(after, { autoAlpha: 1, y: 0, duration: 0.5, ease: 'back.out(2)' });
        // One small key press
        gsap.fromTo(wrap, { scale: 1 }, { scale: 0.985, duration: 0.09, yoyo: true, repeat: 1, ease: 'power2.inOut' });
      }

      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return show();

      function run() {
        var w = img.clientWidth, h = img.clientHeight;
        if (!w || !h || !img.naturalWidth) return show();
        var dpr = Math.min(window.devicePixelRatio || 1, 2);
        var canvas = document.createElement('canvas');
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
        canvas.setAttribute('aria-hidden', 'true');
        canvas.style.cssText = 'position:absolute;left:' + img.offsetLeft + 'px;top:' + img.offsetTop +
          'px;width:' + w + 'px;height:' + h + 'px;pointer-events:none;z-index:1';
        wrap.appendChild(canvas);
        var ctx = canvas.getContext('2d');
        var small = document.createElement('canvas');
        var sctx = small.getContext('2d');

        // Blocks across the width, from chunky to fine
        var steps = [5, 9, 16, 28, 48, 90];
        var i = 0;
        (function draw() {
          var cols = steps[i];
          var rows = Math.max(1, Math.round(cols * h / w));
          small.width = cols; small.height = rows;
          sctx.imageSmoothingEnabled = true;
          sctx.drawImage(img, 0, 0, cols, rows);
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(small, 0, 0, canvas.width, canvas.height);
          i++;
          if (i < steps.length) return setTimeout(draw, i < 3 ? 160 : 110);
          // Last step: the sharp photo appears under the blocks, the blocks fade away
          wrap.classList.add('is-sharp');
          canvas.style.transition = 'opacity .35s ease';
          requestAnimationFrame(function () { canvas.style.opacity = '0'; });
          setTimeout(function () { canvas.remove(); }, 400);
          setTimeout(show, 150);
        })();
      }

      function whenVisible() {
        if (!('IntersectionObserver' in window)) return run();
        var io = new IntersectionObserver(function (entries) {
          if (!entries[0].isIntersecting) return;
          io.disconnect();
          run();
        }, { threshold: 0.25 });
        io.observe(wrap);
      }

      var ready = img.complete && img.naturalWidth ? Promise.resolve() :
        new Promise(function (res) { img.addEventListener('load', res, { once: true }); img.addEventListener('error', res, { once: true }); });
      ready.then(function () { return img.decode ? img.decode().catch(function () {}) : null; })
        .then(whenVisible);
    });
  }

  // =========================================================
  // FLOAT — anything with data-float bobs gently up and down.
  // data-float="12" sets how far it moves (px, default 8).
  // =========================================================
  function dfsFloat() {
    if (typeof gsap === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    document.querySelectorAll('[data-float]').forEach(function (el, i) {
      var dist = parseFloat(el.getAttribute('data-float')) || 8;
      var tween = gsap.to(el, {
        y: -dist,
        rotation: 0.6,
        duration: 2.8,
        delay: i * 0.4,
        ease: 'sine.inOut',
        yoyo: true,
        repeat: -1
      });
      // only while it's on screen
      if ('IntersectionObserver' in window) new IntersectionObserver(function (entries) {
        tween.paused(!entries[0].isIntersecting);
      }).observe(el.parentNode || el);
    });
  }

  // Vertical marquee: a column [data-marquee-v] (value = px per second, default 18) holds one
  // [data-marquee-v-list]. The list is copied until it fills the column, then every copy slides
  // up by its own height (CSS keyframes in styles.css). data-marquee-v-direction="down" runs it
  // the other way. Add data-marquee-intro to a column to let the avatars in view pop in once.
  function dfsMarqueeV() {
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var cols = Array.prototype.slice.call(document.querySelectorAll('[data-marquee-v]'));
    cols.forEach(function (col) {
      var list = col.querySelector('[data-marquee-v-list]');
      if (!list || !list.offsetHeight) return;
      var copies = Math.max(1, Math.ceil(col.offsetHeight / list.offsetHeight));
      for (var i = 0; i < copies; i++) {
        var copy = list.cloneNode(true);
        copy.setAttribute('aria-hidden', 'true');
        col.appendChild(copy);
      }
      var speed = parseFloat(col.getAttribute('data-marquee-v')) || 18;
      col.querySelectorAll('[data-marquee-v-list]').forEach(function (l) {
        l.style.animationDuration = list.offsetHeight / speed + 's';
      });
      if (col.hasAttribute('data-marquee-intro') && !reduce && typeof gsap !== 'undefined') {
        var box = col.getBoundingClientRect();
        var inView = Array.prototype.slice.call(col.querySelectorAll('[data-marquee-v-list] > *'))
          .filter(function (el) { return el.getBoundingClientRect().top < box.bottom; });
        gsap.from(inView, {
          opacity: 0, scale: 0.6, rotation: col.getAttribute('data-marquee-v-direction') === 'down' ? -20 : 20,
          duration: 0.8, ease: 'expo.out', stagger: 0.08, delay: 0.4
        });
      }
    });
    if (reduce) return;
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        entry.target.querySelectorAll('[data-marquee-v-list]').forEach(function (l) {
          l.style.animationPlayState = entry.isIntersecting ? 'running' : 'paused';
        });
      });
    });
    cols.forEach(function (col) { observer.observe(col); });
  }

  // Star rating ([data-stars] on a row of star icons; value = delay in seconds, default 0.9):
  // the stars pop in one by one, and give a little wave when you hover the row.
  function dfsStars() {
    if (typeof gsap === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    document.querySelectorAll('[data-stars]').forEach(function (row) {
      var stars = Array.prototype.slice.call(row.children);
      gsap.from(stars, {
        scale: 0,
        rotation: -45,
        opacity: 0,
        duration: 0.6,
        ease: 'back.out(3)',
        stagger: 0.08,
        delay: parseFloat(row.getAttribute('data-stars')) || 0.9
      });
      var waving = false;
      row.addEventListener('mouseenter', function () {
        if (waving) return;
        waving = true;
        gsap.to(stars, {
          y: -4,
          duration: 0.18,
          ease: 'power2.out',
          stagger: 0.05,
          yoyo: true,
          repeat: 1,
          onComplete: function () { waving = false; }
        });
      });
    });
  }

  // =========================================================
  // PIXEL AVATARS — tiny two-tone heads for members without a photo.
  // Put data-pixel-avatar="any seed" on an element (a name, a member id…) and it
  // gets a 16×16 SVG head; the same seed always gives the same face.
  //   data-pixel-avatar-palette = beige (default) | sand | blue | night
  //   data-pixel-avatar-bg      = "none" for a transparent tile, or any colour
  // The generator below is a copy of avatars/pixel-avatars.js (keep them in sync;
  // avatars/preview.html is the sheet to design on).
  // =========================================================
(function () {
  'use strict';

  var G = 16;

  // ---------- seeded randomness ----------
  function hashSeed(seed) {
    var s = String(seed), h = 2166136261;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function mulberry(a) {
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function pick(rand, list) { return list[Math.floor(rand() * list.length)]; }
  function chance(rand, p) { return rand() < p; }

  // ---------- masks ----------
  function mask() { return new Uint8Array(G * G); }
  function inside(x, y) { return x >= 0 && y >= 0 && x < G && y < G; }
  function blob(cx, cy, rx, ry, n, taper) {
    // superellipse: n = 2 round, n = 3 squarer; taper narrows the lower half (chin)
    var m = mask();
    for (var y = 0; y < G; y++) for (var x = 0; x < G; x++) {
      var dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry;
      if (dy > 0 && taper) dx /= (1 - taper * dy);
      if (Math.pow(Math.abs(dx), n) + Math.pow(Math.abs(dy), n) <= 1) m[y * G + x] = 1;
    }
    return m;
  }
  function rect(x0, y0, x1, y1) {
    var m = mask();
    for (var y = Math.max(0, y0); y <= Math.min(G - 1, y1); y++)
      for (var x = Math.max(0, x0); x <= Math.min(G - 1, x1); x++) m[y * G + x] = 1;
    return m;
  }
  function union() { var m = mask(); for (var a = 0; a < arguments.length; a++) for (var i = 0; i < G * G; i++) if (arguments[a][i]) m[i] = 1; return m; }
  function subtract(a, b) { var m = mask(); for (var i = 0; i < G * G; i++) m[i] = a[i] && !b[i] ? 1 : 0; return m; }
  function intersect(a, b) { var m = mask(); for (var i = 0; i < G * G; i++) m[i] = a[i] && b[i] ? 1 : 0; return m; }
  function where(fn) { var m = mask(); for (var y = 0; y < G; y++) for (var x = 0; x < G; x++) if (fn(x, y)) m[y * G + x] = 1; return m; }
  function dilate(a, n) {
    var m = a;
    for (var k = 0; k < (n || 1); k++) {
      var o = mask();
      for (var y = 0; y < G; y++) for (var x = 0; x < G; x++) {
        var i = y * G + x;
        if (m[i] || (x > 0 && m[i - 1]) || (x < G - 1 && m[i + 1]) || (y > 0 && m[i - G]) || (y < G - 1 && m[i + G])) o[i] = 1;
      }
      m = o;
    }
    return m;
  }
  function erode(a) {
    var o = mask();
    for (var y = 1; y < G - 1; y++) for (var x = 1; x < G - 1; x++) {
      var i = y * G + x;
      if (a[i] && a[i - 1] && a[i + 1] && a[i - G] && a[i + G]) o[i] = 1;
    }
    return o;
  }
  function edge(a) { return subtract(a, erode(a)); }
  function topRow(a) { for (var y = 0; y < G; y++) for (var x = 0; x < G; x++) if (a[y * G + x]) return y; return G; }

  function Canvas() { this.t = new Int8Array(G * G).fill(-1); }
  Canvas.prototype.paint = function (m, tone) { for (var i = 0; i < G * G; i++) if (m[i]) this.t[i] = tone; };
  Canvas.prototype.set = function (x, y, tone) { if (inside(x, y)) this.t[y * G + x] = tone; };
  Canvas.prototype.hline = function (x0, x1, y, tone) { for (var x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) this.set(x, y, tone); };
  Canvas.prototype.vline = function (x, y0, y1, tone) { for (var y = Math.min(y0, y1); y <= Math.max(y0, y1); y++) this.set(x, y, tone); };

  // ---------- the head ----------
  function portrait(seed) {
    var rand = mulberry(hashSeed(seed));
    var c = new Canvas();
    var INK = 0, LIGHT = 1, WHITE = 2;
    var f = chance(rand, 0.5) ? 1 : -1;                     // hair sweeps this way; the ear sits on the other side
    var look = chance(rand, 0.5) ? 1 : -1;                  // where the eyes look
    var dark = false;                                        // (all-dark faces looked like balaclavas; dropped)
    var face = dark ? INK : LIGHT, ink = dark ? LIGHT : INK;
    var shape = pick(rand, ['round', 'round', 'square', 'square', 'tall', 'wide', 'chin']);
    var hair = pick(rand, ['cap', 'cap', 'cap', 'swept', 'swept', 'quiff', 'quiff', 'spiky', 'bun', 'bangs', 'curly', 'long', 'bowl', 'afro', 'bald', 'bald']);
    var eyes = pick(rand, ['pair', 'pair', 'pair', 'pair', 'pair', 'pair', 'closed']);
    var nose = pick(rand, ['none', 'dot', 'dot', 'L']);
    var mouth = pick(rand, ['smile', 'smile', 'smile', 'small', 'line', 'grin', 'frown', 'open', 'smirk']);
    var beard = pick(rand, ['none', 'none', 'none', 'none', 'none', 'none', 'beard', 'goatee', 'moustache']);
    if (beard !== 'none' && (hair === 'afro' || hair === 'long' || hair === 'bowl' || hair === 'bangs')) beard = 'none';
    var glasses = chance(rand, 0.08);
    var ear = chance(rand, 0.7);
    var parting = chance(rand, 0.3), peak = chance(rand, 0.3);

    // head geometry: about 10-11 cells wide and 11-12 tall, leaving 2-3 rows for hair above
    var cx = 8, cy = 9;
    var rx = 5, ry = 5.6, n = 2.4, taper = 0;
    if (shape === 'square') { n = 2.7; rx = 5; ry = 5.4; }
    if (shape === 'tall') { rx = 4.6; ry = 6; }
    if (shape === 'wide') { rx = 5.5; ry = 5.3; n = 2.5; }
    if (shape === 'chin') { rx = 5.2; ry = 5.8; taper = 0.25; }
    var head = blob(cx, cy, rx, ry, n, taper);
    var ey = 8, my = 12;                                     // eye row, mouth row
    var exL = 5, exR = 9;                                    // each eye is two cells: x and x + 1
    var hb = pick(rand, [4, 5, 5, 6]);                       // hairline row at the centre
    if (beard === 'beard' && hb > 5) hb = 5;
    if (glasses && hb > 4) hb = 4;                           // a row of face between hair and glasses
    function hairline(x) {
      var d = (x + 0.5 - cx) / rx - f * 0.25;
      return Math.min(ey - 2, hb + Math.round(d * d * 2) + (peak && (x === cx || x === cx - 1) ? 1 : 0));
    }

    // --- face + outline ---
    c.paint(head, face);
    var earM = mask(), earX = f > 0 ? Math.floor(cx - rx + 0.5) - 1 : Math.ceil(cx + rx - 0.5);
    if (ear) { earM = rect(earX - (f > 0 ? 1 : 0), ey - 1, earX + (f > 0 ? 0 : 1), ey + 1); c.paint(earM, face); }
    if (!dark) { c.paint(edge(union(head, earM)), ink); if (ear) c.set(earX, ey, face); }
    else if (ear) c.paint(earM, LIGHT);

    // --- eyes: a dark dot and a white dot side by side, both looking the same way ---
    function eye(x) {
      if (eyes === 'closed') { c.hline(x, x + 1, ey, ink); return; }
      var pupil = look < 0 ? x : x + 1, shine = look < 0 ? x + 1 : x;
      c.set(pupil, ey, dark ? LIGHT : INK);
      c.set(shine, ey, WHITE);
    }
    eye(exL); eye(exR);
    // --- nose ---
    var nx = f > 0 ? 8 : 7;
    if (!dark && nose === 'dot') c.set(nx, ey + 2, ink);
    if (!dark && nose === 'L') { c.vline(nx, ey + 1, ey + 2, ink); c.set(nx + f, ey + 2, ink); }
    // --- mouth ---
    var mx = f > 0 ? 8 : 7;                                  // three cells, a little toward the facing side
    if (mouth === 'smile') { c.hline(mx - 1, mx + 1, my, ink); c.set(mx - 2, my - 1, ink); c.set(mx + 2, my - 1, ink); }
    if (mouth === 'frown') { c.hline(mx - 1, mx + 1, my, ink); c.set(mx - 2, my + 1, ink); c.set(mx + 2, my + 1, ink); }
    if (mouth === 'small') c.hline(mx, mx + (f > 0 ? -1 : 1), my, ink);
    if (mouth === 'line') c.hline(mx - 1, mx + 1, my, ink);
    if (mouth === 'smirk') { c.hline(mx - 1, mx + 1, my, ink); c.set(mx + 2 * f, my - 1, ink); }
    if (mouth === 'open') c.vline(mx, my - 1, my, ink);                                  // a small 'o'
    if (mouth === 'grin') { c.hline(mx - 2, mx + 2, my - 1, ink); c.set(mx - 2, my, ink); c.set(mx + 2, my, ink); c.hline(mx - 1, mx + 1, my, face); c.hline(mx - 1, mx + 1, my + 1, ink); }
    // --- facial hair (light faces only; on a dark face it would vanish) ---
    if (!dark && beard === 'moustache') c.hline(mx - 1, mx + 1, my - 1, ink);
    if (!dark && beard === 'goatee') { c.hline(mx - 1, mx + 1, my - 1, ink); c.paint(intersect(head, rect(mx, my + 1, mx + 1, my + 3)), ink); }
    if (!dark && beard === 'beard') {
      c.paint(intersect(head, where(function (x, y) { return y >= my; })), ink);
      c.hline(mx - 1, mx + 1, my, face);                      // the mouth stays open in the beard
    }
    // --- glasses: a ring around each eye pair ---
    if (glasses) [exL, exR].forEach(function (x) { c.hline(x, x + 1, ey - 1, ink); c.hline(x, x + 1, ey + 1, ink); c.set(x - 1, ey, ink); c.set(x + 2, ey, ink); });

    // --- hair: hugs the face at the sides, bulges only on top ---
    var cap = union(intersect(head, where(function (x, y) { return y < hairline(x); })),
      intersect(dilate(head), where(function (x, y) { return y < hb - 1; })));
    var far = function (x) { return (x + 0.5 - cx) * -f; };  // distance toward the far side
    var hm = mask();
    if (hair === 'cap') hm = cap;
    if (hair === 'bowl') hm = union(cap, intersect(head, where(function (x, y) { return y < hb + 1 || (y < ey - 1 && Math.abs(x + 0.5 - cx) > rx - 1.3); })));
    if (hair === 'swept') hm = union(cap, intersect(head, where(function (x, y) { return far(x) > -1 && y < Math.min(ey - 1, hb + 1 + far(x) * 0.5); })));
    if (hair === 'bangs') hm = union(cap, intersect(head, where(function (x, y) { return far(x) > 1 && y <= ey && y < hb + 1 + far(x) * 1.2; })));
    if (hair === 'quiff') hm = union(cap, blob(cx + f * 2.5, hb - 2.5, 3.5, 2.5, 2, 0));
    if (hair === 'bun') hm = union(cap, rect(cx - f * 4 - 1, hb - 3, cx - f * 4 + 1, hb - 1));
    if (hair === 'spiky') {
      hm = cap; var top = topRow(cap);
      [cx - 4, cx - 2, cx, cx + 2].forEach(function (x, i) { var sx = x + (f > 0 ? 1 : 0); hm = union(hm, rect(sx, top - 1 - (i % 2), sx, top)); });
    }
    if (hair === 'curly') hm = union(cap, intersect(dilate(cap), where(function (x, y) { return ((x >> 1) & 1) === 0 && y < hb - 1; })));
    if (hair === 'afro') hm = subtract(intersect(dilate(head), where(function (x, y) { return y >= 0 && y < ey; })), intersect(head, where(function (x, y) { return y >= hairline(x) + 1; })));
    if (hair === 'long') hm = union(cap, where(function (x, y) { return y >= hb && y < cy + ry - 1 && (x === Math.floor(cx - rx + 0.5) - 1 || x === Math.ceil(cx + rx - 0.5)); }));
    if (parting && (hair === 'cap' || hair === 'swept' || hair === 'bowl')) hm = subtract(hm, rect(cx - f * 2, hb - 3, cx - f * 2, hb));
    if (hair !== 'bald') c.paint(hm, INK);
    return { tones: c.t };
  }

  var PALETTES = {
    beige: { bg: '#b9af9b', ink: '#3d3a35', light: '#f3ece0', white: '#ffffff' },
    sand: { bg: '#dfd5c9', ink: '#3d3a35', light: '#f6f0e4', white: '#ffffff' },
    blue: { bg: '#0297db', ink: '#143a5e', light: '#e4f3fb', white: '#ffffff' },
    night: { bg: '#172138', ink: '#0e1628', light: '#8fd3ff', white: '#ffffff' },
    green: { bg: '#8cbf6c', ink: '#122a1e', light: '#d4e8b8', white: '#f4fbe6' }
  };

  function cells(seed) { return portrait(seed); }

  function svg(seed, opts) {
    opts = opts || {};
    var pal = (typeof opts.palette === 'object' && opts.palette) || PALETTES[opts.palette] || PALETTES.beige;
    var p = portrait(seed);
    var bg = opts.background === undefined ? pal.bg : opts.background;
    var tone = [pal.ink, pal.light, pal.white || '#ffffff'];
    var s = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + G + ' ' + G + '" shape-rendering="crispEdges" role="img" aria-label="pixel avatar">';
    if (bg) s += '<rect width="' + G + '" height="' + G + '" fill="' + bg + '"/>';
    for (var y = 0; y < G; y++) {
      var x = 0;
      while (x < G) {
        var t = p.tones[y * G + x];
        if (t < 0) { x++; continue; }
        var w = 1;
        while (x + w < G && p.tones[y * G + x + w] === t) w++;
        s += '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="1" fill="' + tone[t] + '"/>';
        x += w;
      }
    }
    return s + '</svg>';
  }

  window.dfsPixelAvatar = { svg: svg, cells: cells, palettes: PALETTES, grid: G };
})();

  function dfsPixelAvatars() {
    document.querySelectorAll('[data-pixel-avatar]').forEach(function (el, i) {
      if (el.querySelector('svg')) return;
      var seed = el.getAttribute('data-pixel-avatar') || ('member-' + i);
      var opts = { palette: el.getAttribute('data-pixel-avatar-palette') || 'beige' };
      var bg = el.getAttribute('data-pixel-avatar-bg');
      if (bg === 'none') opts.background = '';
      else if (bg) opts.background = bg;
      el.innerHTML = window.dfsPixelAvatar.svg(seed, opts);
      var svg = el.firstChild;
      svg.setAttribute('width', '100%'); svg.setAttribute('height', '100%'); svg.setAttribute('aria-hidden', 'true');
      svg.style.display = 'block';
    });
  }

  // =========================================================
  // TINKO ADD-ON — lesson 0.3 in the course (and /helper-test)
  // Sets <html data-tinko="owned|locked">. styles.css then shows the [data-tinko-show="owned"] or
  // [data-tinko-show="locked"] pieces, and blurs the [data-tinko-gate] block (install + connect) with a
  // lock on top while locked; the block's content is made inert so nothing in it can be clicked.
  // Owned = an ACTIVE Memberstack plan from TINKO_PLANS. Without it, everything marked
  // data-tinko-show="owned" is hidden: in the course that's all of lesson 0.3 (menu item, text, stage),
  // and Previous/Next skip it. Preview either state with ?tinko=owned or ?tinko=locked.
  // This only hides the steps on the page: the real check is the dfs-helper worker's licence.
  // [data-tinko-scroll] links glide to the block. [data-tinko-buy] buttons go to TINKO_BUY_URL (a Stripe
  // payment link) with the member's email and id filled in, so the payment lands on the right account;
  // without a link yet they say "Coming soon" for a moment.
  // =========================================================
  var TINKO_PLANS = ['pln_tinko-pj5v09p0'];   // Memberstack plan "Tinko" (added by dfs-cart after a Tinko purchase)
  var TINKO_BUY_URL = '';

  function dfsTinko() {
    var root = document.documentElement;
    var member = null;
    function buyHref() {
      if (!TINKO_BUY_URL) return null;
      var url = new URL(TINKO_BUY_URL);
      var email = member && member.auth && member.auth.email;
      if (email) url.searchParams.set('prefilled_email', email);
      if (member && member.id) url.searchParams.set('client_reference_id', member.id);
      return url.toString();
    }
    // Capture on window: Webflow's own handler for href="#" links would scroll the page to the top.
    window.addEventListener('click', function (event) {
      var button = event.target.closest && event.target.closest('[data-tinko-buy]');
      if (!button) return;
      var href = buyHref();
      if (href) { button.setAttribute('href', href); return; }
      event.preventDefault();
      event.stopPropagation();
      if (button.getAttribute('data-label')) return;
      button.setAttribute('data-label', button.textContent);
      button.textContent = 'Coming soon';
      setTimeout(function () {
        button.textContent = button.getAttribute('data-label');
        button.removeAttribute('data-label');
      }, 2000);
    }, true);
    function set(state) {
      root.setAttribute('data-tinko', state);
      document.querySelectorAll('[data-tinko-gate]').forEach(function (gate) {
        var content = gate.querySelector('.tinko-gate_content') || gate.firstElementChild;
        if (!content) return;
        if (state === 'owned') { content.removeAttribute('inert'); content.removeAttribute('aria-hidden'); }
        else { content.setAttribute('inert', ''); content.setAttribute('aria-hidden', 'true'); }
      });
    }
    var force = new URLSearchParams(location.search).get('tinko');
    if (force === 'owned' || force === 'locked') set(force);
    else {
      set('locked');
      whenMemberstackReady(function () {
        if (!window.$memberstackDom) return;
        window.$memberstackDom.getCurrentMember().then(function (res) {
          member = res && res.data;
          var plans = (member && member.planConnections) || [];
          var owned = plans.some(function (p) {
            return TINKO_PLANS.indexOf(p.planId) > -1 && String(p.status).toUpperCase() === 'ACTIVE';
          });
          set(owned ? 'owned' : 'locked');
        }).catch(function () {});
      });
    }

    // [data-tinko-stage="N"] buttons (the Fundamentals V2 course): open that stage in the app.
    // Tinko open and connected to this member: through the worker, no browser question (dfsTinkoOnline
    // knows beforehand). Otherwise dfshelper://stage/N (Webflow forces https:// onto custom-scheme
    // links, so the link itself is "#"), which the browser asks about once.
    window.addEventListener('click', function (event) {
      var button = event.target.closest && event.target.closest('[data-tinko-stage]');
      if (!button) return;
      event.preventDefault();
      event.stopPropagation();
      var stage = button.getAttribute('data-tinko-stage');
      var card = button.closest('[data-lesson-stage]') || document;
      var note = card.querySelector('[data-tinko-fallback]');
      if (note) note.classList.remove('is-shown');
      if (tinkoLink.online) {
        tinkoAsk('open', { stage: Number(stage) }).then(function (j) {
          if (j && j.delivered) return;
          tinkoLink.online = false;
          viaLink();
        });
      } else {
        viaLink();
      }
      function viaLink() {
        window.location.href = 'dfshelper://stage/' + stage;
        if (note) watch(note);
      }
    }, true);

    // A page can't ask the Mac whether Tinko is installed. If the link opened him, this tab loses focus;
    // if nothing happened within 1.5 s, the card's [data-tinko-fallback] line shows (install him in 0.2).
    function watch(note) {
      var left = false;
      function gone() { left = true; }
      window.addEventListener('blur', gone, { once: true });
      document.addEventListener('visibilitychange', gone, { once: true });
      setTimeout(function () {
        window.removeEventListener('blur', gone);
        document.removeEventListener('visibilitychange', gone);
        if (!left && document.hasFocus()) note.classList.add('is-shown');
      }, 1500);
    }

    window.addEventListener('click', function (event) {
      var link = event.target.closest && event.target.closest('[data-tinko-scroll]');
      if (!link) return;
      var target = document.querySelector('[data-tinko-gate]');
      if (!target) return;
      event.preventDefault();
      event.stopPropagation();
      if (window.lenis && typeof window.lenis.scrollTo === 'function') window.lenis.scrollTo(target, { offset: -96 });
      else target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, true);
  }

  // =========================================================
  // TINKO, ALIVE — any element with data-tinko-mascot (an <svg> or a box) becomes Tinko from the app.
  // Ported from Thomas + Marko's web version for the bundle page (team repo,
  // dashboard/site-loader/parts/bundle_offer-v3-0.1.0.js), which is itself Rim's Tinko.swift: the 14 x 11
  // cell body as one outline that slowly morphs (11 s), a 1.2° sway (1.85 s), eyes that blink every
  // 2.5–6 s, follow the mouse, a goofy moment every 6–14 s and now and then one of his working gestures.
  // A click (and the first time he comes into view) gives the "bwoop": swell, wobble, big eyes, crossed, home.
  // Body = currentColor, eyes = var(--tinko-eye) (styles.css). Only works while he's on screen.
  // =========================================================
  function dfsTinkoMascot() {
    var CORNERS = [0,4,1,4,1,2,2,2,2,1,4,1,4,0,10,0,10,1,12,1,12,2,13,2,13,3,14,3,14,7,13,7,13,9,12,9,12,10,9,10,9,11,4,11,4,10,2,10,2,9,1,9,1,7,0,7];
    var HOME = [[-1.5, -0.5, 1, 2], [1.5, -0.5, 1, 2]];   // eyes in cells from the body centre: x, y, w, h
    var GOOFS = [[[-4.2, -0.3, 1, 2], [4.2, -0.3, 1, 2]], [[-4.0, 0.8, 1, 2], [3.8, -1.6, 1, 2]], [[-1.8, -0.5, 2.2, 2.2], [1.9, -0.3, 0.9, 1.6]], [[-3.6, -2.2, 1, 2], [3.6, -2.2, 1, 2]], [[-0.7, -0.5, 1, 2], [0.7, -0.5, 1, 2]]];
    var GESTURES = [[[-1.6, -1.4, 1, 2], [1.6, 0.6, 1, 2]], [[-1.3, -0.5, 2, 2], [1.3, -0.5, 2, 2]], [[-1.5, -0.3, 2, 0.4], [1.5, -0.3, 2, 0.4]], [[-3.2, -1.8, 1, 2], [-0.2, -1.8, 1, 2]], [[0.4, 1.2, 1, 2], [3.4, 1.2, 1, 2]], [[-1.6, 0.4, 1, 2], [1.6, -1.2, 1, 2]], [[-1.8, -0.5, 2.2, 2.2], [1.9, -0.3, 0.9, 1.4]], [[-3.6, -0.3, 1, 2], [3.6, -0.3, 1, 2]], [[-0.8, -0.5, 1, 2], [0.8, -0.5, 1, 2]]];
    var EASE = { io: function (t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }, out: function (t) { return 1 - Math.pow(1 - t, 3); }, in: function (t) { return t * t * t; } };
    var NS = 'http://www.w3.org/2000/svg';
    var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var all = [], mouse = null, raf = 0;

    function path(c) { var o = 'M' + c[0].toFixed(2) + ' ' + c[1].toFixed(2); for (var i = 2; i < c.length; i += 2) o += 'L' + c[i].toFixed(2) + ' ' + c[i + 1].toFixed(2); return o + 'Z'; }
    function deformed() {   // every edge moves along its outward normal by -0.3 to 0.45 cells; the corners follow
      var n = CORNERS.length / 2, off = [], out = [], i;
      for (i = 0; i < n; i++) off.push(-0.3 + Math.random() * 0.75);
      for (i = 0; i < n; i++) {
        var px = CORNERS[2 * i], py = CORNERS[2 * i + 1], qx = px, qy = py, pv = (i + n - 1) % n, nx = (i + 1) % n;
        [[CORNERS[2 * pv], CORNERS[2 * pv + 1], px, py, off[pv]], [px, py, CORNERS[2 * nx], CORNERS[2 * nx + 1], off[i]]].forEach(function (e) {
          var dx = e[2] - e[0], dy = e[3] - e[1], len = Math.max(Math.abs(dx), Math.abs(dy));
          qx += dy / len * e[4]; qy += -dx / len * e[4];
        });
        out.push(qx, qy);
      }
      return out;
    }
    function svgMarkup() {
      var morph = '';
      if (!still) {
        var v = [deformed(), deformed(), deformed(), deformed()].map(path);
        v.push(v[0]);
        morph = '<animate attributeName="d" dur="11s" repeatCount="indefinite" values="' + v.join(';') +
          '" keyTimes="0;.25;.5;.75;1" calcMode="spline" keySplines=".42 0 .58 1;.42 0 .58 1;.42 0 .58 1;.42 0 .58 1"/>';
      }
      return '<g class="dfs-tinko-sway"><g class="dfs-tinko-body"><path fill="currentColor" d="' + path(CORNERS) + '">' + morph + '</path>' +
        '<rect class="dfs-tinko-eye" x="5" y="4" width="1" height="2"/><rect class="dfs-tinko-eye" x="8" y="4" width="1" height="2"/></g></g>';
    }

    function set(k, l, r, dur, ease) {   // both eyes move with an eased transition
      k.from = [k.now[0].slice(), k.now[1].slice()]; k.to = [l, r]; k.t0 = Date.now(); k.dur = dur * 1000; k.ease = EASE[ease || 'io'];
      if (!raf) raf = requestAnimationFrame(frame);
    }
    function draw(k) {
      for (var j = 0; j < 2; j++) {
        var e = k.now[j];
        k.eyes[j].setAttribute('x', (7 + e[0] - e[2] / 2).toFixed(3)); k.eyes[j].setAttribute('y', (5.5 + e[1] - e[3] / 2).toFixed(3));
        k.eyes[j].setAttribute('width', e[2].toFixed(3)); k.eyes[j].setAttribute('height', e[3].toFixed(3));
      }
    }
    function frame() {
      raf = 0; var busy = false, now = Date.now();
      all.forEach(function (k) {
        if (!k.to) return;
        var t = Math.min(1, (now - k.t0) / k.dur), f = k.ease(t);
        for (var j = 0; j < 2; j++) for (var q = 0; q < 4; q++) k.now[j][q] = k.from[j][q] + (k.to[j][q] - k.from[j][q]) * f;
        draw(k);
        if (t < 1) busy = true; else k.to = null;
      });
      if (busy) raf = requestAnimationFrame(frame);
    }
    function blink(k) {   // eyes close with ease-in, stay shut a moment, open with ease-out
      if (Date.now() < k.nextBlink || k.blinking) return;
      k.blinking = true; k.nextBlink = Date.now() + 2500 + Math.random() * 3500;
      var l = k.to ? k.to[0] : k.now[0].slice(), r = k.to ? k.to[1] : k.now[1].slice();
      set(k, [l[0], l[1] + 0.8, l[2], 0.25], [r[0], r[1] + 0.8, r[2], 0.25], 0.07, 'in');
      setTimeout(function () { set(k, l, r, 0.16, 'out'); k.blinking = false; }, 130);
    }
    function goof(k) {    // the eyes drift far apart, one grows, or both float up; held, then home
      if (Date.now() < k.nextGoof || k.goofing || k.blinking) return;
      k.goofing = true; k.nextGoof = Date.now() + 6000 + Math.random() * 8000;
      var g = GOOFS[Math.floor(Math.random() * GOOFS.length)];
      set(k, g[0].slice(), g[1].slice(), 0.9);
      setTimeout(function () { k.gaze = [0, 0]; set(k, HOME[0].slice(), HOME[1].slice(), 0.7); setTimeout(function () { k.goofing = false; }, 700); }, 1200 + Math.random() * 800);
    }
    function follow(k) {  // the eyes drift towards the mouse, up to about a cell either way
      var b = k.el.getBoundingClientRect(), gx = 0, gy = 0;
      if (mouse) {
        gx = Math.max(-1, Math.min(1, (mouse[0] - (b.left + b.width / 2)) / 220));
        gy = Math.max(-1, Math.min(1, (mouse[1] - (b.top + b.height / 2)) / 220));
      }
      if (Math.abs(gx - k.gaze[0]) <= 0.04 && Math.abs(gy - k.gaze[1]) <= 0.04) return;
      k.gaze = [gx, gy];
      set(k, [HOME[0][0] + gx * 1.8, HOME[0][1] + gy * 1.1, 1, 2], [HOME[1][0] + gx * 1.8, HOME[1][1] + gy * 1.1, 1, 2], 0.25, 'out');
    }
    // swell 1.22, settle with a wobble, tilt; the eyes go big with a gap, then out towards his edges (a little
    // lopsided), never into each other, then home (as on the Meet Tinko page and in Tinko.swift, 19 Oct)
    function bwoop(k) {
      var g = k.el.querySelector('.dfs-tinko-body');
      if (g && g.animate) g.animate([{ transform: 'scale(1) rotate(0)' }, { transform: 'scale(1.22) rotate(6deg)', offset: 0.18 }, { transform: 'scale(.92) rotate(-5deg)', offset: 0.42 }, { transform: 'scale(1.06) rotate(3deg)', offset: 0.62 }, { transform: 'scale(.98) rotate(-1.5deg)', offset: 0.82 }, { transform: 'scale(1) rotate(0)' }], { duration: 700, easing: 'ease-in-out' });
      k.bwoop = true;
      set(k, [-2.1, -0.6, 2, 2.2], [2.1, -0.6, 2, 2.2], 0.12, 'out');
      setTimeout(function () { set(k, [-3.7, -0.9, 1, 2], [3.5, 0.2, 1, 1.8], 0.2, 'out'); }, 280);
      setTimeout(function () { k.gaze = [9, 9]; set(k, HOME[0].slice(), HOME[1].slice(), 0.3); k.bwoop = false; }, 750);
    }
    // "tinko:hello" (the course sends it when a card with him opens): the Outline arrival from the Meet Tinko page
    // (meet/tinko.js ARRIVALS.outline): his edge is drawn pixel by pixel round the clock, the inside fills ring by
    // ring, then the eyes open, blink and go big. Then he glances at the card's button and goes home.
    // ARRIVAL = per pixel of his bitmap, when it switches on (0..1 of the arrival).
    var ARRIVAL = (function () {
      var B = ['....######....', '..##########..', '.############.', '.#############', '##############', '##############', '##############', '.############.', '.############.', '..##########..', '....#####.....'];
      var on = function (x, y) { return y >= 0 && y < 11 && x >= 0 && x < 14 && B[y][x] === '#'; };
      var key = function (x, y) { return x + ',' + y; }, N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      var pix = [], depth = {}, left = {}, d = 0;
      B.forEach(function (r, y) { for (var x = 0; x < 14; x++) if (r[x] === '#') { pix.push([x, y]); left[key(x, y)] = 1; } });
      var layer = pix.filter(function (c) { return N4.some(function (n) { return !on(c[0] + n[0], c[1] + n[1]); }); });
      while (layer.length) {
        layer.forEach(function (c) { depth[key(c[0], c[1])] = d; delete left[key(c[0], c[1])]; });
        d++;
        layer = pix.filter(function (c) { return left[key(c[0], c[1])] && N4.some(function (n) { return depth[key(c[0] + n[0], c[1] + n[1])] === d - 1; }); });
      }
      return pix.map(function (c) {
        var dd = depth[key(c[0], c[1])], ang = (Math.atan2(c[1] + 0.5 - 5.5, c[0] + 0.5 - 7) + Math.PI * 1.5) % (Math.PI * 2) / (Math.PI * 2);
        return { x: c[0], y: c[1], at: dd === 0 ? ang * 0.58 : 0.6 + dd / (d - 1) * 0.4 };
      });
    })();
    var maskIds = 0;
    function arrivalMask(k) {   // a mask of his own pixels inside his svg, made the first time he arrives
      if (k.cells) return k.cells;
      var svg = k.el.tagName.toLowerCase() === 'svg' ? k.el : k.el.querySelector('svg');
      var defs = document.createElementNS(NS, 'defs'), mask = document.createElementNS(NS, 'mask');
      k.maskId = 'dfs-tinko-mask-' + (++maskIds);
      mask.setAttribute('id', k.maskId); mask.setAttribute('maskUnits', 'userSpaceOnUse');
      mask.setAttribute('x', '-3'); mask.setAttribute('y', '-3'); mask.setAttribute('width', '20'); mask.setAttribute('height', '17');
      k.cells = ARRIVAL.map(function (c) {
        var r = document.createElementNS(NS, 'rect'); r.setAttribute('fill', '#fff'); mask.appendChild(r);
        return { el: r, x: c.x, y: c.y, at: c.at, w: -1 };
      });
      defs.appendChild(mask); svg.insertBefore(defs, svg.firstChild);
      return k.cells;
    }
    function sizeCell(c, w) {   // w = 0 shut, 1.04 open (a hair over its cell, so neighbours close up with no seams)
      if (Math.abs(w - c.w) < 0.001) return;
      c.w = w;
      c.el.setAttribute('x', (c.x + 0.5 - w / 2).toFixed(3)); c.el.setAttribute('y', (c.y + 0.5 - w / 2).toFixed(3));
      c.el.setAttribute('width', w.toFixed(3)); c.el.setAttribute('height', w.toFixed(3));
    }
    function hello(k) {
      var g = k.el.querySelector('.dfs-tinko-body'), cells = arrivalMask(k), START = 160, DUR = 1250, END = START + DUR;
      k.helloAt = Date.now(); k.met = true; k.bwoop = true;
      (k.helloTimers || []).forEach(clearTimeout); k.helloTimers = [];
      cancelAnimationFrame(k.revealRaf);
      cells.forEach(function (c) { sizeCell(c, 0); });
      g.setAttribute('mask', 'url(#' + k.maskId + ')');
      set(k, [HOME[0][0], HOME[0][1] + 0.8, 1, 0.25], [HOME[1][0], HOME[1][1] + 0.8, 1, 0.25], 0.01);   // asleep
      var t0 = performance.now() + START;
      (function reveal(now) {
        var p = (now - t0) / DUR;
        if (p < 1) {
          cells.forEach(function (c) { sizeCell(c, p >= c.at ? 1.04 : 0); });
          k.revealRaf = requestAnimationFrame(reveal); return;
        }
        // whole: the pixels widen past his edge (so the drifting outline is never cut), then the mask goes
        var q = Math.min(1, (p - 1) * DUR / 260);
        cells.forEach(function (c) { sizeCell(c, 1.04 + 1.4 * q); });
        if (q < 1) k.revealRaf = requestAnimationFrame(reveal); else g.removeAttribute('mask');
      })(performance.now());
      function at(ms, fn) { k.helloTimers.push(setTimeout(fn, ms)); }
      at(END + 220, function () { set(k, [-1.5, -0.6, 1, 2.1], [1.5, -0.6, 1, 2.1], 0.26, 'out'); });   // eyes open
      at(END + 640, function () { set(k, [-1.5, 0.2, 1, 0.25], [1.5, 0.2, 1, 0.25], 0.07, 'in'); });     // a blink
      at(END + 770, function () { set(k, [-1.5, -0.6, 1, 2.1], [1.5, -0.6, 1, 2.1], 0.16, 'out'); });
      at(END + 900, function () { set(k, [-1.5, -0.7, 1.4, 2.2], [1.5, -0.7, 1.4, 2.2], 0.38, 'out'); }); // hello
      at(END + 1400, function () {   // a glance at the card's button
        var stage = k.el.closest('[data-lesson-stage]') || document;
        var cta = stage.querySelector('.btn-icon-link, .tinko-stage_cta'), dx = 0, dy = 0;
        if (cta) {
          var a = k.el.getBoundingClientRect(), b = cta.getBoundingClientRect();
          var vx = (b.left + b.width / 2) - (a.left + a.width / 2), vy = (b.top + b.height / 2) - (a.top + a.height / 2);
          var len = Math.sqrt(vx * vx + vy * vy) || 1; dx = vx / len; dy = vy / len;
        }
        set(k, [HOME[0][0] + dx * 1.9, HOME[0][1] + dy * 1.3, 1, 2], [HOME[1][0] + dx * 1.9, HOME[1][1] + dy * 1.3, 1, 2], 0.35);
      });
      at(END + 2500, function () {
        k.bwoop = false; k.gaze = [9, 9]; k.nextBlink = Date.now() + 2500;
        set(k, HOME[0].slice(), HOME[1].slice(), 0.4);
      });
    }
    function step() {
      all.forEach(function (k) {
        if (!k.seen || k.bwoop) return;
        k.tick++;
        if (k.seq) {      // a working gesture: one pose every 0.9 s
          if (k.tick % 9 === 0) { var f = k.seq.shift(); if (f) set(k, f[0].slice(), f[1].slice(), 0.45); else { k.seq = null; k.gaze = [9, 9]; } }
          return;
        }
        if (Date.now() > k.nextGesture && !k.goofing) {
          k.nextGesture = Date.now() + 7000 + Math.random() * 9000;
          var gi = GESTURES[Math.floor(Math.random() * GESTURES.length)]; k.seq = [gi, gi]; return;
        }
        goof(k); if (!k.goofing) follow(k);
        blink(k);
      });
    }

    document.querySelectorAll('[data-tinko-mascot]:not([data-tinko-on])').forEach(function (el) {
      el.setAttribute('data-tinko-on', '');
      var svg = el.tagName.toLowerCase() === 'svg' ? el : el.appendChild(document.createElementNS(NS, 'svg'));
      svg.setAttribute('viewBox', '-1 -1 16 13');
      svg.setAttribute('aria-hidden', 'true');
      svg.style.overflow = 'visible';
      svg.innerHTML = svgMarkup();
      if (still) return;
      // The outline morph is SVG animation: it keeps changing the shape every frame, even while he's
      // hidden. So it only plays while he's on screen.
      if (svg.pauseAnimations) svg.pauseAnimations();
      var k = { el: el, eyes: svg.querySelectorAll('.dfs-tinko-eye'), now: [HOME[0].slice(), HOME[1].slice()], gaze: [0, 0], tick: 0,
        nextBlink: Date.now() + 2000, nextGoof: Date.now() + 5000, nextGesture: Date.now() + 9000, seq: null, seen: false, met: false };
      all.push(k);
      el.addEventListener('click', function () { bwoop(k); });
      el.addEventListener('tinko:hello', function () { hello(k); });
      // The first time he comes into view he says hello with the bwoop (unless a card just gave him his own hello)
      if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (entries) {
          k.seen = entries[0].isIntersecting;
          if (svg.pauseAnimations) { if (k.seen) svg.unpauseAnimations(); else svg.pauseAnimations(); }
          if (k.seen && !k.met) { k.met = true; setTimeout(function () { if (Date.now() - (k.helloAt || 0) > 4500) bwoop(k); }, 350); }
        }, { threshold: 0.6 }).observe(el);
      } else { k.seen = true; if (svg.unpauseAnimations) svg.unpauseAnimations(); }
    });
    if (all.length && !dfsTinkoMascot.running) {
      dfsTinkoMascot.running = true;
      setInterval(step, 100);
      document.addEventListener('mousemove', function (e) { mouse = [e.clientX, e.clientY]; }, { passive: true });
    }
  }

  // =========================================================
  // TINKO LINK — the course → Tinko hand-off without browser questions (19 Oct, Rim: "smooth").
  // The page talks to the dfs-helper worker (tinko/worker, /course/*) with the member's Memberstack token
  // in a POST body (never a URL or the clipboard); the worker answers with a ticket (signed, an hour) the
  // page uses after that. Three uses:
  //  - dfsTinkoInstallCode: the install line gets a one-time code (`… | sh -s K7QM-4XRT-9PWD`, once,
  //    15 minutes, renewed while the page is open), so Tinko connects himself on first launch and the
  //    Connect step goes.
  //  - dfsTinkoOnline: is this member's Tinko open right now? Then "Open Tinko" ([data-tinko-stage],
  //    dfsTinko) goes through the worker and he comes forward on that stage; else dfshelper://stage/N.
  //  - dfsTinkoClaim: Tinko's own Connect opens /login?tinko-claim=… (a gated page would send a logged-out
  //    visitor to /login before this code could keep the claim); once the member is logged in (already, or
  //    on the page after logging in), the page tells the worker who it is and Tinko collects his licence.
  // Plan: tinko/docs/course-handoff-plan.md.
  // =========================================================
  var TINKO_WORKER = 'https://dfs-helper.dfs-helper-worker.workers.dev';
  var tinkoLink = { ticket: null, online: false, checked: 0, code: null };

  function tinkoMode() {
    return location.hostname === 'dfs-staging.webflow.io' ? 'sandbox' : 'live';
  }

  // The member token the dfs-helper worker verifies: Memberstack's own getter first, then where
  // the DOM package keeps it (localStorage or the _ms-mid cookie), depending on its settings.
  function tinkoMemberToken(ms) {
    try { var t = ms.getMemberCookie && ms.getMemberCookie(); if (t) return t; } catch (e) {}
    try { var l = localStorage.getItem('_ms-mid'); if (l) return l; } catch (e) {}
    var m = document.cookie.match(/(?:^|;\s*)_ms-mid=([^;]+)/);
    return m ? decodeURIComponent(m[1]) : '';
  }

  // { ticket } while we have a fresh one, else { token } for a logged-in member, else null.
  function tinkoWho() {
    if (tinkoLink.ticket && Date.now() - tinkoLink.ticket.at < 50 * 60 * 1000) return Promise.resolve({ ticket: tinkoLink.ticket.value });
    return new Promise(function (resolve) {
      whenMemberstackReady(function () {
        var ms = window.$memberstackDom;
        ms.getCurrentMember().then(function (res) {
          if (!res || !res.data) return resolve(null);
          var token = tinkoMemberToken(ms);
          resolve(token ? { token: token } : null);
        }).catch(function () { resolve(null); });
      });
    });
  }

  // POST /course/<action>. text/plain, so the browser sends it straight away (no CORS preflight).
  function tinkoAsk(action, extra) {
    return tinkoWho().then(function (who) {
      if (!who) return null;
      var body = Object.assign({ mode: tinkoMode() }, extra || {}, who);
      return fetch(TINKO_WORKER + '/course/' + action, {
        method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(body)
      }).then(function (r) {
        return r.json().then(function (j) { j.status = r.status; return j; });
      }).then(function (j) {
        if (j.ticket) tinkoLink.ticket = { value: j.ticket, at: tinkoLink.ticket && tinkoLink.ticket.value === j.ticket ? tinkoLink.ticket.at : Date.now() };
        if (j.code === 'bad-ticket') tinkoLink.ticket = null;
        return j;
      });
    }).catch(function () { return null; });
  }

  // =========================================================
  // SIGNED COURSE VIDEOS — Bunny token authentication (Rim, 29 Oct; plan:
  // team-nieuw/website/bunny-token-auth-2026-10-29). The course page asks the dfs-helper worker once
  // (POST /course/video, the same member token / ticket as Tinko Link) for signed links to every lesson
  // video on the page, and initBunnyPlayer plays those. A signed link has its token in the path, so the
  // playlist's relative 720p/… and .m4s links carry it too, and it lasts 6 hours: it's asked again 5 minutes
  // before that, and when Bunny says 401/403. On any other answer (no plan, worker down, no key yet) the plain
  // link plays, which keeps working until token authentication is switched on in Bunny.
  // =========================================================
  var bunnySigned = { urls: {}, until: 0, pending: null, done: false, timer: 0, refused: {} };

  // A lesson's link as the worker knows it: https://<library host>/<guid>/playlist.m3u8 (both Bunny libraries,
  // the first course's and "Fundamentals V2"), lower case for the lookup. '' when it isn't a Bunny video.
  function bunnyKey(src) {
    var m = /^https:\/\/([a-z0-9-]+\.b-cdn\.net)\/([0-9a-f-]{36})\//i.exec((src || '').trim());
    return m ? ('https://' + m[1] + '/' + m[2] + '/playlist.m3u8').toLowerCase() : '';
  }

  function bunnySrcsOnPage() {
    var srcs = {};
    document.querySelectorAll('[data-player-src],[data-video-src]').forEach(function (el) {
      var key = bunnyKey(el.getAttribute('data-player-src') || el.getAttribute('data-video-src'));
      if (key) srcs[key] = 1;
    });
    return Object.keys(srcs).slice(0, 100);
  }

  // Resolves when the worker has answered, or after 2.5 s, so a slow answer never holds a video back
  function bunnyFetchSigned(force) {
    if (!force && bunnySigned.done && (Date.now() < bunnySigned.until || !bunnySigned.pending)) return Promise.resolve();
    if (!bunnySigned.pending) {
      var srcs = bunnySrcsOnPage();
      if (!srcs.length) { bunnySigned.done = true; return Promise.resolve(); }
      bunnySigned.pending = tinkoAsk('video', { srcs: srcs }).then(function (j) {
        // per-link errors (unknown-host, no-video-key, bad-src) just aren't in urls: those links play plain
        if (j && j.status === 200 && j.urls) {
          var life = Math.max(60, (+j.expiresIn || 21600) - 300);
          var urls = {};
          Object.keys(j.urls).forEach(function (k) { urls[k.trim().toLowerCase()] = j.urls[k]; });
          bunnySigned.urls = urls;
          bunnySigned.until = Date.now() + life * 1000;
          clearTimeout(bunnySigned.timer);
          bunnySigned.timer = setTimeout(function () { bunnyFetchSigned(true); }, life * 1000);
        }
      }).catch(function () {}).then(function () { bunnySigned.done = true; bunnySigned.pending = null; });
    }
    return Promise.race([bunnySigned.pending, new Promise(function (r) { setTimeout(r, 2500); })])
      .then(function () { bunnySigned.done = true; });
  }

  // The link to play: the signed one while it's fresh, else the plain one; null while the first answer is
  // still on its way (the player then waits for bunnySrc). The worker signs /<guid>/playlist.m3u8; any other
  // file in that folder works by swapping the name.
  function bunnySrcNow(src) {
    var key = bunnyKey(src);
    if (!key) return src;
    if (bunnySigned.refused[key.split('/')[2]]) return src;
    var signed = Date.now() < bunnySigned.until && bunnySigned.urls[key];
    if (signed) {
      var file = src.split('?')[0].split('/').pop() || 'playlist.m3u8';
      return file === 'playlist.m3u8' ? signed : signed.replace(/[^/]*$/, file);
    }
    return bunnySigned.done ? src : null;
  }

  function bunnySrc(src) {
    return bunnyFetchSigned().then(function () { return bunnySrcNow(src) || src; });
  }

  function bunnyWasSigned(src) { return !!bunnySigned.urls[bunnyKey(src)]; }

  // A library whose signed links Bunny turns away while they're fresh (its token authentication isn't switched
  // on yet: Bunny then reads the token as part of the path and answers 404): play its plain links on this page
  function bunnyRefuse(src) { var key = bunnyKey(src); if (key) bunnySigned.refused[key.split('/')[2]] = true; }

  function dfsTinkoInstallCode() {
    function refresh() {
      tinkoAsk('code').then(function (j) {
        if (!j || !j.code) return;
        tinkoLink.code = { value: j.code, at: Date.now() };
        document.querySelectorAll('[data-helper-line]').forEach(function (line) {
          var base = line.getAttribute('data-helper-base') || line.textContent.trim().replace(/\s+-s\s+\S+$/, '');
          line.setAttribute('data-helper-base', base);
          line.textContent = base + ' -s ' + j.code;
        });
        // The code connects him: the Connect step isn't needed (it stays for logged-out visitors).
        document.querySelectorAll('[data-helper-connect]').forEach(function (button) {
          var block = button.closest('.work_files') || button.closest('.tinko_actions');
          if (block) block.style.display = 'none';
        });
        document.querySelectorAll('.tk_after').forEach(function (p) {
          p.textContent = 'Tinko installs himself in Applications, opens, and connects to your account. The line is yours: it works once.';
        });
      });
    }
    refresh();
    setInterval(function () { if (!document.hidden) refresh(); }, 10 * 60 * 1000);
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden && tinkoLink.code && Date.now() - tinkoLink.code.at > 10 * 60 * 1000) refresh();
    });
  }

  // Asked when the page loads, when it's back in view, and when the pointer comes near an Open Tinko
  // button (if the last answer is older than 15 s), so the click itself knows which way to go.
  function dfsTinkoOnline() {
    function check() {
      tinkoLink.checked = Date.now();
      tinkoAsk('online').then(function (j) { tinkoLink.online = !!(j && j.online); });
    }
    check();
    document.addEventListener('visibilitychange', function () { if (!document.hidden) check(); });
    document.addEventListener('pointerover', function (event) {
      if (event.target.closest && event.target.closest('[data-tinko-stage]') && Date.now() - tinkoLink.checked > 15000) check();
    });
  }

  function dfsTinkoClaim() {
    var KEY = 'dfs-tinko-claim';
    var params = new URLSearchParams(location.search);
    var fromUrl = params.get('tinko-claim');
    if (fromUrl) {
      try { localStorage.setItem(KEY, JSON.stringify({ claim: fromUrl, at: Date.now() })); } catch (e) {}
      params.delete('tinko-claim');
      history.replaceState(history.state, '', location.pathname + (params.toString() ? '?' + params : '') + location.hash);
    }
    var saved = null;
    try { saved = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {}
    if (!saved) return;
    if (Date.now() - saved.at > 15 * 60 * 1000) { try { localStorage.removeItem(KEY); } catch (e) {} return; }
    tinkoWho().then(function (who) {
      // Not logged in: the claim waits in this browser and is used on the page after logging in.
      if (!who) {
        if (fromUrl) tinkoToast('Log in, and Tinko connects by himself.');
        return;
      }
      tinkoAsk('claim', { claim: saved.claim }).then(function (j) {
        try { localStorage.removeItem(KEY); } catch (e) {}
        tinkoToast(j && j.ok ? 'Tinko is connected. He\u2019s waiting for you on your Mac.' : 'That Connect took too long. Press Connect in Tinko again.');
      });
    });
  }

  function tinkoToast(text) {
    var el = document.createElement('div');
    el.textContent = text;
    el.setAttribute('role', 'status');
    el.style.cssText = 'position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:9999;max-width:calc(100% - 32px);' +
      'padding:12px 18px;border-radius:8px;background:#201A1A;color:#FBF7EF;font-size:14px;line-height:1.4;' +
      'box-shadow:0 8px 24px rgba(0,0,0,.18);transition:opacity .4s';
    document.body.appendChild(el);
    setTimeout(function () { el.style.opacity = '0'; }, 6000);
    setTimeout(function () { el.remove(); }, 6500);
  }

  // The install line in colour, like code in an editor: curl and sh, the flags, the address, the one-time code.
  // dfsTinkoInstallCode writes the line as plain text; this colours it again each time it changes. Copy reads
  // textContent, so the colours never end up in Terminal.
  function dfsInstallLineColours() {
    function esc(t) { return t.replace(/&/g, '&amp;').replace(/</g, '&lt;'); }
    function paint(line) {
      line.innerHTML = line.textContent.split(/(\s+)/).map(function (w) {
        if (!w || /^\s+$/.test(w)) return w;
        var kind = /^(curl|sh)$/.test(w) ? 'cmd' : w.charAt(0) === '-' ? 'flag' : w === '|' ? 'pipe' :
          /^https?:/.test(w) ? 'url' : /^[A-Z0-9]{4}(-[A-Z0-9]{4})+$/.test(w) ? 'key' : '';
        return kind ? '<span class="tk-tok tk-' + kind + '">' + esc(w) + '</span>' : esc(w);
      }).join('');
    }
    document.querySelectorAll('.tk_code-line[data-helper-line]').forEach(function (line) {
      paint(line);
      new MutationObserver(function () { if (!line.querySelector('.tk-tok')) paint(line); })
        .observe(line, { childList: true, characterData: true, subtree: true });
    });
  }

  // The install line's Copy button: [data-helper-copy] copies the text of [data-helper-line] next to it.
  // One listener on the page, so it keeps working when the course player swaps lessons.
  function dfsHelperCopy() {
    window.addEventListener('click', function (event) {
      var button = event.target.closest && event.target.closest('[data-helper-copy]');
      if (!button) return;
      event.preventDefault();
      event.stopPropagation();   // capture on window: before Webflow's href="#" scroll-to-top
      var box = button.closest('.tk_code') || button.parentNode;
      var line = box && box.querySelector('[data-helper-line]');
      var text = line ? line.textContent.trim() : '';
      if (!text) return;
      var label = button.getAttribute('data-label') || button.textContent;
      button.setAttribute('data-label', label);
      function done() {
        button.textContent = 'Copied';
        setTimeout(function () { button.textContent = label; }, 2000);
      }
      function fallback() {
        var area = document.createElement('textarea');
        area.value = text;
        area.style.position = 'fixed';
        area.style.opacity = '0';
        document.body.appendChild(area);
        area.select();
        try { document.execCommand('copy'); done(); } catch (e) {}
        area.remove();
      }
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, fallback);
      else fallback();
    }, true);
  }

  // =========================================================
  // DFS HELPER — lesson 0.3 in the course, /helper-test (built in Webflow) and /onbaording-test (drawn here)
  // In Webflow the block is elements: [data-helper-connect] (the Connect button),
  // [data-helper-who] and [data-helper-status] (text lines); this only wires them up. Without them
  // (/onbaording-test) it draws its own card. The Mac helper app (Tinko) opens /helper-test with
  // ?helper=connect; once Memberstack knows who's logged in, the member token goes to the app through
  // dfshelper://connect, and the dfs-helper worker turns it into a licence.
  // =========================================================
  function dfsHelper() {
    var WORKER = 'https://dfs-helper.dfs-helper-worker.workers.dev';
    var MODE = location.hostname === 'dfs-staging.webflow.io' ? 'sandbox' : 'live';
    var STAR = 'M21.127 5.125H26.873V10.876L26.874 10.875L32 16.001L26.874 21.126L26.873 21.125V26.8691H21.126' +
      'L21.127 26.8701L16.001 31.9961L10.875 26.8701L10.876 26.8691H5.12598V21.126L0 16.001L5.12598 10.875V5.125' +
      'H10.875L16.001 0L21.127 5.125ZM12.375 12.374H6.625L10.252 16.001L6.63184 19.6201H12.375V25.3701L16.001 ' +
      '21.7451L19.624 25.3672V19.6201H25.3682L21.748 16.001L25.375 12.374H19.624V6.62793L16.001 10.251L12.375 ' +
      '6.625V12.374Z';

    // Built in Webflow: wire up what's there
    var card = document.querySelector('[data-helper-connect]') ? document : null;
    if (!card) {
      if (!document.getElementById('dfs-helper-style')) {
        var style = document.createElement('style');
        style.id = 'dfs-helper-style';
        style.textContent =
          '.dfs-helper{max-width:520px;margin:3rem auto;padding:2rem;border:1px solid #DFD5CA;border-radius:12px;' +
          'background:#F1EDE3;color:#3D3A36;text-align:center;font-family:inherit}' +
          '.dfs-helper svg{width:36px;height:36px;display:block;margin:0 auto 1rem}' +
          '.dfs-helper h3{margin:0 0 .4rem;font-size:1.5rem;font-weight:400}' +
          '.dfs-helper p{margin:0 0 1.25rem;font-size:.85rem;line-height:1.6;opacity:.75}' +
          '.dfs-helper-row{display:flex;gap:.75rem;justify-content:center;flex-wrap:wrap}' +
          '.dfs-helper a.dfs-helper-btn,.dfs-helper button.dfs-helper-btn{display:inline-block;padding:.7rem 1.4rem;' +
          'border-radius:8px;border:1px solid #3D3A36;background:#3D3A36;color:#FBF7EF;font-size:.85rem;cursor:pointer;' +
          'text-decoration:none;font-family:inherit}' +
          '.dfs-helper button.dfs-helper-btn.is-light{background:transparent;color:#3D3A36}' +
          '.dfs-helper-who{margin:1.25rem 0 0;font-size:.8rem;opacity:.7}' +
          '.dfs-helper-status{margin:.4rem 0 0;font-size:.8rem;min-height:1.2em;color:#1A97D7}';
        document.head.appendChild(style);
      }

      card = document.createElement('section');
      card.className = 'dfs-helper';
      card.innerHTML =
        '<svg viewBox="0 0 32 32" aria-hidden="true"><path fill="#3D3A36" fill-rule="evenodd" d="' + STAR + '"/></svg>' +
        '<h3>DFS Helper</h3>' +
        '<p>The course’s helper app for your Mac. Get it, open it, and connect it to your account here.</p>' +
        '<div class="dfs-helper-row">' +
        '<a class="dfs-helper-btn" href="' + WORKER + '/download">Get the helper</a>' +
        '<button type="button" class="dfs-helper-btn is-light" data-helper-connect>Connect the app</button>' +
        '</div>' +
        '<p class="dfs-helper-who" data-helper-who>Checking who’s logged in…</p>' +
        '<p class="dfs-helper-status" data-helper-status></p>';
      document.body.appendChild(card);
    }

    var status = card.querySelector('[data-helper-status]');
    var who = card.querySelector('[data-helper-who]');
    function setStatus(text) { status.textContent = text; }

    // Who Memberstack thinks you are on this domain (staging = sandbox members, live = real members).
    whenMemberstackReady(function () {
      window.$memberstackDom.getCurrentMember().then(function (res) {
        var member = res && res.data;
        who.textContent = member
          ? 'Logged in as ' + (member.auth && member.auth.email ? member.auth.email : member.id) + ' (' + MODE + ')'
          : 'Not logged in on this domain. Log in first, then Connect the app.';
      }).catch(function () { who.textContent = 'Memberstack didn’t answer.'; });
    });

    function connect() {
      setStatus('Checking who you are…');
      whenMemberstackReady(function () {
        var ms = window.$memberstackDom;
        ms.getCurrentMember().then(function (res) {
          var member = res && res.data;
          if (!member) {
            setStatus('Log in first (the Log in link in the menu), then click Connect the app again.');
            return;
          }
          var token = tinkoMemberToken(ms);
          if (!token) {
            setStatus('Couldn’t read your login. Log out, log in again, and try once more.');
            return;
          }
          setStatus('Opening DFS Helper… Nothing happening? Download and open the app first, then try again.');
          location.href = 'dfshelper://connect?token=' + encodeURIComponent(token) + '&mode=' + MODE;
        }).catch(function () {
          setStatus('Memberstack didn’t answer. Reload the page and try again.');
        });
      });
    }

    var connectBtn = card.querySelector('[data-helper-connect]');
    connectBtn.addEventListener('click', function (e) { e.preventDefault(); connect(); });
    // Opened by the app: connect straight away.
    if (new URLSearchParams(location.search).get('helper') === 'connect') {
      connectBtn.scrollIntoView({ block: 'center' });
      connect();
    }
  }

  // =========================================================
  // BLOG: TABLE OF CONTENTS — article pages (/blog/…)
  // Osmo Supply's "Table of Contents for Article", as it came (only the plugin registration is
  // guarded and it starts from the router below). [data-toc-wrap] holds the list
  // ([data-toc-list] with one [data-toc-link] template link) and the rich text ([data-toc-content]).
  // One link per H2/H3; the heading you're reading gets data-toc-status="active" (styles.css).
  // {skip} in a heading leaves it out of the list. The click scrolls through Lenis.
  // =========================================================
  // The index line on every list (legal pages, Rim 27 Nov, after Cloudflare's article index; blog articles too since
  // 29 Nov): one SVG path
  // runs down beside the entries, straight next to each one and curving in one step for an H3 (and back out for the next
  // H2). Two copies: a dashed one in the line colour, and a blue one on top that's cut down to the active entry, so the
  // blue stretch slides along the same path (clip-path transition, styles.css). Redrawn when the list changes size.
  function dfsTocRail(listEl, links) {
    const NS = 'http://www.w3.org/2000/svg';
    const X = { 2: 0.5, 3: 12.5 };           // the line's x for an H2 entry and an H3 entry
    const svgs = ['muted', 'active'].map(kind => {
      const svg = document.createElementNS(NS, 'svg');
      svg.setAttribute('class', 'toc_rail is-' + kind);
      svg.setAttribute('aria-hidden', 'true');
      const path = document.createElementNS(NS, 'path');
      path.setAttribute('fill', 'none');
      svg.appendChild(path);
      listEl.prepend(svg);
      return svg;
    });
    listEl.classList.add('has-rail');
    let spans = [];
    function draw() {
      let d = '', width = 0, height = 0, prev = null;
      spans = links.map(link => {
        const x = X[link.getAttribute('data-toc-depth')] || X[2];
        const top = link.offsetTop + 6, bottom = link.offsetTop + link.offsetHeight - 6;
        if (!prev) d += 'M' + x + ' ' + top + ' L' + x + ' ' + bottom;
        else d += ' C' + prev.x + ' ' + (prev.bottom + (top - prev.bottom) * 0.6) + ' ' + x + ' ' + (prev.bottom + (top - prev.bottom) * 0.4) + ' ' + x + ' ' + top + ' L' + x + ' ' + bottom;
        width = Math.max(width, x + 1); height = Math.max(height, bottom);
        prev = { x, bottom };
        return { top, bottom };
      });
      svgs.forEach(svg => {
        svg.setAttribute('viewBox', '0 0 ' + width + ' ' + height);
        svg.setAttribute('width', width);
        svg.setAttribute('height', height);
        svg.firstChild.setAttribute('d', d);
      });
      update();
    }
    function update() {
      const i = links.findIndex(l => l.getAttribute('data-toc-status') === 'active');
      const s = spans[i];
      svgs[1].style.clipPath = s ? 'inset(' + s.top + 'px 0 calc(100% - ' + s.bottom + 'px) 0)' : 'inset(0 0 100% 0)';
    }
    let raf = 0;
    const redraw = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(draw); };
    if (window.ResizeObserver) new ResizeObserver(redraw).observe(listEl);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(redraw);
    draw();
    return { update };
  }

  function dfsToc() {
    if (typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined') gsap.registerPlugin(ScrollTrigger);

    document.querySelectorAll('[data-toc-wrap]').forEach(root => {
      const contentEl = root.querySelector('[data-toc-content]');
      const listEl = root.querySelector('[data-toc-list]');
      const templateLink = listEl?.querySelector('[data-toc-link]');
      if (!contentEl || !listEl || !templateLink) return;

      const levels = (root.getAttribute('data-toc-levels') || 'h2,h3').split(',').map(l => l.trim().toLowerCase()).filter(l => /^h[1-6]$/.test(l));
      const levelSelector = levels.join(', ');
      if (!levelSelector) return;

      const offset = parseInt(root.getAttribute('data-toc-offset')) || 50;
      // Where a heading becomes the active entry: once it passes 40% of the screen (Rim 27 Nov: at the click line, 120px,
      // the index lagged behind the text). data-toc-trigger sets another share of the screen ("30%").
      const triggerAttr = root.getAttribute('data-toc-trigger') || '40%';
      const triggerPct = /^\d+(\.\d+)?%$/.test(triggerAttr) ? parseFloat(triggerAttr) : null;
      const triggerPx = () => triggerPct !== null ? window.innerHeight * triggerPct / 100 : offset;
      const marker = '{skip}';

      const slugCounts = new Map();

      function slugify(text) {
        let slug = text.toLowerCase().replace(/[^a-z0-9\s-]/g, '').replace(/\s+/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '');
        if (!slug) slug = 'section';

        const count = slugCounts.get(slug) || 0;
        slugCounts.set(slug, count + 1);
        return count === 0 ? slug : slug + '-' + (count + 1);
      }

      function stripMarker(el) {
        const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
        let node;
        while ((node = walker.nextNode())) {
          if (node.textContent.includes(marker)) {
            node.textContent = node.textContent.replace(marker, '').trim();
          }
        }
      }

      const allHeadings = Array.from(contentEl.querySelectorAll(levelSelector));
      const headings = [];

      allHeadings.forEach(heading => {
        if (heading.hasAttribute('data-toc-ignore')) return;
        if (heading.textContent.includes(marker)) {
          stripMarker(heading);
          return;
        }
        const text = heading.textContent.trim();
        if (!text) return;
        headings.push(heading);
      });

      if (!headings.length) return;

      headings.forEach(heading => {
        if (!heading.id) {
          heading.id = slugify(heading.textContent.trim());
        }
      });

      const tocLinks = [];

      headings.forEach(heading => {
        const clone = templateLink.cloneNode(true);
        const textTarget = clone.querySelector('[data-toc-text]') || clone;
        textTarget.textContent = heading.textContent.trim();

        clone.href = '#' + heading.id;
        clone.removeAttribute('data-toc-link');
        clone.setAttribute('data-toc-item', '');

        const level = heading.tagName.charAt(1);
        clone.setAttribute('data-toc-depth', level);

        listEl.appendChild(clone);
        tocLinks.push(clone);
      });

      listEl.querySelectorAll('[data-toc-link]').forEach(el => el.remove());
      const rail = dfsTocRail(listEl, tocLinks);

      // Active state: the last heading that has passed the trigger line. Above the first heading the first entry stays
      // active; at the very bottom of the page the last entry lights up, even when its heading can't reach the line.
      let activeIndex = -1;
      function setActive(index) {
        if (index === activeIndex) return;
        activeIndex = index;
        tocLinks.forEach(link => link.setAttribute('data-toc-status', ''));
        if (tocLinks[index]) tocLinks[index].setAttribute('data-toc-status', 'active');
        if (rail) rail.update();
      }
      function track() {
        const line = triggerPx() + 1;
        let index = 0;
        headings.forEach((heading, i) => { if (heading.getBoundingClientRect().top <= line) index = i; });
        const doc = document.documentElement;
        if (window.scrollY > 0 && window.scrollY + window.innerHeight >= doc.scrollHeight - 2 && contentEl.getBoundingClientRect().bottom <= window.innerHeight) index = headings.length - 1;
        setActive(index);
      }
      let tracking = false;
      const onScroll = () => { if (tracking) return; tracking = true; requestAnimationFrame(() => { tracking = false; track(); }); };
      window.addEventListener('scroll', onScroll, { passive: true });
      window.addEventListener('resize', onScroll, { passive: true });
      track();

      // Click handler with smooth scroll
      listEl.addEventListener('click', e => {
        const link = e.target.closest('[data-toc-item]');
        if (!link) return;
        e.preventDefault();
        e.stopPropagation();

        const id = link.getAttribute('href')?.slice(1);
        const target = document.getElementById(id);
        if (!target) return;

        if (typeof lenis !== 'undefined' && typeof lenis.scrollTo === 'function') {
          lenis.scrollTo(target, { offset: -offset });
        } else {
          const y = target.getBoundingClientRect().top + window.scrollY - offset;
          window.scrollTo({ top: y, behavior: 'smooth' });
        }
      });
    });
  }

  // =========================================================
  // BLOG: TOPIC FILTER — /resources
  // Osmo Supply's "Multi Filter Setup (Multi Match)", as it came (it starts from the router below).
  // The topic buttons ([data-filter-target] = the topic slug) come from the Topics collection; each
  // article card collects its topics from the [data-filter-name-collect] chips inside it. Several
  // topics can be on at once and an article shows when it has any of them
  // (data-filter-name-match="multi" on the group; "single" = it must have all of them).
  // The states (active / transition-out / not-active) are styled in styles.css.
  // =========================================================
  function dfsFilter() {

    const transitionDelay = 300;
    const groups = [...document.querySelectorAll('[data-filter-group]')];

    groups.forEach(group => {
      const targetMatch = (group.getAttribute('data-filter-target-match') || 'multi').trim().toLowerCase(); // 'single' | 'multi'
      const nameMatch   = (group.getAttribute('data-filter-name-match')   || 'multi').trim().toLowerCase(); // 'single' | 'multi'

      const buttons = [...group.querySelectorAll('[data-filter-target]')];
      const items   = [...group.querySelectorAll('[data-filter-name]')];

      // Collect tokens from children if present
      items.forEach(item => {
        const collectors = item.querySelectorAll('[data-filter-name-collect]');
        if (!collectors.length) return;
        const seen = new Set(), tokens = [];
        collectors.forEach(c => {
          const v = (c.getAttribute('data-filter-name-collect') || '').trim().toLowerCase();
          if (v && !seen.has(v)) {
            seen.add(v);
            tokens.push(v);
          }
        });
        if (tokens.length) item.setAttribute('data-filter-name', tokens.join(' '));
      });

      // Cache item tokens
      const itemTokens = new Map();
      items.forEach(el => {
        const raw = (el.getAttribute('data-filter-name') || '').trim().toLowerCase();
        const tokens = raw ? raw.split(/\s+/).filter(Boolean) : [];
        itemTokens.set(el, new Set(tokens));
      });

      const setItemState = (el, on) => {
        const next = on ? 'active' : 'not-active';
        if (el.getAttribute('data-filter-status') !== next) {
          el.setAttribute('data-filter-status', next);
          el.setAttribute('aria-hidden', on ? 'false' : 'true');
        }
      };

      const setButtonState = (btn, on) => {
        const next = on ? 'active' : 'not-active';
        if (btn.getAttribute('data-filter-status') !== next) {
          btn.setAttribute('data-filter-status', next);
          btn.setAttribute('aria-pressed', on ? 'true' : 'false');
        }
      };

      // Active tags model
      let activeTags = targetMatch === 'single' ? null : new Set(['all']);

      const hasRealActive = () => {
        if (targetMatch === 'single') return activeTags !== null;
        return activeTags.size > 0 && !activeTags.has('all');
      };

      const resetAll = () => {
        if (targetMatch === 'single') {
          activeTags = null;
        } else {
          activeTags.clear();
          activeTags.add('all');
        }
      };

      // Matching logic
      const itemMatches = (el) => {
        if (!hasRealActive()) return true;
        const tokens = itemTokens.get(el);

        if (targetMatch === 'single') {
          return tokens.has(activeTags);
        } else {
          const selected = [...activeTags];
          if (nameMatch === 'single') {
            // AND logic: must contain all selected
            for (let i = 0; i < selected.length; i++) {
              if (!tokens.has(selected[i])) return false;
            }
            return true;
          } else {
            // OR logic: must contain any selected
            for (let i = 0; i < selected.length; i++) {
              if (tokens.has(selected[i])) return true;
            }
            return false;
          }
        }
      };

      const paint = (rawTarget) => {
        const target = (rawTarget || '').trim().toLowerCase();
        if ((target === 'all' || target === 'reset') && !hasRealActive()) return;

        if (target === 'all' || target === 'reset') {
          resetAll();
        } else if (targetMatch === 'single') {
          activeTags = target;
        } else {
          if (activeTags.has('all')) activeTags.delete('all');
          if (activeTags.has(target)) activeTags.delete(target);
          else activeTags.add(target);
          if (activeTags.size === 0) resetAll();
        }

        // Update items
        items.forEach(el => {
          if (el._ft) clearTimeout(el._ft);
          const next = itemMatches(el);
          const cur = el.getAttribute('data-filter-status');
          if (cur === 'active' && transitionDelay > 0) {
            el.setAttribute('data-filter-status','transition-out');
            el._ft = setTimeout(() => { setItemState(el, next); el._ft = null; }, transitionDelay);
          } else if (transitionDelay > 0) {
            el._ft = setTimeout(() => { setItemState(el, next); el._ft = null; }, transitionDelay);
          } else {
            setItemState(el, next);
          }
        });

        // Update buttons
        buttons.forEach(btn => {
          const t = (btn.getAttribute('data-filter-target') || '').trim().toLowerCase();
          let on = false;
          if (t === 'all') on = !hasRealActive();
          else if (t === 'reset') on = hasRealActive();
          else on = targetMatch === 'single' ? activeTags === t : activeTags.has(t);
          setButtonState(btn, on);
        });
      };

      group.addEventListener('click', e => {
        const btn = e.target.closest('[data-filter-target]');
        if (btn && group.contains(btn)) paint(btn.getAttribute('data-filter-target'));
      });

      paint('all');
    });
  }

  // =========================================================
  // FUNDAMENTALS TICKET — under every blog article ([data-ticket], Rim 16 Dec, after the pass on his own site)
  // The look is on Webflow's ticket_* classes, the states in styles.css. Here what has to be worked out:
  // - the route from "The default" to "Flow Architect" fills when the ticket scrolls in (is-set, then is-in); with the
  //   mouse on that row the diamond follows you and runs home when you leave (is-free)
  // - the ticket leans towards the mouse (TILT degrees), its layers shift (DEPTH px) and the foil in the photo's lines
  //   lights up with the lean. On a phone only the foil moves, with the scroll
  // - the whole stub is the button (is-up): the scanner follows the mouse over the barcode, the diamonds grow towards
  //   it, the button gives a little. A click tears the stub off, then opens the button's link
  // SPEED: the loop runs only while the ticket is on screen and something still moves, and styles go straight on the
  // layers that use them (a changing variable on the ticket would restyle everything in it, every frame).
  // =========================================================
  function dfsTicket() {
    document.querySelectorAll('[data-ticket]').forEach(function (section) {
      var one = function (c) { return section.querySelector('.ticket_' + c); };
      var clock = section.querySelector('[data-ticket-clock]');
      if (clock) {
        var tell = function () {
          clock.textContent = new Date().toLocaleTimeString('en-GB', { timeZone: 'Europe/Amsterdam', hour: '2-digit', minute: '2-digit', timeZoneName: 'short' });
        };
        tell(); setInterval(tell, 15000);
      }
      section.querySelectorAll('[data-ticket-date]').forEach(function (el) { // the stamp: today, on both halves
        el.textContent = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
      });

      var ticket = section.querySelector('.ticket'), stub = one('stub'), btn = one('btn');
      var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (!ticket || !stub || !btn) return;

      // The whole stub opens the button's link. Cmd/Ctrl/Shift-click and the keyboard keep working as on any link
      var torn = false, wake = function () {};
      ticket.addEventListener('click', function (e) {
        if (e.defaultPrevented || torn || !(stub.contains(e.target) || ticket.classList.contains('is-up'))) return;
        var onBtn = btn.contains(e.target);
        if (e.metaKey || e.ctrlKey || e.shiftKey || btn.target === '_blank') { if (!onBtn) window.open(btn.href, '_blank', 'noopener'); return; }
        if (still || !stub.animate) { if (!onBtn) location.href = btn.href; return; }
        e.preventDefault();
        torn = true;
        tear();
        setTimeout(function () { location.href = btn.href; }, 640);
      });
      function tear() {
        var down = stub.offsetTop > 10; // on tablet and phone the stub hangs under the ticket
        var now = getComputedStyle(stub).transform;
        section.classList.add('is-torn');
        stub.animate([
          { transform: now === 'none' ? 'translate(0,0) rotate(0)' : now, easing: 'cubic-bezier(.3,0,.5,1)' },
          { transform: down ? 'translate(.25rem,.6rem) rotate(2.2deg)' : 'translate(1rem,0) rotate(4.5deg)', offset: .3, easing: 'cubic-bezier(.5,0,.9,.6)' },
          { transform: down ? 'translate(1rem,' + innerHeight + 'px) rotate(9deg)' : 'translate(2.5rem,' + innerHeight + 'px) rotate(13deg)' }
        ], { duration: 900, fill: 'forwards' });
        var w = ticket.offsetWidth, h = ticket.offsetHeight, shadow = one('shadow');
        if (shadow) shadow.style[down ? 'bottom' : 'right'] = (down ? h - stub.offsetTop + 10 : w - stub.offsetLeft + 14) + 'px'; // the stub takes its shadow along
        // paper diamonds come off along the tear
        for (var i = 0; i < 18; i++) {
          var p = (i + Math.random()) / 18, bit = document.createElement('i'), size = 2 + Math.random() * 4;
          bit.className = 'ticket_bit';
          bit.style.cssText = 'width:' + size + 'px;height:' + size + 'px;left:' + (down ? p * w : stub.offsetLeft) + 'px;top:' + (down ? stub.offsetTop : p * h) + 'px';
          if (i % 5 === 0) bit.style.background = '#0297db';
          ticket.appendChild(bit);
          var x = (Math.random() - .4) * 130, y = (Math.random() - .6) * 70;
          bit.animate([
            { transform: 'translate(0,0) rotate(45deg)', opacity: 1, easing: 'cubic-bezier(.2,.7,.4,1)' },
            { transform: 'translate(' + x + 'px,' + y + 'px) rotate(' + (45 + x * 3) + 'deg)', opacity: 1, offset: .45, easing: 'cubic-bezier(.5,0,.9,.6)' },
            { transform: 'translate(' + x * 1.2 + 'px,' + (y + 160) + 'px) rotate(' + (45 + x * 5) + 'deg)', opacity: 0 }
          ], { duration: 650 + Math.random() * 350, delay: p * 160, fill: 'both' });
        }
      }
      window.addEventListener('pageshow', function (e) { // back in the browser: the ticket is whole again
        if (!e.persisted || !torn) return;
        torn = false;
        section.classList.remove('is-torn');
        stub.getAnimations().forEach(function (a) { a.cancel(); });
        section.querySelectorAll('.ticket_bit').forEach(function (bit) { bit.remove(); });
        if (one('shadow')) one('shadow').style.cssText = '';
        wake();
      });

      if (!window.IntersectionObserver || still) return;
      var route = one('route'), line = one('line'), fill = one('fill'), dot = one('dot');
      if (!route || !line || !fill || !dot) return;
      section.classList.add('is-set');

      var TILT = 4.5, FLAT = .1, PEAK = .85;
      var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
      var foil = one('foil'), scan = one('scan'), gems = [].slice.call(section.querySelectorAll('.ticket_gem'));
      var on = false, raf = 0, mx = 0, my = 0, seen = false, inside = false;
      var tx = 0, ty = 0, x = 0, y = 0, near = 0, run = 0; // lean (target, now), how close the diamonds are drawn, how far the route is
      var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };

      new IntersectionObserver(function (es) { on = es[es.length - 1].isIntersecting; wake(); }, { threshold: 0 }).observe(ticket);
      wake = function () { if (!raf && on && !torn && !document.hidden) raf = requestAnimationFrame(draw); };

      function draw() {
        raf = 0;
        if (!on || torn || document.hidden) return;
        if (!fine) {
          tx = Math.sin(scrollY / 260) * .8; ty = Math.cos(scrollY / 340) * .5;
        }
        x += (tx - x) * .09; y += (ty - y) * .09;
        var busy = Math.abs(tx - x) + Math.abs(ty - y) > .002;
        if (foil) {
          foil.style.backgroundPosition = (50 + x * 50).toFixed(2) + '% ' + (50 + y * 50).toFixed(2) + '%';
          foil.style.opacity = (FLAT + (PEAK - FLAT) * Math.pow(Math.min(1, Math.hypot(x, y)), 1.3)).toFixed(3);
        }
        // The route goes with the scroll, there and back; with the mouse on that row the diamond comes to the mouse instead
        var R = route.getBoundingClientRect(), L = line.getBoundingClientRect();
        var hold = seen && mx > R.left && mx < R.right && my > R.top && my < R.bottom;
        var to = clamp(hold ? (mx - L.left) / L.width : (innerHeight * .92 - R.top) / (innerHeight * .5), 0, 1);
        if (fine) {
          // Only the sheet leans. What is printed or stamped on it stays where it is (Rim, 17 Dec)
          var T = ticket.getBoundingClientRect(), S = scan && scan.getBoundingClientRect();
          var B = btn.getBoundingClientRect(), G = gems.length && gems[0].parentNode.getBoundingClientRect();
          inside = seen && mx > T.left && mx < T.right && my > T.top && my < T.bottom;
          // the stub counts from where it hangs at rest, so it can't lean out from under the mouse and flicker
          var up = inside && (stub.offsetTop > 10 ? my > T.top + T.height * stub.offsetTop / ticket.offsetHeight : mx > T.left + T.width * stub.offsetLeft / ticket.offsetWidth);

          ticket.style.transform = 'perspective(1600px) rotateX(' + (-y * TILT).toFixed(3) + 'deg) rotateY(' + (x * TILT).toFixed(3) + 'deg)';
          ticket.classList.toggle('is-up', up);
          near += ((up ? 1 : 0) - near) * .14;
          if (up && S) scan.style.setProperty('--scan', (clamp((mx - S.left) / S.width, 0, 1) * (S.width - 1)).toFixed(1) + 'px');
          btn.style.transform = 'translate(' + (clamp((mx - B.left - B.width / 2) * .05, -6, 6) * near).toFixed(2) + 'px,' + (clamp((my - B.top - B.height / 2) * .03, -4, 4) * near).toFixed(2) + 'px)';
          if (G) gems.forEach(function (g) {
            var d = Math.hypot(mx - G.left - g.offsetLeft - 2.5, my - G.top - g.offsetTop - 2.5);
            g.style.scale = (1 + near * .65 * Math.max(0, 1 - d / 190)).toFixed(3);
          });
          if (near > .004 && near < .996) busy = true;
        }
        run += (to - run) * .16;
        if (Math.abs(to - run) < .001) run = to; else busy = true;
        dot.style.left = (run * 100).toFixed(2) + '%';
        fill.style.clipPath = 'inset(0 ' + ((1 - run) * 100).toFixed(2) + '% 0 0)';
        section.classList.toggle('is-there', run > .97);
        if (busy) wake();
      }

      if (fine) {
        section.classList.add('is-live');
        window.addEventListener('pointermove', function (e) {
          seen = true; mx = e.clientX; my = e.clientY;
          tx = mx / innerWidth * 2 - 1; ty = my / innerHeight * 2 - 1;
          wake();
        }, { passive: true });
        document.documentElement.addEventListener('pointerleave', function () { seen = false; tx = ty = 0; wake(); });
      }
      window.addEventListener('scroll', wake, { passive: true });
      document.addEventListener('visibilitychange', wake);
    });
  }

  // =========================================================
  // BLOG: CARD LINKS — every article card ([data-blog-slug], bound to the article's Slug field)
  // The Webflow connector can't set a card's link to "Current Article" (it writes a literal href like "slug"), so the
  // card carries its slug and gets its address here. Once a card's link is set to Current Article in the Designer its
  // href is already right and this changes nothing. Runs before Recommended, which looks for the article you're on.
  // =========================================================
  function dfsBlogLinks() {
    document.querySelectorAll('a[data-blog-slug]').forEach(function (a) {
      var slug = a.getAttribute('data-blog-slug');
      if (slug) a.setAttribute('href', '/blog/' + slug);
    });
  }

  // =========================================================
  // BLOG: RECOMMENDED — under an article ([data-blog-more] collection list)
  // The list fetches the newest four; its last card is hidden by its class (post_more-item, last-child), so three
  // show, in the Designer too. When the article you're on is one of the first three, it goes and the fourth fills in.
  // =========================================================
  function dfsBlogMore() {
    document.querySelectorAll('[data-blog-more]').forEach(function (list) {
      var here = location.pathname.replace(/\/+$/, '');
      var items = [].slice.call(list.querySelectorAll('.w-dyn-item'));
      var current = items.filter(function (item) {
        var a = item.querySelector('a[href]');
        return a && a.pathname.replace(/\/+$/, '') === here;
      })[0];
      if (!current) return;
      current.style.display = 'none';
      var last = items[items.length - 1];
      if (last !== current) last.style.display = 'block';
    });
  }

  // =========================================================
  // BLOG: COVERS — drawn dither scenes, no pictures
  // Rim, 19 Oct: turning photos into dither went nowhere; use the dither the simple way the homepage does,
  // one small drawn scene per article that tells its idea as a joke (the junk drawer's hundred little lights).
  // Each cover with [data-art] (the article's "Art" option) gets one of ART's ten scenes: two colours, an
  // 8×8 Bayer pattern, 2px dots. It comes into focus from big pixels when it scrolls in, moves slowly, and
  // plays faster while its card is hovered. All ten side by side: claude.ai/artifact/XRdsFAzdTiENGRKzMCh2Jk
  // Also measures --ex per card (the excerpt + gap): at rest the scene is taller and the excerpt waits below;
  // on hover the scene gives that room back and the excerpt comes in ("Blog card styles" component).
  // =========================================================
  // Dither art: small drawn scenes in two colours, read through an 8x8 Bayer pattern (as the homepage's
  // Paper Shaders dither). Each motif is a tone field: 0 = the back colour, 1 = the front, anything between
  // comes out as dots. Coordinates are in cover heights from the middle (X across, Y down), so a scene keeps
  // its size on any cover. ART.mount(host, name, opts) draws one into host and returns { hover(on), stop() }.
  var ART = (function () {
    var B8 = [0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26, 12, 44, 4, 36, 14, 46, 6, 38, 60, 28, 52, 20, 62, 30, 54, 22,
      3, 35, 11, 43, 1, 33, 9, 41, 51, 19, 59, 27, 49, 17, 57, 25, 15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23, 61, 29, 53, 21];
    for (var b = 0; b < 64; b++) B8[b] = (B8[b] + .5) / 64;
    var PAL = { // [day, night], each [back, front]: the homepage journal's colours
      ink: [['#16181d', '#e9e3d6'], ['#16181d', '#c9c3b6']],
      sea: [['#e3dccf', '#0297db'], ['#1b2236', '#1dabfa']],
      dusk: [['#0e1628', '#7f90bb'], ['#1b2236', '#8a9bc6']], // night back a step lighter than the page (Rim 30 Nov: at the page's own navy the cover had no edge and looked shorter than its neighbours)
      paper: [['#e3dccf', '#3d3a35'], ['#1f2024', '#c9c3b6']]
    };
    var PI = Math.PI;
    function cl(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
    function ss(a, b, x) { var k = cl((x - a) / (b - a)); return k * k * (3 - 2 * k); }
    function fr(v) { return v - Math.floor(v); }
    function h1(n) { return fr(Math.sin(n * 127.1 + 311.7) * 43758.5453); }
    function out3(k) { k = 1 - cl(k); return 1 - k * k * k; }
    function seg(px, py, ax, ay, bx, by) {
      var dx = bx - ax, dy = by - ay, k = cl(((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy));
      return Math.hypot(px - ax - dx * k, py - ay - dy * k);
    }
    function box(px, py, hw, hh, r) { // rounded box: < 0 inside
      var qx = Math.abs(px) - hw + r, qy = Math.abs(py) - hh + r;
      return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
    }
    function line(s) { return Math.max(.0065, s.u * 1.05); } // a stroke at least one dot wide

    var M = {};

    // Your Dock Is A Junk Drawer: a hundred little things, a few of them still blinking
    M.junk = { pal: 'ink', px: function (X, Y, s) {
      var g = 1 / 7.5, i = Math.round(X / g), j = Math.round(Y / g), k = i * 31 + j * 57;
      if (h1(k) < .09) return 0;
      var cx = i * g + (h1(k + 1) - .5) * .24 * g, cy = j * g + (h1(k + 2) - .5) * .24 * g;
      var r = g * (.12 + .12 * h1(k + 3)), on = .5 + .5 * h1(k + 4);
      if (h1(k + 5) < .2) on *= .15 + .85 * Math.pow(.5 + .5 * Math.sin(s.t * (1.4 + 2.2 * h1(k + 6)) + h1(k + 7) * 40), 4);
      var d = ((X - cx) * (X - cx) + (Y - cy) * (Y - cy)) / (r * r);
      return on * (Math.exp(-d * 1.1) + (d < .3 ? .7 : 0));
    } };

    // What A Notification Costs You: one ping drops in, the rings keep going long after
    M.ripple = { pal: 'dusk', frame: function (s) {
      var P = 7, n = Math.floor(s.t / P); s.d = [];
      for (var m = n - 1; m <= n; m++) s.d.push({ a: s.t - m * P, x: (h1(m) - .5) * s.A * .6, y: (h1(m + .37) - .5) * .14 + .04 });
    }, px: function (X, Y, s) {
      var v = 0, w = Math.max(.015, s.u * 1.8);
      for (var q = 0; q < s.d.length; q++) {
        var d = s.d[q], fall = .8;
        if (d.a < fall) { // the drop on its way down
          var k = d.a / fall, dy = d.y - (1 - k * k) * .75;
          if ((X - d.x) * (X - d.x) + (Y - dy) * (Y - dy) * .45 < .02 * .02) return 1;
          continue;
        }
        var a = d.a - fall, dist = Math.hypot(X - d.x, (Y - d.y) * 1.9), fade = Math.exp(-a * .2);
        if (a < .3 && dist < .045 * (1 - a / .3)) return 1; // the splash
        for (var j = 0; j < 4; j++) { // four rings, each a little behind and weaker
          var R = a * .26 - j * .075;
          if (R <= 0) break;
          var e = (dist - R) / w;
          v += Math.exp(-e * e) * fade * (1 - j * .2);
        }
      }
      return v;
    } };

    // The Defaults You Never Chose: a paper boat carried along by a current it never picked
    M.drift = { pal: 'sea', frame: function (s) {
      var t = s.t;
      s.surf = function (x) { return .1 + .065 * Math.sin(x * 5 - t * 1.1) + .022 * Math.sin(x * 11.3 + t * 1.7); };
      var L = 2 * s.A + .5, e = .01;
      s.bx = -s.A - .25 + fr(t * .045) * L; s.by = s.surf(s.bx);
      var ang = Math.atan2(s.surf(s.bx + e) - s.surf(s.bx - e), 2 * e) * .9;
      s.c = Math.cos(ang); s.sn = Math.sin(ang);
    }, px: function (X, Y, s) {
      var dx = X - s.bx, dy = Y - s.by + .012, lx = dx * s.c + dy * s.sn, ly = -dx * s.sn + dy * s.c;
      if (ly <= .01 && ly >= -.045 && Math.abs(lx) < .062 + .05 * (.01 - ly) / .055) return 1; // hull
      if (ly < -.05 && ly > -.2 && lx > -.004 && lx < .1 * (ly + .2) / .15) return 1; // sail
      if (Math.abs(lx) < .006 && ly < -.04 && ly > -.215) return 1; // mast
      var ys = s.surf(X);
      return ss(ys - .1, ys + .24, Y);
    } };

    // Design Over Willpower: shape the ground and the ball finds the bottom by itself
    M.valley = { pal: 'paper', frame: function (s) {
      var P = 9, n = Math.floor(s.t / P), tau = s.t - n * P, A = s.A;
      s.g = function (x) { return .2 - .5 * (x / A) * (x / A); };
      var x0 = (n % 2 ? 1 : -1) * A * .8;
      s.r = .055;
      if (tau < .6) { var k = tau / .6; s.bx = x0; s.by = s.g(x0) - s.r - (1 - k * k) * .9; }
      else { var a = Math.min(tau, 7.6) - .6; s.bx = x0 * Math.cos(a * 2) * Math.exp(-a * .5); s.by = s.g(s.bx) - s.r; }
      if (tau > 7.6) { var u = cl((tau - 7.6) / .9); s.by -= u * u * 1.1; } // lifted out, to drop in on the other side
    }, px: function (X, Y, s) {
      var gy = s.g(X);
      if (Y > gy) return .4 + .6 * ss(gy, gy + .22, Y);
      var nx = (X - s.bx) / s.r, ny = (Y - s.by) / s.r;
      if (nx * nx + ny * ny < 1) return (1 - .8 * Math.exp(-((nx + .35) * (nx + .35) + (ny + .4) * (ny + .4)) * 5));
      return 0;
    } };

    // A Calm Phone Home Screen: the apps fall out one by one until one is left, glowing; then they pop back
    var ORDER = [];
    (function () { var k, a = []; for (k = 0; k < 24; k++) if (k !== 13) a.push(k); a.sort(function (p, q) { return h1(p * 3.1) - h1(q * 3.1); }); for (k = 0; k < a.length; k++) ORDER[a[k]] = k; })();
    function backOut(k) { var c = 1.70158; k -= 1; return 1 + (c + 1) * k * k * k + c * k * k; }
    M.calm = { pal: 'ink', frame: function (s) {
      var tau = fr(s.t / 10) * 10, sp = .058, oy = .045;
      s.I = [];
      for (var k = 0; k < 24; k++) {
        var x = ((k % 4) - 1.5) * sp, y = oy - .01 + (Math.floor(k / 4) - 2.5) * sp, sc = 1, ang = 0;
        if (k !== 13) {
          var go = .6 + ORDER[k] * .23, back = 8.4 + h1(k * 7) * 1.1, a = tau - go;
          if (tau >= back) { var q = (tau - back) / .3; if (q < 1) sc = Math.max(0, backOut(q)); } // pops back in
          else if (a > 0) { // falls out, tumbling
            y += 1.7 * a * a; x += (h1(k + .5) - .5) * .2 * a; ang = a * (h1(k + .9) - .5) * 7;
            if (y > .7) continue;
          }
          if (sc <= 0) continue;
        }
        s.I.push({ x: x, y: y, sc: sc, c: Math.cos(ang), sn: Math.sin(ang) });
      }
      s.alone = ss(6.2, 6.9, tau) * (1 - ss(8.2, 8.45, tau));
      s.kx = (1 - 1.5) * sp; s.ky = oy - .01 + (3 - 2.5) * sp; s.oy = oy;
    }, px: function (X, Y, s) {
      for (var q = s.I.length - 1; q >= 0; q--) { // the apps, falling ones drawn over everything
        var e = s.I[q], dx = X - e.x, dy = Y - e.y;
        if (dx > .04 || dx < -.04 || dy > .04 || dy < -.04) continue;
        if (box((dx * e.c + dy * e.sn) / e.sc, (-dx * e.sn + dy * e.c) / e.sc, .019, .019, .007) < 0) return 1;
      }
      var d = box(X, Y - s.oy, .135, .235, .038);
      if (Math.abs(d) < line(s)) return 1; // the phone
      if (d > 0) return 0;
      if (s.alone > 0) { var gx = X - s.kx, gy = Y - s.ky; return s.alone * .5 * Math.exp(-(gx * gx + gy * gy) / .0045) * (.8 + .2 * Math.sin(s.t * 1.7)); }
      return 0;
    } };

    // Rhythms Alpha: the sun goes over, then the moon, stars in between
    M.day = { pal: 'dusk', frame: function (s) {
      var tau = fr(s.t / 16) * 16, sun = tau < 10, k = sun ? tau / 10 : (tau - 10) / 6, ph = -.15 + k * (PI + .3);
      s.sun = sun; s.up = Math.sin(ph);
      s.sx = -Math.cos(ph) * s.A * .62; s.sy = .2 - s.up * .38;
      s.dark = sun ? 1 - ss(-.05, .3, s.up) : 1; s.glow = sun ? Math.max(0, s.up) : 0;
    }, px: function (X, Y, s) {
      var hz = .2;
      if (Y > hz) return 0;
      var dx = X - s.sx, dy = Y - s.sy, d = Math.hypot(dx, dy);
      if (s.sun ? d < .075 : d < .055 && Math.hypot(dx - .025, dy + .015) > .05) return 1; // sun, or a crescent moon
      var v = (s.sun ? .75 * Math.pow(1 - ss(0, .32, d), 2) : 0) + .3 * s.glow * Math.exp(-(hz - Y) * 4);
      if (s.dark > 0) {
        var g = .055, i = Math.floor(X / g), j = Math.floor(Y / g), q = i * 13 + j * 71;
        if (h1(q) < .22) {
          var cx = (i + .2 + .6 * h1(q + 1)) * g, cy = (j + .2 + .6 * h1(q + 2)) * g;
          if (Math.abs(X - cx) < s.u * .6 && Math.abs(Y - cy) < s.u * .6) v = Math.max(v, s.dark * (.65 + .35 * Math.sin(s.t * 2 + q)));
        }
      }
      return v;
    } };

    // Your Inbox Is Not A To-Do List: letters land on the desk until there's no desk, then get swept off
    M.pile = { pal: 'paper', frame: function (s) {
      var P = 14, n = Math.floor(s.t / P), tau = s.t - n * P, every = .45, N = Math.min(26, Math.floor(tau / every) + 1);
      var sw = ss(12.2, 13.2, tau); sw *= sw;
      s.L = [];
      for (var k = 0; k < N; k++) {
        var h = n * 100 + k, a = (h1(h + .25) - .5) * 1.1;
        s.L.push({ x: (h1(h) - .5) * s.A * 1.05 - sw * s.A * 2.6, y: (h1(h + .5) - .5) * .42 + sw * .3,
          c: Math.cos(a), sn: Math.sin(a), sc: 1 + (1 - out3((tau - k * every) / .35)) * .6 });
      }
    }, px: function (X, Y, s) {
      for (var k = s.L.length - 1; k >= 0; k--) {
        var e = s.L[k], dx = (X - e.x) / e.sc, dy = (Y - e.y) / e.sc;
        var lx = dx * e.c + dy * e.sn, ly = -dx * e.sn + dy * e.c, hw = .12, hh = .075;
        if (Math.abs(lx) > hw || Math.abs(ly) > hh) continue;
        var w = line(s) / e.sc;
        if (hw - Math.abs(lx) < w || hh - Math.abs(ly) < w) return 1; // edge
        if (seg(lx, ly, -hw, -hh, 0, .015) < w * .8 || seg(lx, ly, hw, -hh, 0, .015) < w * .8) return 1; // flap
        return 0;
      }
      return .24; // the desk
    } };

    // The Feed Has No Bottom: posts keep coming up
    M.feed = { pal: 'sea', frame: function (s) { s.off = s.t * .09; }, px: function (X, Y, s) {
      var hw = .2;
      if (Math.abs(X) > hw) return 0;
      var pitch = .36, yy = Y + s.off, k = Math.floor(yy / pitch), ly = yy - k * pitch, w = line(s), v = 0;
      if (ly < .045) { // who posted
        var ax = -hw + .02;
        if ((X - ax) * (X - ax) + (ly - .022) * (ly - .022) < .018 * .018) v = 1;
        else if (X > ax + .03 && X < ax + .13 + .08 * h1(k) && Math.abs(ly - .022) < w) v = 1;
      } else if (ly > .055 && ly < .255) { // the picture: a few kinds
        var ix = (X + hw) / (2 * hw), iy = (ly - .055) / .2, kind = Math.floor(h1(k + .3) * 4);
        v = kind === 0 ? .92 : kind === 1 ? cl(iy * .9 + .05) : kind === 2 ? (Math.hypot(ix - .65, iy - .4) < .2 ? 1 : .18)
          : cl(.15 + .7 * (.5 + .5 * Math.sin(ix * 9 + h1(k) * 6)) * (1 - iy * .5));
      } else if (Math.abs(ly - .275) < w && X < hw - .02 - .05 * h1(k + .7)) v = 1; // caption
      else if (Math.abs(ly - .3) < w && X < -hw + .1 + .15 * h1(k + .9)) v = 1;
      return v * (1 - ss(.22, .48, Math.abs(Y)));
    } };

    // Where The Hours Went: the sand runs through, the glass flips, it runs again
    M.hourglass = { pal: 'dusk', frame: function (s) {
      var tau = fr(s.t / 11) * 11; s.p = cl(tau / 9.2); s.ang = ss(9.6, 10.6, tau) * PI;
      s.c = Math.cos(s.ang); s.sn = Math.sin(s.ang);
    }, px: function (X0, Y0, s) {
      var Yc = Y0 - .025, X = X0 * s.c + Yc * s.sn, Y = -X0 * s.sn + Yc * s.c, hh = .27, W = .15, n = .012, w = line(s);
      if (Math.abs(Math.abs(Y) - hh - .02) < .018 && Math.abs(X) < W + .045) return 1; // the ends
      if (Math.abs(Y) > hh) return 0;
      var wy = n + (W - n) * Math.pow(Math.sin(Math.abs(Y) / hh * PI / 2), .7);
      if (Math.abs(Math.abs(X) - wy) < w) return 1; // the glass
      if (Math.abs(X) > wy) return 0;
      var p = s.p, xr = Math.abs(X) / W;
      if (Y < 0) return p < 1 && Y > -hh * .8 * Math.pow(1 - p, .55) + .05 * p * (1 - xr) ? .85 : .06;
      if (Y > hh - hh * .8 * Math.pow(p, .7) * (1 - .55 * xr * xr)) return .85;
      if (Math.abs(X) < s.u * .8 && p > 0 && p < 1 && h1(Math.floor((Y - s.t * .9) * 70)) > .3) return 1; // the stream
      return .06;
    } };

    // Forty Open Tabs: tabs keep opening until each one is a sliver, then the window gives up
    M.tabs = { pal: 'ink', frame: function (s) {
      var tau = fr(s.t / 10) * 10;
      s.n = Math.max(1, Math.floor(1 + Math.pow(tau / 8, 2.2) * 90)); s.gone = ss(8.8, 9.6, tau);
    }, px: function (X, Y, s) {
      var hw = Math.min(.62, s.A * .82), top = -.27, bar = .07, w = line(s), v = 0;
      var d = box(X, Y, hw, .27, .02);
      if (Math.abs(d) < w) v = 1;
      else if (d < 0) {
        if (Y < top + bar) { // the tab strip: the others filled, the newest one open onto the page
          var tw = (2 * hw - .04) / s.n, x = X + hw - .02, i = Math.floor(x / tw), lx = x - i * tw;
          if (i >= 0 && i < s.n && Y > top + .016) {
            var gap = Math.max(s.u * .5, Math.min(.007, tw * .22)), last = i === s.n - 1, inTab = lx > gap && lx < tw - gap;
            var icon = tw > .045 && lx > gap + .012 && lx < gap + .028 && Math.abs(Y - (top + bar / 2 + .008)) < .008;
            if (inTab) v = last ? (lx < gap + w || lx > tw - gap - w || Y < top + .016 + w || icon ? 1 : 0) : (icon ? 0 : 1);
          }
        } else if (Math.abs(Y - top - bar) < w) v = 1;
        else { // the page
          var ly = Y - top - bar - .05, row = Math.floor(ly / .05);
          if (row >= 0 && row < 7 && ly - row * .05 < .016 && X < -hw + .06 + (2 * hw - .12) * (.4 + .6 * h1(row))) v = .3;
        }
      }
      return v * (1 - s.gone);
    } };

    function rgba(hex) { // as one 32-bit pixel (little-endian ABGR)
      var n = parseInt(hex.slice(1), 16);
      return (255 << 24 | (n & 255) << 16 | (n >> 8 & 255) << 8 | n >> 16) >>> 0;
    }

    // opts: night() → bool, fine (css px per dot, 2), coarse (14), rest / hover speeds, reduce (no motion), className
    function mount(host, name, o) {
      var m = M[name]; if (!m) return null;
      o = o || {};
      var fine = o.fine || 2, coarse = o.coarse || 14, rest = o.rest == null ? .35 : o.rest, fast = o.hover || 1.1;
      var cv = document.createElement('canvas');
      cv.className = o.className || 'dfs-art'; cv.setAttribute('aria-hidden', 'true');
      cv.style.imageRendering = 'pixelated';
      host.appendChild(cv);
      var ctx = cv.getContext('2d'), img = null, px = null, W = 0, H = 0, cell = o.reduce ? fine : coarse, drawn = '';
      var s = { t: h1(name.length * 9.7 + (o.seed || 0)) * 40 }, speed = rest, target = rest, seen = false, inView = false, live = false, raf = 0, last = 0, f0 = 0;

      function size() {
        var r = host.getBoundingClientRect(); W = r.width; H = r.height;
      }
      function paint() {
        if (!W || !H) return;
        var cols = Math.ceil(W / cell), rows = Math.ceil(H / cell);
        if (cv.width !== cols || cv.height !== rows) {
          cv.width = cols; cv.height = rows; img = ctx.createImageData(cols, rows); px = new Uint32Array(img.data.buffer);
        }
        if (drawn !== cell + 'x' + cols + 'x' + rows) { drawn = cell + 'x' + cols + 'x' + rows; cv.style.width = cols * cell + 'px'; cv.style.height = rows * cell + 'px'; }
        var pal = PAL[m.pal][o.night && o.night() ? 1 : 0], bk = rgba(pal[0]), fg = rgba(pal[1]);
        s.A = W / H / 2; s.u = cell / H;
        if (m.frame) m.frame(s);
        var x, y, i = 0, X0 = (cell / 2 - W / 2) / H, Y0 = (cell / 2 - H / 2) / H, du = cell / H;
        for (y = 0; y < rows; y++) {
          var Y = Y0 + y * du, br = (y & 7) * 8;
          for (x = 0; x < cols; x++, i++) px[i] = m.px(X0 + x * du, Y, s) > B8[br + (x & 7)] ? fg : bk;
        }
        ctx.putImageData(img, 0, 0);
      }
      function tick(now) {
        raf = 0;
        if (!live) return;
        raf = requestAnimationFrame(tick);
        if (now - last < 30) return; // ~30 frames a second is plenty for a slow scene
        var dt = Math.min(.1, (now - (last || now)) / 1000); last = now;
        if (f0) { // coming into focus: big pixels shrink to the fine dither
          var k = (now - f0) / 700; cell = k >= 1 ? fine : coarse + (fine - coarse) * out3(k);
          if (k >= 1) f0 = 0;
        }
        speed += (target - speed) * Math.min(1, dt * 4); s.t += dt * speed;
        paint();
      }
      function run(on) {
        live = on && !o.reduce && !document.hidden;
        if (live && !raf) { last = 0; raf = requestAnimationFrame(tick); }
      }
      size(); paint();
      var io = new IntersectionObserver(function (es) {
        var on = inView = es[es.length - 1].isIntersecting;
        if (on && !seen) { seen = true; if (!o.reduce) f0 = performance.now() + (o.delay || 0); }
        run(on);
      }, { rootMargin: '0px 0px -10% 0px' });
      io.observe(host);
      var ro = new ResizeObserver(function () { size(); if (!live) paint(); });
      ro.observe(host);
      function vis() { run(inView); }
      document.addEventListener('visibilitychange', vis);
      return {
        el: cv,
        hover: function (on) { target = on ? fast : rest; },
        redraw: function () { if (!live) paint(); },
        again: function () { if (!o.reduce) { f0 = performance.now(); cell = coarse; run(inView); } }, // into focus once more
        stop: function () { live = false; io.disconnect(); ro.disconnect(); document.removeEventListener('visibilitychange', vis); }
      };
    }
    return { mount: mount, names: Object.keys(M), motifs: M };
  })();

  function dfsBlogArt() {
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var canHover = window.matchMedia('(hover: hover)').matches;
    var night = function () { return document.documentElement.classList.contains('dfs-night'); };
    var arts = [];
    function measure(card) {
      var ex = 0, p = card.querySelector('.res_excerpt');
      if (canHover && p) ex = p.offsetHeight + (parseFloat(getComputedStyle(card).rowGap) || 0);
      card.style.setProperty('--ex', ex + 'px');
    }
    document.querySelectorAll('[data-art]').forEach(function (cover, n) {
      var name = cover.getAttribute('data-art'), card = cover.closest('.res_card'), host = cover;
      if (!name || !ART.motifs[name]) return;
      if (card) { // the card's scene sits in its own layer, taller than the cover by --ex
        host = document.createElement('div');
        host.className = 'res_cover-fx';
        cover.appendChild(host);
        measure(card);
        var p = card.querySelector('.res_excerpt'); // the webfont or a narrower card can change its height
        if (p && window.ResizeObserver) new ResizeObserver(function () { measure(card); }).observe(p);
      }
      var art = ART.mount(host, name, { night: night, reduce: reduce, delay: (n % 3) * 120 });
      if (card && canHover) {
        card.addEventListener('pointerenter', function () { art.hover(true); });
        card.addEventListener('pointerleave', function () { art.hover(false); });
      }
      arts.push(art);
    });
    new MutationObserver(function () { arts.forEach(function (a) { a.redraw(); }); })
      .observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  }

  // =========================================================
  // FOOTER (NEW) — the "Footer (new)" component ([data-foot]), from the test homepage
  // The ground (mountains) comes up and the lines draw in as the footer scrolls into view; Log in says My courses
  // when you're signed in and fills like a load on click; [data-foot-to] links scroll to that part of the page
  // when it's there (otherwise they follow their own link). The dashes and the night mountains are in the
  // component's own embed. On the test homepage dive/solutions.js runs this footer itself, so not there.
  // =========================================================
  function dfsFooter() {
    if (document.querySelector('[data-dive]')) return;
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var smooth = function (a, b, x) { var t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

    document.querySelectorAll('[data-foot]').forEach(function (host) {
      var ground = host.querySelector('[data-foot-ground]'), frameEl = host.querySelector('[data-foot-frame]');
      var lines = [].slice.call(host.querySelectorAll('[data-foot-line]')), hline = host.querySelector('[data-foot-hline]');
      var rules = [].slice.call(host.querySelectorAll('[data-foot-rule]'));
      var cols = [].slice.call(host.querySelectorAll('[data-foot-col]'));
      var cells = [].slice.call(host.querySelectorAll('[data-foot-cell]')).map(function (c) {
        return { lines: [].slice.call(c.querySelectorAll('[data-foot-cline]')), inner: c.querySelector('[data-foot-in]'), fromRight: c.dataset.footCell === 'left' };
      });

      host.querySelectorAll('[data-foot-to]').forEach(function (a) {
        a.addEventListener('click', function (e) {
          var to = document.querySelector(a.dataset.footTo); if (!to) return;
          e.preventDefault();
          var y = to.getBoundingClientRect().top + scrollY - innerHeight * .12;
          window.lenis ? window.lenis.scrollTo(y, { duration: 1.6 }) : scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
        });
      });
      host.querySelectorAll('[data-foot-soon]').forEach(function (a) { a.addEventListener('click', function (e) { e.preventDefault(); }); });

      var login = host.querySelector('[data-foot-login]'), loginText = host.querySelector('[data-foot-login-text]');
      if (login) {
        var signedIn = function () {
          try { if (localStorage.getItem('_ms-mid')) return true; } catch (e) {}
          return /(?:^|;\s*)_ms-mid=/.test(document.cookie);
        };
        var mark = function (yes) { if (!yes) return; login.setAttribute('href', '/dashboard'); if (loginText) loginText.textContent = 'My courses'; };
        mark(signedIn());
        whenMemberstackReady(function () {
          window.$memberstackDom.getCurrentMember().then(function (r) { mark(!!(r && r.data)); }).catch(function () {});
        });
        login.addEventListener('click', function (e) {
          if (reduce || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
          e.preventDefault();
          login.classList.add('is-loading');
          setTimeout(function () { location.href = login.getAttribute('href'); }, 650);
        });
        addEventListener('pageshow', function () { login.classList.remove('is-loading'); });
      }

      var cut = function (k) { return ((1 - k) * 100).toFixed(2) + '%'; };
      var draw = function (p) {
        if (ground) ground.style.transform = 'translate3d(0,' + ((1 - p) * 16).toFixed(2) + 'vh,0)';
        lines.forEach(function (l, i) { l.style.clipPath = 'inset(0 0 ' + cut(smooth(.35 + i * .03, .85 + i * .03, p)) + ' 0)'; });
        if (hline) hline.style.clipPath = 'inset(0 ' + cut(smooth(.35, .85, p)) + ' 0 0)';
        rules.forEach(function (r, i) { r.style.clipPath = 'inset(0 ' + cut(smooth(.42 + i * .06, .82 + i * .05, p)) + ' 0 0)'; });
        cols.forEach(function (c, i) {
          var k = smooth(.6 + i * .05, Math.min(.98, .88 + i * .02), p);
          c.style.opacity = k.toFixed(3); c.style.transform = 'translate3d(0,' + ((1 - k) * 14).toFixed(1) + 'px,0)';
        });
        cells.forEach(function (c, i) {
          c.lines.forEach(function (l, j) {
            var k = smooth(.66 + i * .04 + j * .03, .9 + i * .03 + j * .02, p);
            l.style.clipPath = c.fromRight ? 'inset(0 0 0 ' + cut(k) + ')' : 'inset(0 ' + cut(k) + ' 0 0)';
          });
          if (c.inner) { var f = smooth(.8 + i * .03, .97 + i * .01, p); c.inner.style.opacity = f.toFixed(3); c.inner.style.transform = 'translate3d(0,' + ((1 - f) * 10).toFixed(1) + 'px,0)'; }
        });
      };
      // on phones the dashed line between the two columns starts under the brand row
      var size = function () {
        var b = cols[0] && frameEl ? cols[0].getBoundingClientRect().bottom - frameEl.getBoundingClientRect().top : 0;
        if (frameEl) frameEl.style.setProperty('--b', Math.max(0, b).toFixed(0) + 'px');
      };
      size(); addEventListener('resize', size);
      if (reduce) { draw(1); return; }

      var on = false, raf = 0, last = -1, held = false;
      // Keyboard focus inside the footer: everything is drawn in full, wherever the scroll stopped. The
      // browser's own scroll to a focused link stops short of the end, which left a focus ring around nothing.
      host.addEventListener('focusin', function (e) {
        var keyed = true; try { keyed = e.target.matches(':focus-visible'); } catch (x) {}
        if (keyed) { held = true; last = 1; draw(1); }
      });
      host.addEventListener('focusout', function () { held = false; last = -1; });
      var frame = function () {
        raf = 0; if (!on) return;
        // the reveal runs over the footer's own height when it's shorter than the screen (phones, Rim 14 Dec:
        // no empty stretch), so it's fully drawn when the page ends
        var vh = innerHeight, top = host.getBoundingClientRect().top, span = Math.min(vh, host.offsetHeight) || vh;
        var p = held ? 1 : Math.max(0, Math.min(span, vh - top)) / span;
        if (Math.abs(p - last) > .0005) { last = p; draw(p); }
        raf = requestAnimationFrame(frame);
      };
      draw(0);
      new IntersectionObserver(function (es) {
        on = es[0].isIntersecting; if (on && !raf) raf = requestAnimationFrame(frame);
      }).observe(host);
      addEventListener('resize', function () { last = -1; });
    });
  }

  // =========================================================
  // Run
  // Page sections run straight away, like the old Slater page scripts did.
  // Global + Home wait for the whole page, like their old "defer" tags.
  // =========================================================
  var path = location.pathname.replace(/\/+$/, '') || '/';

  // Form pieces first, so the form validation below sees the final radio buttons
  syncRadioNames(document);
  dfsChoiceDates();
  dfsChoiceFields();

  var AUTH_PAGES = ['/login', '/sign-up', '/create-account', '/create-account-2',
    '/forgot-password', '/reset-password'];

  if (path === '/courses/fundamentals') {
    dfsCourse();
    dfsFormValidation();
    if (document.querySelector('[data-helper-connect]')) dfsHelper();   // lesson 0.3: Tinko
  } else if (path === '/courses/fundamentals-v2') {
    // Fundamentals 2.0 build (staging): same player, lessons read from the menu, own progress key
    dfsCourse({ lessonsFromMenu: true });
    dfsFormValidation();
    if (document.querySelector('[data-helper-connect]')) dfsHelper();   // lesson 0.2: Meet Tinko
  } else if (path === '/dashboard') {
    dfsDashboard();
    if (document.querySelector('[data-helper-connect]')) dfsHelper();   // Tools: Tinko install + connect
  } else if (path === '/feedback' || path.indexOf('/feedback/') === 0) {
    // /feedback/fundamentals (course), /feedback/rhythms (the Rhythms app), ...
    dfsFeedback();
  } else if (path === '/helper-test') {
    dfsCourse({ demo: true, lesson: 'lesson-2.1' });
    dfsHelper();
  } else if (path === '/onbaording-test') {
    // Order matters: Feedback sets up the form first, so Form validation skips it.
    dfsFeedback();
    dfsFormValidation();
    dfsHelper();
  } else if (AUTH_PAGES.indexOf(path) > -1) {
    dfsFormValidation();
    dfsSignIn();
  }

  function onPageReady(fn) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn);
    else fn();
  }

  onPageReady(function () {
    dfsPixelEvents();   // first, before anything builds a button
    dfsGlobal();
    dfsScrollHeightWatch();
    if (document.querySelector('.oneshot-race')) dfsRaceBars();
    if (document.querySelector('[data-pixel-reveal]')) dfsPixelReveal();
    if (document.querySelector('[data-float]')) dfsFloat();
    if (document.querySelector('[data-stars]')) dfsStars();
    if (document.querySelector('[data-pixel-avatar]')) dfsPixelAvatars();   // before the marquee clones the lists
    if (document.querySelector('[data-marquee-v]')) dfsMarqueeV();
    if (document.querySelector('.oneshot-compare_bar')) dfsTimeBars();
    if (document.querySelector('[data-grid-zips]')) dfsGridZips();
    if (document.querySelector('[data-greet-name]')) dfsGreeting();
    if (document.querySelector('a[data-help-mail]')) dfsHelpMail();
    if (document.querySelector('[data-login-help]')) dfsLoginHelp();
    if (document.querySelector('.form-field-icon, .radiocheck-field-icon, .form-notification-icon, .toast-icon-c')) dfsSquareFieldIcons();
    if (document.querySelector('[data-rhythms-app]')) dfsRhythmsApp();
    if (document.querySelector('[data-rhythms-blockpage]')) dfsRhythmsBlockPage();
    if (document.querySelector('[data-rhythms-slider]')) dfsRhythmsUnlockSection();
    if (document.querySelector('[data-rhythms-amber]')) dfsRhythmsAmber();
    if (document.querySelector('[data-rhythms-tidy]')) dfsRhythmsTidy();
    if (document.querySelector('[data-rhythms-pricing]')) dfsRhythmsPricing();
    if (document.querySelector('[data-rhythms-download], [data-rhythms-pro]')) dfsRhythmsDownload();   // after the pricing cards exist
    if (document.querySelector('[data-rhythms-marquee]')) dfsRhythmsMarquee();
    if (document.querySelector('[data-rhythms-toast]')) dfsRhythmsToast();
    if (document.querySelector('[data-tinko-gate], [data-lesson-stage], [data-tinko-show]')) dfsTinko();
    if (document.querySelector('[data-tinko-mascot]')) dfsTinkoMascot();
    if (document.querySelector('[data-helper-copy]')) dfsHelperCopy();
    if (document.querySelector('[data-helper-line]')) dfsTinkoInstallCode();   // the install line's one-time code
    if (document.querySelector('.tk_code-line[data-helper-line]')) dfsInstallLineColours();
    if (document.querySelector('[data-tinko-stage]')) dfsTinkoOnline();       // Open Tinko without the browser question
    dfsTinkoClaim();                                                          // Tinko's Connect (?tinko-claim=…)
    if (document.querySelector('[data-toc-wrap]')) dfsToc();                 // blog article: On this page
    if (document.querySelector('[data-filter-group]')) dfsFilter();          // /resources: topic filter
    if (document.querySelector('[data-ticket]')) dfsTicket();                // blog article: the Fundamentals ticket
    if (document.querySelector('[data-blog-slug]')) dfsBlogLinks();          // blog cards: their article's address
    if (document.querySelector('[data-blog-more]')) dfsBlogMore();           // blog article: Recommended
    dfsMember();                                                              // Login or My Courses, on every page
    if (document.querySelector('[data-menu]')) dfsSiteMenu();                // the site menu (component)
    if (document.querySelector('[data-foot]')) dfsFooter();                  // the new footer (component)
    if (document.querySelector('[data-art]')) dfsBlogArt(); // blog covers: drawn dither scenes
    // /fundamentals-v2-sales (Rim, 7 Dec): the V2 sales page carries V1's dinosaur section, reviews and checkout
    if (path === '/'|| path === '/course' || path === '/test-zone' || path === '/fundamentals-v2-sales') dfsHome();
  });

})();
