/* ════════════════════════════════════════════════════════════════
   Workspaces UI (2026-12) — css/workspaces.css (cws-*, cwp-*).

   1. Workspace menu   sidebar → Workspace opens a small panel next to the
                       navigation (2026-12-16; it replaced the Workspace page
                       with its Team and Chat tabs): every workspace, scroll,
                       click one to open it, rename, archive, new, and
                       Report: the advertising report of that workspace as a
                       PDF (GET /api/report.pdf), without opening it first.
   2. Ad Platforms     the open platform's logins and ad accounts (from GET
                       /api/accounts), shown under its card in the detail
                       view (js/adPlatforms.js): which workspace each account
                       is in, which login it comes from, the default, use /
                       remove / make default, connect another login,
                       disconnect a login.
   3. Publishing       POST /api/publish/<platform> gets the campaign's own ad
                       account; when the workspace has several and none was
                       chosen (409 ACCOUNT_REQUIRED) the user picks one, the
                       choice is saved on the campaign and the publish retried.
   Every right is checked by the server; this file only mirrors it (buttons
   a role can't use are not shown, and a refusal from the server is shown
   as it comes).
   ════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var WS = window.camoWorkspaces;
  if (!WS || window._camoWsUi) return;
  window._camoWsUi = true;

  var LABEL = { google: 'Google Ads', meta: 'Meta Ads', tiktok: 'TikTok Ads', pinterest: 'Pinterest Ads', snapchat: 'Snapchat Ads' };

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function toastMsg(m, kind) { if (typeof window.toast === 'function') window.toast(m, kind); }
  function api(path, opts) { return typeof window.apiFetch === 'function' ? window.apiFetch(path, opts).catch(function () { return { ok: false, status: 0, data: { error: 'Network error. Nothing was changed.' } }; }) : Promise.resolve({ ok: false, status: 0, data: {} }); }
  function errOf(r, fallback) { return (r && r.data && r.data.error) || fallback || 'Something went wrong. Nothing was changed.'; }
  function initials(name) { var p = String(name || '').split(/\s+/).map(function (w) { return w.replace(/[^\p{L}\p{N}]/gu, ''); }).filter(Boolean); return p.length ? (p[0][0] + (p[1] ? p[1][0] : '')).toUpperCase() : '?'; }
  function date(iso) { try { return iso ? new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : ''; } catch (_) { return ''; } }
  function confirmBox(msg) { return window.confirm(msg); }
  function wsById(id) { return (WS.list || []).filter(function (w) { return w.id === id; })[0] || null; }
  function canManage(w) { return !!(w && (w.canManage || w.isOwner || w.role === 'owner')); }

  // ══ 1. Workspace menu ═════════════════════════════════════════════
  var P = { el: null, trigger: null, renaming: null, creating: false, busy: false, report: null, making: {}, period: 'last_month', lang: null };
  var PERIODS = [['last_month', 'Last month'], ['this_month', 'This month so far'], ['last_7', 'Last 7 days'], ['last_30', 'Last 30 days'], ['last_90', 'Last 90 days']];
  var LANGS = [['en', 'English'], ['nl', 'Nederlands'], ['de', 'Deutsch'], ['fr', 'Français'], ['es', 'Español'], ['pt', 'Português']];
  var IC_EDIT = '<svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.8 2.7l2.5 2.5L5.6 12.9l-3.2.7.7-3.2z"/></svg>';
  var IC_ON = '<svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7"/></svg>';

  function isOpen() { return !!P.el; }
  function triggers(on) {
    document.querySelectorAll('.onv-foot [data-onv-foot="workspace"]').forEach(function (b) { b.classList.toggle('is-on', on); b.setAttribute('aria-expanded', String(on)); });
  }
  // Beside the sidebar, its bottom level with the Workspace item; on a phone
  // (no sidebar) a sheet at the bottom of the screen (css).
  function place() {
    if (!P.el) return;
    var sb = document.querySelector('.orv-sb'), r = sb && sb.getBoundingClientRect(), t = document.querySelector('.orv-sb [data-onv-foot="workspace"]');
    var beside = !!(r && r.width && r.right > 0 && window.innerWidth > 768 && t);
    P.el.classList.toggle('is-sheet', !beside);
    if (!beside) { P.el.style.left = ''; P.el.style.bottom = ''; return; }
    P.el.style.left = Math.round(r.right + 10) + 'px';
    P.el.style.bottom = Math.max(12, Math.round(window.innerHeight - t.getBoundingClientRect().bottom)) + 'px';
  }
  function closeMenu(focusBack) {
    if (!P.el) return;
    P.el.remove(); P.el = null; P.renaming = null; P.creating = false; P.report = null;
    triggers(false);
    document.removeEventListener('pointerdown', onOutside, true);
    document.removeEventListener('keydown', onKey, true);
    window.removeEventListener('resize', place);
    if (focusBack && P.trigger && document.contains(P.trigger)) P.trigger.focus();
  }
  function onOutside(e) {
    if (P.el && !P.el.contains(e.target) && !(e.target.closest && e.target.closest('[data-onv-foot="workspace"]'))) closeMenu(false);
  }
  function onKey(e) {
    if (e.key !== 'Escape') return;
    e.stopPropagation();
    if (P.renaming || P.creating || P.report) { P.renaming = null; P.creating = false; P.report = null; renderMenu(); focusCurrent(); } else closeMenu(true);
  }
  function focusCurrent() { var f = P.el && (P.el.querySelector('.cwm-row.is-on .cwm-go') || P.el.querySelector('button')); if (f) f.focus(); }
  function openMenu() {
    if (P.el) return closeMenu(true);
    P.trigger = document.activeElement;
    var el = document.createElement('div');
    el.className = 'cwm'; el.id = 'camoWsMenu'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Your workspaces');
    el.addEventListener('click', onMenuClick); el.addEventListener('submit', onMenuSubmit);
    document.body.appendChild(el); P.el = el;
    triggers(true);
    document.addEventListener('pointerdown', onOutside, true);
    document.addEventListener('keydown', onKey, true);
    window.addEventListener('resize', place);
    renderMenu(); place(); focusCurrent();
    (WS.loaded ? WS.refresh() : WS.load()).then(function () { if (!P.renaming && !P.creating && !P.report) renderMenu(); });
  }
  function renderMenu() {
    if (!P.el) return;
    var list = WS.list || [], cur = WS.current || {};
    var old = P.el.querySelector('.cwm-list'), top = old ? old.scrollTop : null;
    var hadFocus = P.el.contains(document.activeElement);
    var rows = list.map(function (w) {
      if (P.renaming === w.id) {
        return '<li class="cwm-row cwm-row--edit"><form data-cwm-rename="' + esc(w.id) + '"><input class="cws-in" name="n" maxlength="80" value="' + esc(w.name) + '" aria-label="New name for ' + esc(w.name) + '" required>' +
          '<div class="cwm-acts"><button class="cws-btn cws-btn--pri" type="submit">Save</button><button class="cws-btn cws-btn--ghost" type="button" data-cwm-cancel>Cancel</button>' +
          (w.isOwner && !w.isDefault ? '<button class="cwm-arch" type="button" data-cwm-archive="' + esc(w.id) + '" data-name="' + esc(w.name) + '">Archive</button>' : '') + '</div></form></li>';
      }
      if (P.report === w.id) return reportRow(w);
      var on = cur.id === w.id;
      return '<li class="cwm-row' + (on ? ' is-on' : '') + '"><button type="button" class="cwm-go" data-cwm-go="' + esc(w.id) + '"' + (on ? ' aria-current="true"' : '') + '>' +
        '<span class="cws-av cws-av--' + (w.isDefault || w.ownBusiness ? 'own' : 'client') + '" aria-hidden="true">' + esc(initials(w.name)) + '</span><span class="cwm-n">' + esc(w.name) + '</span>' + (on ? '<span class="cwm-tick">' + IC_ON + '</span>' : '') + '</button>' +
        '<button type="button" class="cwm-rep" data-cwm-report="' + esc(w.id) + '" aria-label="' + (P.making[w.id] ? 'Making the PDF report of ' : 'PDF report of ') + esc(w.name) + '" title="Download a PDF report">' + (P.making[w.id] ? 'Making…' : 'Report') + '</button>' +
        (canManage(w) ? '<button type="button" class="cwm-edit" data-cwm-edit="' + esc(w.id) + '" aria-label="Rename ' + esc(w.name) + '" title="Rename">' + IC_EDIT + '</button>' : '') + '</li>';
    }).join('');
    var foot = WS.teamOnly ? '' : P.creating
      ? '<form class="cwm-new" data-cwm-create><input class="cws-in" name="n" maxlength="80" required placeholder="Client or business name" aria-label="Name of the new workspace"><div class="cwm-acts"><button class="cws-btn cws-btn--pri" type="submit"' + (P.busy ? ' disabled' : '') + '>Create</button><button class="cws-btn cws-btn--ghost" type="button" data-cwm-cancel>Cancel</button></div></form>'
      : '<button type="button" class="cwm-add" data-cwm-new>+ New workspace</button>';
    P.el.innerHTML = '<p class="cwm-h">Workspaces</p>' + (list.length ? '<ul class="cwm-list">' + rows + '</ul>' : '<p class="cwm-empty" role="status">Loading workspaces…</p>') + '<div class="cwm-foot">' + foot + '</div>';
    var ul = P.el.querySelector('.cwm-list'), on = P.el.querySelector('.cwm-row.is-on');
    if (ul) { if (top !== null) ul.scrollTop = top; else if (on) ul.scrollTop = Math.max(0, on.offsetTop - ul.clientHeight / 2); }
    var inp = P.el.querySelector('form input, form select');
    if (inp) { inp.focus(); if (inp.select) inp.select(); } else if (hadFocus) focusCurrent();
  }
  function onMenuClick(e) {
    var b = e.target.closest('button'); if (!b) return;
    var g = function (a) { return b.getAttribute(a); };
    if (b.hasAttribute('data-cwm-new')) { P.creating = true; P.renaming = null; P.report = null; return renderMenu(); }
    if (b.hasAttribute('data-cwm-cancel')) { P.creating = false; P.renaming = null; P.report = null; renderMenu(); return focusCurrent(); }
    if (g('data-cwm-report')) { P.report = g('data-cwm-report'); P.renaming = null; P.creating = false; return renderMenu(); }
    if (g('data-cwm-edit')) { P.renaming = g('data-cwm-edit'); P.creating = false; P.report = null; return renderMenu(); }
    if (g('data-cwm-go')) { if (WS.current && WS.current.id === g('data-cwm-go')) return closeMenu(true); return WS.switchTo(g('data-cwm-go')); }
    if (g('data-cwm-archive')) {
      if (!confirmBox('Archive “' + g('data-name') + '”?\n\nIt disappears from your workspaces and its ad accounts are released for other workspaces. Its data is kept, not deleted.')) return;
      WS.archive(g('data-cwm-archive')).then(function (r) { if (!r.ok) return toastMsg(errOf(r), 'err'); P.renaming = null; toastMsg('Workspace archived.', 'ok'); renderMenu(); });
    }
  }
  function onMenuSubmit(e) {
    var f = e.target; e.preventDefault();
    if (f.hasAttribute('data-cwm-make')) return makeReport(f.getAttribute('data-cwm-make'), f.period.value, f.lang.value);
    var name = f.n.value.trim(); if (!name || P.busy) return;
    var id = f.getAttribute('data-cwm-rename');
    P.busy = true;
    (id ? WS.rename(id, name) : WS.create(name)).then(function (r) {
      P.busy = false;
      if (!r.ok) return toastMsg(errOf(r), 'err');
      var saved = (r.data && r.data.workspace && r.data.workspace.name) || name;
      P.renaming = null; P.creating = false;
      toastMsg(id ? 'Renamed to “' + saved + '”.' : 'Workspace “' + saved + '” created.', 'ok');
      renderMenu();
      if (!id) WS.refresh().then(renderMenu);
    });
  }
  // ── PDF report of one workspace ──
  function options(list, sel) { return list.map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === sel ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join(''); }
  function reportRow(w) {
    var busy = !!P.making[w.id], lang = P.lang || (typeof CURRENT_LANG === 'string' ? CURRENT_LANG : 'en');
    return '<li class="cwm-row cwm-row--edit"><form data-cwm-make="' + esc(w.id) + '"><p class="cwm-rt">Report for ' + esc(w.name) + '</p>' +
      '<div class="cwm-2"><label>Period<select class="cws-in" name="period"' + (busy ? ' disabled' : '') + '>' + options(PERIODS, P.period) + '</select></label>' +
      '<label>Language<select class="cws-in" name="lang"' + (busy ? ' disabled' : '') + '>' + options(LANGS, lang) + '</select></label></div>' +
      '<p class="cwm-note" role="status">' + (busy ? 'Reading the figures from the ad accounts. This can take a minute; you can keep working.' : 'Spend, revenue, ROAS, conversions and campaigns of every ad account in this workspace.') + '</p>' +
      '<div class="cwm-acts"><button class="cws-btn cws-btn--pri" type="submit"' + (busy ? ' disabled' : '') + '>' + (busy ? 'Making the PDF…' : 'Download PDF') + '</button><button class="cws-btn cws-btn--ghost" type="button" data-cwm-cancel>Close</button></div></form></li>';
  }
  function makeReport(id, period, lang) {
    var w = wsById(id); if (!w || P.making[id]) return;
    P.period = period; P.lang = lang; P.making[id] = true; renderMenu();
    var missing = 0, file = '';
    // The workspace of the report, not the one that is open.
    fetch(API_BASE_URL + '/api/report.pdf?period=' + encodeURIComponent(period) + '&lang=' + encodeURIComponent(lang), { headers: { 'X-Workspace-Id': id } }).then(function (r) {
      if (r.ok && /application\/pdf/.test(r.headers.get('content-type') || '')) {
        missing = +r.headers.get('X-Report-Missing') || 0;
        file = (/filename="([^"]+)"/.exec(r.headers.get('Content-Disposition') || '') || [])[1] || 'ad-report.pdf';
        return r.blob();
      }
      return r.json().catch(function () { return {}; }).then(function (d) { throw { shown: d.error || 'The report couldn’t be made right now. Try again in a minute.' }; });
    }).then(function (blob) {
      var a = document.createElement('a'), url = URL.createObjectURL(blob);
      a.href = url; a.download = file; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
      if (P.report === id) P.report = null;
      toastMsg(missing ? 'Report downloaded, but ' + missing + (missing === 1 ? ' ad account' : ' ad accounts') + ' couldn’t be read. The PDF says which.' : 'Report for ' + w.name + ' downloaded.', missing ? 'err' : 'ok');
    }).catch(function (e) {
      toastMsg((e && e.shown) || 'CAMO couldn’t be reached. Try again in a minute.', 'err');
    }).then(function () { delete P.making[id]; if (!P.renaming && !P.creating) renderMenu(); });
  }
  window.camoWorkspaceMenu = { toggle: openMenu, close: closeMenu, isOpen: isOpen };

  // ══ 2. Ad Platforms: the open platform's logins and accounts ══════
  var A = { data: null, loading: false, error: null, busy: null };
  function host() {
    var panel = document.getElementById('bizPanelConnections'); if (!panel) return null;
    var el = document.getElementById('camoAccounts');
    if (!el) {
      el = document.createElement('section');
      el.id = 'camoAccounts'; el.className = 'cws-acc'; el.setAttribute('aria-label', 'Logins and ad accounts');
      var wrap = panel.querySelector('.con-wrap');
      panel.insertBefore(el, wrap ? wrap.nextSibling : null);
      el.addEventListener('click', onAccClick);
    }
    return el;
  }
  function loadAccounts() {
    if (!host()) return;
    A.loading = true; renderAccounts();
    api('/api/accounts').then(function (r) {
      A.loading = false;
      if (!r.ok) { A.error = errOf(r, 'Accounts couldn’t be loaded. Try again.'); A.data = null; }
      else { A.error = null; A.data = r.data; }
      renderAccounts();
      if (typeof window._adpPaintGrid === 'function') window._adpPaintGrid();
    });
  }
  function norm() {
    var d = A.data || {};
    d.connections = Array.isArray(d.connections) ? d.connections : [];
    d.workspaceAccounts = Array.isArray(d.workspaceAccounts) ? d.workspaceAccounts : [];
    d.connections.forEach(function (c) { c.accounts = Array.isArray(c.accounts) ? c.accounts : []; });
    return d;
  }
  // One line for the overview tile (js/adPlatforms.js).
  window._camoAccSummary = function (p) {
    if (!A.data) return '';
    var d = norm();
    var logins = d.connections.filter(function (c) { return c.platform === p && c.status !== 'revoked'; }).length;
    var here = d.workspaceAccounts.filter(function (a) { return a.platform === p; }).length;
    if (!logins && !here) return '';
    return logins + ' ' + (logins === 1 ? 'login' : 'logins') + ' · ' + here + ' ' + (here === 1 ? 'ad account' : 'ad accounts') + ' in this workspace';
  };
  function statusPill(s) {
    var map = { active: ['ok', 'Connected'], expired: ['warn', 'Login expired'], reauth: ['warn', 'Reconnect needed'], revoked: ['off', 'Disconnected'] };
    var m = map[s] || ['off', s || 'Unknown'];
    return '<span class="cws-pill cws-pill--' + m[0] + '">' + esc(m[1]) + '</span>';
  }
  function acctRow(a, linked, opts) {
    var canEdit = WS.canEdit();
    var where = linked
      ? (linked.isDefault ? '<span class="cws-pill cws-pill--acc">Default here</span>' : '<span class="cws-pill cws-pill--ok">In this workspace</span>')
      : a.workspace ? '<span class="cws-pill cws-pill--off" title="Used by another workspace">In ' + esc(a.workspace.name) + '</span>' : '<span class="cwp-muted">Not used</span>';
    var acts = '';
    if (canEdit && linked) acts = (linked.isDefault ? '' : '<button type="button" class="cws-btn" data-cws-default="' + esc(a.id) + '">Make default</button>') + '<button type="button" class="cws-btn cws-btn--ghost" data-cws-unlink="' + esc(a.id) + '" data-cws-name="' + esc(a.name) + '">Remove</button>';
    else if (canEdit && !a.workspace && opts.active && !a.unavailable) acts = '<button type="button" class="cws-btn" data-cws-link="' + esc(a.id) + '">Use in this workspace</button>';
    return '<li class="cws-li"><span class="cws-li__l"><b>' + esc(a.name) + '</b> <span class="cws-mono">' + esc(a.externalId) + '</span>' + (a.currency ? ' <span class="cwp-muted">' + esc(a.currency) + '</span>' : '') + (a.unavailable ? ' <span class="cws-pill cws-pill--warn">No longer reachable</span>' : '') + '</span>' +
      '<span class="cws-li__r">' + where + acts + '</span></li>';
  }
  function renderAccounts() {
    var el = host(); if (!el) return;
    var p = typeof window.orvAdpView === 'function' ? window.orvAdpView() : null;
    if (!p) { el.innerHTML = ''; return; }
    var cur = WS.current || {};
    var head = '<div class="cws-card__hd"><h3>Logins & ad accounts</h3><span class="cwp-muted">Workspace: ' + esc(cur.name || '') + '</span></div>';
    if (A.loading && !A.data) { el.innerHTML = '<div class="cws-card">' + head + '<p class="cws-empty">Loading accounts…</p></div>'; return; }
    if (A.error) { el.innerHTML = '<div class="cws-card">' + head + '<p class="cws-empty" role="alert">' + esc(A.error) + ' <button type="button" class="cws-btn" data-cws-reload>Try again</button></p></div>'; return; }
    var d = norm();
    var canEdit = WS.canEdit();
    var linkedById = {}; d.workspaceAccounts.forEach(function (a) { if (a.platform === p) linkedById[a.id] = a; });
    var conns = d.connections.filter(function (c) { return c.platform === p; });
    var shown = {};
    var logins = conns.map(function (c) {
      var active = c.status === 'active';
      c.accounts.forEach(function (a) { shown[a.id] = 1; });
      return '<div class="cws-login"><div class="cws-login__hd"><span><b>' + esc(c.login || (c.legacy ? 'Your earlier connection' : 'Connected login')) + '</b> ' + statusPill(c.status) + '<span class="cwp-muted"> · since ' + esc(date(c.connectedAt)) + '</span></span>' +
        (canEdit ? '<span class="cws-login__act">' + (c.status === 'active' || c.status === 'expired' ? '<button type="button" class="cws-btn cws-btn--ghost" data-cws-disconnect="' + esc(c.id) + '" data-cws-name="' + esc(c.login || LABEL[p]) + '">Disconnect login</button>' : '<button type="button" class="cws-btn" data-cws-connect="' + p + '">Reconnect</button>') + '</span>' : '') + '</div>' +
        (c.discoveryError ? '<p class="cws-warn">' + esc(LABEL[p]) + ' didn’t list the ad accounts for this login: ' + esc(c.discoveryError) + '</p>' : '') +
        (c.accounts.length ? '<ul class="cws-list">' + c.accounts.map(function (a) { return acctRow(a, linkedById[a.id], { active: active }); }).join('') + '</ul>' : '<p class="cws-empty">No ad accounts found for this login.</p>') + '</div>';
    }).join('');
    // Accounts in this workspace that come from a colleague's login.
    var others = d.workspaceAccounts.filter(function (a) { return a.platform === p && !shown[a.id]; });
    var colleague = others.length ? '<div class="cws-login"><div class="cws-login__hd"><span><b>Connected by a colleague</b></span></div><ul class="cws-list">' + others.map(function (a) {
      return acctRow({ id: a.id, name: a.name, externalId: a.externalId, unavailable: a.unavailable }, a, { active: true }).replace('</b> <span class="cws-mono">', '</b> <span class="cwp-muted">via ' + esc(a.connection && a.connection.login || 'their login') + '</span> <span class="cws-mono">');
    }).join('') + '</ul></div>' : '';
    var empty = !conns.length && !others.length ? '<p class="cws-empty">No ' + esc(LABEL[p]) + ' login is connected to your account yet.</p>' : '';
    var closed = typeof window.orvAdpCanConnect === 'function' && !window.orvAdpCanConnect(p); // Google Ads while Google reviews CAMO
    var connect = canEdit && closed ? '<p class="cws-note">Connecting a ' + esc(LABEL[p]) + ' login will be available soon.</p>' : canEdit ? '<div class="cws-acc__foot"><button type="button" class="cws-btn" data-cws-connect="' + p + '">' + (conns.length ? '+ Connect another ' + esc(LABEL[p]) + ' login' : 'Connect ' + esc(LABEL[p])) + '</button>' +
      (conns.length ? '<p class="cws-note">The platform signs you in with the login that is open in this browser. To add a different one, sign out there first (or use its account switcher).</p>' : '') + '</div>' : '<p class="cws-note">You can view this workspace; only owners and editors change its ad accounts.</p>';
    el.innerHTML = '<div class="cws-card">' + head + '<p class="cws-sub">The default account is used for new campaigns in this workspace; with several, CAMO asks which one when you publish. A campaign always stays on the ad account it was published to.</p>' + empty + logins + colleague + connect + '</div>';
  }
  function act(key, promise, okMsg) {
    if (A.busy) return; A.busy = key;
    return promise.then(function (r) {
      A.busy = null;
      if (!r.ok) { toastMsg(errOf(r), 'err'); return r; }
      if (okMsg) toastMsg(okMsg, 'ok');
      if (window.orvWorkspace && window.orvWorkspace._clearApiCache) window.orvWorkspace._clearApiCache();
      if (typeof window.initIntegrations === 'function' && !_inInit) { var v = window.orvAdpView && window.orvAdpView(); _inInit = true; try { window.initIntegrations(); } finally { _inInit = false; } if (v && window.orvAdpOpen) window.orvAdpOpen(v); }
      loadAccounts();
      return r;
    });
  }
  var _inInit = false;
  function onAccClick(e) {
    var b = e.target.closest('button'); if (!b) return;
    var g = function (a) { return b.getAttribute(a); };
    if (b.hasAttribute('data-cws-reload')) return loadAccounts();
    if (g('data-cws-default')) return act('d', api('/api/accounts/default', { method: 'POST', body: JSON.stringify({ adAccountId: g('data-cws-default') }) }), 'Default ad account changed. Existing campaigns keep their own account.');
    if (g('data-cws-unlink')) { if (!confirmBox('Remove “' + g('data-cws-name') + '” from this workspace?\n\nCampaigns published to it keep it as their account; they can’t be changed from CAMO until it is added again.')) return; return act('u', api('/api/accounts/unlink', { method: 'POST', body: JSON.stringify({ adAccountId: g('data-cws-unlink') }) }), 'Removed from this workspace.'); }
    if (g('data-cws-link')) return act('l', api('/api/accounts/link', { method: 'POST', body: JSON.stringify({ adAccountId: g('data-cws-link') }) }), 'Ad account added to this workspace.');
    if (g('data-cws-connect')) { if (typeof window.conConnect === 'function') window.conConnect(g('data-cws-connect')); return; }
    if (g('data-cws-disconnect')) { if (!confirmBox('Disconnect the login “' + g('data-cws-name') + '”?\n\nCAMO removes its access. Its ad accounts stay listed, and campaigns on them can be managed again after you reconnect the same login. Other logins are not affected.')) return; return act('x', api('/api/accounts/connections/' + encodeURIComponent(g('data-cws-disconnect')) + '/disconnect', { method: 'POST' }), 'Login disconnected.'); }
  }
  // Loaded whenever the Ad Platforms page loads its cards; drawn for the open platform.
  function hookIntegrations() {
    var orig = window.initIntegrations;
    if (typeof orig !== 'function' || orig._cws) return false;
    var wrapped = function () { var out = orig.apply(this, arguments); if (!_inInit) loadAccounts(); return out; };
    wrapped._cws = true;
    window.initIntegrations = wrapped;
    return true;
  }
  document.addEventListener('adp:view', function () { if (!A.data && !A.loading) loadAccounts(); else renderAccounts(); });
  // Kept for older callers: Ad Platforms.
  window.camoOpenAccounts = function () { if (typeof window._orvOpenPlatforms === 'function') window._orvOpenPlatforms(); };

  // ══ 3. Publishing: the campaign's ad account ══════════════════════
  var PUB = /^\/api\/publish\/(meta|google|tiktok|pinterest|snapchat)$/;
  function campaignOf(id) { var list = typeof window._orvGetCampaigns === 'function' ? (window._orvGetCampaigns() || []) : []; return list.filter(function (c) { return c.id === id; })[0] || null; }
  function rememberTarget(campId, platform, acc) {
    var c = campaignOf(campId); if (!c) return;
    c.targets = Object.assign({}, c.targets || {});
    c.targets[platform] = { adAccountId: acc.id, externalId: acc.externalId || null, name: acc.name || null };
    if (typeof window._saveCamps === 'function') window._saveCamps();
  }
  function pickAccount(platform, accounts, why) {
    return new Promise(function (resolve) {
      var ov = document.createElement('div');
      ov.className = 'cws-modal'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-labelledby', 'cwsPickT');
      ov.innerHTML = '<div class="cws-modal__card"><h3 id="cwsPickT">Which ' + esc(LABEL[platform] || platform) + ' ad account?</h3>' +
        '<p class="cws-sub">' + esc(why || ('This workspace (' + (WS.label() || 'current') + ') has more than one ' + (LABEL[platform] || platform) + ' ad account. The campaign is published to the one you choose and stays with it — pausing, editing and statistics always use this account.')) + '</p>' +
        '<ul class="cws-pick">' + accounts.map(function (a, i) {
          return '<li><label class="cws-pick__o"><input type="radio" name="cwsAcc" value="' + i + '"' + (a.isDefault ? ' checked' : '') + (a.reconnect ? ' disabled' : '') + '><span><b>' + esc(a.name || a.externalId) + '</b> <span class="cws-mono">' + esc(a.externalId || '') + '</span>' + (a.currency ? ' <span class="cws-muted">' + esc(a.currency) + '</span>' : '') + (a.isDefault ? ' <span class="cws-pill cws-pill--acc">Default</span>' : '') + (a.reconnect ? ' <span class="cws-pill cws-pill--warn">Reconnect needed</span>' : '') + '</span></label></li>';
        }).join('') + '</ul>' +
        '<div class="cws-modal__act"><button type="button" class="cws-btn cws-btn--ghost" data-x>Cancel</button><button type="button" class="cws-btn cws-btn--pri" data-ok>Publish to this account</button></div></div>';
      document.body.appendChild(ov);
      var done = function (v) { ov.remove(); document.removeEventListener('keydown', onKey); resolve(v); };
      var onKey = function (e) { if (e.key === 'Escape') done(null); };
      document.addEventListener('keydown', onKey);
      ov.addEventListener('click', function (e) {
        if (e.target === ov || e.target.closest('[data-x]')) return done(null);
        if (e.target.closest('[data-ok]')) { var r = ov.querySelector('input[name="cwsAcc"]:checked'); if (!r) { toastMsg('Choose an ad account first.', 'err'); return; } done(accounts[+r.value]); }
      });
      var first = ov.querySelector('input[name="cwsAcc"]:checked') || ov.querySelector('input[name="cwsAcc"]:not([disabled])'); if (first) first.focus();
    });
  }
  window.camoPickAccount = pickAccount;
  function hookPublish() {
    var orig = window.apiFetch;
    if (typeof orig !== 'function' || orig._cwsPub) return false;
    var wrapped = function (path, options) {
      var m = PUB.exec(String(path));
      var method = String((options && options.method) || 'GET').toUpperCase();
      if (!m || method !== 'POST' || !options || typeof options.body !== 'string') return orig.apply(this, arguments);
      var platform = m[1], body;
      try { body = JSON.parse(options.body); } catch (_) { return orig.apply(this, arguments); }
      var self = this;
      var camp = body.campId ? campaignOf(body.campId) : null;
      var saved = camp && camp.targets && camp.targets[platform];
      if (!body.adAccountId && saved && saved.adAccountId) body.adAccountId = saved.adAccountId;
      var send = function (b) { return orig.call(self, path, Object.assign({}, options, { body: JSON.stringify(b) })); };
      return send(body).then(function (r) {
        var code = r && r.data && r.data.code;
        if (r && r.status === 409 && (code === 'ACCOUNT_REQUIRED' || code === 'ACCOUNT_NOT_IN_WORKSPACE') && Array.isArray(r.data.accounts) && r.data.accounts.length) {
          var why = code === 'ACCOUNT_NOT_IN_WORKSPACE' ? 'The ad account chosen for this campaign is no longer part of this workspace. Choose the account to publish to.' : null;
          return pickAccount(platform, r.data.accounts, why).then(function (acc) {
            if (!acc) return { ok: false, status: 409, data: { ok: false, code: 'ACCOUNT_REQUIRED', error: 'Choose an ad account to publish this campaign. Nothing was published.' } };
            if (body.campId) rememberTarget(body.campId, platform, acc);
            return send(Object.assign({}, body, { adAccountId: acc.id }));
          });
        }
        return r;
      });
    };
    wrapped._cwsPub = true;
    // keep other wrappers' markers (e.g. the de-duplication layer)
    Object.keys(orig).forEach(function (k) { if (!(k in wrapped)) wrapped[k] = orig[k]; });
    window.apiFetch = wrapped;
    return true;
  }

  function signedIn() { return !!(window._currentUser || (typeof _currentUser !== 'undefined' && _currentUser)) && !document.body.classList.contains('guest-mode'); }

  // ── boot ──
  function start() {
    hookPublish();
    if (!hookIntegrations()) { var tries = 0; (function again() { if (!hookIntegrations() && ++tries < 40) setTimeout(again, 250); })(); }
    var note = WS.takeNotice(); if (note) setTimeout(function () { toastMsg(note, 'ok'); }, 600);
    WS.onChange(function () { if (isOpen() && !P.renaming && !P.creating) renderMenu(); if (document.getElementById('camoAccounts')) renderAccounts(); });
    // Signed in (now or later): load the workspaces.
    (function wait() { if (signedIn()) WS.load(); else setTimeout(wait, 1000); })();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
