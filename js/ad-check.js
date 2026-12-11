/* ════════════════════════════════════════════════════════════════
   CAMO Free Ad Check (/free-ad-check/) — the page's form and result.
   Sends the website address to the backend (POST /api/public/ad-check,
   oriven-backend services/adCheck.js) and shows the answer. Everything from
   the server is written with textContent, never as HTML: the page text the
   AI read is untrusted. No cookies, nothing stored in the browser.
   ════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var API = (location.hostname === 'localhost' || location.hostname === '127.0.0.1') ? 'http://localhost:5500' : 'https://oriven-backand-clean.onrender.com';
  var TIMEOUT_MS = 90000; // the backend may need up to a minute to wake up
  var STEPS = ['Reading your page…', 'Checking the five things every ad needs…', 'Choosing where to start…', 'Writing three ad ideas…'];
  var STATUS_LABEL = { clear: 'Clear', weak: 'Could be stronger', missing: 'Missing' };

  var form = document.getElementById('acForm');
  var input = document.getElementById('acUrl');
  var button = document.getElementById('acSubmit');
  var errorEl = document.getElementById('acError');
  var results = document.getElementById('acResults');
  if (!form || !input || !results) return;

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function link(href, cls, text, cta) {
    var a = el('a', cls, text);
    a.href = href;
    if (cta) a.setAttribute('data-cta', cta);
    return a;
  }

  function showError(msg) {
    errorEl.textContent = msg;
    errorEl.hidden = !msg;
  }

  var stepTimer = null;
  function setBusy(busy) {
    button.disabled = busy;
    input.readOnly = busy;
    form.classList.toggle('is-busy', busy);
    clearInterval(stepTimer);
    if (!busy) return;
    results.hidden = false;
    results.textContent = '';
    var wrap = el('div', 'sp-wrap');
    var box = el('div', 'ac-loading');
    box.appendChild(el('span', 'ac-spinner'));
    var line = el('p', 'ac-loading-text', STEPS[0]);
    box.appendChild(line);
    box.appendChild(el('p', 'ac-loading-note', 'This usually takes about half a minute.'));
    wrap.appendChild(box);
    results.appendChild(wrap);
    var i = 0;
    stepTimer = setInterval(function () { i = Math.min(i + 1, STEPS.length - 1); line.textContent = STEPS[i]; }, 7000);
  }

  function verdict(score) {
    if (score >= 80) return 'Your page is ready for ads. Now it’s about the right ads.';
    if (score >= 50) return 'A good base. Fix the points below and every ad euro works harder.';
    return 'Ads would struggle on this page. Fix the points below before you spend.';
  }

  function render(data) {
    results.textContent = '';
    results.hidden = false;
    var wrap = el('div', 'sp-wrap');

    // Score
    var head = el('div', 'ac-head');
    var ring = el('div', 'ac-score');
    ring.style.setProperty('--ac-p', String(Math.max(0, Math.min(100, data.score))));
    ring.setAttribute('role', 'img');
    ring.setAttribute('aria-label', 'Ad readiness score ' + data.score + ' out of 100');
    ring.appendChild(el('strong', null, String(data.score)));
    ring.appendChild(el('span', null, '/100'));
    head.appendChild(ring);
    var intro = el('div', 'ac-head-text');
    intro.appendChild(el('p', 'sp-eyebrow', 'Ad readiness' + (data.domain ? ' · ' + data.domain : '')));
    intro.appendChild(el('h2', null, verdict(data.score)));
    if (data.business) intro.appendChild(el('p', 'ac-business', 'What we read: ' + data.business));
    head.appendChild(intro);
    wrap.appendChild(head);

    // Five checks
    var list = el('ul', 'ac-checks');
    (data.checks || []).forEach(function (c) {
      var li = el('li', 'ac-check is-' + c.status);
      var top = el('div', 'ac-check-top');
      top.appendChild(el('span', 'ac-check-label', c.label));
      top.appendChild(el('span', 'ac-pill', STATUS_LABEL[c.status] || c.status));
      li.appendChild(top);
      if (c.note) li.appendChild(el('p', 'ac-check-note', c.note));
      if (c.quote) {
        var q = el('blockquote', 'ac-quote');
        q.textContent = '“' + c.quote + '”';
        li.appendChild(q);
      }
      list.appendChild(li);
    });
    wrap.appendChild(list);

    // Platform
    if (data.platform) {
      var plat = el('div', 'ac-platform');
      plat.appendChild(el('p', 'ac-k', 'Where to start'));
      plat.appendChild(el('h3', null, data.platform.name + ' Ads'));
      if (data.platform.why) plat.appendChild(el('p', null, data.platform.why));
      wrap.appendChild(plat);
    }

    // Ads
    if (data.ads && data.ads.length) {
      wrap.appendChild(el('h2', 'ac-ads-h', 'Three ad ideas from your page'));
      var grid = el('div', 'ac-ads');
      data.ads.forEach(function (a) {
        var card = el('article', 'ac-ad');
        var meta = el('div', 'ac-ad-meta');
        meta.appendChild(el('span', 'ac-ad-platform', a.platform));
        if (a.angle) meta.appendChild(el('span', 'ac-ad-angle', a.angle));
        card.appendChild(meta);
        card.appendChild(el('p', 'ac-ad-text', a.text));
        var foot = el('div', 'ac-ad-foot');
        var hl = el('div', 'ac-ad-hl');
        if (data.domain) hl.appendChild(el('span', 'ac-ad-domain', data.domain.toUpperCase()));
        hl.appendChild(el('strong', null, a.headline));
        foot.appendChild(hl);
        if (a.cta) foot.appendChild(el('span', 'ac-ad-cta', a.cta));
        card.appendChild(foot);
        grid.appendChild(card);
      });
      wrap.appendChild(grid);
      wrap.appendChild(el('p', 'ac-disclaimer', 'AI-written first ideas from your page. Check every claim before an ad goes live.'));
    }

    // Next step
    var next = el('div', 'ac-next');
    var nt = el('div');
    nt.appendChild(el('h3', null, 'Make these ads for real'));
    nt.appendChild(el('p', null, 'CAMO turns ideas like these into finished image and video ads and launches them on Google, Meta, TikTok, Pinterest and Snapchat. New customers can try it for 2 weeks for €1, paid once.'));
    next.appendChild(nt);
    var btns = el('div', 'sp-cta-row');
    btns.appendChild(link('/signup?via=ad-check', 'sp-btn sp-btn-primary', 'Try 2 weeks for €1 →', 'ad_check_signup'));
    btns.appendChild(link('/demo', 'sp-btn sp-btn-ghost', 'See the live demo', 'ad_check_demo'));
    next.appendChild(btns);
    wrap.appendChild(next);

    var again = el('button', 'ac-again', 'Check another website');
    again.type = 'button';
    again.addEventListener('click', function () { input.value = ''; input.focus(); window.scrollTo({ top: 0, behavior: 'smooth' }); });
    wrap.appendChild(again);

    results.appendChild(wrap);
    results.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function fail(msg) {
    results.hidden = true;
    results.textContent = '';
    showError(msg);
    input.focus();
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var url = String(input.value || '').trim();
    showError('');
    if (!url || url.indexOf('.') < 0 || /\s/.test(url)) return fail('Enter your website address, for example yourshop.com.');
    setBusy(true);
    var ctrl = typeof AbortController === 'function' ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, TIMEOUT_MS);
    fetch(API + '/api/public/ad-check', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: url }),
      signal: ctrl ? ctrl.signal : undefined,
    }).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (body) { return { ok: res.ok, body: body }; });
    }).then(function (r) {
      clearTimeout(timer);
      setBusy(false);
      if (!r.ok || !r.body || !Array.isArray(r.body.checks)) return fail((r.body && r.body.error) || 'Something went wrong. Please try again.');
      render(r.body);
    }).catch(function () {
      clearTimeout(timer);
      setBusy(false);
      fail('We couldn’t reach CAMO right now. Check your connection and try again.');
    });
  });

  // ?url=yourshop.com fills in the field (it never starts a check on its own).
  try {
    var pre = new URLSearchParams(location.search).get('url');
    if (pre) input.value = pre.slice(0, 300);
  } catch (_) {}
})();
