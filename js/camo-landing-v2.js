/* CAMO homepage v2 (css/camo-landing-v2.css): the looping videos, the
 * example-ad carousel, the AI Research animation, the campaign composition's
 * connecting lines, the interactive Performance Overview (simulated data)
 * and the Autopilot rule builder.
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
    var box = v.closest('.lv-ad__card') || v.parentElement, btn = box && box.querySelector('[data-lv-vid-toggle]');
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
    var prevB = $('[data-lv-car-prev]'), nextB = $('[data-lv-car-next]');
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
    var measure = function () {
      var h = 0; slides.forEach(function (s) { h = Math.max(h, s.offsetHeight); });
      if (h) car.style.setProperty('--car-h', Math.ceil(h + 44) + 'px');
    };
    car.classList.add('is-ready');
    measure(); render(false);
    onResize(car, measure);
    if (prevB) prevB.addEventListener('click', function () { go(cur - 1, true); restart(); });
    if (nextB) nextB.addEventListener('click', function () { go(cur + 1, true); restart(); });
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
    if (reduce.addEventListener) reduce.addEventListener('change', function () { if (reduce.matches) { userPaused = true; restart(); } });
  })();

  // ── Clients: a tablist of example workspaces. Nothing is loaded or saved.
  var ws = $('[data-lv-ws]');
  if (ws) (function () {
    var tabs = $$('[role="tab"]', ws), panels = $$('[role="tabpanel"]', ws);
    var pick = function (k, focus) {
      k = (k + tabs.length) % tabs.length;
      tabs.forEach(function (t, i) { t.setAttribute('aria-selected', String(i === k)); t.tabIndex = i === k ? 0 : -1; });
      panels.forEach(function (p, i) { p.classList.toggle('is-on', i === k); });
      if (focus) tabs[k].focus();
    };
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { pick(i); });
      t.addEventListener('keydown', function (e) {
        var to = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
        if (to !== undefined) { e.preventDefault(); pick(to, true); }
      });
    });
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

  // ── Analytics: an interactive Performance Overview with simulated data.
  // Pick a platform and the six figures and the chart follow; pick a figure
  // and the chart shows it per day. Everything is computed here from fixed
  // example settings: no account, no request, nothing stored.
  var pv = $('[data-lv-pv]');
  if (pv) (function () {
    var DAYS = 30;
    // per platform: daily spend (€), CPM (€), CTR, conversion rate, order value (€),
    // a wave phase, and the change against the previous 30 days (fractions)
    var P = {
      google: { name: 'Google Ads', spend: 17.4, cpm: 20.8, ctr: 0.059, cvr: 0.028, aov: 59, ph: 0.4, ch: { spend: 0.06, impressions: 0.04, clicks: 0.09, conversions: 0.12, roas: 0.07, cpa: -0.05 } },
      meta: { name: 'Meta Ads', spend: 33.6, cpm: 13.9, ctr: 0.029, cvr: 0.037, aov: 52, ph: 1.9, ch: { spend: 0.11, impressions: 0.15, clicks: 0.08, conversions: 0.18, roas: 0.05, cpa: -0.06 } },
      tiktok: { name: 'TikTok Ads', spend: 13.9, cpm: 4.55, ctr: 0.016, cvr: 0.011, aov: 48, ph: 3.1, ch: { spend: 0.22, impressions: 0.31, clicks: 0.19, conversions: 0.14, roas: -0.04, cpa: 0.07 } },
      pinterest: { name: 'Pinterest Ads', spend: 6.4, cpm: 6.2, ctr: 0.015, cvr: 0.014, aov: 61, ph: 4.4, ch: { spend: 0.03, impressions: 0.02, clicks: 0.05, conversions: 0.09, roas: 0.06, cpa: -0.06 } },
      snapchat: { name: 'Snapchat Ads', spend: 4.6, cpm: 1.3, ctr: 0.037, cvr: 0.0026, aov: 45, ph: 5.6, ch: { spend: 0.09, impressions: 0.12, clicks: 0.1, conversions: 0.04, roas: -0.05, cpa: 0.05 } },
      chatgpt: { name: 'ChatGPT Ads', spend: 8.2, cpm: 24.5, ctr: 0.041, cvr: 0.034, aov: 57, ph: 2.6, ch: { spend: 0.14, impressions: 0.12, clicks: 0.17, conversions: 0.2, roas: 0.08, cpa: -0.07 } }
    };
    var M = {
      spend: { label: 'Spend', per: 'Spend per day', lowerIsBetter: null },
      impressions: { label: 'Impressions', per: 'Impressions per day', lowerIsBetter: false },
      clicks: { label: 'Clicks', per: 'Clicks per day', lowerIsBetter: false },
      conversions: { label: 'Conversions', per: 'Conversions per day', lowerIsBetter: false },
      roas: { label: 'ROAS', per: 'ROAS per day', lowerIsBetter: false },
      cpa: { label: 'CPA', per: 'CPA per day', lowerIsBetter: true }
    };
    var KEYS = ['spend', 'impressions', 'clicks', 'conversions', 'roas', 'cpa'];
    var rnd = function (seed) { var x = Math.sin(seed * 12.9898) * 43758.5453; return x - Math.floor(x); };
    var cache = {};
    var build = function (id) {
      if (cache[id]) return cache[id];
      var p = P[id], days = [], tot = { spend: 0, impressions: 0, clicks: 0, conversions: 0, revenue: 0 };
      for (var d = 0; d < DAYS; d++) {
        var wave = 1 + 0.16 * Math.sin(d / 4.4 + p.ph) + 0.1 * (rnd(d + p.ph * 31) - 0.5) + 0.004 * d;
        var spend = p.spend * wave;
        var impr = spend / p.cpm * 1000;
        var clicks = impr * p.ctr * (1 + 0.12 * (rnd(d * 3 + p.ph) - 0.5));
        var conv = clicks * p.cvr * (1 + 0.5 * (rnd(d * 7 + p.ph * 5) - 0.5));
        var rev = conv * p.aov * (1 + 0.2 * (rnd(d * 11 + p.ph) - 0.5));
        days.push({ spend: spend, impressions: impr, clicks: clicks, conversions: conv, roas: rev / spend, cpa: conv > 0.05 ? spend / conv : spend / 0.05 });
        tot.spend += spend; tot.impressions += impr; tot.clicks += clicks; tot.conversions += conv; tot.revenue += rev;
      }
      var conv = Math.round(tot.conversions);
      var t = { spend: tot.spend, impressions: tot.impressions, clicks: Math.round(tot.clicks), conversions: conv, roas: tot.revenue / tot.spend, cpa: tot.spend / Math.max(1, conv) };
      return (cache[id] = { days: days, tot: t });
    };
    var nf = function (v, max) { return v.toLocaleString('en-GB', { maximumFractionDigits: max || 0, minimumFractionDigits: max || 0 }); };
    var fmt = function (k, v) {
      if (k === 'spend' || k === 'cpa') return '€' + (v >= 1000 ? nf(Math.round(v)) : nf(v, 2));
      if (k === 'impressions') return v >= 1000 ? nf(v / 1000, 1) + 'K' : nf(Math.round(v));
      if (k === 'roas') return nf(v, 2) + '×';
      return nf(Math.round(v));
    };
    var axis = function (k, v) {
      var t = v >= 1000 ? nf(v / 1000, v % 1000 ? 1 : 0) + 'K' : v.toLocaleString('en-GB', { maximumFractionDigits: 2 });
      return k === 'spend' || k === 'cpa' ? '€' + t : k === 'roas' ? t + '×' : t;
    };
    var fmtDay = function (k, v) { return k === 'spend' || k === 'cpa' ? '€' + nf(v, 2) : k === 'roas' ? nf(v, 2) + '×' : k === 'conversions' ? nf(v, 1) : nf(Math.round(v)); };

    var tabs = $$('[data-pv]', pv), tiles = $$('[data-pv-m]', pv), panel = $('#lv-pv-panel', pv);
    var nameEl = $('[data-pv-name]', pv), ctEl = $('[data-pv-ct]', pv), sumEl = $('[data-pv-sum]', pv);
    var svg = $('.lv-pv__svg', pv), area = $('[data-pv-area]', pv), line = $('[data-pv-line]', pv);
    var plot = $('.lv-pv__plot', pv), endDot = $('[data-pv-end]', pv), cross = $('[data-pv-cross]', pv), dot = $('[data-pv-dot]', pv), tip = $('[data-pv-tip]', pv);
    var yTop = $('[data-pv-ymax]', pv), yMid = $('[data-pv-ymid]', pv), xs = $$('[data-pv-x]', pv);
    var cur = 'google', metric = 'conversions', anim = 0;
    var W = 600, H = 200;
    var today = new Date(); today.setHours(12, 0, 0, 0);
    var dayDate = function (i) { var d = new Date(today); d.setDate(d.getDate() - (DAYS - 1 - i)); return d; };
    var dateLabel = function (i, wk) { return dayDate(i).toLocaleDateString('en-GB', wk ? { weekday: 'short', day: 'numeric', month: 'short' } : { day: 'numeric', month: 'short' }); };
    xs.forEach(function (x) { var i = +x.getAttribute('data-pv-x'); x.textContent = i === DAYS - 1 ? 'Today' : dateLabel(i); });

    var scaleMax = function (vals) {
      var m = Math.max.apply(null, vals) * 1.12 || 1, e = Math.pow(10, Math.floor(Math.log10(m))), f = m / e;
      return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * e;
    };
    var pts = function (vals, max) { return vals.map(function (v, i) { return [i / (DAYS - 1) * W, H - v / max * H]; }); };
    var pathOf = function (p) { // a soft monotone curve through the days
      var d = 'M' + p[0][0].toFixed(1) + ' ' + p[0][1].toFixed(1);
      for (var i = 1; i < p.length; i++) { var a = p[i - 1], b = p[i], cx = (a[0] + b[0]) / 2; d += 'C' + cx.toFixed(1) + ' ' + a[1].toFixed(1) + ' ' + cx.toFixed(1) + ' ' + b[1].toFixed(1) + ' ' + b[0].toFixed(1) + ' ' + b[1].toFixed(1); }
      return d;
    };
    var drawChart = function (vals, max) {
      var p = pts(vals, max), d = pathOf(p);
      line.setAttribute('d', d); area.setAttribute('d', d + 'L' + W + ' ' + H + 'L0 ' + H + 'Z');
      var last = p[p.length - 1];
      endDot.style.left = (last[0] / W * 100) + '%'; endDot.style.top = (last[1] / H * 100) + '%';
    };
    var paintTiles = function (tot) {
      tiles.forEach(function (t) {
        var k = t.getAttribute('data-pv-m');
        $('[data-pv-v]', t).textContent = fmt(k, tot[k]);
      });
    };
    var paintStatic = function () {
      var p = P[cur], data = build(cur);
      if (nameEl) nameEl.textContent = p.name;
      tiles.forEach(function (t) {
        var k = t.getAttribute('data-pv-m'), c = p.ch[k], el = $('[data-pv-d]', t);
        var good = M[k].lowerIsBetter === null ? null : (M[k].lowerIsBetter ? c < 0 : c > 0);
        el.textContent = (c > 0 ? '▲ ' : '▼ ') + Math.round(Math.abs(c) * 100) + '%';
        el.className = 'lv-pv__delta' + (good === true ? ' is-good' : good === false ? ' is-bad' : '');
        el.setAttribute('aria-label', (c > 0 ? 'up ' : 'down ') + Math.round(Math.abs(c) * 100) + '% on the previous 30 days');
        t.setAttribute('aria-pressed', String(k === metric));
      });
      ctEl.textContent = M[metric].per;
      var vals = data.days.map(function (x) { return x[metric]; }), max = scaleMax(vals);
      yTop.textContent = axis(metric, max); yMid.textContent = axis(metric, max / 2);
      sumEl.textContent = M[metric].label + ' over 30 days: ' + fmt(metric, data.tot[metric]);
      return { vals: vals, max: max };
    };
    var ease = function (t) { return 1 - Math.pow(1 - t, 3); };
    // what is on screen right now, so a quick second click carries on from there
    var dispVals = null, dispMax = 1, dispTot = null;
    var paint = function (vals, max, tot) { dispVals = vals; dispMax = max; dispTot = tot; drawChart(vals, max); paintTiles(tot); };
    var update = function (instant) {
      var target = paintStatic(), data = build(cur);
      cancelAnimationFrame(anim);
      if (instant || reduce.matches || !dispVals) { paint(target.vals, target.max, data.tot); return; }
      var fromVals = dispVals, fromMax = dispMax, fromTot = dispTot, t0 = performance.now(), dur = 520;
      var step = function (now) {
        var e = ease(Math.min(1, (now - t0) / dur));
        if (e >= 1) { paint(target.vals, target.max, data.tot); return; }
        var tot = {}; KEYS.forEach(function (m) { tot[m] = fromTot[m] + (data.tot[m] - fromTot[m]) * e; });
        paint(target.vals.map(function (v, i) { return fromVals[i] + (v - fromVals[i]) * e; }), fromMax + (target.max - fromMax) * e, tot);
        anim = requestAnimationFrame(step);
      };
      anim = requestAnimationFrame(step);
    };
    var select = function (id, focus) {
      if (!P[id]) return;
      tabs.forEach(function (t) { var on = t.getAttribute('data-pv') === id; t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1; if (on && focus) t.focus(); if (on) panel.setAttribute('aria-labelledby', t.id); });
      if (id === cur) return;
      cur = id; hideTip(); update(false);
    };
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { select(t.getAttribute('data-pv'), false); });
      t.addEventListener('keydown', function (e) {
        var j = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? tabs.length - 1 : null;
        if (j === null) return;
        e.preventDefault(); j = (j + tabs.length) % tabs.length; select(tabs[j].getAttribute('data-pv'), true);
      });
    });
    tiles.forEach(function (t) {
      t.addEventListener('click', function () { var k = t.getAttribute('data-pv-m'); if (k === metric) return; metric = k; hideTip(); update(false); });
    });

    // hover (or touch) on the chart: the day under the pointer
    var hideTip = function () { tip.hidden = true; cross.hidden = true; dot.hidden = true; };
    var showAt = function (clientX) {
      var r = plot.getBoundingClientRect(); if (!r.width) return;
      var i = Math.max(0, Math.min(DAYS - 1, Math.round((clientX - r.left) / r.width * (DAYS - 1))));
      var v = build(cur).days[i][metric], x = i / (DAYS - 1) * 100, y = (1 - v / dispMax) * 100;
      cross.hidden = false; dot.hidden = false; tip.hidden = false;
      cross.style.left = x + '%'; dot.style.left = x + '%'; dot.style.top = y + '%';
      tip.innerHTML = '<span>' + dateLabel(i, true) + '</span><b>' + fmtDay(metric, v) + '</b>';
      var tw = tip.offsetWidth, px = x / 100 * r.width;
      tip.style.left = Math.max(0, Math.min(r.width - tw, px - tw / 2)) + 'px';
    };
    plot.addEventListener('pointermove', function (e) { showAt(e.clientX); });
    plot.addEventListener('pointerdown', function (e) { showAt(e.clientX); });
    plot.addEventListener('pointerleave', hideTip);

    update(true);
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
