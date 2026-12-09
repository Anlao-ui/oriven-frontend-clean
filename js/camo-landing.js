/* CAMO homepage refinement: hero entrance bookkeeping, the assistant info
 * popover, verified reviews and the pricing timeline. Works with js/landing.js
 * (which owns reveals, the assistant carousel and the product films). */
(function () {
  'use strict';
  var root = document.getElementById('ik-home');
  if (!root) return;
  var $ = function (s, c) { return (c || root).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || root).querySelectorAll(s)); };
  var reduce = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };

  // ── Hero: the entrance (message + connected-work visual) runs once; afterwards it stays put
  // (also when the homepage view is shown again).
  var hero = $('[data-chx-hero]');
  if (hero) {
    var finish = function () { hero.classList.add('chx-done'); };
    if (reduce.matches) finish();
    else {
      var last = $('.chx-flow', hero) || $('[data-lv-hub-last]', hero); // homepage v2: the last platform circle of the hub
      if (last) last.addEventListener('animationend', function (e) { if (e.target === last) finish(); });
      setTimeout(finish, 2600); // safety net
    }
  }

  // ── Assistants: details on demand (hover on desktop, tap/click anywhere)
  var info = $('[data-chx-info]'), pop = $('[data-chx-pop]');
  if (info && pop) {
    var fine = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    var hideT = 0, pinned = false;
    var set = function (open) {
      clearTimeout(hideT);
      if (!open) pinned = false;
      pop.classList.toggle('is-open', open);
      info.setAttribute('aria-expanded', String(open));
      if (open) fit();
    };
    // Open below the button; when the screen ends first and there is room above, open above it.
    var fit = function () {
      if (!info.style.top) return; // phones keep the stylesheet position
      var below = info.offsetTop + info.offsetHeight + 8, h = pop.offsetHeight;
      pop.style.top = below + 'px';
      var b = info.getBoundingClientRect();
      if (b.bottom + 8 + h > window.innerHeight - 8 && b.top - 8 - h >= 8) pop.style.top = (info.offsetTop - 8 - h) + 'px';
    };
    // A click (or tap) pins it open; a second click, Escape or a click outside closes it.
    info.addEventListener('click', function (e) { e.stopPropagation(); if (pinned) set(false); else { pinned = true; set(true); } });
    if (fine) { // hover previews it; leaving closes it unless it was pinned
      var later = function () { if (!pinned) hideT = setTimeout(function () { set(false); }, 220); };
      info.addEventListener('mouseenter', function () { set(true); });
      info.addEventListener('mouseleave', later);
      pop.addEventListener('mouseenter', function () { clearTimeout(hideT); });
      pop.addEventListener('mouseleave', later);
    }
    document.addEventListener('click', function (e) { if (!pop.contains(e.target) && !info.contains(e.target)) set(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && pop.classList.contains('is-open')) { set(false); info.focus(); } });
  }

  // ── Reviews: only verified, consented, approved entries; max three; plain text
  var box = $('[data-chx-reviews]'), list = $('[data-chx-reviews-list]');
  var all = Array.isArray(window.CAMO_REVIEWS) ? window.CAMO_REVIEWS : [];
  var ok = all.filter(function (r) {
    return r && r.verified === true && r.consent === true && r.status === 'approved' && typeof r.text === 'string' && r.text.trim() && /^\d{4}-\d{2}-\d{2}$/.test(r.date || '');
  }).sort(function (a, b) { return a.date < b.date ? 1 : -1; }).slice(0, 3);
  if (box && list && ok.length) {
    ok.forEach(function (r) {
      var li = document.createElement('li'); li.className = 'chx-review';
      if (typeof r.rating === 'number' && r.rating >= 1 && r.rating <= 5) {
        var st = document.createElement('p'); st.className = 'chx-review__stars';
        st.textContent = '★★★★★'.slice(0, Math.round(r.rating)) + '☆☆☆☆☆'.slice(0, 5 - Math.round(r.rating));
        st.setAttribute('aria-label', Math.round(r.rating) + ' out of 5'); li.appendChild(st);
      }
      var q = document.createElement('blockquote'); q.textContent = r.text.trim(); li.appendChild(q);
      var who = document.createElement('p'); who.className = 'chx-review__who';
      if (r.photo && r.showName) { var im = document.createElement('img'); im.src = r.photo; im.alt = ''; im.width = 36; im.height = 36; im.loading = 'lazy'; who.appendChild(im); }
      var nm = document.createElement('span');
      nm.textContent = (r.showName && r.name ? r.name : 'Verified customer') + (r.role ? ' · ' + r.role : '') + ' · ' + new Date(r.date + 'T12:00:00Z').toLocaleDateString('en-GB', { year: 'numeric', month: 'short' });
      who.appendChild(nm); li.appendChild(who); list.appendChild(li);
    });
    box.hidden = false;
  }

  // ── Replaying section animations ──────────────────────────────────
  // One observer for every [data-chx-anim] section: .chx-in when a fifth of it is on screen,
  // removed once it is completely off screen, so its animation plays again on the next visit.
  // CSS (css/camo-landing.css) keys every section animation on .chx-in; with reduced motion the
  // class is set once and the sections simply show their final state.
  var index = function (sel, prop) { $$(sel).forEach(function (el, i) { el.style.setProperty(prop, i); }); };
  index('.chx-steps .ik-4steps > li', '--ni');
  index('#ai .ik-ai3 > li', '--si');
  index('#why .ik-vs__side--without li', '--li'); index('#why .ik-vs__side--with li', '--li');
  var priceList = $('[data-orv-home-pricing]');
  var indexPrices = function () { if (priceList) $$('.ik-price__c', priceList).forEach(function (el, i) { el.style.setProperty('--pi', i); }); };
  indexPrices();
  if (priceList && window.MutationObserver) new MutationObserver(indexPrices).observe(priceList, { childList: true, subtree: true });
  var animated = $$('[data-chx-anim]'), sectionIO = null;
  if (reduce.matches || !('IntersectionObserver' in window)) animated.forEach(function (el) { el.classList.add('chx-in'); });
  else {
    sectionIO = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting && e.intersectionRatio >= 0.2) e.target.classList.add('chx-in');
        else if (!e.isIntersecting) e.target.classList.remove('chx-in');
      });
    }, { threshold: [0, 0.2] });
    animated.forEach(function (el) { sectionIO.observe(el); });
  }

  // ── Four steps: one flowing path through the four nodes (built from their real positions) ──
  var steps = $('[data-chx-steps]');
  if (steps) {
    var svgEl = $('.chx-path', steps), base = $('.chx-path__base', steps), line = $('.chx-path__line', steps), light = $('.chx-path__light', steps);
    var buildPath = function () {
      var nodes = $$('.ik-4steps__n', steps), box = steps.getBoundingClientRect();
      if (nodes.length < 2 || !box.width) return;
      var pts = nodes.map(function (n) { var r = n.getBoundingClientRect(); return [r.left - box.left + r.width / 2, r.top - box.top + r.height / 2]; });
      if (Math.abs(pts[0][1] - pts[pts.length - 1][1]) > 4) { steps.classList.add('is-static'); return; } // stacked (mobile): no path
      steps.classList.remove('is-static');
      var y = pts[0][1], d = 'M' + pts[0][0].toFixed(1) + ' ' + y.toFixed(1);
      for (var i = 1; i < pts.length; i++) {
        var x1 = pts[i - 1][0], x2 = pts[i][0], dx = x2 - x1, amp = (i % 2 ? -1 : 1) * 13;
        d += ' C' + (x1 + dx * 0.36).toFixed(1) + ' ' + (y + amp).toFixed(1) + ' ' + (x2 - dx * 0.36).toFixed(1) + ' ' + (y - amp).toFixed(1) + ' ' + x2.toFixed(1) + ' ' + y.toFixed(1);
      }
      svgEl.setAttribute('viewBox', '0 0 ' + box.width.toFixed(0) + ' 44'); svgEl.setAttribute('preserveAspectRatio', 'none');
      svgEl.style.height = '44px'; svgEl.style.top = (y - 22).toFixed(1) + 'px';
      var dd = d.replace(/(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g, function (m, a, b) { return a + ' ' + (b - (y - 22)).toFixed(1); });
      base.setAttribute('d', dd); line.setAttribute('d', dd);
      var len = Math.ceil(line.getTotalLength ? line.getTotalLength() : box.width);
      line.style.strokeDasharray = len; line.style.setProperty('--len', len);
      if (light) light.style.offsetPath = "path('" + d + "')";
    };
    buildPath();
    if (window.ResizeObserver) new ResizeObserver(buildPath).observe(steps); else window.addEventListener('resize', buildPath);
  }

  // (Six modules: the logo's purple/green swap is set by js/landing.js setStep,
  // the single active-step state, in the same frame as the steps.)

  // ── Assistants: the info button sits on the top-right corner of the round
  // assistant icon in the middle of the stage. Its place comes from the
  // layout (stage width, creature size and offsets), never from the creatures'
  // on-screen boxes, so the figures' glide, entrance and hover animations can't
  // move it: it stays exactly where it is while you scroll or switch assistants.
  var stage = $('#agents .ik-stage');
  if (info && pop && stage) {
    var place = function () {
      var fig = $('#agents .ik-fig.is-active .ik-creature') || $('#agents .ik-fig .ik-creature'); if (!fig) return;
      var w = fig.offsetWidth, sw = stage.clientWidth; if (!w || !sw) return;
      // the icon's resting box in the stage: offsets, plus the figure's own
      // centring translate(-50%, -54%) from css/landing.css (the glide and scale
      // on top of that are left out on purpose)
      var fx = 0, y = 0, el = fig;
      while (el && el !== stage) {
        fx += el.offsetLeft; y += el.offsetTop;
        if (el.classList.contains('ik-fig')) { fx -= el.offsetWidth * 0.5; y -= el.offsetHeight * 0.54; }
        el = el.offsetParent;
      }
      if (el !== stage) { fx = (sw - w) / 2; y = 0; }
      var size = info.offsetWidth || 40;
      // on the top-right corner of the round icon (45° on its circle), inside
      // the icon's own box, so it never reaches a neighbouring assistant
      var inset = w * 0.146;
      var left = fx + w - inset - size / 2, top = y + inset - size / 2;
      left = Math.max(0, Math.min(left, sw - size)); top = Math.max(0, top);
      info.style.left = left.toFixed(0) + 'px'; info.style.top = top.toFixed(0) + 'px'; info.style.right = 'auto';
      var pw = pop.offsetWidth || 340;
      pop.style.left = Math.max(4, Math.min(left + size - pw, sw - pw - 4)).toFixed(0) + 'px'; pop.style.top = (top + size + 8).toFixed(0) + 'px'; pop.style.transform = 'none';
    };
    place();
    if (window.ResizeObserver) new ResizeObserver(place).observe(stage); else window.addEventListener('resize', place);
  }
})();

