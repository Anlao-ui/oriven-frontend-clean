/* ════════════════════════════════════════════════════════════════
   CAMO site analytics (marketing site + /learn pages) — first-party,
   cookieless. Requires js/consent.js (statistics category).

   • Page views: one beacon per page (and per SPA route change) to the
     backend's /api/t. The browser sends no identifier; the server keeps a
     daily-rotating hash, never the IP (backend services/analytics.js).
   • First touch: the source of the visit (UTM tags, referrer host, landing
     page, whether it was a Google/LinkedIn/Meta ad click) is kept for this
     tab in sessionStorage and sent with the signup, so the account remembers
     how the person found CAMO. Captured once per tab; never overwritten.
   • Nothing runs when statistics are switched off (Cookie settings, Do Not
     Track or Global Privacy Control): signups then carry {optOut:true}.
   ════════════════════════════════════════════════════════════════ */
(function () {
  if (window.orvSiteAnalytics) return;
  var KEY = 'orv_first_touch_v1';
  var API = (location.hostname === 'localhost' || location.hostname === '127.0.0.1') ? 'http://localhost:5500' : 'https://oriven-backand-clean.onrender.com';
  var allowed = function () { return !!(window.orvConsent && window.orvConsent.statsAllowed()); };

  function cut(v, n) { return typeof v === 'string' ? v.slice(0, n) : undefined; }
  function capture() {
    var q; try { q = new URLSearchParams(location.search); } catch (_) { q = { get: function () { return null; } }; }
    var click = q.get('gclid') || q.get('gbraid') || q.get('wbraid') ? 'google' : q.get('li_fat_id') ? 'linkedin' : q.get('fbclid') && /cpc|paid/i.test(q.get('utm_medium') || '') ? 'meta' : undefined;
    return {
      source: cut(q.get('utm_source'), 80), medium: cut(q.get('utm_medium'), 60), campaign: cut(q.get('utm_campaign'), 100),
      referrer: cut(document.referrer ? document.referrer.split('?')[0] : '', 200), landing: cut(location.pathname, 200), click: click,
      firstSeen: new Date().toISOString(),
    };
  }
  function firstTouch() {
    if (!allowed()) return null;
    try {
      var v = JSON.parse(sessionStorage.getItem(KEY) || 'null');
      if (v) return v;
      v = capture();
      sessionStorage.setItem(KEY, JSON.stringify(v));
      return v;
    } catch (_) { return capture(); }
  }

  var lastPath = null, lastAt = 0;
  function send(kind, path) {
    if (!allowed()) return;
    var ft = firstTouch() || {};
    var q; try { q = new URLSearchParams(location.search); } catch (_) { q = { get: function () { return null; } }; }
    // Referrer and UTM tags describe how THIS page load arrived; on SPA route
    // changes the previous page is the referrer.
    var body = JSON.stringify({
      k: kind, p: path || location.pathname,
      r: kind === 'pageview' && lastPath ? location.origin + lastPath : (document.referrer || '').split('?')[0],
      us: lastPath ? undefined : cut(q.get('utm_source'), 80), um: lastPath ? undefined : cut(q.get('utm_medium'), 60), uc: lastPath ? undefined : cut(q.get('utm_campaign'), 100),
      c: lastPath ? undefined : ft.click,
    });
    try {
      if (navigator.sendBeacon && navigator.sendBeacon(API + '/api/t', new Blob([body], { type: 'text/plain' }))) return;
    } catch (_) {}
    try { fetch(API + '/api/t', { method: 'POST', body: body, keepalive: true, credentials: 'omit', headers: { 'Content-Type': 'text/plain' } }).catch(function () {}); } catch (_) {}
  }

  function pageview(path) {
    if (window.ORV_NO_PAGEVIEW) return;
    path = path || location.pathname;
    var now = Date.now();
    if (path === lastPath && now - lastAt < 1500) return; // same route reported twice by the SPA
    send('pageview', path);
    lastPath = path; lastAt = now;
  }

  // Funnel steps on the site (Get started, Demo, Pricing, product tabs,
  // assistants): only with statistics allowed. Stored first-party
  // (POST /api/events, allowlisted names and props, no personal data) under
  // the tab's activation session id, so a later sign-up links them to the
  // account (js/tracking.js); also handed to Google Tag Manager's dataLayer,
  // which only loads with consent (js/consent.js).
  function sessionId() {
    var id = null;
    try { id = localStorage.getItem('session_id'); } catch (_) {}
    if (!id) {
      id = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : 'sess-' + Date.now() + '-' + Math.random().toString(36).slice(2);
      try { localStorage.setItem('session_id', id); } catch (_) {}
    }
    return id;
  }
  function funnel(name, props) {
    if (!allowed()) return;
    var p = {}; Object.keys(props || {}).forEach(function (k) { if (props[k] != null) p[k] = cut(String(props[k]), 60); });
    p.from = cut(location.pathname, 60);
    try { fetch(API + '/api/events', { method: 'POST', keepalive: true, credentials: 'omit', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ event: name, sessionId: sessionId(), props: p }) }).catch(function () {}); } catch (_) {}
    try { if (window.dataLayer && window.dataLayer.push) window.dataLayer.push(Object.assign({ event: name }, p)); } catch (_) {}
  }
  // Free Ad Check (joincamo.com/free-ad-check/): its result buttons are
  // counted without any id (no session id, nothing stored in the browser),
  // and a signup that started from its button carries via=ad-check, read
  // from this page's address only (kept in memory, never stored). Both only
  // with statistics allowed.
  var VIA = (function () { try { return new URLSearchParams(location.search).get('via') === 'ad-check' ? 'ad-check' : null; } catch (_) { return null; } })();
  function count(name, props) {
    if (!allowed()) return;
    try { fetch(API + '/api/events', { method: 'POST', keepalive: true, credentials: 'omit', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ event: name, props: props }) }).catch(function () {}); } catch (_) {}
  }
  var lastFeature = '';
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a, button, [role="tab"]') : null;
    if (!a) return;
    var href = a.getAttribute('href') || '';
    var cta = a.getAttribute('data-cta');
    if (cta === 'ad_check_signup' || cta === 'ad_check_demo') { count('ad_check_cta_click', { target: cta === 'ad_check_signup' ? 'signup' : 'demo' }); return; }
    if (a.closest('#top, .ik-hero') && /^\/signup(\?|$)/.test(href)) funnel('hero_get_started_click', { target: 'hero' });
    else if (/^\/signup(\?|$)/.test(href) && a.closest('.lp-nav, .lp-mobile-menu, .lp-mm')) funnel('hero_get_started_click', { target: 'nav' });
    if (/^\/demo(\?|#|$)/.test(href) || a.hasAttribute('data-orv-demo')) funnel('demo_click', { target: a.closest('nav, .lp-nav') ? 'nav' : 'page' });
    if (/^\/pricing(\?|#|$)/.test(href)) funnel('pricing_click', { target: a.closest('nav, .lp-nav') ? 'nav' : 'page' });
    var tab = a.closest('#inside [role="tab"], #features [data-feature], .ik-feat');
    if (tab) { var key = cut(tab.getAttribute('data-ik-tab') || tab.getAttribute('data-feature') || tab.textContent.trim(), 40); if (key && key !== lastFeature) { lastFeature = key; funnel('feature_interaction', { target: key }); } }
    if (a.closest('#agents')) funnel('agent_section_interaction', { target: cut(a.getAttribute('data-agent') || a.getAttribute('data-ik-agent') || a.textContent.trim(), 40) });
  }, true);

  window.orvSiteAnalytics = {
    pageview: pageview,
    funnel: funnel,
    signupStarted: function () { send('signup_started', '/signup'); funnel('signup_started'); },
    // 'ad-check' when this signup started from the free Ad Check's button.
    signupVia: function () { return allowed() && VIA ? VIA : undefined; },
    // Attribution sent with signup requests (sanitized and classified on the server).
    attribution: function () { return allowed() ? (firstTouch() || undefined) : { optOut: true }; },
  };

  // A visitor who switches statistics off loses the stored first touch.
  document.addEventListener('orv:consent', function (e) {
    if (e.detail && !e.detail.stats) { try { sessionStorage.removeItem(KEY); } catch (_) {} }
  });

  firstTouch(); // capture on the landing page, before any navigation
  if (!window.ORV_NO_PAGEVIEW) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { pageview(); }); else pageview();
  }
})();
