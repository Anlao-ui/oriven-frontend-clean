/* CAMO homepage v2 (css/camo-landing-v2.css): the example-ad row and the
 * short looping videos (the TikTok example ad and the recorded assistant
 * conversation). Works next to js/landing.js and js/camo-landing.js, which
 * keep the reveals, the assistant selector, the product films and the
 * chameleon loop; nothing here touches those. */
(function () {
  'use strict';
  var root = document.getElementById('ik-home');
  if (!root) return;
  var $$ = function (s, c) { return Array.prototype.slice.call((c || root).querySelectorAll(s)); };
  var reduce = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };

  // ── Example ads: previous / next scroll the row by about one card
  var track = root.querySelector('[data-lv-ads]');
  var prev = root.querySelector('[data-lv-ads-prev]'), next = root.querySelector('[data-lv-ads-next]');
  if (track && prev && next) {
    var step = function () { var c = track.querySelector('.lv-ad'); return c ? c.getBoundingClientRect().width + 24 : 300; };
    var sync = function () {
      var max = track.scrollWidth - track.clientWidth - 2;
      prev.disabled = track.scrollLeft <= 2;
      next.disabled = track.scrollLeft >= max;
    };
    var go = function (dir) { track.scrollBy({ left: dir * step(), behavior: reduce.matches ? 'auto' : 'smooth' }); };
    prev.addEventListener('click', function () { go(-1); });
    next.addEventListener('click', function () { go(1); });
    track.addEventListener('scroll', sync, { passive: true });
    window.addEventListener('resize', sync);
    sync();
  }

  // ── Looping videos: play only while on screen; never on their own with
  // reduced motion; the button pauses or plays and that choice is kept.
  $$('video[data-lv-vid]').forEach(function (v) {
    var box = v.parentElement, btn = box && box.querySelector('[data-lv-vid-toggle]');
    var paused = !!reduce.matches, onScreen = false;
    var label = btn ? btn.getAttribute('aria-label') : '';
    var setBtn = function () {
      if (!btn) return;
      btn.setAttribute('aria-pressed', String(paused));
      btn.setAttribute('aria-label', paused ? label.replace(/^Pause/, 'Play') : label.replace(/^Play/, 'Pause'));
    };
    var apply = function () {
      if (onScreen && !paused) {
        if (v.preload === 'none') v.preload = 'auto';
        var p = v.play(); if (p && p.catch) p.catch(function () {});
      } else if (!v.paused) v.pause();
    };
    if (btn) btn.addEventListener('click', function () { paused = !paused; setBtn(); apply(); });
    setBtn();
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { es.forEach(function (e) { onScreen = e.isIntersecting && e.intersectionRatio >= 0.35; apply(); }); }, { threshold: [0, 0.35] }).observe(v);
    }
    if (reduce.addEventListener) reduce.addEventListener('change', function () { if (reduce.matches) { paused = true; setBtn(); apply(); } });
  });
})();