/* ── Inside CAMO: watch the product recording large (phones) ───────────
   An "Expand" button in the recording's bar (shown on phones, see
   css/camo-polish.css) and a tap on the recording open a full-screen viewer:
   the same film at its own aspect ratio (never stretched), with the
   browser's playback controls (including its native full-screen button),
   a large close button, Escape, and a tap outside the film to close. */
(function () {
  var inside = document.querySelector('[data-ik-inside]');
  if (!inside) return;
  var bar = inside.querySelector('.ik-frame__right');
  var media = inside.querySelector('.ik-frame');
  if (!bar || !media) return;

  var btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'chx-film-expand';
  btn.setAttribute('aria-haspopup', 'dialog');
  btn.innerHTML = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9.5 2.5h4v4M6.5 13.5h-4v-4M13.5 2.5 9 7M2.5 13.5 7 9"/></svg><span>Expand</span>';
  btn.setAttribute('aria-label', 'Expand the recording');
  bar.insertBefore(btn, bar.firstChild);

  var viewer = null, vid = null, closeBtn = null, title = null, lastFocus = null, inlineWasPlaying = false, inlineVid = null, scroller = null;

  // the page's own copy of the film stays paused while the viewer is open
  function hold() { if (viewer && !viewer.hidden && inlineVid && !inlineVid.paused) inlineVid.pause(); }
  function activeFilm() { return inside.querySelector('.ik-shot.is-active video.ik-film'); }
  function filmName() { var b = inside.querySelector('[data-ik-shot-name]'); return b ? b.textContent.trim() : 'CAMO'; }

  function build() {
    viewer = document.createElement('div');
    viewer.className = 'chx-viewer';
    viewer.setAttribute('role', 'dialog');
    viewer.setAttribute('aria-modal', 'true');
    viewer.setAttribute('aria-labelledby', 'chxViewerTitle');
    viewer.hidden = true;
    viewer.innerHTML =
      '<div class="chx-viewer__top"><p class="chx-viewer__title" id="chxViewerTitle"></p>' +
      '<button type="button" class="chx-viewer__close" aria-label="Close the recording"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8"/></svg></button></div>' +
      '<div class="chx-viewer__stage"><video class="chx-viewer__video" controls playsinline muted loop preload="auto"></video></div>' +
      '<p class="chx-viewer__hint">Turn your phone sideways for a bigger view.</p>';
    document.body.appendChild(viewer);
    vid = viewer.querySelector('video');
    closeBtn = viewer.querySelector('.chx-viewer__close');
    title = viewer.querySelector('.chx-viewer__title');
    closeBtn.addEventListener('click', close);
    // a tap on the dark area around the film closes; taps on the film reach its controls
    viewer.addEventListener('click', function (e) { if (e.target === viewer || e.target.classList.contains('chx-viewer__stage') || e.target.classList.contains('chx-viewer__hint')) close(); });
    viewer.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { e.preventDefault(); close(); return; }
      if (e.key === 'Tab') { // keep focus inside: close button ↔ film
        var f = [closeBtn, vid];
        var i = f.indexOf(document.activeElement);
        if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
      }
    });
  }

  function open() {
    inlineVid = activeFilm();
    if (!inlineVid) return;
    if (!viewer) build();
    lastFocus = document.activeElement;
    var src = inlineVid.currentSrc || (inlineVid.querySelector('source') || {}).src;
    if (!src) return;
    inlineWasPlaying = !inlineVid.paused;
    try { inlineVid.pause(); } catch (_) {}
    inlineVid.addEventListener('play', hold);
    title.textContent = filmName() + ' · sample workspace';
    vid.poster = inlineVid.poster || '';
    vid.src = src;
    var t = inlineVid.currentTime || 0;
    vid.addEventListener('loadedmetadata', function once() { vid.removeEventListener('loadedmetadata', once); try { vid.currentTime = t; } catch (_) {} }, { once: true });
    viewer.hidden = false;
    document.documentElement.classList.add('chx-viewer-open');
    scroller = document.getElementById('view-landing');
    if (scroller) scroller.style.overflow = 'hidden';
    requestAnimationFrame(function () { viewer.classList.add('is-open'); });
    var p = vid.play(); if (p && p.catch) p.catch(function () {});
    closeBtn.focus();
  }

  function close() {
    if (!viewer || viewer.hidden) return;
    try { if (document.fullscreenElement) document.exitFullscreen(); } catch (_) {}
    try { vid.pause(); } catch (_) {}
    var t = vid.currentTime || 0;
    vid.removeAttribute('src'); try { vid.load(); } catch (_) {}
    viewer.classList.remove('is-open');
    viewer.hidden = true;
    document.documentElement.classList.remove('chx-viewer-open');
    if (scroller) scroller.style.overflow = '';
    if (inlineVid) inlineVid.removeEventListener('play', hold);
    if (inlineVid) { try { inlineVid.currentTime = t; } catch (_) {} if (inlineWasPlaying) { var p = inlineVid.play(); if (p && p.catch) p.catch(function () {}); } }
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  btn.addEventListener('click', open);
  // phones: a tap on the recording itself opens it large as well
  media.addEventListener('click', function (e) {
    if (!window.matchMedia('(max-width: 760px), (hover: none) and (pointer: coarse) and (max-width: 1100px)').matches) return;
    if (e.target.closest('button, a, .ik-frame__bar')) return;
    open();
  });
})();
