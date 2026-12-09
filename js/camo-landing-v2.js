/* CAMO homepage v2 (css/camo-landing-v2.css): the looping videos, the
 * example-ad carousel, the AI Research animation, the campaign composition's
 * connecting lines, the assistant recordings (one per assistant, synced with
 * the selector, with an enlarged view) and the Autopilot rule builder.
 * Works next to js/landing.js and js/camo-landing.js, which keep the reveals,
 * the assistant selector and the product films; nothing here touches those.
 * Everything runs in the page only: no requests, nothing is stored. */
(function () {
  'use strict';
  var root = document.getElementById('ik-home');
  if (!root || root._lv2) return; // once, even if the script is included twice
  root._lv2 = true;
  var $ = function (s, c) { return (c || root).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || root).querySelectorAll(s)); };
  var reduce = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  var hasIO = 'IntersectionObserver' in window;
  // cb(visible) whenever at least `ratio` of the element is on screen, or no longer is
  var watch = function (el, ratio, cb) {
    if (!hasIO) { cb(true); return; }
    new IntersectionObserver(function (es) { es.forEach(function (e) { cb(e.isIntersecting && e.intersectionRatio >= ratio); }); }, { threshold: [0, ratio] }).observe(el);
  };
  var onResize = function (el, fn) { if (window.ResizeObserver) new ResizeObserver(fn).observe(el); else window.addEventListener('resize', fn); };

  // ── Looping videos: play only while on screen (and, for a gated video, only
  // while its owner allows it); never on their own with reduced motion; the
  // button pauses or plays and that choice is kept.
  $$('video[data-lv-vid]').forEach(function (v) {
    var box = v.closest('.lv-ad__card, .lv-demo') || v.parentElement, btn = box && box.querySelector('[data-lv-vid-toggle]');
    var paused = !!reduce.matches, onScreen = !hasIO, gate = !v.hasAttribute('data-lv-vid-gated');
    var label = btn ? btn.getAttribute('aria-label') : '';
    var setBtn = function () {
      if (!btn) return;
      btn.setAttribute('aria-pressed', String(paused));
      btn.setAttribute('aria-label', paused ? label.replace(/^Pause/, 'Play') : label.replace(/^Play/, 'Pause'));
    };
    var apply = function () {
      if (onScreen && gate && !paused) {
        if (v.preload === 'none') v.preload = 'auto';
        var p = v.play(); if (p && p.catch) p.catch(function () {});
      } else if (!v.paused) v.pause();
    };
    v._lv = { apply: apply, gate: function (on) { gate = on; apply(); }, paused: function () { return paused; } };
    if (btn) btn.addEventListener('click', function () { paused = !paused; setBtn(); apply(); });
    setBtn();
    watch(v, 0.35, function (on) { onScreen = on; apply(); });
    if (reduce.addEventListener) reduce.addEventListener('change', function () { if (reduce.matches) { paused = true; setBtn(); apply(); } });
  });

  // ── AI Ad Creation: an endless carousel. Three ads in view, the middle one
  // larger and in focus; arrows, swipe, keys or a click on a side ad move it.
  var car = $('[data-lv-car]');
  if (car) (function () {
    var slides = $$('.lv-car__slide', car), n = slides.length;
    if (n < 3) return;
    var cur = 0, live = $('[data-lv-car-live]', car), num = $('[data-lv-car-n]');
    var prevB = $('[data-lv-car-prev]'), nextB = $('[data-lv-car-next]'), playB = $('[data-lv-car-play]');
    var userPaused = !!reduce.matches, hover = false, focusIn = false, inView = false, timer = 0;
    var offset = function (i) { var d = ((i - cur) % n + n) % n; return d > n / 2 ? d - n : d; };
    var render = function (announce) {
      slides.forEach(function (s, i) {
        var d = offset(i);
        s.style.setProperty('--d', String(Math.max(-2, Math.min(2, d))));
        s.classList.toggle('is-center', d === 0);
        s.classList.toggle('is-side', Math.abs(d) === 1);
        if (d === 0) { s.removeAttribute('aria-hidden'); s.inert = false; } else { s.setAttribute('aria-hidden', 'true'); s.inert = true; }
        var v = s.querySelector('video'); if (v && v._lv) v._lv.gate(d === 0);
      });
      if (num) num.textContent = String(cur + 1);
      if (announce && live) live.textContent = slides[cur].getAttribute('aria-label');
    };
    var go = function (to, announce) { cur = ((to % n) + n) % n; render(announce); };
    var running = function () { return !userPaused && !hover && !focusIn && inView && !document.hidden; };
    var restart = function () { clearInterval(timer); timer = 0; if (running()) timer = setInterval(function () { go(cur + 1, false); }, 4800); };
    var setPlay = function () {
      if (!playB) return;
      playB.setAttribute('aria-pressed', String(userPaused));
      playB.setAttribute('aria-label', userPaused ? 'Play the carousel' : 'Pause the carousel');
    };
    var measure = function () {
      var h = 0; slides.forEach(function (s) { h = Math.max(h, s.offsetHeight); });
      if (h) car.style.setProperty('--car-h', Math.ceil(h + 44) + 'px');
    };
    car.classList.add('is-ready');
    measure(); render(false); setPlay();
    onResize(car, measure);
    if (prevB) prevB.addEventListener('click', function () { go(cur - 1, true); restart(); });
    if (nextB) nextB.addEventListener('click', function () { go(cur + 1, true); restart(); });
    if (playB) playB.addEventListener('click', function () { userPaused = !userPaused; setPlay(); restart(); });
    car.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); go(cur + 1, true); restart(); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); go(cur - 1, true); restart(); }
    });
    car.addEventListener('mouseenter', function () { hover = true; restart(); });
    car.addEventListener('mouseleave', function () { hover = false; restart(); });
    car.addEventListener('focusin', function () { focusIn = true; restart(); });
    car.addEventListener('focusout', function (e) { focusIn = car.contains(e.relatedTarget); restart(); });
    car.addEventListener('dragstart', function (e) { e.preventDefault(); });
    // swipe (touch-action: pan-y keeps vertical scrolling for the page)
    var sx = null, sy = 0, swiped = 0;
    car.addEventListener('pointerdown', function (e) { if (e.button === 0) { sx = e.clientX; sy = e.clientY; } });
    car.addEventListener('pointerup', function (e) {
      if (sx === null) return;
      var dx = e.clientX - sx, dy = e.clientY - sy; sx = null;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) { go(cur + (dx < 0 ? 1 : -1), true); restart(); swiped = Date.now(); }
    });
    car.addEventListener('pointercancel', function () { sx = null; });
    // a click beside the middle ad moves to that side (the side ads are inert)
    car.addEventListener('click', function (e) {
      if (Date.now() - swiped < 400) return;
      var c = slides[cur]; if (c.contains(e.target)) return;
      var r = c.getBoundingClientRect();
      if (e.clientX < r.left) { go(cur - 1, true); restart(); } else if (e.clientX > r.right) { go(cur + 1, true); restart(); }
    });
    watch(car, 0.3, function (on) { inView = on; restart(); });
    document.addEventListener('visibilitychange', restart);
    if (reduce.addEventListener) reduce.addEventListener('change', function () { if (reduce.matches) { userPaused = true; setPlay(); restart(); } });
  })();

  // ── AI Research: one circle at a time lights up, its line first, then the next
  var orbit = $('[data-lv-orbit]');
  if (orbit && !reduce.matches) (function () {
    var nodes = $$('.lv-orbit__node', orbit), lits = $$('.lv-orbit__lit', orbit), k = -1, t = 0, inView = false;
    var step = function () {
      k = (k + 1) % nodes.length;
      nodes.forEach(function (nd, j) { nd.classList.toggle('is-on', j === k); });
      lits.forEach(function (l, j) { l.classList.toggle('is-on', j === k); });
    };
    var run = function () {
      clearInterval(t); t = 0;
      if (inView && !document.hidden && !reduce.matches) { if (k < 0) step(); t = setInterval(step, 2400); }
    };
    watch(orbit, 0.25, function (on) { inView = on; run(); });
    document.addEventListener('visibilitychange', run);
    if (reduce.addEventListener) reduce.addEventListener('change', run);
  })();

  // ── Campaign management: smooth lines between the connected areas,
  // built from their places in the layout (so they follow every breakpoint)
  var cm = $('[data-lv-cm]');
  if (cm) (function () {
    var svg = $('.lv-cm__wires', cm), NS = 'http://www.w3.org/2000/svg';
    var PAIRS = [['sel', 'det', 'purple'], ['det', 'cre', 'green'], ['det', 'bud', 'purple'], ['bud', 'sim', 'green'], ['sim', 'st', 'purple'], ['cre', 'st', 'green']];
    var box = function (el) {
      var x = 0, y = 0, e = el;
      while (e && e !== cm) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent; }
      return { l: x, t: y, r: x + el.offsetWidth, b: y + el.offsetHeight, cx: x + el.offsetWidth / 2, cy: y + el.offsetHeight / 2 };
    };
    var f = function (v) { return Math.round(v * 10) / 10; };
    var draw = function () {
      $$('path', svg).forEach(function (p) { p.parentNode.removeChild(p); });
      var w = cm.clientWidth, h = cm.clientHeight; if (!w) return;
      svg.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
      PAIRS.forEach(function (pr) {
        var ea = cm.querySelector('[data-cm="' + pr[0] + '"]'), eb = cm.querySelector('[data-cm="' + pr[1] + '"]');
        if (!ea || !eb) return;
        var a = box(ea), b = box(eb), d;
        if (a.r <= b.l - 8 || b.r <= a.l - 8) { // side by side: leave and enter horizontally
          var right = b.cx > a.cx, x1 = right ? a.r : a.l, x2 = right ? b.l : b.r, m = (x2 - x1) / 2;
          d = 'M' + f(x1) + ' ' + f(a.cy) + 'C' + f(x1 + m) + ' ' + f(a.cy) + ' ' + f(x2 - m) + ' ' + f(b.cy) + ' ' + f(x2) + ' ' + f(b.cy);
        } else { // above each other: leave and enter vertically
          var down = b.cy > a.cy, y1 = down ? a.b : a.t, y2 = down ? b.t : b.b, my = (y2 - y1) / 2;
          d = 'M' + f(a.cx) + ' ' + f(y1) + 'C' + f(a.cx) + ' ' + f(y1 + my) + ' ' + f(b.cx) + ' ' + f(y2 - my) + ' ' + f(b.cx) + ' ' + f(y2);
        }
        ['wire', 'flow'].forEach(function (kind) {
          var p = document.createElementNS(NS, 'path');
          p.setAttribute('d', d); p.setAttribute('class', 'lv-cm__' + kind + ' lv-cm__' + kind + '--' + pr[2]);
          svg.appendChild(p);
        });
      });
    };
    draw();
    onResize(cm, draw);
    window.addEventListener('load', draw);
    watch(cm, 0.15, function (on) { cm.classList.toggle('is-live', on); });
  })();

  // ── Assistant: the recording follows the assistant chosen above, and can be enlarged
  var demo = $('[data-lv-demo]');
  if (demo) (function () {
    var v = $('[data-lv-demo-vid]', demo), nameEl = $('[data-lv-demo-name]', demo), panels = $$('#agents .ik-agent');
    var zoomBtn = $('[data-lv-demo-zoom]', demo);
    if (!v) return;
    var cur = (v.querySelector('source').getAttribute('src').match(/assistant\/([a-z]+)\.mp4/) || [])[1];
    var sync = function () {
      var p = panels.filter(function (x) { return !x.hidden; })[0]; if (!p) return;
      var id = p.getAttribute('data-agent'); if (!id || id === cur) return;
      cur = id;
      var nm = p.querySelector('.ik-agent__name');
      if (nameEl) nameEl.textContent = nm ? nm.textContent.trim() : id;
      v.poster = '/assets/home/assistant/' + id + '.jpg';
      v.querySelector('source').setAttribute('src', '/assets/home/assistant/' + id + '.mp4');
      v.load();
      if (v._lv) v._lv.apply();
    };
    if (window.MutationObserver) {
      var mo = new MutationObserver(sync);
      panels.forEach(function (p) { mo.observe(p, { attributes: true, attributeFilter: ['hidden'] }); });
    }
    sync();

    // Enlarged view: a copy of the recording in an overlay; Esc, the button or a click outside reduces it.
    if (!zoomBtn) return;
    var overlay = null, frame = null, closeBtn = null, copy = null;
    var onKey = function (e) {
      if (e.key === 'Escape') { e.preventDefault(); close(); }
      else if (e.key === 'Tab') { e.preventDefault(); closeBtn.focus(); }
    };
    var close = function () {
      if (!overlay || overlay.hidden) return;
      if (copy) { try { v.currentTime = copy.currentTime; } catch (err) { /* not seekable yet */ } copy.pause(); copy.parentNode.removeChild(copy); copy = null; }
      overlay.hidden = true;
      document.removeEventListener('keydown', onKey, true);
      zoomBtn.setAttribute('aria-pressed', 'false');
      if (v._lv) v._lv.gate(true);
      zoomBtn.focus();
    };
    var open = function () {
      if (!overlay) {
        overlay = document.createElement('div');
        overlay.className = 'lv-zoom'; overlay.hidden = true;
        overlay.setAttribute('role', 'dialog'); overlay.setAttribute('aria-modal', 'true'); overlay.setAttribute('aria-label', 'The recording, enlarged');
        overlay.innerHTML = '<div class="lv-zoom__box"><button type="button" class="lv-zoom__close" aria-label="Reduce the recording">' +
          '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13.5 6.5h-4v-4M2.5 9.5h4v4M9.5 6.5L14 2M6.5 9.5L2 14"/></svg></button></div>';
        document.body.appendChild(overlay);
        frame = overlay.firstChild; closeBtn = frame.firstChild;
        closeBtn.addEventListener('click', close);
        overlay.addEventListener('click', function (e) { if (e.target === overlay) close(); });
      }
      var t = v.currentTime, play = !(v._lv && v._lv.paused());
      if (v._lv) v._lv.gate(false); else v.pause();
      copy = v.cloneNode(true);
      ['data-lv-vid', 'data-lv-demo-vid', 'aria-labelledby'].forEach(function (a) { copy.removeAttribute(a); });
      copy.setAttribute('aria-label', (demo.querySelector('.lv-demo__h') || {}).textContent || 'Recording');
      copy.preload = 'auto'; copy.muted = true;
      frame.insertBefore(copy, closeBtn);
      var seek = function () { try { copy.currentTime = t; } catch (err) { /* ignore */ } };
      if (copy.readyState >= 1) seek(); else copy.addEventListener('loadedmetadata', seek, { once: true });
      if (play) { var p = copy.play(); if (p && p.catch) p.catch(function () {}); }
      overlay.hidden = false;
      zoomBtn.setAttribute('aria-pressed', 'true');
      document.addEventListener('keydown', onKey, true);
      closeBtn.focus();
    };
    zoomBtn.addEventListener('click', open);
  })();

  // ── Autopilot: try a rule. Local only: nothing is sent, saved or changed.
  var rb = $('[data-lv-rb]');
  if (rb) (function () {
    var steps = $$('[data-lv-rb-step]', rb), prog = $$('.lv-rb__prog li', rb), last = steps.length - 1, at = 0;
    var back = $('[data-lv-rb-back]', rb), nextB = $('[data-lv-rb-next]', rb);
    var range = $('[data-lv-rb-range]', rb), out = $('[data-lv-rb-out]', rb), hint = $('[data-lv-rb-hint]', rb), vleg = $('[data-lv-rb-vlegend]', rb);
    var amt = $('[data-lv-rb-amt]', rb), pct = $('[data-lv-rb-pct]', rb), pctOut = $('[data-lv-rb-pct-out]', rb);
    var cap = $('[data-lv-rb-cap]', rb), capOut = $('[data-lv-rb-cap-out]', rb), capLabel = $('[data-lv-rb-cap-label]', rb);
    var val = function (name) { var c = rb.querySelector('input[name="' + name + '"]:checked'); return c ? c.value : ''; };
    var x1 = function (x) { return (+x).toFixed(1) + '×'; };
    var COND = {
      'roas-below': { legend: 'Below which ROAS?', aria: 'ROAS', min: 0.5, max: 6, step: 0.1, def: 1.5, fmt: x1, hint: 'Return on ad spend, measured over the last 3 days.',
        chip: function (v) { return 'ROAS below ' + v; }, when: function (v) { return 'ROAS drops below ' + v + ' over the last 3 days'; } },
      'roas-above': { legend: 'Above which ROAS?', aria: 'ROAS', min: 0.5, max: 6, step: 0.1, def: 4, fmt: x1, hint: 'Return on ad spend, measured over the last 3 days.',
        chip: function (v) { return 'ROAS above ' + v; }, when: function (v) { return 'ROAS rises above ' + v + ' over the last 3 days'; } },
      'budget': { legend: 'At which daily spend?', aria: 'Daily spend in euros', min: 10, max: 500, step: 10, def: 100, fmt: function (x) { return '€' + x; }, hint: 'What the campaign has spent today.',
        chip: function (v) { return 'Spend reaches ' + v + ' a day'; }, when: function (v) { return 'today’s spend reaches ' + v; } },
      'change': { legend: 'How much may cost per conversion rise?', aria: 'Rise in cost per conversion, in percent', min: 5, max: 100, step: 5, def: 25, fmt: function (x) { return '+' + x + '%'; }, hint: 'Compared with the 7 days before.',
        chip: function (v) { return 'Cost per conversion ' + v; }, when: function (v) { return 'cost per conversion rises ' + v.slice(1) + ' against the previous 7 days'; } }
    };
    var MODE = { notify: ['Notify me', 'green'], ask: ['Ask first', 'purple'], act: ['Act within limits', 'green'] };
    var cond = '', act = '';
    var setCond = function () {
      var k = val('lv-if'), c = COND[k]; if (!c) return;
      if (k !== cond) { cond = k; range.min = c.min; range.max = c.max; range.step = c.step; range.value = c.def; }
      vleg.textContent = c.legend; hint.textContent = c.hint; range.setAttribute('aria-label', c.aria);
      out.textContent = c.fmt(range.value);
    };
    var setAct = function () {
      var a = val('lv-then'), money = a === 'increase' || a === 'decrease';
      if (a !== act) { act = a; if (a === 'increase') cap.value = 150; if (a === 'decrease') cap.value = 10; }
      amt.hidden = !money;
      capLabel.textContent = a === 'increase' ? 'Never above' : 'Never below';
      pctOut.textContent = pct.value + '%';
      capOut.textContent = '€' + cap.value + ' a day';
      $$('input[name="lv-mode"]', rb).forEach(function (m) { m.disabled = a === 'notify' && m.value !== 'notify'; if (a === 'notify' && m.value === 'notify') m.checked = true; });
    };
    var summary = function () {
      var c = COND[cond], v = c.fmt(range.value), a = val('lv-then'), mode = val('lv-mode') || 'ask', md = MODE[mode];
      var doing = {
        decrease: 'lower the daily budget by ' + pct.value + '% (never below €' + cap.value + ' a day)',
        increase: 'raise the daily budget by ' + pct.value + '% (up to €' + cap.value + ' a day)',
        pause: 'pause the campaign', resume: 'resume the campaign', notify: ''
      }[a];
      var chipThen = { decrease: 'Lower budget ' + pct.value + '%', increase: 'Raise budget ' + pct.value + '%', pause: 'Pause campaign', resume: 'Resume campaign', notify: 'Notify me' }[a];
      $('[data-lv-rb-sum-if]', rb).textContent = c.chip(v);
      $('[data-lv-rb-sum-then]', rb).textContent = chipThen;
      $('[data-lv-rb-sum-mode]', rb).textContent = md[0];
      var mb = $('[data-lv-rb-sum-modebox]', rb);
      mb.classList.toggle('lv-rb__chip--green', md[1] === 'green'); mb.classList.toggle('lv-rb__chip--purple', md[1] === 'purple');
      var when = 'If ' + c.when(v) + ', ';
      var text = a === 'notify' || !doing ? when + 'CAMO lets you know. Nothing changes.'
        : mode === 'notify' ? when + 'CAMO tells you it would ' + doing + '. Nothing changes.'
        : mode === 'ask' ? when + 'CAMO prepares to ' + doing + ' and waits for your approval.'
        : when + 'CAMO will ' + doing + '.';
      $('[data-lv-rb-sentence]', rb).textContent = text;
    };
    var show = function (k, focus) {
      at = k;
      steps.forEach(function (s, j) { s.hidden = j !== k; });
      prog.forEach(function (p, j) { p.classList.toggle('is-on', j === k); p.classList.toggle('is-done', j < k); });
      back.disabled = k === 0;
      nextB.textContent = k === last ? 'Start over' : k === last - 1 ? 'See the rule' : 'Next';
      if (k === last) summary();
      if (focus) { var s = steps[k]; s.tabIndex = -1; s.focus({ preventScroll: true }); }
    };
    rb.addEventListener('change', function (e) {
      var nm = e.target.name;
      if (nm === 'lv-if') setCond(); else if (nm === 'lv-then') setAct();
    });
    rb.addEventListener('input', function (e) {
      if (e.target === range) out.textContent = COND[cond].fmt(range.value);
      else if (e.target === pct || e.target === cap) setAct();
    });
    rb.addEventListener('submit', function (e) { e.preventDefault(); });
    back.addEventListener('click', function () { if (at > 0) show(at - 1, true); });
    nextB.addEventListener('click', function () { show(at === last ? 0 : at + 1, true); });
    setCond(); setAct(); show(0, false);
  })();
})();
