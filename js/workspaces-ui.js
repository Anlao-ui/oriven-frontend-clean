/* ════════════════════════════════════════════════════════════════
   Workspaces UI (2026-12) — css/workspaces.css (cws-*).

   1. Switcher     top of the sidebar (and the mobile drawer): which
                   workspace is open — the own business or a client — and
                   one click to switch (the app reloads in that workspace,
                   js/workspaces.js). New client workspace inline.
   2. Accounts     on the Ad Platforms page (#bizPanelConnections), above the
                   per-platform cards: the ad accounts this workspace uses
                   (default per platform, Page / Pixel / identity, which
                   login), every login the user connected (several per
                   platform) with its ad accounts and where each is used,
                   connect another login, disconnect one login, the
                   workspace's people (client workspaces) and the list of
                   workspaces (rename / archive).
   3. Publishing   POST /api/publish/<platform> gets the campaign's own ad
                   account; when the workspace has several and none was
                   chosen (409 ACCOUNT_REQUIRED) the user picks one, the
                   choice is saved on the campaign and the publish retried.

   All decisions are the server's: this file shows what GET /api/accounts
   returns and sends the user's choices; it never decides which account a
   campaign uses after publishing (the server's campaign record does).
   ════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var WS = window.camoWorkspaces;
  if (!WS || window._camoWsUi) return;
  window._camoWsUi = true;

  var LABEL = { google: 'Google Ads', meta: 'Meta Ads', tiktok: 'TikTok Ads', pinterest: 'Pinterest Ads', snapchat: 'Snapchat Ads' };
  var ORDER = ['google', 'meta', 'tiktok', 'pinterest', 'snapchat'];
  var ROLE = { owner: 'Owner', editor: 'Editor', viewer: 'Viewer' };

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function toastMsg(m, kind) { if (typeof window.toast === 'function') window.toast(m, kind); }
  function api(path, opts) { return typeof window.apiFetch === 'function' ? window.apiFetch(path, opts).catch(function () { return { ok: false, status: 0, data: { error: 'Network error. Nothing was changed.' } }; }) : Promise.resolve({ ok: false, status: 0, data: {} }); }
  function errOf(r, fallback) { return (r && r.data && r.data.error) || fallback || 'Something went wrong. Nothing was changed.'; }
  function initials(name) { var p = String(name || '?').trim().split(/\s+/); return ((p[0] || '?')[0] + (p[1] ? p[1][0] : '')).toUpperCase(); }
  function kindLabel(w) { return w.isDefault ? 'Own business' : w.kind === 'personal' ? 'Personal' : 'Client'; }
  function date(iso) { try { return iso ? new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : ''; } catch (_) { return ''; } }

  // ══ 1. Switcher ══════════════════════════════════════════════════
  var sw = { open: false, adding: false, busy: false, roots: [] };
  function switcherHtml(where) {
    var cur = WS.current;
    var name = cur ? cur.name : 'Workspace';
    var list = WS.list || [];
    var menu = '';
    if (sw.open && (where === sw.openWhere)) {
      menu = '<div class="cws-sw__menu" role="menu">' +
        '<div class="cws-sw__mh">Workspaces</div>' +
        list.map(function (w) {
          var on = cur && w.id === cur.id;
          return '<button type="button" class="cws-sw__opt' + (on ? ' is-on' : '') + '" role="menuitemradio" aria-checked="' + (on ? 'true' : 'false') + '" data-cws-go="' + esc(w.id) + '">' +
            '<span class="cws-av cws-av--' + (w.isDefault ? 'own' : 'client') + '" aria-hidden="true">' + esc(initials(w.name)) + '</span>' +
            '<span class="cws-sw__ot"><b>' + esc(w.name) + '</b><small>' + esc(kindLabel(w)) + (w.isOwner || w.isDefault ? '' : ' · ' + esc(ROLE[w.role] || w.role)) + '</small></span>' +
            (on ? '<span class="cws-sw__tick" aria-hidden="true">✓</span>' : '') + '</button>';
        }).join('') +
        (sw.adding
          ? '<form class="cws-sw__add" data-cws-addform><input class="cws-in" name="n" maxlength="80" placeholder="Client name, e.g. Bakery Bros" aria-label="Name of the new client workspace" required><button class="cws-btn cws-btn--pri" type="submit"' + (sw.busy ? ' disabled' : '') + '>Create</button></form>'
          : '<button type="button" class="cws-sw__act" data-cws-new>+ New client workspace</button>') +
        '<button type="button" class="cws-sw__act" data-cws-manage>Manage workspaces & accounts</button>' +
      '</div>';
    }
    return '<button type="button" class="cws-sw__btn" aria-haspopup="menu" aria-expanded="' + (sw.open && where === sw.openWhere ? 'true' : 'false') + '" data-cws-toggle title="Switch workspace">' +
        '<span class="cws-av cws-av--' + (cur && !cur.isDefault ? 'client' : 'own') + '" aria-hidden="true">' + esc(initials(name)) + '</span>' +
        '<span class="cws-sw__t"><small>' + esc(cur ? kindLabel(cur) : 'Workspace') + (cur && cur.role === 'viewer' ? ' · view only' : '') + '</small><b>' + esc(name) + '</b></span>' +
        '<svg class="cws-sw__chev" viewBox="0 0 16 16" aria-hidden="true"><path d="M5 6.5l3 3 3-3" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
      '</button>' + menu;
  }
  function paintSwitchers() {
    sw.roots.forEach(function (r) { r.el.innerHTML = switcherHtml(r.where); r.el.classList.toggle('is-client', WS.isClient()); });
    var inp = document.querySelector('.cws-sw__add input'); if (inp && sw.adding && !sw.busy) inp.focus();
  }
  function mountSwitchers() {
    // Desktop: in the logo row (no extra height — the whole navigation must
    // fit a 900px window); mobile drawer: above its navigation.
    [['desktop', '.orv-sb .orv-sb-logo', true], ['mobile', '.orv-mob-drawer .orv-mob-drawer-nav', false]].forEach(function (t) {
      var at = document.querySelector(t[1]); if (!at || (t[2] ? at : at.parentNode).querySelector('.cws-sw')) return;
      var el = document.createElement('div');
      el.className = 'cws-sw' + (t[2] ? ' cws-sw--row' : ''); el.setAttribute('data-cws-where', t[0]);
      if (t[2]) at.appendChild(el); else at.parentNode.insertBefore(el, at);
      sw.roots.push({ el: el, where: t[0] });
      el.addEventListener('click', function (e) {
        var b;
        if ((b = e.target.closest('[data-cws-toggle]'))) { sw.open = !(sw.open && sw.openWhere === t[0]); sw.openWhere = t[0]; sw.adding = false; paintSwitchers(); return; }
        if ((b = e.target.closest('[data-cws-go]'))) { var id = b.getAttribute('data-cws-go'); sw.open = false; paintSwitchers(); WS.switchTo(id); return; }
        if (e.target.closest('[data-cws-new]')) { sw.adding = true; paintSwitchers(); return; }
        if (e.target.closest('[data-cws-manage]')) { sw.open = false; paintSwitchers(); if (t[0] === 'mobile' && window._orvDrawerClose) window._orvDrawerClose(); openAccounts(); }
      });
      el.addEventListener('submit', function (e) {
        e.preventDefault();
        var inp = e.target.querySelector('input'); var name = inp && inp.value.trim(); if (!name || sw.busy) return;
        sw.busy = true; paintSwitchers();
        WS.create(name).then(function (r) {
          sw.busy = false;
          if (!r.ok) { toastMsg(errOf(r), 'err'); paintSwitchers(); return; }
          sw.adding = false; sw.open = false;
          WS.switchTo(r.data.workspace.id);
        });
      });
    });
    document.addEventListener('click', function (e) { if (sw.open && e.target.isConnected && !e.target.closest('.cws-sw')) { sw.open = false; sw.adding = false; paintSwitchers(); } });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && sw.open) { sw.open = false; sw.adding = false; paintSwitchers(); } });
    paintSwitchers();
  }
  function openAccounts() {
    if (typeof window._orvOpenPlatforms === 'function') window._orvOpenPlatforms();
    setTimeout(function () { var el = document.getElementById('camoAccounts'); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 120);
  }
  window.camoOpenAccounts = openAccounts;

  // ══ 2. Accounts dashboard ═════════════════════════════════════════
  var A = { data: null, loading: false, error: null, busy: null, members: null, addingMember: false, renaming: null };
  function host() {
    var panel = document.getElementById('bizPanelConnections'); if (!panel) return null;
    var el = document.getElementById('camoAccounts');
    if (!el) {
      el = document.createElement('section');
      el.id = 'camoAccounts'; el.className = 'cws-acc'; el.setAttribute('aria-label', 'Workspace and accounts');
      var wrap = panel.querySelector('.con-wrap');
      panel.insertBefore(el, wrap || null);
      el.addEventListener('click', onAccClick);
      el.addEventListener('submit', onAccSubmit);
      el.addEventListener('change', onAccChange);
    }
    return el;
  }
  function loadAccounts() {
    var el = host(); if (!el) return;
    A.loading = true; renderAccounts();
    var cur = WS.current;
    Promise.all([api('/api/accounts'), cur && !cur.isDefault ? api('/api/workspaces/' + encodeURIComponent(cur.id) + '/members') : Promise.resolve(null)]).then(function (rs) {
      A.loading = false;
      var r = rs[0];
      if (!r.ok) { A.error = errOf(r, 'Accounts couldn’t be loaded. Try again.'); A.data = null; }
      else { A.error = null; A.data = r.data; }
      A.members = rs[1] && rs[1].ok ? rs[1].data.members : null;
      renderAccounts();
    });
  }
  function statusPill(s) {
    var map = { active: ['ok', 'Connected'], expired: ['warn', 'Login expired'], reauth: ['warn', 'Reconnect needed'], revoked: ['off', 'Disconnected'] };
    var m = map[s] || ['off', s || 'Unknown'];
    return '<span class="cws-pill cws-pill--' + m[0] + '">' + esc(m[1]) + '</span>';
  }
  function settingsLine(a) {
    var s = a.settings || {}, bits = [];
    if (s.page) bits.push('Page: ' + (s.page.name || s.page.id));
    if (s.pixel) bits.push('Pixel: ' + (s.pixel.name || s.pixel.id));
    if (s.identity) bits.push('Identity: ' + (s.identity.name || s.identity.id));
    if (s.profile) bits.push('Profile: ' + (s.profile.name || s.profile.id));
    return bits.length ? '<div class="cws-acc__meta">' + esc(bits.join(' · ')) + '</div>' : '';
  }
  function renderAccounts() {
    var el = host(); if (!el) return;
    var cur = WS.current || {};
    var canEdit = WS.canEdit();
    var head = '<header class="cws-acc__hd">' +
      '<div><div class="cws-k">' + esc(cur.isDefault ? 'Own business' : 'Client workspace') + (cur.role && !cur.isDefault && cur.role !== 'owner' ? ' · ' + esc(ROLE[cur.role]) : '') + '</div>' +
      '<h2 class="cws-h">' + esc(cur.name || 'Workspace') + '</h2>' +
      '<p class="cws-sub">Everything in this workspace — business profile, brand, campaigns, research, plans and automations — belongs to it alone. Campaigns are always managed through the ad account they were published to.</p></div>' +
      '</header>';
    if (A.loading && !A.data) { el.innerHTML = head + '<div class="cws-card cws-empty">Loading accounts…</div>'; return; }
    if (A.error) { el.innerHTML = head + '<div class="cws-card cws-empty" role="alert">' + esc(A.error) + ' <button type="button" class="cws-btn" data-cws-reload>Try again</button></div>'; return; }
    var d = A.data || {};
    d.connections = Array.isArray(d.connections) ? d.connections : [];
    d.workspaceAccounts = Array.isArray(d.workspaceAccounts) ? d.workspaceAccounts : [];
    d.connections.forEach(function (c) { c.accounts = Array.isArray(c.accounts) ? c.accounts : []; });

    // This workspace's ad accounts, per platform.
    var used = '<div class="cws-card"><div class="cws-card__hd"><h3>Ad accounts in this workspace</h3><span class="cws-muted">' + d.workspaceAccounts.length + ' linked</span></div>';
    if (!d.workspaceAccounts.length) used += '<p class="cws-empty">No ad account is linked yet. Connect a platform below, or add one of your existing ad accounts from “Your logins”.</p>';
    else {
      used += ORDER.map(function (p) {
        var rows = d.workspaceAccounts.filter(function (a) { return a.platform === p; }); if (!rows.length) return '';
        return '<div class="cws-plat"><div class="cws-plat__h">' + esc(LABEL[p]) + (rows.length > 1 ? ' <span class="cws-muted">· ' + rows.length + ' accounts — new campaigns ask which one</span>' : '') + '</div>' +
          rows.map(function (a) {
            var b = 'cws-row' + (a.isDefault ? ' is-default' : '');
            return '<div class="' + b + '"><div class="cws-row__main"><b>' + esc(a.name) + '</b> <span class="cws-mono">' + esc(a.externalId) + '</span>' +
              (a.isDefault ? ' <span class="cws-pill cws-pill--acc">Default</span>' : '') + (a.unavailable ? ' <span class="cws-pill cws-pill--warn">No longer reachable</span>' : '') +
              '<div class="cws-acc__meta">Login: ' + esc(a.connection.login || 'Connected login') + ' · ' + statusPill(a.connection.status) + (a.connection.mine ? '' : ' <span class="cws-muted">(connected by a colleague)</span>') + '</div>' + settingsLine(a) + '</div>' +
              (canEdit ? '<div class="cws-row__act">' + (a.isDefault ? '' : '<button type="button" class="cws-btn" data-cws-default="' + esc(a.id) + '">Make default</button>') +
                '<button type="button" class="cws-btn cws-btn--ghost" data-cws-unlink="' + esc(a.id) + '" data-cws-name="' + esc(a.name) + '">Remove</button></div>' : '') + '</div>';
          }).join('') + '</div>';
      }).join('');
    }
    used += '</div>';

    // Logins.
    var logins = '<div class="cws-card"><div class="cws-card__hd"><h3>Your logins</h3><span class="cws-muted">You can connect several logins per platform</span></div>';
    var conns = d.connections || [];
    logins += ORDER.map(function (p) {
      var cs = conns.filter(function (c) { return c.platform === p; });
      var connectBtn = canEdit ? '<button type="button" class="cws-btn" data-cws-connect="' + p + '">' + (cs.length ? '+ Connect another ' + esc(LABEL[p]) + ' login' : 'Connect ' + esc(LABEL[p])) + '</button>' : '';
      return '<div class="cws-plat"><div class="cws-plat__h">' + esc(LABEL[p]) + '<span class="cws-plat__btn">' + connectBtn + '</span></div>' +
        (cs.length ? cs.map(function (c) {
          return '<div class="cws-login"><div class="cws-login__hd"><b>' + esc(c.login || (c.legacy ? 'Your earlier connection' : 'Connected login')) + '</b> ' + statusPill(c.status) +
            '<span class="cws-muted"> · since ' + esc(date(c.connectedAt)) + '</span>' +
            (canEdit ? '<span class="cws-login__act">' + (c.status === 'active' || c.status === 'expired' ? '<button type="button" class="cws-btn cws-btn--ghost" data-cws-disconnect="' + esc(c.id) + '" data-cws-name="' + esc(c.login || LABEL[p]) + '">Disconnect</button>' : '<button type="button" class="cws-btn" data-cws-connect="' + p + '">Reconnect</button>') + '</span>' : '') + '</div>' +
            (c.discoveryError ? '<p class="cws-warn">' + esc(LABEL[p]) + ' didn’t list the ad accounts for this login: ' + esc(c.discoveryError) + '</p>' : '') +
            (c.accounts.length ? '<ul class="cws-list">' + c.accounts.map(function (a) {
              var where = a.workspace ? (a.workspace.current ? '<span class="cws-pill cws-pill--acc">This workspace</span>' : '<span class="cws-pill cws-pill--off">' + esc(a.workspace.name) + '</span>') : '<span class="cws-muted">Not used</span>';
              var act = (!a.workspace && canEdit && c.status === 'active' && !a.unavailable) ? '<button type="button" class="cws-btn" data-cws-link="' + esc(a.id) + '">Use in this workspace</button>' : '';
              return '<li class="cws-li"><span><b>' + esc(a.name) + '</b> <span class="cws-mono">' + esc(a.externalId) + '</span>' + (a.currency ? ' <span class="cws-muted">' + esc(a.currency) + '</span>' : '') + (a.unavailable ? ' <span class="cws-pill cws-pill--warn">No longer reachable</span>' : '') + '</span><span class="cws-li__r">' + where + act + '</span></li>';
            }).join('') + '</ul>' : '<p class="cws-empty">No ad accounts found for this login.</p>') + '</div>';
        }).join('') : '<p class="cws-empty cws-empty--sm">Not connected.</p>') + '</div>';
    }).join('');
    logins += (canEdit ? '<p class="cws-note">To add a <b>different</b> login of the same platform, sign out of that platform in this browser first (or use its account switcher) — the platform signs you in with the login that is open there. A new login’s ad accounts are added to the workspace you connect it from when it has exactly one; otherwise choose them here.</p>' : '') + '</div>';

    // People (client workspaces).
    var people = '';
    if (!cur.isDefault && A.members) {
      var owner = cur.role === 'owner';
      people = '<div class="cws-card"><div class="cws-card__hd"><h3>People</h3><span class="cws-muted">Editors can work in this workspace; viewers can only look</span></div><ul class="cws-list">' +
        A.members.map(function (m) {
          var who = esc(m.name || m.email || 'Member') + (m.you ? ' <span class="cws-muted">(you)</span>' : '') + (m.name && m.email ? ' <span class="cws-muted">' + esc(m.email) + '</span>' : '');
          var ctl = owner && m.role !== 'owner'
            ? '<select class="cws-in cws-in--sm" data-cws-role="' + esc(m.userId) + '" aria-label="Role"><option value="editor"' + (m.role === 'editor' ? ' selected' : '') + '>Editor</option><option value="viewer"' + (m.role === 'viewer' ? ' selected' : '') + '>Viewer</option></select><button type="button" class="cws-btn cws-btn--ghost" data-cws-rm="' + esc(m.userId) + '">Remove</button>'
            : '<span class="cws-pill cws-pill--off">' + esc(ROLE[m.role] || m.role) + '</span>';
          return '<li class="cws-li"><span>' + who + '</span><span class="cws-li__r">' + ctl + '</span></li>';
        }).join('') + '</ul>' +
        (owner ? '<form class="cws-inline" data-cws-invite><input class="cws-in" name="email" type="email" required placeholder="Colleague’s CAMO email" aria-label="Email"><select class="cws-in cws-in--sm" name="role" aria-label="Role"><option value="editor">Editor</option><option value="viewer">Viewer</option></select><button class="cws-btn cws-btn--pri" type="submit">Add</button></form><p class="cws-note">They need a CAMO account with this email. Credits and plans stay personal: each person uses their own.</p>' : '') +
        '</div>';
    }

    // Workspaces list.
    var mine = (WS.list || []);
    var wsCard = '<div class="cws-card"><div class="cws-card__hd"><h3>Workspaces</h3><span class="cws-muted">Credits and your plan are shared by all your workspaces</span></div><ul class="cws-list">' +
      mine.map(function (w) {
        var on = cur.id === w.id;
        var renaming = A.renaming === w.id;
        var nm = renaming ? '<form class="cws-inline" data-cws-renameform="' + esc(w.id) + '"><input class="cws-in" name="n" maxlength="80" value="' + esc(w.name) + '" aria-label="Workspace name"><button class="cws-btn cws-btn--pri" type="submit">Save</button></form>' : '<b>' + esc(w.name) + '</b> <span class="cws-muted">' + esc(kindLabel(w)) + (w.isOwner || w.isDefault ? '' : ' · ' + esc(ROLE[w.role] || w.role)) + '</span>';
        var acts = (on ? '<span class="cws-pill cws-pill--acc">Open</span>' : '<button type="button" class="cws-btn" data-cws-switch="' + esc(w.id) + '">Switch</button>') +
          ((w.isOwner || w.isDefault) && !renaming ? '<button type="button" class="cws-btn cws-btn--ghost" data-cws-rename="' + esc(w.id) + '">Rename</button>' : '') +
          (w.isOwner && !w.isDefault ? '<button type="button" class="cws-btn cws-btn--ghost" data-cws-archive="' + esc(w.id) + '" data-cws-name="' + esc(w.name) + '">Archive</button>' : '');
        return '<li class="cws-li' + (on ? ' is-on' : '') + '"><span class="cws-li__l"><span class="cws-av cws-av--' + (w.isDefault ? 'own' : 'client') + '" aria-hidden="true">' + esc(initials(w.name)) + '</span>' + nm + '</span><span class="cws-li__r">' + acts + '</span></li>';
      }).join('') + '</ul><form class="cws-inline" data-cws-createws><input class="cws-in" name="n" maxlength="80" required placeholder="New client workspace name" aria-label="New client workspace name"><button class="cws-btn cws-btn--pri" type="submit">Create</button></form></div>';

    el.innerHTML = head + '<div class="cws-grid">' + used + logins + people + wsCard + '</div>';
  }
  function act(key, promise, okMsg) {
    if (A.busy) return; A.busy = key;
    return promise.then(function (r) {
      A.busy = null;
      if (!r.ok) { toastMsg(errOf(r), 'err'); return r; }
      if (okMsg) toastMsg(okMsg, 'ok');
      if (window.orvWorkspace && window.orvWorkspace._clearApiCache) window.orvWorkspace._clearApiCache();
      loadAccounts();
      if (typeof window.initIntegrations === 'function' && !_inInit) { _inInit = true; try { window.initIntegrations(); } finally { _inInit = false; } }
      return r;
    });
  }
  var _inInit = false;
  function confirmBox(msg) { return window.confirm(msg); }
  function onAccClick(e) {
    var b = e.target.closest('button'); if (!b) return;
    var g = function (a) { return b.getAttribute(a); };
    if (b.hasAttribute('data-cws-reload')) return loadAccounts();
    if (g('data-cws-default')) return act('d', api('/api/accounts/default', { method: 'POST', body: JSON.stringify({ adAccountId: g('data-cws-default') }) }), 'Default ad account changed. Existing campaigns keep their own account.');
    if (g('data-cws-unlink')) { if (!confirmBox('Remove “' + g('data-cws-name') + '” from this workspace?\n\nCampaigns published to it keep it as their account; they can’t be changed from CAMO until it is added again.')) return; return act('u', api('/api/accounts/unlink', { method: 'POST', body: JSON.stringify({ adAccountId: g('data-cws-unlink') }) }), 'Removed from this workspace.'); }
    if (g('data-cws-link')) return act('l', api('/api/accounts/link', { method: 'POST', body: JSON.stringify({ adAccountId: g('data-cws-link') }) }), 'Ad account added to this workspace.');
    if (g('data-cws-connect')) { if (typeof window.conConnect === 'function') window.conConnect(g('data-cws-connect')); return; }
    if (g('data-cws-disconnect')) { if (!confirmBox('Disconnect the login “' + g('data-cws-name') + '”?\n\nCAMO removes its access. Its ad accounts stay listed, and campaigns on them can be managed again after you reconnect the same login. Other logins are not affected.')) return; return act('x', api('/api/accounts/connections/' + encodeURIComponent(g('data-cws-disconnect')) + '/disconnect', { method: 'POST' }), 'Login disconnected.'); }
    if (g('data-cws-switch')) return WS.switchTo(g('data-cws-switch'));
    if (g('data-cws-rename')) { A.renaming = g('data-cws-rename'); renderAccounts(); var i = document.querySelector('[data-cws-renameform] input'); if (i) i.focus(); return; }
    if (g('data-cws-archive')) { if (!confirmBox('Archive “' + g('data-cws-name') + '”?\n\nIt disappears for everyone in it and its ad accounts are released. Its data is kept, not deleted.')) return; WS.archive(g('data-cws-archive')).then(function (r) { if (!r.ok) toastMsg(errOf(r), 'err'); else { toastMsg('Workspace archived.', 'ok'); loadAccounts(); } }); return; }
    if (g('data-cws-rm')) { if (!confirmBox('Remove this person from the workspace?')) return; var cur = WS.current; return act('m', api('/api/workspaces/' + encodeURIComponent(cur.id) + '/members/' + encodeURIComponent(g('data-cws-rm')), { method: 'DELETE' }), 'Removed.'); }
  }
  function onAccSubmit(e) {
    var f = e.target; e.preventDefault();
    if (f.hasAttribute('data-cws-invite')) { var cur = WS.current; return act('i', api('/api/workspaces/' + encodeURIComponent(cur.id) + '/members', { method: 'POST', body: JSON.stringify({ email: f.email.value.trim(), role: f.role.value }) }), 'Added to the workspace.'); }
    if (f.hasAttribute('data-cws-createws')) { var n = f.n.value.trim(); if (!n) return; WS.create(n).then(function (r) { if (!r.ok) toastMsg(errOf(r), 'err'); else { toastMsg('Workspace created. Switch to it to set it up.', 'ok'); renderAccounts(); paintSwitchers(); } }); return; }
    var rid = f.getAttribute('data-cws-renameform');
    if (rid) { var nn = f.n.value.trim(); if (!nn) return; WS.rename(rid, nn).then(function (r) { if (!r.ok) toastMsg(errOf(r), 'err'); A.renaming = null; renderAccounts(); paintSwitchers(); }); }
  }
  function onAccChange(e) {
    var s = e.target.closest('[data-cws-role]'); if (!s) return;
    var cur = WS.current;
    act('r', api('/api/workspaces/' + encodeURIComponent(cur.id) + '/members/' + encodeURIComponent(s.getAttribute('data-cws-role')), { method: 'PATCH', body: JSON.stringify({ role: s.value }) }), 'Role changed.');
  }
  // Drawn whenever the Ad Platforms page loads its cards.
  function hookIntegrations() {
    var orig = window.initIntegrations;
    if (typeof orig !== 'function' || orig._cws) return false;
    var wrapped = function () { var out = orig.apply(this, arguments); if (!_inInit) loadAccounts(); return out; };
    wrapped._cws = true;
    window.initIntegrations = wrapped;
    return true;
  }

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

  // ── boot ──
  function start() {
    mountSwitchers();
    hookPublish();
    if (!hookIntegrations()) { var tries = 0; (function again() { if (!hookIntegrations() && ++tries < 40) setTimeout(again, 250); })(); }
    var note = WS.takeNotice(); if (note) setTimeout(function () { toastMsg(note, 'ok'); }, 600);
    WS.onChange(function () { paintSwitchers(); if (document.getElementById('camoAccounts')) renderAccounts(); });
    var signedIn = function () { return !!(window._currentUser || (typeof _currentUser !== 'undefined' && _currentUser)); };
    var t = 0; (function wait() { if (signedIn()) WS.load(); else if (++t < 120) setTimeout(wait, 500); })();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
