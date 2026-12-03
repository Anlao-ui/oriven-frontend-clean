/* CHAMO homepage refinement: hero entrance bookkeeping, the assistant info
 * popover, verified reviews and the pricing timeline. Works with js/landing.js
 * (which owns reveals, the assistant carousel and the product films). */
(function () {
  'use strict';
  var root = document.getElementById('ik-home');
  if (!root) return;
  var $ = function (s, c) { return (c || root).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || root).querySelectorAll(s)); };
  var reduce = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };

  // ── Hero: the entrance runs once; afterwards the hero stays in its final state
  // (also when the homepage view is shown again).
  var hero = $('[data-chx-hero]');
  if (hero) {
    var finish = function () { hero.classList.add('chx-done'); };
    if (reduce.matches) finish();
    else {
      var tag = $('.chx-hero__tag', hero), art = $('.chx-hero__art', hero);
      var last = (tag && getComputedStyle(tag).animationName !== 'none') ? tag : art;
      if (last) last.addEventListener('animationend', finish, { once: true });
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
  var all = Array.isArray(window.CHAMO_REVIEWS) ? window.CHAMO_REVIEWS : [];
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

  // ── Pricing timeline: the tail grows when the cards come into view
  var track = $('.chx-track');
  if (track) {
    if (!('IntersectionObserver' in window) || reduce.matches) track.classList.add('is-in');
    else new IntersectionObserver(function (es, io) { if (es[0].isIntersecting) { track.classList.add('is-in'); io.disconnect(); } }, { threshold: 0.3 }).observe(track);
  }
})();
